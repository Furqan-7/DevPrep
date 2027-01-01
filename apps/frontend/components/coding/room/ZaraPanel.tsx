"use client";

/** Right side of the coding interview: Zara, the whole conversation, and the microphone. */

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Keyboard, Mic, MicOff } from "lucide-react";
import { ReportProblem } from "@/components/app/ReportProblem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { VadState } from "@/hooks/useRealtimeVoice";
import { cn } from "@/lib/utils";
import { VoiceWave } from "./VoiceWave";

export interface Line {
  from: "zara" | "you";
  text: string;
  /** Said since the page was opened: shown word by word while Zara says it. */
  live?: boolean;
}

export interface VoiceState {
  state: VadState;
  /** What Zara has said so far in the sentence she is saying. */
  saying: string;
  level: number;
  muted: boolean;
  reconnecting: boolean;
}

function status(voice: VoiceState | null, starting: boolean): { text: string; on: boolean } {
  if (starting && (!voice || voice.state === "idle")) return { text: "Joining", on: false };
  if (!voice || voice.state === "idle") return { text: "Your interviewer", on: false };
  if (voice.reconnecting) return { text: "Reconnecting", on: false };
  if (voice.state === "ai_speaking") return { text: "Speaking", on: true };
  if (voice.state === "processing") return { text: "Thinking", on: true };
  return voice.muted ? { text: "You’re muted", on: false } : { text: "Listening", on: true };
}

export function ZaraPanel({
  talk,
  voice,
  starting,
  error,
  intro,
  footer,
  onMute,
  onType,
  className,
}: {
  talk: Line[];
  /** Null before the interview starts and after it ends. */
  voice: VoiceState | null;
  starting: boolean;
  error: string;
  /** Shown in place of the conversation before the first word. */
  intro?: ReactNode;
  /** Shown in place of the microphone. */
  footer?: ReactNode;
  onMute: () => void;
  onType: (text: string) => void;
  className?: string;
}) {
  const [typing, setTyping] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const speaking = voice?.state === "ai_speaking";
  const now = status(voice, starting);
  const lines = talk
    .map((l, i) => ({ ...l, text: l.live && speaking && i === talk.length - 1 ? voice.saying : l.text }))
    .filter((l) => l.text);
  const lastText = lines.at(-1)?.text;

  // Keeps the newest line in view, also when what is below the conversation gets taller
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const toEnd = () => {
      if (atBottom.current) el.scrollTop = el.scrollHeight;
    };
    toEnd();
    const observer = new ResizeObserver(toEnd);
    observer.observe(el);
    return () => observer.disconnect();
  }, [lines.length, lastText]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onType(draft.trim());
    setDraft("");
  };

  return (
    <section aria-label="Conversation with Zara" className={cn("flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <header className="flex h-[60px] shrink-0 items-center gap-3 border-b px-4">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full border border-border-strong bg-accent text-[14px] font-medium">
          Z
        </span>
        <div>
          <h2 className="m-0 text-[13px] font-medium leading-5">Zara</h2>
          <p className="m-0 flex items-center gap-1.5 text-[12px] leading-4 text-muted-foreground" aria-live="polite">
            {voice && voice.state !== "idle" ? <span className={cn("size-1.5 rounded-full", now.on ? "bg-success" : "bg-warning")} /> : null}
            {now.text}
          </p>
        </div>
        <button type="button" onClick={() => setReporting(true)} className="ml-auto cursor-pointer rounded-md text-[12px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          Report a problem
        </button>
        <ReportProblem open={reporting} onOpenChange={setReporting} />
      </header>

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]"
      >
        {intro && !lines.length ? (
          <div className="p-4">{intro}</div>
        ) : (
          <ol className="m-0 mt-auto grid list-none gap-3.5 px-4 py-4 text-[13px] leading-5">
            {lines.map((l, i) => (
              <li
                key={i}
                className={l.from === "you" ? "ml-8 w-fit justify-self-end whitespace-pre-wrap break-words rounded-lg bg-accent px-3 py-2 text-foreground" : cn("pr-8", i === lines.length - 1 ? "text-foreground" : "text-secondary-foreground")}
              >
                <span className="sr-only">{l.from === "you" ? "You: " : "Zara: "}</span>
                {l.text}
              </li>
            ))}
          </ol>
        )}
      </div>

      {error ? (
        <p role="alert" className="m-0 shrink-0 border-t px-4 py-3 text-[12px] leading-[1.5] text-destructive">
          {error}
        </p>
      ) : null}

      <div className="shrink-0 border-t px-4 py-3">
        {footer ?? (
          <>
            {typing ? (
              <form onSubmit={send} className="mb-3 flex gap-2">
                <Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} placeholder="Type to Zara" aria-label="Type to Zara" />
                <Button type="submit" variant="outline" disabled={!draft.trim()}>
                  Send
                </Button>
              </form>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <VoiceWave level={voice?.muted ? 0 : (voice?.level ?? 0)} live={!!voice && voice.state !== "idle"} />
              <span className="flex shrink-0 gap-2">
                <Button variant="outline" size="icon" onClick={() => setTyping((t) => !t)} aria-pressed={typing} aria-label="Type instead of talking" title="Type instead">
                  <Keyboard />
                </Button>
                <Button variant="outline" size="icon" onClick={onMute} aria-pressed={voice?.muted ?? false} aria-label={voice?.muted ? "Unmute your microphone" : "Mute your microphone"} title={voice?.muted ? "Unmute" : "Mute"}>
                  {voice?.muted ? <MicOff className="text-destructive" /> : <Mic />}
                </Button>
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
