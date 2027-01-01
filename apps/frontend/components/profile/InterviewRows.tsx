"use client";

/** Interviews as rows: role, level, score and day. The owner's rows open the report. */

import Link from "next/link";
import { scoreColor } from "@/components/app/kit";
import { roleColor } from "@/components/dashboard/nav";
import { interviewTitle, levelLabel } from "@/lib/interview/report";
import { dayLabel, type ScoredInterview } from "@/lib/profile";
import { cn } from "@/lib/utils";

const row = "grid w-full grid-cols-[minmax(0,1fr)_auto_84px] items-center gap-x-3 rounded-lg px-3 py-3 text-[13px] sm:grid-cols-[minmax(0,1fr)_110px_90px_96px] sm:gap-x-0 sm:px-4";

export function InterviewRows<T extends ScoredInterview>({ rows, today, hrefOf }: { rows: T[]; today: string; hrefOf?: (row: T) => string }) {
  return (
    <ul className="m-0 list-none p-0">
      {rows.map((r, i) => {
        const cells = (
          <>
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: roleColor(r.role) }} />
              <span className="min-w-0">
                <span className="block truncate font-medium text-foreground">{interviewTitle(r)}</span>
                <span className="block text-[12px] text-muted-foreground sm:hidden">{levelLabel(r.level)}</span>
              </span>
            </span>
            <span className="hidden text-[12px] text-muted-foreground sm:block">{levelLabel(r.level)}</span>
            {r.score !== null ? (
              <span className="flex items-center gap-2 tabular text-foreground">
                <span aria-hidden className="size-1.5 rounded-full" style={{ background: scoreColor(r.score) }} />
                <span className="sr-only">Score </span>
                {r.score}
              </span>
            ) : (
              <span className="text-[12px] text-muted-foreground">No score</span>
            )}
            <span className="text-right text-[12px] text-muted-foreground">{dayLabel(r.day, today)}</span>
          </>
        );
        const look = cn(row, i % 2 === 0 && "bg-muted/70");
        return (
          <li key={i}>
            {hrefOf ? (
              <Link href={hrefOf(r)} className={cn(look, "outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring")}>
                {cells}
              </Link>
            ) : (
              <div className={look}>{cells}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
