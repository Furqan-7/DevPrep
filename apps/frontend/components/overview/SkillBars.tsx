"use client";

import { motion } from "motion/react";
import { ease } from "@/components/app/kit";
import type { Rubric } from "@/lib/interview/report";
import { cn } from "@/lib/utils";

const SKILLS: { key: keyof Rubric; label: string; advice: string }[] = [
  { key: "relevance", label: "Answering the question", advice: "Restate the question in a line, then answer it first before adding context." },
  { key: "depth", label: "Technical depth", advice: "Go one level deeper: explain why it works and what the trade-offs are, not just what it is." },
  { key: "clarity", label: "Clarity", advice: "Structure each answer as a short answer, then the explanation, then an example." },
  { key: "evidence", label: "Concrete examples", advice: "Back each claim with a specific project, number or incident from your own work." },
];

export const weakestSkill = (rubric: Rubric) => [...SKILLS].sort((a, b) => rubric[a.key] - rubric[b.key])[0]!;

/** The four answer skills out of 10. The weakest is amber, since it's the one to work on next. */
export function SkillBars({ rubric }: { rubric: Rubric }) {
  const weakest = weakestSkill(rubric).key;
  return (
    <ul className="m-0 grid h-full list-none content-between gap-5 p-0 px-4 pb-5 pt-3">
      {SKILLS.map((s) => (
        <li key={s.key}>
          <div className="flex justify-between gap-3 text-[13px] leading-5">
            <span className="text-secondary-foreground">{s.label}</span>
            <span className="font-medium tabular">{rubric[s.key]}</span>
          </div>
          <div className="mt-2 h-1 rounded-full bg-accent">
            <motion.div
              className={cn("h-full rounded-full", s.key === weakest ? "bg-warning" : "bg-secondary-foreground")}
              initial={{ width: 0 }}
              animate={{ width: `${rubric[s.key] * 10}%` }}
              transition={{ duration: 0.8, ease }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
