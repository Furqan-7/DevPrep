"use client";

/**
 * Top of the interviews page: what happens here in one line, next to a sound wave. "Test your
 * microphone" makes the wave follow the person's own voice; nothing is recorded or sent.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deviceHelp } from "@/lib/browser";

const BARS = 88;
const QUIET = 0.04;
/** The wave at rest: three spoken phrases with a pause between them. Fixed, so server and browser agree. */
const REST = Array.from({ length: BARS }, (_, i) => {
  const phrase = Math.abs(Math.sin((i / BARS) * Math.PI * 3));
  const voice = 0.55 + 0.3 * Math.sin(i * 1.9) + 0.25 * Math.sin(i * 0.77 + 2);
  return Number(Math.max(QUIET, Math.min(1, phrase * voice)).toFixed(3));
});

export function VoiceBanner({ pick }: { pick: "role" | "company" }) {
  const [state, setState] = useState<"idle" | "asking" | "on" | "blocked">("idle");
  const [problem, setProblem] = useState("");
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const cleanup = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

  const draw = (levels: number[]) => levels.forEach((v, i) => bars.current[i]?.style.setProperty("transform", `scaleY(${v})`));

  const stop = useCallback(() => {
    cleanup.current?.();
    cleanup.current = null;
    draw(REST);
    setState("idle");
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cleanup.current?.();
      cleanup.current = null;
    };
  }, []);

  const test = async () => {
    setState("asking");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (!mounted.current) return;
      setProblem(deviceHelp("microphone", err));
      return setState("blocked");
    }
    if (!mounted.current) return stream.getTracks().forEach((t) => t.stop());
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const levels: number[] = Array.from({ length: BARS }, () => QUIET);
    draw(levels);
    // each tick adds the loudness right now on the right and moves the rest along
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, s) => sum + ((s - 128) / 128) ** 2, 0) / samples.length);
      levels.shift();
      levels.push(Math.max(QUIET, Math.min(1, rms * 5)));
      draw(levels);
    }, 50);
    cleanup.current = () => {
      window.clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      void audio.close();
    };
    setState("on");
  };

  return (
    <section className="mb-8 grid items-center gap-8 rounded-xl border bg-card p-6 @lg:p-8 @4xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)] @4xl:gap-12">
      <div>
        <h1 className="m-0 text-balance text-[28px] font-medium leading-[34px] tracking-[-0.04em]">Practise out loud before the real one</h1>
        <p aria-live="polite" className="m-0 mt-2 min-h-10 max-w-[340px] text-balance text-[13px] leading-5 text-muted-foreground">
          {state === "on"
            ? "Say something. If the lines move, you’re ready."
            : state === "blocked"
              ? problem
              : `Pick a ${pick} below. Zara asks, you talk, and every answer gets a score.`}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {state === "on" ? (
            <Button variant="outline" onClick={stop}>
              <Square /> Stop the test
            </Button>
          ) : (
            <Button variant="outline" onClick={test} loading={state === "asking"}>
              {state !== "asking" && <Mic />} Test your microphone
            </Button>
          )}
          <Button asChild variant="ghost">
            <Link href="/dashboard/ai-interview/how-it-works">How it works</Link>
          </Button>
        </div>
      </div>
      <div aria-hidden className="flex h-[120px] items-center justify-between overflow-hidden">
        {REST.map((v, i) => (
          <span
            key={i}
            ref={(el) => {
              bars.current[i] = el;
            }}
            className="h-full w-[2px] shrink-0 rounded-full bg-secondary-foreground @max-lg:[&:nth-child(even)]:hidden"
            style={{ transform: `scaleY(${v})` }}
          />
        ))}
      </div>
    </section>
  );
}
