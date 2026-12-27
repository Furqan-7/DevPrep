"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileChartColumn, Flame, Mic, TrendingUp } from "lucide-react";
import { Sunrise } from "./Sunrise";

/** An example of what practising leaves behind (sample data, not the visitor's). */
const EVENTS = [
  { icon: Mic, title: "Zara asked a follow-up", meta: "Backend Engineer · Question 4", body: "“What happens to your orders when the queue goes down?”" },
  { icon: FileChartColumn, title: "Your report is ready", meta: "Backend Engineer · 82 out of 100", body: "Clear structure. Say more about the trade-offs." },
  { icon: Flame, title: "Five days in a row", meta: "Coding · today", body: "One more problem solved, with every test passing." },
  { icon: TrendingUp, title: "Nine points up", meta: "Since your first interview", body: "Communication improved the most." },
];

/** The right half: a feed over a dithered sunrise. Decoration only, so it's hidden from screen readers. */
export function AuthShowcase() {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setCount((c) => (c >= EVENTS.length ? 2 : c + 1)), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  // With reduced motion the first two stay put (same as the server render, so nothing jumps).
  const visible = EVENTS.slice(0, count).reverse();

  return (
    <aside aria-hidden className="relative hidden overflow-hidden border-l border-[#191919] bg-[#0f0f0f] lg:block">
      <Sunrise className="absolute inset-x-0 bottom-0 h-[42%] w-full" />
      <div className="relative mx-auto flex h-full max-w-[440px] flex-col px-6 pt-[clamp(72px,11vh,128px)]">
        <p className="m-0 font-mono text-[11px] text-[#666]">After a week of practice</p>
        <p className="m-0 mt-4 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
          <span className="block text-white">Good morning.</span>
          <span className="block text-[#a9a9a9]">One more round today?</span>
        </p>
        <div className="mt-[44px] flex flex-col gap-2.5">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((e) => (
              <motion.div
                key={e.title}
                layout
                initial={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="rounded-[10px] border border-[#232323] bg-[#141414]/95 p-4 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full border border-[#333] text-[#e8e8e8]">
                    <e.icon className="size-[13px]" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[13px] font-medium tracking-[-0.01em] text-white">{e.title}</p>
                    <p className="m-0 mt-0.5 font-mono text-[10.5px] text-[#666]">{e.meta}</p>
                    <p className="m-0 mt-2 text-[13px] leading-[20px] text-[#a8a8a8]">{e.body}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </aside>
  );
}
