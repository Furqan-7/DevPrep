"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, scoreColor } from "@/components/app/kit";
import { SessionActions } from "@/components/report/SessionActions";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { canResume, formatDate, levelLabel, interviewTitle, resumeHref, type SessionSummary } from "@/lib/interview/report";
import { cn } from "@/lib/utils";

type Filter = "all" | "scored" | "open";
const COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto_28px] items-center gap-x-4 px-4 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_96px_28px]";

/** Past interviews, newest first. `all` is the longer list of the Interviews tab, with a filter. */
export function RecentInterviews({ sessions, all, onDeleted }: { sessions: SessionSummary[]; all?: boolean; onDeleted: (id: number) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = sessions.filter((s) => filter === "all" || (filter === "scored") === (s.overallScore !== null)).slice(0, all ? 50 : 5);

  return (
    <Card
      title={all ? "Your interviews" : "Recent interviews"}
      className="overflow-hidden"
      aside={
        <>
          {all && (
            <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="scored">Scored</TabsTrigger>
                <TabsTrigger value="open">Unscored</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <Link href="/dashboard/reports" className="font-medium transition-colors hover:text-foreground">
            {all ? "Open reports" : "View all"}
          </Link>
        </>
      }
    >
      <div aria-hidden className={cn(COLUMNS, "h-9 border-y text-[11px] font-medium text-muted-foreground max-@2xl:hidden")}>
        <span>Role</span>
        <span>Level</span>
        <span>Date</span>
        <span>Answered</span>
        <span className="text-right">Score</span>
      </div>
      {shown.length ? (
        <ul className="m-0 list-none divide-y divide-border p-0 max-@2xl:border-t">
          {shown.map((s) => (
            <Row key={s.id} s={s} onDeleted={onDeleted} />
          ))}
        </ul>
      ) : (
        <p className="m-0 px-4 py-10 text-center text-[13px] text-muted-foreground max-@2xl:border-t">{sessions.length ? "No interviews match this filter." : "No interviews yet."}</p>
      )}
    </Card>
  );
}

function Row({ s, onDeleted }: { s: SessionSummary; onDeleted: (id: number) => void }) {
  const level = levelLabel(s.difficulty);
  const date = formatDate(s.createdAt);
  // an unfinished interview continues where it stopped; the rest open their report
  const href = canResume(s) ? resumeHref(s) : s.answered > 0 ? `/dashboard/reports/${s.id}` : null;
  const state = canResume(s) ? "Continue" : s.answered > 0 ? "Get report" : "No answers";
  return (
    <li className={cn(COLUMNS, "relative min-h-11 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent/40 @2xl:py-0")}>
      <span className="min-w-0">
        <span className="block truncate font-medium text-foreground">
          {href ? (
            // the whole row is the link
            <Link href={href} className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring">
              {interviewTitle(s)}
            </Link>
          ) : (
            interviewTitle(s)
          )}
        </span>
        <span className="mt-0.5 block truncate text-[12px] @2xl:hidden">
          {level}, {date}
        </span>
      </span>
      <span className="truncate max-@2xl:hidden">{level}</span>
      <span className="truncate tabular max-@2xl:hidden">{date}</span>
      <span className="tabular max-@2xl:hidden">
        {s.answered} of {s.totalQuestions}
        <span className="sr-only"> answered</span>
      </span>
      {s.overallScore !== null ? (
        <span className="text-right font-medium tabular" style={{ color: scoreColor(s.overallScore) }}>
          <span className="sr-only">Score </span>
          {s.overallScore}
        </span>
      ) : (
        <span className="whitespace-nowrap text-right text-[12px]">{state}</span>
      )}
      <SessionActions s={s} onDeleted={onDeleted} className="relative" />
    </li>
  );
}
