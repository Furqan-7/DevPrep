"use client";

import { useEffect, useRef } from "react";

const BARS = 40;
const QUIET = 0.08;
/** The wave before anyone has spoken. Fixed, so server and browser agree. */
const REST = Array.from({ length: BARS }, (_, i) => {
  const phrase = Math.abs(Math.sin((i / 44) * Math.PI * 1.5));
  return Number(Math.max(QUIET, Math.min(1, phrase * (0.55 + 0.3 * Math.sin(i * 1.9) + 0.25 * Math.sin(i * 0.77 + 2)))).toFixed(3));
});

/** The last moments of the microphone as a line of bars. `level` is how loud it is now, 0 to 1. */
export function VoiceWave({ level, live }: { level: number; live: boolean }) {
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const now = useRef(0);
  useEffect(() => {
    now.current = level;
  }, [level]);

  useEffect(() => {
    if (!live) return;
    const levels: number[] = Array.from({ length: BARS }, () => QUIET);
    const timer = setInterval(() => {
      levels.shift();
      levels.push(Math.max(QUIET, now.current));
      levels.forEach((v, i) => bars.current[i]?.style.setProperty("transform", `scaleY(${v})`));
    }, 70);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <span aria-hidden className="flex h-7 min-w-0 items-center gap-1 overflow-hidden">
      {REST.map((v, i) => (
        <span
          key={i}
          ref={(el) => {
            bars.current[i] = el;
          }}
          className="h-full w-[2px] shrink-0 rounded-full bg-secondary-foreground"
          style={{ transform: `scaleY(${v})` }}
        />
      ))}
    </span>
  );
}
