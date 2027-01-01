"use client";

/**
 * The coding interview: the problem, the editor and the conversation with Zara, all on one screen.
 * Opened with ?problem=two-sum to start one, or ?session=12 to carry on with one that was left.
 *
 * Talking goes through the same voice connection as every interview. Running the tests and
 * "I'm done" are told to Zara as well, and she always has the code as it is in the editor.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogoTile } from "@/components/brand/Logo";
import { EmptyState } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRealtimeVoice, type TurnData } from "@/hooks/useRealtimeVoice";
import { ApiError, signInHref } from "@/lib/api";
import { LEVELS, useLevel, type Level } from "@/lib/interview/level";
import { CODING_ROLE, levelLabel } from "@/lib/interview/report";
import { CODE, PLAN, getCodingInterview, listCodingProblems, startCodingInterview, toTestRun, type CodingProblem } from "@/lib/practice";
import { runTests, type RunOutcome } from "@/lib/runTests";
import { DEFAULT_VOICE_SETTINGS, getSettings, type VoiceSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { ProblemText } from "../ProblemText";
import { EditorPanel } from "./EditorPanel";
import { unsavedCode, useCodingWork } from "./useCodingWork";
import { ZaraPanel, type Line } from "./ZaraPanel";

/** People stop to think, more so while they type: Zara waits longer here than in other interviews. */
const PAUSE_TALKING_MS = 1300;
const PAUSE_CODING_MS = 2200;

/** Something to tell Zara as soon as she is listening. */
type Note = { event: "tests" | "done" } | { typed: string };
type Panel = "zara" | "problem" | "code";

/** The code without comments and white space, to see whether anything was added to the starter. */
const squeeze = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "").replace(/\s+/g, "");
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function micProblem(err: unknown): string {
  const name = (err as { name?: string })?.name;
  return name === "NotAllowedError" || name === "PermissionDeniedError"
    ? "Your browser is blocking the microphone. Allow it from the address bar, then try again."
    : "We couldn’t use your microphone. Check that it’s connected and not in use by another app, then try again.";
}

export function CodingRoom() {
  const router = useRouter();
  const [problem, setProblem] = useState<CodingProblem | null>(null);
  const [notFound, setNotFound] = useState<{ title: string; body: string } | null>(null);
  const [interview, setInterview] = useState<{ id: number; level: string } | null>(null);
  const [phase, setPhase] = useState<"ready" | "live" | "done">("ready");
  const [complete, setComplete] = useState(false); // every question was asked, rather than ended early
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(PLAN);
  const [talk, setTalk] = useState<Line[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [panel, setPanel] = useState<Panel>("zara");
  const [level, setLevel] = useLevel();
  const [settings, setSettings] = useState<VoiceSettings>(DEFAULT_VOICE_SETTINGS);

  const codeRef = useRef("");
  const testedRef = useRef<string | null>(null); // the code the last result is for
  const endRef = useRef<() => Promise<void>>(async () => {});
  const { open: openWork, save, flush } = useCodingWork();

  /* ───────── what comes back from the voice connection ───────── */

  const onTranscript = useCallback((text: string) => {
    // An answer sent again after the connection dropped comes back twice
    setTalk((t) => (t.at(-1)?.from === "you" && t.at(-1)?.text === text ? t : [...t, { from: "you", text }]));
  }, []);
  const onTtsStart = useCallback(() => setTalk((t) => [...t.filter((l) => l.text), { from: "zara", text: "", live: true }]), []);
  const onAiEnd = useCallback(({ fullText }: { fullText: string }) => {
    setTalk((t) => {
      const before = t.slice(0, -1);
      if (t.at(-1)?.from !== "zara") return t;
      return before.at(-1)?.from === "zara" && before.at(-1)?.text === fullText ? [...before.slice(0, -1), { from: "zara", text: fullText, live: true }] : [...before, { from: "zara", text: fullText, live: true }];
    });
  }, []);
  const onTurnComplete = useCallback((turn: TurnData) => {
    if (turn.step !== undefined) setStep(turn.step);
    if (!turn.isComplete) return;
    setComplete(true);
    void endRef.current();
  }, []);

  const voice = useRealtimeVoice({
    onTranscript,
    onTtsStart,
    onAiEnd,
    onTurnComplete,
    silenceThresholdMs: Math.max(settings.answerPauseMs, step === CODE ? PAUSE_CODING_MS : PAUSE_TALKING_MS),
    speculateAfterMs: 900,
    keepListening: step === CODE,
  });
  const { vadState, startInterview, endInterview, sendCodingEvent, sendTypedAnswer, retryConnection } = voice;

  /* ───────── opening the page ───────── */

  useEffect(() => {
    getSettings()
      .then(({ settings }) => setSettings(settings))
      .catch(() => {}); // the defaults work too
  }, []);

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get("session")) || null;
    const load = async () => {
      const [problems, room] = await Promise.all([listCodingProblems(), id ? getCodingInterview(id) : null]);
      if (!alive) return;
      if (room?.status === "completed") return router.replace(`/dashboard/reports/${room.id}`);
      const found = problems.find((p) => p.slug === (room?.problem ?? params.get("problem")));
      if (!found) return setNotFound({ title: "Pick a problem first", body: "This link doesn’t point to one of our coding problems." });
      codeRef.current = (room && (unsavedCode(room.id) ?? room.code)) || found.starterCode;
      setCode(codeRef.current);
      setProblem(found);
      if (!room) return;
      setInterview({ id: room.id, level: room.level });
      setStep(room.step);
      if (room.resumed) setTalk(room.talk);
    };
    load().catch((err: unknown) => {
      if (!alive) return;
      if (err instanceof ApiError && err.kind === "auth") return router.replace(signInHref(`${window.location.pathname}${window.location.search}`));
      if (err instanceof ApiError && err.kind === "not_found") return setNotFound({ title: "Interview not found", body: "It doesn’t exist, or it belongs to another account." });
      setNotFound({ title: "We couldn’t open this interview", body: err instanceof ApiError ? err.message : "Check your connection, then reload the page." });
    });
    return () => {
      alive = false;
    };
  }, [router]);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  /* ───────── starting, or joining again ───────── */

  const join = async () => {
    const here = `${window.location.pathname}${window.location.search}`;
    const token = localStorage.getItem("token");
    if (!token) return router.push(signInHref(here));
    setStarting(true);
    setError("");
    try {
      try {
        // Asked for first, so no interview starts and Zara says nothing without it
        const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
        microphone.getTracks().forEach((t) => t.stop());
      } catch (err) {
        return setError(micProblem(err));
      }
      const room = interview ? await getCodingInterview(interview.id) : await startCodingInterview({ problem: problem!.slug, level });
      if (room.status === "completed") return router.replace(`/dashboard/reports/${room.id}`);
      openWork(room.id);
      if (codeRef.current !== room.code) save({ code: codeRef.current });
      window.history.replaceState(null, "", `${window.location.pathname}?session=${room.id}`);
      setInterview({ id: room.id, level: room.level });
      setStep(room.step);
      setTalk(room.resumed ? room.talk : []);
      setPhase("live");
      await startInterview({
        sessionId: room.id,
        token,
        role: CODING_ROLE,
        difficulty: room.level,
        firstQuestion: room.opening,
        resumed: room.resumed,
        questionNum: room.turn,
        voice: settings.voice,
        voiceSpeed: settings.voiceSpeed,
      });
    } catch (err) {
      if (err instanceof ApiError && err.kind === "auth") return router.push(signInHref(here));
      setError(err instanceof ApiError ? err.message : "Couldn’t start the interview. Please try again.");
    } finally {
      setStarting(false);
    }
  };

  /* ───────── the code ───────── */

  const written = !!problem && squeeze(code) !== "" && squeeze(code) !== squeeze(problem.starterCode);

  const onCode = useCallback(
    (next: string) => {
      codeRef.current = next;
      setCode(next);
      save({ code: next });
    },
    [save],
  );

  const run = async () => {
    if (!problem) return;
    const tested = codeRef.current;
    setRunning(true);
    const result = await runTests(tested, problem.functionName, problem.tests);
    testedRef.current = tested;
    setOutcome(result);
    setRunning(false);
    save({ code: tested, run: toTestRun(problem, result) });
    if (codeRef.current !== tested) save({ code: codeRef.current });
    void flush();
  };

  const tell = (note: Note) => setNotes((n) => ("event" in note ? [...n.filter((x) => !("event" in x)), note] : [...n, note]));

  const runTestsNow = async () => {
    await run();
    if (step <= CODE && written) tell({ event: "tests" });
  };

  const imDone = async () => {
    if (written && testedRef.current !== codeRef.current) await run();
    tell({ event: "done" });
  };

  // Zara is told one thing at a time, when she is listening and has the newest code
  useEffect(() => {
    const note = notes[0];
    if (!note || phase !== "live" || vadState !== "listening") return;
    let current = true;
    void flush().then(() => {
      if (current && ("typed" in note ? sendTypedAnswer(note.typed) : sendCodingEvent(note.event))) setNotes((n) => n.filter((x) => x !== note));
    });
    return () => {
      current = false;
    };
  }, [notes, phase, vadState, flush, sendCodingEvent, sendTypedAnswer]);

  /* ───────── the end ───────── */

  const answered = talk.some((l) => l.from === "you");
  const end = async () => {
    setLeaving(true);
    endInterview();
    setNotes([]);
    if (written && testedRef.current !== codeRef.current) await run();
    await flush();
    // Without an answer there is nothing to report on
    if (!answered) return router.push("/dashboard/coding");
    setPhase("done");
    setLeaving(false);
  };

  useEffect(() => {
    endRef.current = end;
  });

  /* ───────── the page ───────── */

  const live = phase === "live";
  const stopped = live && !starting && !leaving && vadState === "idle"; // the connection was given up, or the microphone failed
  const shownError = error || (live ? (voice.error ?? "") : "");
  const levelNow = interview ? levelLabel(interview.level) : null;

  return (
    <main data-theme="dark" data-app className="h-dvh bg-[#090909] font-sans text-foreground sm:p-1.5">
      <div className="flex h-full flex-col overflow-hidden border bg-background max-sm:border-0 sm:rounded-2xl">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-4">
          <span className="flex min-w-0 items-center gap-3">
            <LogoTile />
            <span className="truncate text-[13px] font-medium">Coding interview</span>
            {levelNow ? <span className="rounded-md border border-border-strong px-2 py-0.5 text-[12px] leading-[18px] text-secondary-foreground max-sm:hidden">{levelNow}</span> : null}
          </span>
          <span className="flex shrink-0 items-center gap-4">
            {phase !== "ready" ? (
              <span role="timer" aria-label="Time" className="text-[13px] text-secondary-foreground tabular">
                {clock(seconds)}
              </span>
            ) : null}
            {live ? (
              <Button variant="outline" onClick={() => void end()} loading={leaving}>
                End interview
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link href="/dashboard/coding">All problems</Link>
              </Button>
            )}
          </span>
        </header>

        {notFound ? (
          <EmptyState title={notFound.title} body={notFound.body} className="flex-1">
            <Button asChild variant="outline">
              <Link href="/dashboard/coding">See all problems</Link>
            </Button>
          </EmptyState>
        ) : !problem ? (
          <div role="status" aria-label="Opening the interview" className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[280px_minmax(0,1fr)_300px] xl:grid-cols-[330px_minmax(0,1fr)_340px]">
            {[0, 1, 2].map((i) => (
              <span key={i} className={cn("animate-pulse rounded-xl border bg-card motion-reduce:animate-none", i > 0 && "max-lg:hidden")} />
            ))}
          </div>
        ) : (
          <>
            <Tabs value={panel} onValueChange={(v) => setPanel(v as Panel)} className="shrink-0 px-3 pt-3 lg:hidden">
              <TabsList aria-label="Show" className="w-full">
                {(
                  [
                    ["zara", "Zara"],
                    ["problem", "Problem"],
                    ["code", "Code"],
                  ] as const
                ).map(([value, label]) => (
                  <TabsTrigger key={value} value={value} className="flex-1 py-1.5">
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-3 p-3 lg:grid-cols-[280px_minmax(0,1fr)_300px] xl:grid-cols-[330px_minmax(0,1fr)_340px]">
              <section aria-label="Problem" className={cn("min-h-0 overflow-y-auto rounded-xl border bg-card p-5 [scrollbar-width:thin]", panel !== "problem" && "max-lg:hidden")}>
                <ProblemText problem={problem} />
              </section>
              <EditorPanel
                className={cn(panel !== "code" && "max-lg:hidden")}
                problem={problem}
                code={code}
                onChange={onCode}
                locked={!live}
                outcome={outcome}
                running={running}
                onRun={() => void runTestsNow()}
                done={live && step <= CODE ? { onClick: () => void imDone(), busy: notes.some((n) => "event" in n && n.event === "done"), disabled: running || stopped } : undefined}
              />
              <ZaraPanel
                className={cn(panel !== "zara" && "max-lg:hidden")}
                talk={talk}
                starting={starting}
                error={shownError}
                voice={live ? { state: vadState, saying: voice.aiResponse, level: voice.speechEnergy, muted: voice.isMuted, reconnecting: voice.connection !== "ok" } : null}
                onMute={voice.toggleMute}
                onType={(typed) => tell({ typed })}
                intro={phase === "ready" ? <Intro level={level} onLevel={interview ? undefined : setLevel} /> : undefined}
                footer={
                  phase === "ready" ? (
                    <Button size="lg" className="w-full" onClick={() => void join()} loading={starting}>
                      {interview ? "Continue interview" : "Start interview"}
                    </Button>
                  ) : phase === "done" ? (
                    <div className="grid gap-3">
                      <p className="m-0 text-[13px] leading-5 text-secondary-foreground">
                        {complete ? "Your report covers your plan, your code and how clearly you explained it." : "You ended early. You can carry on, or get a report on what you have so far."}
                      </p>
                      <Button asChild size="lg" className="w-full">
                        <Link href={`/dashboard/reports/${interview!.id}`}>See your report</Link>
                      </Button>
                      {complete ? null : (
                        <Button variant="outline" size="lg" className="w-full" onClick={() => void join()} loading={starting}>
                          Carry on
                        </Button>
                      )}
                    </div>
                  ) : stopped ? (
                    <Button variant="outline" className="w-full" onClick={() => void join()}>
                      Try again
                    </Button>
                  ) : voice.connection === "lost" ? (
                    <Button variant="outline" className="w-full" onClick={retryConnection}>
                      Reconnect
                    </Button>
                  ) : undefined
                }
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}

const STEPS = ["Explain how you would solve it", "Write the code, and keep talking", "Answer two questions about it"];

/** What is going to happen, and the level to be interviewed at. */
function Intro({ level, onLevel }: { level: Level; onLevel?: (level: Level) => void }) {
  return (
    <div className="text-[13px] leading-5">
      <p className="m-0 font-medium">Read the problem first. Start when you&rsquo;re ready.</p>
      <ol className="m-0 mt-4 grid list-none gap-2.5 p-0 text-secondary-foreground">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2.5">
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border border-border-strong text-[11px] tabular text-muted-foreground">
              {i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
      <p className="m-0 mt-4 text-muted-foreground">It takes about 25 minutes. You need a microphone and a quiet place.</p>
      {onLevel ? (
        <Tabs value={level} onValueChange={(v) => onLevel(v as Level)} className="mt-6 gap-2">
          <p id="level" className="m-0 text-[12px] font-medium text-secondary-foreground">
            Your level
          </p>
          <TabsList aria-labelledby="level" className="w-full">
            {LEVELS.map((l) => (
              <TabsTrigger key={l.value} value={l.value} className="flex-1 py-1.5">
                {l.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}
    </div>
  );
}
