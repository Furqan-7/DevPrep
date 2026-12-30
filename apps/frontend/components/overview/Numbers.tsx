"use client";

import { AnimatedNumber } from "@/components/app/AnimatedNumber";
import type { Insights } from "@/lib/insights";

const WEEK_MS = 7 * 86_400_000;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The four headline numbers. */
export function Numbers({ insights: { stats, trend } }: { insights: Insights }) {
  const weekAgo = Date.now() - WEEK_MS;
  const thisWeek = trend.filter((t) => new Date(t.date).getTime() >= weekAgo).length;
  const last = trend.at(-1)?.score;
  const before = trend.at(-2)?.score;
  const left = stats.codingTotal - stats.codingSolved;

  const items = [
    { label: "Interviews", value: stats.interviews, unit: "", note: thisWeek ? `${thisWeek} this week` : "None this week" },
    {
      label: "Average score",
      value: stats.averageScore,
      unit: "/100",
      note: last === undefined || before === undefined ? "From your first report" : last === before ? `Latest ${last}, no change` : `Latest ${last}, ${last > before ? "up" : "down"} ${Math.abs(last - before)}`,
    },
    { label: "Coding solved", value: stats.codingSolved, unit: `/${stats.codingTotal}`, note: left ? `${left} left to try` : "All of them" },
    { label: "Current streak", value: stats.currentStreak, unit: stats.currentStreak === 1 ? " day" : " days", note: `Longest ${days(stats.longestStreak)}` },
  ];

  return (
    <dl className="m-0 grid grid-cols-2 gap-3 @xl:grid-cols-4">
      {items.map((n) => (
        <div key={n.label} className="min-w-0 rounded-xl border bg-card p-4">
          <dt className="text-[13px] leading-5 text-muted-foreground">{n.label}</dt>
          <dd className="m-0 mt-2.5 text-[28px] font-medium leading-none tracking-[-0.04em]">
            {n.value === null ? "–" : <AnimatedNumber value={n.value} className="tabular" />}
            {n.value !== null && <span className="text-[13px] tracking-normal text-subtle-foreground">{n.unit}</span>}
          </dd>
          <dd className="m-0 mt-3 text-[12px] leading-4 text-muted-foreground">{n.note}</dd>
        </div>
      ))}
    </dl>
  );
}
