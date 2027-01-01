import dotenv from "dotenv";
dotenv.config();

import { startMonitoring } from "./monitoring";
startMonitoring("voice");

import http from "http";
import express from "express";
import { WebSocket, WebSocketServer, RawData } from "ws";
import { failingParts } from "./health";
import { checkAccess } from "./services/access.service";
import { Allowance } from "./services/allowance.service";
import { isTranscriptionBusy, transcribeAudio } from "./services/transcription.service";
import { prewarmAuthoritativeSession, streamAuthoritativeInterviewTurn, TurnRefused, type CodingEvent } from "./services/authoritative-interview.service";
import { chooseVoice, type VoiceChoice } from "./services/voices";
import { TextChunker, DeepgramStreamingTtsSession } from "./services/tts.service";

const app = express();
const server = http.createServer(app);

// What one connection may send. The website streams audio in small pieces, 90 seconds at most
// per answer.
const MAX_MESSAGE_BYTES = 1024 * 1024;
const MAX_ANSWER_BYTES = 4 * 1024 * 1024; // two minutes at 16 kHz
const MAX_HELD_MESSAGES = 5000;

const MAX_CONNECTIONS = 1000;
/** Connections from one address that haven't said which interview they are for. */
const MAX_WAITING_PER_ADDRESS = 30;
const INTRODUCE_WITHIN_MS = 10_000;
const PING_EVERY_MS = 20_000;

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });

const PORT = Number(process.env.PORT) || 8080;

app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "ok",
        failing: failingParts(),
        timestamp: new Date().toISOString(),
    });
});

interface ClientSession {
    /** Set once the backend has confirmed that the interview belongs to this person. */
    sessionId?: number;
    token?: string;
    allowance?: Allowance;
    currentQuestion?: string;
    voice: VoiceChoice;
    mimeType: string;
    sampleRate: number;
    audioChunks: Buffer[];
    audioBytes: number;
    isRecording: boolean;
    isTranscribing: boolean;
    isGenerating: boolean;
    isSpeaking: boolean;
    currentTtsSession?: DeepgramStreamingTtsSession | null;
    prewarmedTtsSession?: DeepgramStreamingTtsSession | null;
    persistentTtsSession?: DeepgramStreamingTtsSession | null;
    /** Transcription started during the candidate's pause, for the audio received so far. */
    speculative?: SpeculativeTranscript | null;
    lastPrewarmAt?: number;
}

interface Turn {
    text: string;
    questionNum?: number;
    speakingMs?: number;
    groqLatencyMs?: number;
    skip?: boolean;
    event?: CodingEvent;
}

interface SpeculativeTranscript {
    /** Number of audio chunks it covers; any new chunk means the candidate kept talking. */
    chunks: number;
    result: Promise<{ text: string; latencyMs: number }>;
    startedAt: number;
}

// Close code for a connection replaced by a newer one for the same interview (another tab,
// or this one reconnecting). The browser doesn't reconnect after it, or two tabs would
// keep taking the interview from each other.
const SUPERSEDED = 4001;
// The interview isn't theirs, or they never said which one it is
const REFUSED = 4003;
// The backend couldn't be asked; the browser tries again by itself
const TRY_AGAIN_LATER = 1013;

// Shown to the candidate in the interview room; details go to the server log, without what was said.
const TRANSCRIPTION_FAILED = "Zara couldn't hear that answer. Please say it again.";
const TURN_FAILED = "Zara couldn't reply to that answer. Please say it again.";
const NOT_THEIRS = "This interview couldn't be opened. Please start it again.";
const SIGNED_OUT = "Your sign-in has expired. Please sign in again to carry on.";
const ALLOWANCE_SPENT = "You've reached today's limit for talking with Zara. You can carry on tomorrow.";

const MAX_TYPED_CHARS = 8000;
const MAX_QUESTION_CHARS = 1200;

// Backend prewarms are cheap but not free; one every few seconds per connection is plenty.
const PREWARM_INTERVAL_MS = 3000;

function prewarmBackend(session: ClientSession, force = false) {
    if (!session.sessionId) return;
    const now = Date.now();
    if (!force && session.lastPrewarmAt && now - session.lastPrewarmAt < PREWARM_INTERVAL_MS) return;
    session.lastPrewarmAt = now;
    prewarmAuthoritativeSession(session.sessionId, session.token);
}

/** The buffered turn as one audio file, plus its spoken length for pace stats. */
function buildTurnAudio(session: ClientSession): { audio: Buffer; mimeType: string; speakingMs?: number } {
    let audio: Buffer = Buffer.concat(session.audioChunks);
    let mimeType = session.mimeType;
    let speakingMs: number | undefined;
    // Answer length is only known for raw 16-bit mono PCM
    if (session.mimeType.includes("wav") || session.mimeType.includes("pcm")) {
        speakingMs = Math.round((audio.length / 2 / (session.sampleRate || 16000)) * 1000);
        audio = ensureWavHeader(audio, session.sampleRate || 16000);
        mimeType = "audio/wav";
    }
    return { audio, mimeType, speakingMs };
}

/** How long a recording is, for the allowance; compressed audio is about 4 bytes a millisecond. */
const secondsOf = (audio: Buffer, speakingMs?: number) => (speakingMs ?? audio.length / 4) / 1000;

const sizeOf = (data: RawData) => (Array.isArray(data) ? data.reduce((total, part) => total + part.length, 0) : data instanceof ArrayBuffer ? data.byteLength : data.length);

interface ActiveSessionRegistration {
    ws: WebSocket;
    sessionId: number;
    hasSpokenQuestion1: boolean;
    currentQuestion?: string;
}

// Global registry enforcing ONE active WebSocket connection and ONE Question 1 TTS per interview session
const activeSessionRegistry = new Map<number, ActiveSessionRegistration>();

function ensureWavHeader(buffer: Buffer, sampleRate: number = 16000, channels: number = 1, bitDepth: number = 16): Buffer {
    if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WAVE") {
        return buffer;
    }
    const header = Buffer.alloc(44);
    const byteRate = sampleRate * channels * (bitDepth / 8);
    const blockAlign = channels * (bitDepth / 8);
    const dataLength = buffer.length;
    const fileLength = dataLength + 36;

    header.write("RIFF", 0);
    header.writeUInt32LE(fileLength, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // Linear PCM
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitDepth, 34);
    header.write("data", 36);
    header.writeUInt32LE(dataLength, 40);

    return Buffer.concat([header, buffer]) as any;
}

wss.on("connection", (client, req: http.IncomingMessage) => {
    console.log("[ws-server] New client connected");

    const session: ClientSession = {
        voice: chooseVoice(undefined, undefined),
        mimeType: "audio/webm;codecs=opus",
        sampleRate: 16000,
        audioChunks: [],
        audioBytes: 0,
        isRecording: false,
        isTranscribing: false,
        isGenerating: false,
        isSpeaking: false,
        currentTtsSession: null,
        prewarmedTtsSession: null,
        persistentTtsSession: null,
    };

    const isHere = () => client.readyState === WebSocket.OPEN;

    const send = (message: object) => {
        if (isHere()) client.send(JSON.stringify(message));
    };

    const clearAudio = () => {
        session.audioChunks = [];
        session.audioBytes = 0;
        session.speculative = null;
    };

    /* ───────── Zara's voice ───────── */

    const openVoice = (): DeepgramStreamingTtsSession | null => {
        try {
            const voice = new DeepgramStreamingTtsSession({
                ...session.voice,
                sampleRate: 24000,
                onAudioChunk: (audioChunk) => {
                    if (isHere()) client.send(audioChunk, { binary: true });
                },
            });
            voice.start();
            return voice;
        } catch (err) {
            console.warn("[ws-server] The voice couldn't be opened:", err);
            return null;
        }
    };

    // Opens Deepgram ahead of the reply, or replaces a prewarmed socket that has since closed
    // (long answers can outlive it), so the handshake is never on the critical path.
    const ensureTtsPrewarm = () => {
        if (!session.prewarmedTtsSession?.isAlive()) session.prewarmedTtsSession = openVoice();
    };

    const stopSpeaking = () => {
        session.currentTtsSession?.abort();
        session.currentTtsSession = null;
    };

    const startOfSpeech = () => ({
        type: "tts_start",
        format: "linear16",
        sampleRate: 24000,
        channels: 1,
        model: session.voice.model,
    });

    /** Waits until everything was said. When the voice fails the candidate reads it instead, so nobody is left waiting. */
    const endOfSpeech = async (voice: DeepgramStreamingTtsSession | null) => {
        const result = await voice?.finish().catch((err) => {
            console.error("[ws-server] The voice failed:", err?.message || err);
            return null;
        });
        return {
            type: "tts_end",
            timeToFirstAudioMs: result?.timeToFirstAudioMs,
            totalTtsLatencyMs: result?.totalDurationMs,
            totalBytes: result?.totalBytes ?? 0,
            audioDurationSec: result?.audioDurationSec ?? 0,
            sampleRate: result?.sampleRate ?? 24000,
            model: session.voice.model,
            silent: !result?.totalBytes,
        };
    };

    /** Says something outside a turn: the opening question, or a question again. */
    const speak = async (text: string) => {
        session.isSpeaking = true;
        send(startOfSpeech());
        send({ type: "ai_text_chunk", text });

        const voice = openVoice();
        session.currentTtsSession = voice;
        session.allowance?.said(text);
        voice?.sendTextChunk(text);
        const end = await endOfSpeech(voice);
        if (session.currentTtsSession === voice) session.currentTtsSession = null;

        send({ type: "ai_text_end", model: session.voice.model });
        send(end);
        session.isSpeaking = false;
    };

    /** True, with a message, once today's allowance is used up. */
    const isSpent = () => {
        if (!session.allowance?.spent) return false;
        send({ type: "error", message: ALLOWANCE_SPENT });
        return true;
    };

    /* ───────── a turn ───────── */

    /** Sends one answer (spoken, typed or skipped) to the interview engine and speaks Zara's reply. */
    const runTurn = async ({ text, questionNum, speakingMs, groqLatencyMs, skip, event }: Turn) => {
        const { sessionId, token, allowance } = session;
        if (!sessionId) return;

        session.isGenerating = true;
        session.isSpeaking = true;

        try {
            // Someone who left still gets their last answer saved, but nobody would hear the reply
            const voice = !isHere() ? null : session.prewarmedTtsSession?.isAlive() ? session.prewarmedTtsSession : openVoice();
            session.prewarmedTtsSession = null;
            session.currentTtsSession = voice;
            session.persistentTtsSession = voice;

            const startTime = Date.now();
            let speaking = false;

            // Text chunker sends natural spoken sentences to Deepgram and browser in realtime
            const chunker = new TextChunker((sentenceChunk) => {
                if (!speaking) {
                    // Zara is only speaking once there is something to say; in a coding
                    // interview she may stay quiet
                    console.log(`[TextChunker] 1st sentence ready in ${Date.now() - startTime}ms`);
                    send(startOfSpeech());
                    speaking = true;
                }
                send({ type: "ai_text_chunk", text: sentenceChunk });
                if (!voice || !isHere()) return;
                allowance?.said(sentenceChunk);
                voice.sendTextChunk(sentenceChunk);
            }, { minWords: 2, maxChars: 100 });

            // Flush the final sentence to Deepgram the moment the spoken block ends,
            // instead of waiting for the metrics block + DB persistence to finish.
            let speechEnd: ReturnType<typeof endOfSpeech> | null = null;
            const endSpokenText = () => {
                if (speechEnd) return;
                chunker.flush();
                if (!speaking) return;
                send({ type: "ai_text_end", model: "authoritative-gemini" });
                speechEnd = endOfSpeech(voice);
            };

            // Connect strictly to Authoritative Backend Engine
            console.log(`[ws-server] Routing to Authoritative Backend Engine for session #${sessionId}`);
            const turnResult = await streamAuthoritativeInterviewTurn({
                sessionId,
                candidateAnswer: text,
                currentQuestion: session.currentQuestion,
                speakingMs,
                questionNum: Number.isInteger(questionNum) ? questionNum : undefined,
                skip,
                event,
                token,
                onChunk: (spokenToken) => {
                    chunker.feed(spokenToken);
                },
                onSpokenEnd: endSpokenText,
            });

            endSpokenText();

            const turnComplete = {
                type: "turn_complete",
                nextQuestion: turnResult.nextQuestion,
                questionNum: turnResult.questionNum,
                totalQuestions: turnResult.totalQuestions,
                score: turnResult.score,
                isComplete: turnResult.isComplete,
                step: turnResult.step,
            };

            if (!speechEnd) {
                // Nothing to say: the candidate carries on, and the open connection waits for the next reply
                session.prewarmedTtsSession = voice;
                send({ ...turnComplete, quiet: true });
                return;
            }
            const end = await (speechEnd as ReturnType<typeof endOfSpeech>);
            session.currentTtsSession = null;

            // Update authoritative question for the next turn
            if (turnResult.nextQuestion) {
                session.currentQuestion = turnResult.nextQuestion;
                const reg = activeSessionRegistry.get(sessionId);
                if (reg) reg.currentQuestion = turnResult.nextQuestion;
            }

            send({ ...end, groqLatencyMs });
            // Send turn_complete with authoritative next question and score
            send(turnComplete);
        } catch (err: any) {
            console.error("[ws-server] Turn execution error:", err);
            send({ type: "error", message: err instanceof TurnRefused ? err.message : TURN_FAILED });
        } finally {
            session.isGenerating = false;
            session.isSpeaking = false;
            session.currentTtsSession = null;
        }
    };

    /* ───────── letting people in ───────── */

    // Nothing is heard, said or answered until the backend has confirmed that the interview
    // belongs to whoever is connecting. What they send in the meantime waits in `held`.
    let checking = false;
    let held: { data: RawData; isBinary: boolean }[] = [];
    let heldBytes = 0;

    const address = addressOf(req);
    let isWaiting = true;
    waitingFrom(address, 1);
    const stopWaiting = () => {
        if (isWaiting) waitingFrom(address, -1);
        isWaiting = false;
    };

    let closing = setTimeout(() => client.close(REFUSED, "No interview was named"), INTRODUCE_WITHIN_MS);

    /** Says why, and closes a little later unless the browser does it first. */
    const refuse = (message: string) => {
        send({ type: "error", refused: true, message });
        clearTimeout(closing);
        closing = setTimeout(() => client.close(REFUSED, "Not your interview"), INTRODUCE_WITHIN_MS);
    };

    const leave = () => {
        if (session.sessionId && activeSessionRegistry.get(session.sessionId)?.ws === client) activeSessionRegistry.delete(session.sessionId);
    };

    const letIn = async (message: any) => {
        const sessionId = parseInt(String(message.sessionId), 10);
        const token: unknown = message.token;
        if (session.sessionId && session.sessionId === sessionId && session.token === token) return join(message);

        leave(); // the connection changes to another interview
        session.sessionId = undefined;
        if (!(sessionId > 0) || typeof token !== "string" || !token) return refuse(NOT_THEIRS);

        clearTimeout(closing);
        checking = true;
        const access = await checkAccess(sessionId, token, isHere);
        checking = false;
        const sentMeanwhile = held;
        held = [];
        heldBytes = 0;
        if (!isHere()) return;
        if (access !== "yes") console.warn(`[ws-server] Session #${sessionId} not opened: ${access}`);
        if (access === "unknown") return client.close(TRY_AGAIN_LATER, "The interview server can't be reached");
        if (access !== "yes") return refuse(access === "signed-out" ? SIGNED_OUT : NOT_THEIRS);

        stopWaiting();
        session.sessionId = sessionId;
        session.token = token;
        session.allowance = new Allowance(token);
        session.lastPrewarmAt = Date.now(); // asking loaded the interview there
        join(message);
        for (const { data, isBinary } of sentMeanwhile) receive(data, isBinary);
    };

    /** This connection takes the interview over, and Zara greets the candidate. */
    const join = (message: any) => {
        const sessionId = session.sessionId!;

        // Check for existing connection for this session and close stale client connection
        const existing = activeSessionRegistry.get(sessionId);
        if (existing && existing.ws !== client) {
            console.log(`[ws-server] Superseding previous connection for session #${sessionId}`);
            try {
                existing.ws.close(SUPERSEDED, "Superseded by new session connection");
            } catch {}
        }

        const firstQuestion = typeof message.firstQuestion === "string" ? message.firstQuestion.trim().slice(0, MAX_QUESTION_CHARS) : "";
        session.currentQuestion = firstQuestion || undefined;
        session.voice = chooseVoice(message.voice, message.voiceSpeed);

        // Only this connection's own repeat is skipped: a new one replaces a tab that
        // may be gone, and the candidate needs to hear the question
        const alreadySpokeQ1 = existing?.ws === client && existing.hasSpokenQuestion1;
        activeSessionRegistry.set(sessionId, {
            ws: client,
            sessionId,
            hasSpokenQuestion1: alreadySpokeQ1 || !!firstQuestion,
            currentQuestion: session.currentQuestion,
        });
        console.log(`[ws-server] Initialized authoritative session #${sessionId}`);

        // Speak Question 1 through production Deepgram TTS pipeline ONCE per connection.
        // A reconnect in the middle of an answer sends no firstQuestion and stays silent.
        if (!firstQuestion || alreadySpokeQ1 || isSpent()) return;
        void speak(
            message.resumed === true
                ? `Welcome back. Let's pick up where we left off. ${firstQuestion}`
                : `Hi, I'm Zara, your AI interviewer at DevPrep. ${firstQuestion}`,
        );
    };

    /** Every message comes through here; only people who were let in get further. */
    const receive = (data: RawData, isBinary: boolean) => {
        if (session.sessionId) return void handleMessage(data, isBinary);
        if (checking) {
            heldBytes += sizeOf(data);
            if (heldBytes > MAX_ANSWER_BYTES || held.length >= MAX_HELD_MESSAGES) return client.close(1009, "Too much at once");
            held.push({ data, isBinary });
            return;
        }
        if (isBinary) return;
        try {
            const message = JSON.parse(data.toString());
            if (message?.type === "init_session") letIn(message).catch((err) => console.error("[ws-server] Opening the interview failed:", err));
        } catch {
            /* not for us */
        }
    };
    client.on("message", receive);

    /* ───────── messages ───────── */

    const handleMessage = async (data: RawData, isBinary: boolean) => {
        if (isBinary) {
            const chunk = Buffer.isBuffer(data)
                ? data
                : Array.isArray(data)
                ? Buffer.concat(data)
                : Buffer.from(data as ArrayBuffer);

            // Accumulate binary audio chunks while not transcribing
            if (!session.isTranscribing && session.audioBytes + chunk.length <= MAX_ANSWER_BYTES) {
                session.audioChunks.push(chunk);
                session.audioBytes += chunk.length;
            }
            return;
        }

        try {
            const parsedMessage = JSON.parse(data.toString());
            console.log("[ws-server] Received JSON message:", parsedMessage.type);

            if (parsedMessage.type === "init_session") {
                await letIn(parsedMessage);
                return;
            }

            if (parsedMessage.type === "start_recording" || parsedMessage.mimeType) {
                const { mimeType, sampleRate } = parsedMessage;
                if (typeof mimeType === "string") session.mimeType = mimeType.slice(0, 100);
                if (sampleRate >= 8000 && sampleRate <= 48_000) session.sampleRate = Number(sampleRate);
                clearAudio();
                session.isRecording = true;
                session.isTranscribing = false;
                session.isGenerating = false;
                session.isSpeaking = false;
                return;
            }

            if (parsedMessage.type === "speech_started") {
                console.log(`[VAD] speech_started. Resetting audio buffer.`);
                clearAudio();
                session.isRecording = true;
                session.isTranscribing = false;
                session.isGenerating = false;
                session.isSpeaking = false;

                // Abort any currently speaking TTS immediately
                if (session.currentTtsSession) {
                    stopSpeaking();
                    session.persistentTtsSession = null;
                }

                // Reuse the completed OPEN session; only abort an unusable prewarm.
                if (session.persistentTtsSession && session.persistentTtsSession.isAlive()) {
                    session.persistentTtsSession.prepareForNextTurn();
                    session.prewarmedTtsSession = session.persistentTtsSession;
                } else if (session.prewarmedTtsSession) {
                    session.prewarmedTtsSession.abort();
                    session.prewarmedTtsSession = null;
                    session.persistentTtsSession = null;
                }

                // Pre-warm a single Deepgram WebSocket during the candidate's turn
                ensureTtsPrewarm();

                send({ type: "speech_started" });
                return;
            }

            // Without speaking: a typed answer, skipping the question, or hearing it again
            if (parsedMessage.type === "typed_answer" || parsedMessage.type === "skip_question") {
                if (session.isGenerating) return;
                const skip = parsedMessage.type === "skip_question";
                const text = skip ? "" : String(parsedMessage.text ?? "").trim().slice(0, MAX_TYPED_CHARS);
                if ((!skip && !text) || isSpent()) return;
                stopSpeaking();
                clearAudio();
                send({ type: "processing_started" });
                if (!skip) send({ type: "transcript", text });
                await runTurn({ text, questionNum: parsedMessage.questionNum, skip });
                return;
            }

            // Coding interviews: the tests were run, or "I'm done" was pressed
            if (parsedMessage.type === "coding_event") {
                const event = parsedMessage.event;
                if (session.isGenerating || (event !== "tests" && event !== "done") || isSpent()) return;
                stopSpeaking();
                clearAudio();
                send({ type: "processing_started" });
                await runTurn({ text: "", questionNum: parsedMessage.questionNum, event });
                return;
            }

            if (parsedMessage.type === "repeat_question") {
                const question = String(parsedMessage.question ?? "").trim().slice(0, MAX_QUESTION_CHARS);
                if (!question || session.isGenerating || session.isSpeaking || isSpent()) return;
                clearAudio();
                await speak(question);
                return;
            }

            if (parsedMessage.type === "speech_cancelled") {
                // Client VAD decided the utterance was too short; drop buffered audio but keep the TTS prewarm.
                clearAudio();
                session.isRecording = false;
                return;
            }

            if (parsedMessage.type === "speech_paused") {
                // The candidate has paused long enough that they may be done. Start
                // transcribing what we have now; if they finish here, the transcript is
                // (nearly) ready when speech_ended arrives instead of starting then.
                if (session.isTranscribing || session.audioChunks.length === 0) return;
                if (session.speculative && session.speculative.chunks === session.audioChunks.length) return;

                // It only saves time, so it is the first thing to go when there is little left
                if (!isTranscriptionBusy() && !session.allowance?.low) {
                    const { audio, mimeType, speakingMs } = buildTurnAudio(session);
                    session.allowance?.heard(secondsOf(audio, speakingMs));
                    const result = transcribeAudio(audio, mimeType, { early: true });
                    result.catch(() => {}); // awaited later, or dropped if they keep talking
                    session.speculative = { chunks: session.audioChunks.length, result, startedAt: Date.now() };
                }

                // Get the rest of the pipeline ready while transcription runs
                prewarmBackend(session);
                ensureTtsPrewarm();
                return;
            }

            if (parsedMessage.type === "speech_ended" || parsedMessage.type === "stop_recording") {
                console.log(`[ws-server] ${parsedMessage.type} received with ${session.audioChunks.length} audio chunks.`);
                session.isRecording = false;
                if (isSpent()) return clearAudio();
                session.isTranscribing = true;

                stopSpeaking();

                send({ type: "processing_started" });

                if (session.audioChunks.length === 0) {
                    console.warn("[ws-server] No audio chunks accumulated before speech_ended.");
                    session.isTranscribing = false;
                    send({ type: "empty_speech" });
                    return;
                }

                const { audio, mimeType, speakingMs } = buildTurnAudio(session);

                // Reuse the transcription started during the pause when no audio arrived
                // since; otherwise (or if it failed) transcribe the full turn now.
                const speculative = session.speculative;
                session.speculative = null;
                const reusable = speculative && speculative.chunks === session.audioChunks.length ? speculative : null;

                let transcriptText = "";
                let groqLatencyMs = 0;
                try {
                    const waitStart = Date.now();
                    let transcription: { text: string; latencyMs: number } | null = null;
                    if (reusable) {
                        transcription = await reusable.result.catch((err) => {
                            console.warn("[Groq Whisper] Speculative transcription failed, retrying:", err?.message || err);
                            return null;
                        });
                    }
                    const usedSpeculative = !!transcription;
                    if (!transcription) {
                        session.allowance?.heard(secondsOf(audio, speakingMs));
                        transcription = await transcribeAudio(audio, mimeType);
                    }
                    const { text, latencyMs } = transcription;
                    // Time the candidate actually waited for the transcript
                    groqLatencyMs = Date.now() - waitStart;
                    transcriptText = text ? text.trim() : "";
                    console.log(
                        usedSpeculative
                            ? `[Groq Whisper] Speculative transcript ready (${latencyMs}ms total, waited ${groqLatencyMs}ms), ${transcriptText.length} characters`
                            : `[Groq Whisper] Transcribed in ${latencyMs}ms, ${transcriptText.length} characters`,
                    );
                } catch (err: any) {
                    console.error("[Groq Whisper] Transcription failed:", err);
                    send({ type: "error", message: TRANSCRIPTION_FAILED });
                    return;
                } finally {
                    clearAudio();
                    session.isTranscribing = false;
                }

                // Guard against empty / silent turns
                if (!transcriptText) {
                    console.log("[ws-server] Empty transcript detected. Returning safely to listening.");
                    send({ type: "empty_speech" });
                    return;
                }

                // Emit live transcript to candidate UI
                send({ type: "transcript", text: transcriptText });

                await runTurn({ text: transcriptText, questionNum: parsedMessage.questionNum, speakingMs, groqLatencyMs });
            }
        } catch (err) {
            console.error("[ws-server] Unhandled message error:", err);
        }
    };

    client.on("close", () => {
        console.log("[ws-server] Client disconnected");
        clearTimeout(closing);
        stopWaiting();
        held = [];
        session.speculative = null;
        session.isRecording = false;
        session.isTranscribing = false;
        session.isGenerating = false;
        session.isSpeaking = false;
        for (const voice of [session.currentTtsSession, session.prewarmedTtsSession, session.persistentTtsSession]) voice?.abort();
        session.currentTtsSession = null;
        session.prewarmedTtsSession = null;
        session.persistentTtsSession = null;
        leave();
    });

    client.on("error", (err) => {
        console.error("[ws-server] Client error:", err);
    });
    client.on("pong", () => unanswered.delete(client));
});

/* ───────── connections ───────── */

// Connections that were asked whether they are still there and haven't answered. A phone that
// lost its network would otherwise keep its interview, and its open voice connection, for a long time.
const unanswered = new WeakSet<WebSocket>();
setInterval(() => {
    for (const client of wss.clients) {
        if (unanswered.has(client)) {
            client.terminate();
            continue;
        }
        unanswered.add(client);
        client.ping();
    }
}, PING_EVERY_MS).unref();

/** Where a connection comes from; null when only the address of a proxy is known. */
function addressOf(req: http.IncomingMessage): string | null {
    // Railway puts the visitor's address here, and overwrites whatever they send themselves
    const address = process.env.RAILWAY_ENVIRONMENT_ID ? req.headers["x-real-ip"] : null;
    return typeof address === "string" ? address : null;
}

const waiting = new Map<string, number>();
function waitingFrom(address: string | null, change: 1 | -1) {
    if (!address) return;
    const count = (waiting.get(address) ?? 0) + change;
    if (count > 0) waiting.set(address, count);
    else waiting.delete(address);
}

server.on("upgrade", (req, socket, head) => {
    socket.on("error", () => {}); // gone before it was let in
    const address = addressOf(req);
    if (wss.clients.size >= MAX_CONNECTIONS || (address && (waiting.get(address) ?? 0) >= MAX_WAITING_PER_ADDRESS)) {
        console.warn("[ws-server] Too many connections; turned one away");
        socket.end("HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n");
        return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`[ws-server] Running on port ${PORT}`);
});
