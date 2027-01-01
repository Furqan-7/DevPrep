import { useEffect, useRef, useState, useCallback } from "react";
import type { MicVAD } from "@ricky0123/vad-web";
import { deviceHelp } from "@/lib/browser";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080";

// Waits between reconnect attempts; after the last one the candidate is told to reload.
const RECONNECT_DELAYS_MS = [300, 1000, 2000, 4000, 8000, 8000, 10_000, 10_000, 15_000, 15_000, 15_000];
const CONNECT_TIMEOUT_MS = 10_000;
/** ws-server closes with this code when the interview was opened somewhere else. */
const SUPERSEDED = 4001;
/** ...and with this one when the interview isn't theirs, or they are no longer signed in. */
const REFUSED = 4003;

const NOT_REACHABLE = "We couldn't reach Zara. Check your connection, then reload the page to try again.";
const NOT_OPENED = "This interview couldn't be opened. Please start it again.";
const NO_VOICE = "Zara's voice isn't working right now. Read her messages here and answer out loud as usual.";

export interface TtsMetrics {
  timeToFirstAudioMs?: number;
  totalTtsLatencyMs?: number;
  totalBytes?: number;
  audioDurationSec?: number;
  sampleRate?: number;
  model?: string;
  groqLatencyMs?: number;
  firstTokenLatencyMs?: number;
  firstTextToDeepgramLatencyMs?: number;
  userStopToFirstAudioMs?: number;
  totalTurnDurationMs?: number;
}

export type VadState =
  | "idle"              // Not started yet
  | "listening"         // Continuous mic monitoring, waiting for candidate speech
  | "speaking"          // Candidate is speaking (VAD active, streaming audio)
  | "silence_detecting" // Candidate paused, countdown toward ~900ms silence
  | "processing"        // Groq STT and Authoritative Gemini processing
  | "ai_speaking";      // Deepgram Aura-2 TTS playing

export interface TurnData {
  turnNumber: number;
  nextQuestion?: string | null;
  questionNum?: number;
  totalQuestions?: number;
  score?: number;
  isComplete?: boolean;
  /** Coding interviews: the part it is in now (0 plan, 1 code, then the review). */
  step?: number;
}

export interface StartInterviewConfig {
  sessionId?: number;
  token?: string;
  role?: string;
  difficulty?: string;
  firstQuestion?: string;
  /** Continuing an unfinished interview: Zara welcomes the candidate back instead of introducing herself. */
  resumed?: boolean;
  /** Order of the question being asked (0 = intro). */
  questionNum?: number;
  /** Zara's voice and speaking rate, from the user's settings. */
  voice?: string;
  voiceSpeed?: number;
}

/**
 * The interview's connection: "reconnecting" while it is retried after dropping, "lost" once
 * retrying stopped. An answer given meanwhile is kept and sent when the connection is back.
 */
export type ConnectionState = "ok" | "reconnecting" | "lost";

/** The candidate's current answer, kept until Zara has replied so it can be sent again. */
interface HeldAnswer {
  /** Set instead of audio when the question was answered by typing, or skipped. */
  message?: { type: "typed_answer"; text: string } | { type: "skip_question" } | { type: "coding_event"; event: "tests" | "done" };
  audio: ArrayBuffer[];
  /** The candidate has finished speaking. */
  ended: boolean;
}

export interface UseRealtimeVoiceOptions {
  wsUrl?: string;
  /** Pause that ends an answer. It can change while the interview runs. */
  silenceThresholdMs?: number;
  /**
   * Coding interviews: what the candidate says while Zara is working out whether to reply is
   * kept, and counts as the start of their next answer if she stays quiet.
   */
  keepListening?: boolean;
  minSpeechDurationMs?: number;
  /**
   * Pause length after which the server starts transcribing speculatively, so the text is
   * ready when the turn ends. Must be longer than the tail kept at the end of a turn
   * (300 ms) and shorter than silenceThresholdMs.
   */
  speculateAfterMs?: number;
  preRollMs?: number;
  speechThreshold?: number;
  onTranscript?: (text: string) => void;
  onAiChunk?: (chunk: string) => void;
  onAiEnd?: (result: { fullText: string; firstTokenLatencyMs?: number; totalLatencyMs?: number; model?: string }) => void;
  onTtsStart?: (data: unknown) => void;
  onTtsEnd?: (data: TtsMetrics) => void;
  onError?: (error: string) => void;
  onSpeechStarted?: () => void;
  onSpeechEnded?: () => void;
  onProcessingStarted?: () => void;
  onTurnComplete?: (data: TurnData) => void;
}

const DEFAULT_SILENCE_MS = 900;
/** Most audio kept while waiting for Zara, with keepListening. */
const MAX_KEPT_MS = 10_000;

/**
 * High-performance browser Web Audio API stream player for raw PCM 16-bit audio chunks.
 * Seamlessly schedules incoming audio chunks on the AudioContext timeline for gapless playback.
 */
class PcmStreamPlayer {
  private audioCtx: AudioContext | null = null;
  private sampleRate: number = 24000;
  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private pendingBuffers: AudioBuffer[] = [];
  private pendingDuration = 0;
  private isPrimed = false;
  private readonly initialBufferSeconds = 0.12;

  constructor(sampleRate: number = 24000) {
    this.sampleRate = sampleRate;
  }

  public init(sampleRate?: number) {
    if (sampleRate) this.sampleRate = sampleRate;
    if (typeof window === "undefined") return;

    try {
      if (!this.audioCtx || this.audioCtx.state === "closed") {
        const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.audioCtx = new AudioCtxClass({ sampleRate: this.sampleRate });
      }
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }
    } catch (err) {
      console.error("[PcmStreamPlayer] Failed to initialize AudioContext:", err);
    }
  }

  public resetTurnTimeline() {
    this.pendingBuffers = [];
    this.pendingDuration = 0;
    this.isPrimed = false;
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      this.nextStartTime = this.audioCtx.currentTime;
    } else {
      this.nextStartTime = 0;
    }
  }

  public feed(arrayBuffer: ArrayBuffer) {
    if (typeof window === "undefined") return;
    if (!this.audioCtx || this.audioCtx.state === "closed") {
      this.init(this.sampleRate);
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
    if (!this.audioCtx) return;

    const int16 = new Int16Array(arrayBuffer);
    if (int16.length === 0) return;

    // Convert 16-bit PCM (signed int16) to normalized Float32 (-1.0 to 1.0)
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = (int16[i] ?? 0) / 32768.0;
    }

    const audioBuffer = this.audioCtx.createBuffer(1, float32.length, this.sampleRate);
    audioBuffer.copyToChannel(float32, 0);
    this.pendingBuffers.push(audioBuffer);
    this.pendingDuration += audioBuffer.duration;

    this.schedulePendingBuffers();
  }

  public flush() {
    this.schedulePendingBuffers(true);
  }

  private schedulePendingBuffers(force = false) {
    if (!this.audioCtx || this.audioCtx.state === "closed") return;
    if (!force && !this.isPrimed && this.pendingDuration < this.initialBufferSeconds) return;

    this.isPrimed = true;
    const currentTime = this.audioCtx.currentTime;
    let startTime = Math.max(currentTime, this.nextStartTime);

    while (this.pendingBuffers.length > 0) {
      const audioBuffer = this.pendingBuffers.shift();
      if (!audioBuffer) continue;
      this.pendingDuration -= audioBuffer.duration;

      const scheduledSource = this.audioCtx.createBufferSource();
      scheduledSource.buffer = audioBuffer;
      scheduledSource.connect(this.audioCtx.destination);
      scheduledSource.onended = () => {
        const idx = this.activeSources.indexOf(scheduledSource);
        if (idx !== -1) this.activeSources.splice(idx, 1);
      };
      this.activeSources.push(scheduledSource);
      scheduledSource.start(startTime);
      startTime += audioBuffer.duration;
      this.nextStartTime = startTime;
    }
  }

  public getRemainingPlayTime(): number {
    if (!this.audioCtx || this.audioCtx.state === "closed") return 0;
    return Math.max(0, this.nextStartTime - this.audioCtx.currentTime);
  }

  public stop() {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.activeSources = [];
    this.pendingBuffers = [];
    this.pendingDuration = 0;
    this.isPrimed = false;

    if (this.audioCtx && this.audioCtx.state !== "closed") {
      try {
        this.audioCtx.close();
      } catch {
        /* ignore */
      }
      this.audioCtx = null;
    }
    this.nextStartTime = 0;
  }
}

/**
 * Fast helper to convert Float32Array audio buffer [-1.0, 1.0] to Int16Array PCM bytes.
 */
function float32ToInt16Pcm(float32: Float32Array): ArrayBuffer {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i] ?? 0));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16.buffer;
}

export function useRealtimeVoice(options: UseRealtimeVoiceOptions = {}) {
  const {
    wsUrl = WS_URL,
    minSpeechDurationMs = 300,
    speculateAfterMs = 450,
    preRollMs = 300,
    speechThreshold = 0.5,
  } = options;

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // Public state
  const [vadState, setVadState] = useState<VadState>("idle");
  const [speechEnergy, setSpeechEnergy] = useState<number>(0);
  const [silenceProgress, setSilenceProgress] = useState<number>(0);
  const [turnCount, setTurnCount] = useState<number>(1);
  const turnCountRef = useRef(1);
  const [wsStatus, setWsStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAiResponding, setIsAiResponding] = useState(false);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<string>("");
  const [firstTokenLatencyMs, setFirstTokenLatencyMs] = useState<number | null>(null);
  const [totalAiLatencyMs, setTotalAiLatencyMs] = useState<number | null>(null);
  const [aiModelUsed, setAiModelUsed] = useState<string | null>(null);
  const [ttsMetrics, setTtsMetrics] = useState<TtsMetrics | null>(null);
  const [ttsAudioBytes, setTtsAudioBytes] = useState<number>(0);
  const [chunksSent, setChunksSent] = useState<number>(0);
  const [bytesSent, setBytesSent] = useState<number>(0);
  const [mimeTypeUsed, setMimeTypeUsed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [connection, setConnection] = useState<ConnectionState>("ok");

  // Everything needed to carry on after the connection drops
  const sessionRef = useRef<StartInterviewConfig | null>(null); // set while an interview is running
  const questionNumRef = useRef(0);
  const heldAnswerRef = useRef<HeldAnswer | null>(null);
  const greetingRef = useRef(false); // Zara is still asking the opening question
  const noVoiceRef = useRef(false); // what Zara said last came without sound
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const resumedSocketRef = useRef<WebSocket | null>(null);
  const onDropRef = useRef<() => void>(() => {});

  // References
  const wsRef = useRef<WebSocket | null>(null);
  const wsConnectingPromiseRef = useRef<Promise<WebSocket> | null>(null);
  const isStartingInterviewRef = useRef<boolean>(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const vadRef = useRef<MicVAD | null>(null);
  const pcmPlayerRef = useRef<PcmStreamPlayer | null>(null);
  const sampleRateRef = useRef<number>(16000);

  // VAD state trackers
  const vadStateRef = useRef<VadState>("idle");
  const candidateSpeakingRef = useRef<boolean>(false);
  const turnRef = useRef({
    preRoll: [] as Float32Array[],
    preRollMs: 0,
    // Trailing silence frames held back while we wait to see if the candidate resumes
    tail: [] as Float32Array[],
    sentFrames: 0,
    sentBytes: 0,
    speechMs: 0,
    silenceMs: 0,
    turnMs: 0,
    startCount: 0,
    // whether speech_paused was sent for the current pause
    pausedSent: false,
  });
  const transcriptRef = useRef<string | null>(null);
  const aiResponseRef = useRef<string>("");
  const aiResponseWordsRef = useRef<string[]>([]);
  const revealedAiWordsRef = useRef(0);
  const aiRevealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTurnDataRef = useRef<TurnData | null>(null);
  // Frames heard while waiting for Zara (keepListening), and the handler that replays them
  const keptFramesRef = useRef<{ isSpeech: number; frame: Float32Array }[]>([]);
  const onFrameRef = useRef<(isSpeech: number, frame: Float32Array) => void>(() => {});

  const isInterviewActive = vadState !== "idle";
  const isRecording = vadState === "speaking" || vadState === "silence_detecting";

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (micStreamRef.current) {
        micStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  const cleanupMicrophone = useCallback(() => {
    sessionRef.current = null;
    heldAnswerRef.current = null;
    greetingRef.current = false;
    for (const timer of [resumeTimerRef, reconnectTimerRef]) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    }
    setConnection("ok");
    if (aiRevealTimerRef.current) {
      clearInterval(aiRevealTimerRef.current);
      aiRevealTimerRef.current = null;
    }
    if (vadRef.current) {
      try {
        void vadRef.current.destroy();
      } catch {
        /* ignore */
      }
      vadRef.current = null;
    }
    candidateSpeakingRef.current = false;
    keptFramesRef.current = [];
    onFrameRef.current = () => {};
    turnRef.current.preRoll = [];
    turnRef.current.preRollMs = 0;
    turnRef.current.tail = [];
    turnRef.current.sentFrames = 0;
    turnRef.current.sentBytes = 0;
    turnRef.current.speechMs = 0;
    turnRef.current.silenceMs = 0;
    turnRef.current.turnMs = 0;
    turnRef.current.startCount = 0;
    turnRef.current.pausedSent = false;
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    if (pcmPlayerRef.current) {
      pcmPlayerRef.current.stop();
    }
    vadStateRef.current = "idle";
    setVadState("idle");
    setSpeechEnergy(0);
    setSilenceProgress(0);
  }, []);

  // Unmount cleanup: guarantees no orphan WebSockets, media streams, or AudioContexts leak
  useEffect(() => {
    return () => {
      cleanupMicrophone();
      if (wsRef.current) {
        try {
          wsRef.current.onopen = null;
          wsRef.current.onmessage = null;
          wsRef.current.onclose = null;
          wsRef.current.onerror = null;
          wsRef.current.close();
        } catch {
          /* ignore */
        }
        wsRef.current = null;
      }
      wsConnectingPromiseRef.current = null;
      if (pcmPlayerRef.current) {
        pcmPlayerRef.current.stop();
        pcmPlayerRef.current = null;
      }
    };
  }, [cleanupMicrophone]);

  /** The microphone counts again. `lastTurnDataRef` holds the turn that just ended, if there was one. */
  const backToListening = useCallback(() => {
    setIsTranscribing(false);
    setIsAiResponding(false);
    setIsTtsSpeaking(false);
    vadStateRef.current = "listening";
    setVadState("listening");
    candidateSpeakingRef.current = false;
    turnRef.current.silenceMs = 0;
    setSilenceProgress(0);

    // Nothing was answered if Zara was only greeting the candidate
    const turn = lastTurnDataRef.current;
    if (!turn) return;
    lastTurnDataRef.current = null;
    // Count the turn and notify outside a state updater: React may run
    // updaters twice, which would report every turn twice.
    turnCountRef.current += 1;
    setTurnCount(turnCountRef.current);
    optionsRef.current.onTurnComplete?.({ ...turn, turnNumber: turnCountRef.current });
  }, []);

  const connectWebSocket = useCallback((): Promise<WebSocket> => {
    // 1. If existing WebSocket is already OPEN, reuse it
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return Promise.resolve(wsRef.current);
    }

    // 2. If already CONNECTING, reuse the in-flight connection promise
    if (wsConnectingPromiseRef.current && wsRef.current && wsRef.current.readyState === WebSocket.CONNECTING) {
      return wsConnectingPromiseRef.current;
    }

    // 3. Clean up any previous socket if in closing/closed state
    if (wsRef.current) {
      try {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
    }

    setWsStatus("connecting");
    const connPromise = new Promise<WebSocket>((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      ws.binaryType = "arraybuffer";
      wsRef.current = ws;
      const timeout = setTimeout(() => ws.close(), CONNECT_TIMEOUT_MS);

      ws.onopen = () => {
        clearTimeout(timeout);
        setWsStatus("connected");
        wsConnectingPromiseRef.current = null;
        resolve(ws);
      };

      ws.onmessage = (event) => {
        // 1. Binary audio frame from server
        if (event.data instanceof ArrayBuffer) {
          const buf = event.data;
          if (!pcmPlayerRef.current) {
            pcmPlayerRef.current = new PcmStreamPlayer(24000);
            pcmPlayerRef.current.init(24000);
          }
          pcmPlayerRef.current.feed(buf);
          setTtsAudioBytes((prev) => prev + buf.byteLength);
          return;
        }

        // 2. JSON control & text messages
        try {
          const data = JSON.parse(event.data.toString());

          if (data.type === "speech_started") {
            transcriptRef.current = null;
            setTranscript(null);
            optionsRef.current.onSpeechStarted?.();
          } else if (data.type === "processing_started") {
            vadStateRef.current = "processing";
            setVadState("processing");
            setIsTranscribing(true);
            optionsRef.current.onProcessingStarted?.();
          } else if (data.type === "transcript") {
            transcriptRef.current = data.text;
            setTranscript(data.text);
            setIsTranscribing(false);
            aiResponseRef.current = "";
            setAiResponse("");
            setIsAiResponding(true);
            optionsRef.current.onTranscript?.(data.text);
          } else if (data.type === "ai_text_chunk") {
            const nextChunk = String(data.text || "").trim();
            if (nextChunk) {
              aiResponseRef.current = aiResponseRef.current
                ? `${aiResponseRef.current} ${nextChunk}`
                : nextChunk;
              aiResponseWordsRef.current = aiResponseRef.current.split(/\s+/);
            }
            setIsAiResponding(true);
            optionsRef.current.onAiChunk?.(data.text);
          } else if (data.type === "ai_text_end") {
            setIsAiResponding(false);
            if (typeof data.firstTokenLatencyMs === "number") setFirstTokenLatencyMs(data.firstTokenLatencyMs);
            if (typeof data.totalLatencyMs === "number") setTotalAiLatencyMs(data.totalLatencyMs);
            if (data.model) setAiModelUsed(data.model);
            optionsRef.current.onAiEnd?.({
              fullText: aiResponseRef.current,
              firstTokenLatencyMs: data.firstTokenLatencyMs,
              totalLatencyMs: data.totalLatencyMs,
              model: data.model,
            });
          } else if (data.type === "tts_start") {
            vadStateRef.current = "ai_speaking";
            setVadState("ai_speaking");
            keptFramesRef.current = [];
            setIsTranscribing(false);
            setIsTtsSpeaking(true);
            setTtsAudioBytes(0);
            setError(null);
            const sampleRate = data.sampleRate || 24000;
            if (!pcmPlayerRef.current) {
              pcmPlayerRef.current = new PcmStreamPlayer(sampleRate);
            }
            pcmPlayerRef.current.init(sampleRate);
            pcmPlayerRef.current.resetTurnTimeline();
            aiResponseRef.current = "";
            setAiResponse("");
            aiResponseWordsRef.current = [];
            revealedAiWordsRef.current = 0;
            if (aiRevealTimerRef.current) {
              clearInterval(aiRevealTimerRef.current);
            }
            aiRevealTimerRef.current = setInterval(() => {
              if (revealedAiWordsRef.current >= aiResponseWordsRef.current.length) return;
              revealedAiWordsRef.current += 1;
              setAiResponse(aiResponseWordsRef.current.slice(0, revealedAiWordsRef.current).join(" "));
            }, 140);
            optionsRef.current.onTtsStart?.(data);
          } else if (data.type === "tts_end") {
            pcmPlayerRef.current?.flush();
            if (aiRevealTimerRef.current) {
              clearInterval(aiRevealTimerRef.current);
              aiRevealTimerRef.current = null;
            }
            const remainingWords = aiResponseWordsRef.current.length - revealedAiWordsRef.current;
            if (remainingWords > 0) {
              const remainingPlaybackMs = Math.max(
                0,
                Math.ceil((pcmPlayerRef.current?.getRemainingPlayTime() ?? 0) * 1000),
              );
              setTimeout(() => {
                revealedAiWordsRef.current = aiResponseWordsRef.current.length;
                setAiResponse(aiResponseWordsRef.current.join(" "));
              }, remainingPlaybackMs);
            }
            setTtsMetrics({
              timeToFirstAudioMs: data.timeToFirstAudioMs,
              totalTtsLatencyMs: data.totalTtsLatencyMs,
              totalBytes: data.totalBytes,
              audioDurationSec: data.audioDurationSec,
              sampleRate: data.sampleRate || 24000,
              model: data.model || "flux-hannah-en",
              groqLatencyMs: data.groqLatencyMs,
            });

            // Calculate remaining audio playback time before resuming VAD listening
            const remainingSec = pcmPlayerRef.current?.getRemainingPlayTime() ?? 0;
            const cooldownMs = Math.max(150, Math.ceil(remainingSec * 1000) + 250);
            greetingRef.current = false;
            noVoiceRef.current = data.silent === true;
            if (noVoiceRef.current) setError(NO_VOICE);

            resumeTimerRef.current = setTimeout(() => {
              resumeTimerRef.current = null;
              // Multi-turn automatic resume: return to listening with the microphone active
              backToListening();
            }, cooldownMs);

            optionsRef.current.onTtsEnd?.(data);
          } else if (data.type === "turn_complete") {
            // The answer is saved: nothing to send again
            heldAnswerRef.current = null;
            setError(noVoiceRef.current ? NO_VOICE : null);
            if (typeof data.questionNum === "number") questionNumRef.current = data.questionNum;
            lastTurnDataRef.current = {
              turnNumber: data.questionNum || 1,
              nextQuestion: data.nextQuestion,
              questionNum: data.questionNum,
              totalQuestions: data.totalQuestions,
              score: data.score,
              isComplete: data.isComplete,
              step: data.step,
            };
            if (data.quiet) {
              // Zara had nothing to say: carry on with what was said in the meantime
              const kept = keptFramesRef.current;
              keptFramesRef.current = [];
              backToListening();
              for (const { isSpeech, frame } of kept) onFrameRef.current(isSpeech, frame);
            }
          } else if (data.type === "empty_speech") {
            heldAnswerRef.current = null;
            setIsTranscribing(false);
            setIsAiResponding(false);
            setIsTtsSpeaking(false);
            candidateSpeakingRef.current = false;
            turnRef.current.silenceMs = 0;
            vadStateRef.current = "listening";
            setVadState("listening");
            setSilenceProgress(0);
          } else if (data.type === "error") {
            console.error("[useRealtimeVoice] Server error:", data.message);
            if (data.refused) {
              // Trying again on its own wouldn't help
              cleanupMicrophone();
              setError(data.message || NOT_OPENED);
              ws.close();
              return;
            }
            heldAnswerRef.current = null;
            setError(data.message || "Something went wrong with that answer. Please say it again.");
            setIsTranscribing(false);
            setIsAiResponding(false);
            setIsTtsSpeaking(false);
            candidateSpeakingRef.current = false;
            turnRef.current.silenceMs = 0;
            vadStateRef.current = "listening";
            setVadState("listening");
            optionsRef.current.onError?.(data.message);
          }
        } catch {
          /* ignore non-JSON messages */
        }
      };

      ws.onclose = (event) => {
        clearTimeout(timeout);
        wsConnectingPromiseRef.current = null;
        setWsStatus("disconnected");
        setIsAiResponding(false);
        setIsTtsSpeaking(false);
        reject(new Error(NOT_REACHABLE)); // no effect once the connection has opened
        if (!sessionRef.current) return;
        if (event.code === SUPERSEDED) {
          cleanupMicrophone();
          setError("This interview was opened in another tab. Carry on there, or reload this page to continue here.");
        } else if (event.code === REFUSED) {
          cleanupMicrophone();
          setError(NOT_OPENED);
        } else {
          onDropRef.current();
        }
      };

      // A close event always follows and says what to do next
      ws.onerror = () => {
        console.warn("[useRealtimeVoice] Connection to the interview server failed.");
      };
    });

    wsConnectingPromiseRef.current = connPromise;
    return connPromise;
  }, [wsUrl, cleanupMicrophone, backToListening]);

  /** Puts a new connection where the old one left off. */
  const resumeOnServer = useCallback((ws: WebSocket) => {
    const session = sessionRef.current;
    if (!session) return;
    const send = (message: object) => ws.send(JSON.stringify(message));
    const answer = heldAnswerRef.current;

    send({
      type: "init_session",
      sessionId: session.sessionId,
      token: session.token,
      role: session.role,
      difficulty: session.difficulty,
      voice: session.voice,
      voiceSpeed: session.voiceSpeed,
      // Asked again only if the candidate hadn't heard all of it
      ...(greetingRef.current ? { firstQuestion: session.firstQuestion, resumed: true } : {}),
    });
    send({ type: "start_recording", mimeType: "audio/wav", sampleRate: sampleRateRef.current });
    if (!answer) return;
    if (answer.message) return send({ ...answer.message, questionNum: questionNumRef.current });
    send({ type: "speech_started" });
    for (const chunk of answer.audio) ws.send(chunk);
    // The question number lets the server recognise an answer it had already received
    if (answer.ended) send({ type: "speech_ended", questionNum: questionNumRef.current });
  }, []);

  const reconnect = useCallback(async () => {
    reconnectTimerRef.current = null;
    if (!sessionRef.current) return;
    try {
      const ws = await connectWebSocket();
      if (resumedSocketRef.current === ws) return; // two attempts shared this connection
      resumedSocketRef.current = ws;
      reconnectAttemptRef.current = 0;
      setConnection("ok");
      setError(null);
      resumeOnServer(ws);
    } catch {
      /* onclose schedules the next attempt */
    }
  }, [connectWebSocket, resumeOnServer]);

  /** Carries on by itself after the connection drops: the microphone stays on and the answer is kept. */
  const handleDrop = useCallback(() => {
    if (!sessionRef.current || reconnectTimerRef.current) return;
    setWsStatus("disconnected");
    setIsAiResponding(false);
    setIsTranscribing(false);
    if (heldAnswerRef.current?.ended || greetingRef.current) {
      // Zara will say this again from the start
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
      if (aiRevealTimerRef.current) clearInterval(aiRevealTimerRef.current);
      aiRevealTimerRef.current = null;
      pcmPlayerRef.current?.stop();
      setIsTtsSpeaking(false);
      vadStateRef.current = "processing";
      setVadState("processing");
    }
    const delay = RECONNECT_DELAYS_MS[reconnectAttemptRef.current];
    if (delay === undefined) {
      setConnection("lost");
      setError("We couldn't reconnect. Your finished answers are saved: reload the page to carry on from this question.");
      return;
    }
    reconnectAttemptRef.current += 1;
    setConnection("reconnecting");
    setError(heldAnswerRef.current ? "Connection lost. Reconnecting… Your answer is kept and will be sent." : "Connection lost. Reconnecting…");
    reconnectTimerRef.current = setTimeout(() => void reconnect(), delay);
  }, [reconnect]);

  useEffect(() => {
    onDropRef.current = handleDrop;
  }, [handleDrop]);

  /** Tries again now, e.g. after the automatic attempts stopped. */
  const retryConnection = useCallback(() => {
    if (!sessionRef.current || wsRef.current?.readyState === WebSocket.OPEN) return;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectAttemptRef.current = 0;
    setConnection("reconnecting");
    void reconnect();
  }, [reconnect]);

  // The browser notices a lost network before the socket does
  useEffect(() => {
    const onOffline = () => {
      const ws = wsRef.current;
      if (!sessionRef.current || !ws) return;
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      ws.close();
      wsRef.current = null;
      wsConnectingPromiseRef.current = null;
      handleDrop();
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", retryConnection);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", retryConnection);
    };
  }, [handleDrop, retryConnection]);

  const startInterview = useCallback(async (configOrEvent?: StartInterviewConfig | unknown) => {
    if (isStartingInterviewRef.current) {
      console.warn("[useRealtimeVoice] startInterview called while already initializing; skipping duplicate call.");
      return;
    }
    isStartingInterviewRef.current = true;

    const config: StartInterviewConfig | undefined =
      configOrEvent && typeof configOrEvent === "object" && "sessionId" in configOrEvent
        ? (configOrEvent as StartInterviewConfig)
        : undefined;

    setError(null);
    setTranscript(null);
    setAiResponse("");
    aiResponseWordsRef.current = [];
    revealedAiWordsRef.current = 0;
    if (aiRevealTimerRef.current) {
      clearInterval(aiRevealTimerRef.current);
      aiRevealTimerRef.current = null;
    }
    setFirstTokenLatencyMs(null);
    setTotalAiLatencyMs(null);
    setAiModelUsed(null);
    setTtsMetrics(null);
    setTtsAudioBytes(0);
    setChunksSent(0);
    setBytesSent(0);
    setIsTranscribing(false);
    setIsAiResponding(false);
    setIsTtsSpeaking(false);
    setTurnCount(1);
    turnCountRef.current = 1;
    setSilenceProgress(0);
    lastTurnDataRef.current = null;

    if (pcmPlayerRef.current) {
      pcmPlayerRef.current.stop();
    }

    try {
      // 1. Connect Single WebSocket
      sessionRef.current = null;
      heldAnswerRef.current = null;
      const ws = await connectWebSocket();

      // If authoritative session config is provided, initialize session on ws-server
      if (config?.sessionId) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: "init_session",
            sessionId: config.sessionId,
            token: config.token,
            role: config.role,
            difficulty: config.difficulty,
            firstQuestion: config.firstQuestion,
            resumed: config.resumed === true,
            voice: config.voice,
            voiceSpeed: config.voiceSpeed,
          }));
        }

        sessionRef.current = config;
        questionNumRef.current = config.questionNum ?? 0;
        reconnectAttemptRef.current = 0;

        // If Question 1 is being spoken, set state to ai_speaking to prevent mic feedback
        if (config.firstQuestion) {
          greetingRef.current = true;
          vadStateRef.current = "ai_speaking";
          setVadState("ai_speaking");
          setIsTtsSpeaking(true);
        }
      }

      // 2. Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (config?.sessionId && !sessionRef.current) {
        // The interview was refused while the browser asked for the microphone
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStreamRef.current = stream;

      // 3. Silero emits 16 kHz mono audio
      const vadSampleRate = 16000;
      sampleRateRef.current = vadSampleRate;

      // 4. Tell the server the recording format
      setMimeTypeUsed("audio/wav");
      const socket = wsRef.current; // may have reconnected while the browser asked for the microphone
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          type: "start_recording",
          mimeType: "audio/wav",
          sampleRate: vadSampleRate,
        }));
      }

      // 5. Start Silero VAD (client-only, so dynamic import)
      const { MicVAD } = await import("@ricky0123/vad-web");
      const START_FRAMES = 3;
      const startThreshold = Math.min(0.9, speechThreshold + 0.1);
      const MIN_RMS = 0.008;
      const MAX_TURN_MS = 90_000;
      const TAIL_KEEP_MS = 300;

      const resetTurn = () => {
        const turn = turnRef.current;
        turn.preRoll = [];
        turn.preRollMs = 0;
        turn.tail = [];
        turn.sentFrames = 0;
        turn.sentBytes = 0;
        turn.speechMs = 0;
        turn.silenceMs = 0;
        turn.turnMs = 0;
        turn.startCount = 0;
        turn.pausedSent = false;
        candidateSpeakingRef.current = false;
      };
      resetTurn();

      // Audio is streamed to the server while the candidate is still talking, so the
      // upload is already done when the turn ends and the server can pre-warm TTS early.
      const sendFrames = (frames: Float32Array[]) => {
        if (!frames.length) return;
        const total = frames.reduce((length, currentFrame) => length + currentFrame.length, 0);
        const audio = new Float32Array(total);
        let offset = 0;
        for (const currentFrame of frames) {
          audio.set(currentFrame, offset);
          offset += currentFrame.length;
        }
        const pcm = float32ToInt16Pcm(audio);
        heldAnswerRef.current?.audio.push(pcm);
        const socket = wsRef.current;
        if (socket?.readyState === WebSocket.OPEN) socket.send(pcm);
        turnRef.current.sentFrames += 1;
        turnRef.current.sentBytes += pcm.byteLength;
      };

      const finishTurn = () => {
        const turn = turnRef.current;
        const enoughSpeech = turn.speechMs >= minSpeechDurationMs;
        const sentFrames = turn.sentFrames;
        const sentBytes = turn.sentBytes;
        resetTurn();
        setSilenceProgress(0);

        const socket = wsRef.current;
        const connected = socket?.readyState === WebSocket.OPEN;
        if (!enoughSpeech) {
          heldAnswerRef.current = null;
          if (connected) socket.send(JSON.stringify({ type: "speech_cancelled" }));
          vadStateRef.current = "listening";
          setVadState("listening");
          return;
        }

        vadStateRef.current = "processing";
        setVadState("processing");
        setIsTranscribing(true);
        optionsRef.current.onSpeechEnded?.();

        setChunksSent((prev) => prev + sentFrames);
        setBytesSent((prev) => prev + sentBytes);
        // Without a connection the answer waits here and is sent after reconnecting
        if (heldAnswerRef.current) heldAnswerRef.current.ended = true;
        if (connected) socket.send(JSON.stringify({ type: "speech_ended", questionNum: questionNumRef.current }));
      };

      const onFrame = (isSpeechProbability: number, frame: Float32Array) => {
        const silenceThresholdMs = optionsRef.current.silenceThresholdMs ?? DEFAULT_SILENCE_MS;
        let sum = 0;
        for (let i = 0; i < frame.length; i++) {
          const value = frame[i] ?? 0;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / frame.length);
        setSpeechEnergy(Math.min(1, rms * 15));

        const state = vadStateRef.current;
        if (state === "processing" || state === "ai_speaking") {
          const turn = turnRef.current;
          if (candidateSpeakingRef.current || turn.tail.length || turn.preRoll.length) {
            resetTurn();
          }
          if (state === "processing" && optionsRef.current.keepListening) {
            const kept = keptFramesRef.current;
            kept.push({ isSpeech: isSpeechProbability, frame: new Float32Array(frame) });
            if (kept.length * (frame.length / vadSampleRate) * 1000 > MAX_KEPT_MS) kept.shift();
          }
          return;
        }

        const turn = turnRef.current;
        const frameMs = (frame.length / vadSampleRate) * 1000;
        const threshold = candidateSpeakingRef.current ? speechThreshold : startThreshold;
        const isSpeech = isSpeechProbability >= threshold && rms >= MIN_RMS;
        const copy = new Float32Array(frame);

        if (!candidateSpeakingRef.current) {
          turn.preRoll.push(copy);
          turn.preRollMs += frameMs;
          while (turn.preRoll.length > 1 && turn.preRollMs - frameMs >= preRollMs) {
            turn.preRoll.shift();
            turn.preRollMs -= frameMs;
          }

          turn.startCount = isSpeech ? turn.startCount + 1 : 0;
          if (turn.startCount >= START_FRAMES) {
            candidateSpeakingRef.current = true;
            const preRoll = turn.preRoll;
            turn.preRoll = [];
            turn.preRollMs = 0;
            turn.tail = [];
            turn.speechMs = turn.startCount * frameMs;
            turn.silenceMs = 0;
            turn.turnMs = preRoll.length * frameMs;
            turn.startCount = 0;

            // Open the server-side turn (resets its buffer and pre-warms TTS), then stream pre-roll
            heldAnswerRef.current = { audio: [], ended: false };
            const socket = wsRef.current;
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: "speech_started" }));
            }
            sendFrames(preRoll);

            vadStateRef.current = "speaking";
            setVadState("speaking");
            setSilenceProgress(0);
            setTranscript(null);
            transcriptRef.current = null;
            setAiResponse("");
            aiResponseRef.current = "";
            optionsRef.current.onSpeechStarted?.();
          }
          return;
        }

        turn.turnMs += frameMs;

        if (isSpeech) {
          // Candidate resumed: release any held-back pause frames, then this frame
          sendFrames(turn.tail.length ? [...turn.tail, copy] : [copy]);
          turn.tail = [];
          turn.speechMs += frameMs;
          turn.silenceMs = 0;
          turn.pausedSent = false;
          if (vadStateRef.current === "silence_detecting") {
            vadStateRef.current = "speaking";
            setVadState("speaking");
          }
          setSilenceProgress(0);
        } else {
          turn.silenceMs += frameMs;
          // Keep a short natural tail; hold the rest back so a final pause is never transcribed
          if (turn.silenceMs <= TAIL_KEEP_MS) {
            sendFrames([copy]);
          } else {
            turn.tail.push(copy);
          }
          if (vadStateRef.current === "speaking") {
            vadStateRef.current = "silence_detecting";
            setVadState("silence_detecting");
          }
          setSilenceProgress(Math.min(1, turn.silenceMs / silenceThresholdMs));

          // Every frame the server will transcribe has been sent by now (the rest of the
          // pause is held back), so it can start transcribing while we wait to be sure
          // the candidate is done. If they carry on, the server drops that attempt.
          if (
            !turn.pausedSent &&
            turn.silenceMs >= speculateAfterMs &&
            turn.silenceMs < silenceThresholdMs &&
            turn.speechMs >= minSpeechDurationMs
          ) {
            turn.pausedSent = true;
            const socket = wsRef.current;
            if (socket && socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: "speech_paused" }));
            }
          }
        }

        if (turn.silenceMs >= silenceThresholdMs || turn.turnMs >= MAX_TURN_MS) {
          finishTurn();
        }
      };
      onFrameRef.current = onFrame;

      const vad = await MicVAD.new({
        model: "v5",
        baseAssetPath: "/vad/",
        onnxWASMBasePath: "/vad/",
        startOnLoad: false,
        processorType: "auto",
        getStream: async () => stream,
        pauseStream: async () => {},
        resumeStream: async () => stream,
        positiveSpeechThreshold: speechThreshold,
        submitUserSpeechOnPause: false,
        onFrameProcessed: (probs, frame) => onFrame(probs.isSpeech, frame),
      });

      vadRef.current = vad;

      if (!config?.firstQuestion) {
        vadStateRef.current = "listening";
        setVadState("listening");
      }
      await vad.start();
    } catch (err: unknown) {
      console.error("[useRealtimeVoice] Failed to start interview:", err);
      cleanupMicrophone();
      const name = (err as { name?: string })?.name;
      const noMicrophone = ["NotAllowedError", "PermissionDeniedError", "NotFoundError", "NotReadableError"].includes(name ?? "");
      setError(noMicrophone ? deviceHelp("microphone", err) : NOT_REACHABLE);
    } finally {
      isStartingInterviewRef.current = false;
    }
  }, [
    connectWebSocket,
    cleanupMicrophone,
    minSpeechDurationMs,
    speculateAfterMs,
    preRollMs,
    speechThreshold,
  ]);

  /** Sends something other than speech as the answer; false while Zara is busy or the microphone isn't ready. */
  const sendWithoutSpeaking = useCallback((message: NonNullable<HeldAnswer["message"]>) => {
    const state = vadStateRef.current;
    if (!sessionRef.current || state === "idle" || state === "processing" || state === "ai_speaking") return false;
    // Anything said so far is dropped, and the microphone is ignored until Zara has replied
    heldAnswerRef.current = { audio: [], ended: true, message };
    vadStateRef.current = "processing";
    setVadState("processing");
    setSilenceProgress(0);
    const socket = wsRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ ...message, questionNum: questionNumRef.current }));
    return true;
  }, []);

  const sendTypedAnswer = useCallback((text: string) => !!text.trim() && sendWithoutSpeaking({ type: "typed_answer", text: text.trim() }), [sendWithoutSpeaking]);
  const skipQuestion = useCallback(() => sendWithoutSpeaking({ type: "skip_question" }), [sendWithoutSpeaking]);

  /**
   * Coding interviews: tells Zara the tests were run, or that the code is finished. False while she
   * or the candidate is talking, so neither is cut off; try again when vadState is "listening".
   */
  const sendCodingEvent = useCallback((event: "tests" | "done") => vadStateRef.current === "listening" && sendWithoutSpeaking({ type: "coding_event", event }), [sendWithoutSpeaking]);

  /** Zara says the question again; false while she or the candidate is talking. */
  const repeatQuestion = useCallback((question: string) => {
    const socket = wsRef.current;
    if (vadStateRef.current !== "listening" || socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify({ type: "repeat_question", question }));
    return true;
  }, []);

  const endInterview = useCallback(() => {
    cleanupMicrophone();
    const ws = wsRef.current;
    if (!ws) return;
    // What was being said still counts as an answer, but Zara must not talk after the end
    ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
    wsRef.current = null;
    wsConnectingPromiseRef.current = null;
    setWsStatus("disconnected");
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "stop_recording" }));
    ws.close();
  }, [cleanupMicrophone]);

  const clearTranscript = useCallback(() => {
    setTranscript(null);
  }, []);

  const clearAll = useCallback(() => {
    setTranscript(null);
    setAiResponse("");
    setFirstTokenLatencyMs(null);
    setTotalAiLatencyMs(null);
    setAiModelUsed(null);
    setTtsMetrics(null);
    setTtsAudioBytes(0);
    setSilenceProgress(0);
    setSpeechEnergy(0);
    if (pcmPlayerRef.current) {
      pcmPlayerRef.current.stop();
    }
  }, []);

  return {
    sendTypedAnswer,
    skipQuestion,
    sendCodingEvent,
    repeatQuestion,
    isInterviewActive,
    vadState,
    speechEnergy,
    silenceProgress,
    turnCount,
    isRecording,
    isTranscribing,
    isAiResponding,
    isTtsSpeaking,
    wsStatus,
    chunksSent,
    bytesSent,
    mimeTypeUsed,
    transcript,
    aiResponse,
    firstTokenLatencyMs,
    totalAiLatencyMs,
    aiModelUsed,
    ttsMetrics,
    ttsAudioBytes,
    error,
    startInterview,
    endInterview,
    clearTranscript,
    clearAll,
    connection,
    retryConnection,
    isMuted,
    toggleMute,
    wsUrl,
  };
}
