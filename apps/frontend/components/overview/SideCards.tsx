"use client";

/** The two cards on the right of the overview: who you are, and what to practise next. */

import Link from "next/link";
import { Mic } from "lucide-react";
import { Card } from "@/components/app/kit";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { Account } from "@/hooks/useAccount";
import type { Insights } from "@/lib/insights";
import { weakestSkill } from "./SkillBars";

/** Without `insights` (before the first report) there are no numbers to show yet, only the way to the profile. */
export function ProfileCard({ account, insights }: { account: Account | null; insights?: Insights }) {
  const roles = insights?.readiness ?? [];
  const facts = insights
    ? [
        ["Overall readiness", roles.length ? `${Math.round(roles.reduce((sum, r) => sum + r.score, 0) / roles.length)}%` : "–"],
        ["Roles practised", roles.length],
        ["Longest streak", `${insights.stats.longestStreak} ${insights.stats.longestStreak === 1 ? "day" : "days"}`],
      ]
    : [];
  return (
    <Card bodyClassName="p-4">
      <div className="flex items-center gap-3">
        <Avatar className="size-11 border border-border-strong">
          <AvatarFallback className="text-[14px]">{account?.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h2 className="m-0 truncate text-[15px] font-medium leading-5 tracking-[-0.02em]">{account?.name || "Your profile"}</h2>
          <p className="m-0 text-[12px] leading-4 text-muted-foreground">Free, early access</p>
        </div>
      </div>
      {facts.length > 0 ? (
        <dl className="m-0 mt-4 grid gap-2.5 border-t pt-3.5 text-[13px] leading-5">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="m-0 font-medium tabular">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="m-0 mt-4 border-t pt-3.5 text-[13px] leading-5 text-muted-foreground">Add the role you&rsquo;re aiming for and the skills you already have.</p>
      )}
      <Button asChild variant="outline" className="mt-4 w-full">
        <Link href="/dashboard/profile">View profile</Link>
      </Button>
    </Card>
  );
}

export function PractiseNext({ insights: { nextSteps, rubric } }: { insights: Insights }) {
  const weakest = rubric ? weakestSkill(rubric) : null;
  return (
    <Card
      title="Practise next"
      aside={
        nextSteps.sessionId ? (
          <Link href={`/dashboard/reports/${nextSteps.sessionId}`} className="font-medium transition-colors hover:text-foreground">
            Latest report
          </Link>
        ) : null
      }
    >
      {nextSteps.items.length > 0 && (
        <ol className="m-0 mb-2 list-none px-4">
          {nextSteps.items.map((item, i) => (
            <li key={item} className="flex gap-3 py-2.5 text-[13px] leading-5 text-secondary-foreground">
              <span className="w-3 shrink-0 text-muted-foreground tabular">{i + 1}</span>
              <span className="min-w-0 break-words">{item}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="border-t p-4">
        <p className="m-0 text-[13px] font-medium leading-5">{weakest ? `Weakest skill: ${weakest.label.toLowerCase()}` : "Keep going"}</p>
        <p className="m-0 mt-1 text-[12px] leading-[18px] text-muted-foreground">{weakest ? weakest.advice : "Another interview shows which answer skill to work on."}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/dashboard/ai-interview">
            <Mic /> Practise now
          </Link>
        </Button>
      </div>
    </Card>
  );
}
