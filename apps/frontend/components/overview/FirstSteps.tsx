"use client";

/**
 * The overview before the first report. One thing to do, how it goes, and faded examples of what will
 * stand here afterwards, in the places where they will stand.
 */

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Mic } from "lucide-react";
import { Card } from "@/components/app/kit";
import { Button } from "@/components/ui/button";
import { ROLES } from "@/data/roles";
import type { Account } from "@/hooks/useAccount";
import { getResume } from "@/lib/career";
import { canResume, resumeHref, roleTitle, type SessionSummary } from "@/lib/interview/report";
import { RecentInterviews } from "./RecentInterviews";
import { ScoreTrend } from "./ScoreTrend";
import { ProfileCard } from "./SideCards";
import { SkillBars } from "./SkillBars";

const ROLE_PAGE = "/dashboard/ai-interview";
const HOW_IT_GOES = [
  ["Pick a role", `There are ${ROLES.length}, each for freshers, mid-level and senior.`],
  ["Answer out loud", "Zara asks 10 questions and follows up on what you say."],
  ["Read your report", "Every answer gets a score and a stronger version."],
];

/** What to do first: start, or finish what was started. */
function firstStep(sessions: SessionSummary[]) {
  const open = sessions.find(canResume);
  if (open) {
    return {
      title: `Finish your ${roleTitle(open.role)} interview`,
      body: open.answered ? `You’ve answered ${open.answered} of ${open.totalQuestions} questions. It continues where you stopped.` : "It’s open, but you haven’t answered a question yet.",
      cta: "Continue interview",
      href: resumeHref(open),
    };
  }
  const done = sessions.find((s) => s.overallScore === null && s.answered > 0);
  if (done) return { title: `Your ${roleTitle(done.role)} report is waiting`, body: "Open it to get your score. After that, this page fills in.", cta: "Get report", href: `/dashboard/reports/${done.id}` };
  if (sessions.some((s) => s.overallScore !== null)) return { title: "Take a full interview", body: "Warm-ups are too short to say how ready you are. A full one takes about 20 minutes.", cta: "Start interview", href: ROLE_PAGE };
  return { title: "Take your first interview", body: "It takes about 20 minutes. All you need is a microphone and a quiet place.", cta: "Start interview", href: ROLE_PAGE };
}

const EXAMPLE_TREND = [52, 58, 55, 66, 71, 78].map((score, i) => ({ role: ROLES[0].title, score, date: new Date(2026, 0, 5 + i * 4).toISOString() }));
const EXAMPLE_RUBRIC = { relevance: 7.8, depth: 6.4, clarity: 7.2, evidence: 5.1 };

export function FirstSteps({ account, sessions, codingSolved, onDeleted }: { account: Account | null; sessions: SessionSummary[]; codingSolved: number; onDeleted: (id: number) => void }) {
  const step = firstStep(sessions);
  const [hasResume, setHasResume] = useState(false);
  useEffect(() => {
    let alive = true;
    getResume()
      .then((r) => alive && setHasResume(!!r))
      .catch(() => {}); // then the row simply keeps its button
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid min-w-0 gap-4 @4xl:grid-rows-[auto_1fr]">
        <section className="grid rounded-xl border bg-card @xl:grid-cols-2">
          <div className="flex flex-col items-start p-5">
            <h2 className="m-0 text-balance text-[22px] font-medium leading-7 tracking-[-0.04em]">{step.title}</h2>
            <p className="m-0 mt-2 max-w-[320px] text-[13px] leading-5 text-muted-foreground">{step.body}</p>
            <div className="mt-auto pt-6">
              <Button asChild size="lg">
                <Link href={step.href}>
                  <Mic /> {step.cta}
                </Link>
              </Button>
            </div>
          </div>
          <ol className="m-0 list-none divide-y divide-border border-t p-0 px-5 @xl:border-l @xl:border-t-0">
            {HOW_IT_GOES.map(([title, body], i) => (
              <li key={title} className="flex gap-3 py-3.5 text-[13px] leading-5">
                <span className="w-3 shrink-0 text-muted-foreground tabular">{i + 1}</span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-muted-foreground">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="grid min-w-0 gap-4 @xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Example title="Score trend" body="How your scores move from one interview to the next.">
            <ScoreTrend trend={EXAMPLE_TREND} />
          </Example>
          <Example title="Answer skills" body="What you do well, and what to work on.">
            <SkillBars rubric={EXAMPLE_RUBRIC} />
          </Example>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 @xl:grid-cols-2 @4xl:grid-cols-none @4xl:grid-rows-[auto_1fr]">
        <ProfileCard account={account} />
        <Card title="Also good to do">
          <ul className="m-0 grid h-full auto-rows-fr list-none divide-y divide-border border-t p-0">
            <Extra title="Add your resume" body="Questions can then be about your own projects." href="/dashboard/resume" cta="Add" done={hasResume && "Added"} />
            <Extra title="Try a coding interview" body="Talk through a problem with Zara while you write the code." href="/dashboard/coding" cta="Open" done={codingSolved > 0 && `${codingSolved} solved`} />
            <Extra title="Track your applications" body="Keep the jobs you apply to in one place." href="/dashboard/applications" cta="Open" done={false} />
          </ul>
        </Card>
      </div>

      {sessions.length > 0 && (
        <div className="min-w-0 @4xl:col-span-2">
          <RecentInterviews sessions={sessions} onDeleted={onDeleted} />
        </div>
      )}
    </div>
  );
}

/** A card of the real overview with made-up numbers: faded, marked, and skipped by screen readers and the keyboard. */
function Example({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <Card title={title} aside="Example">
      <div className="flex h-full flex-col">
        <p className="m-0 px-4 pb-2 text-[12px] leading-4 text-muted-foreground">{body}</p>
        <div inert className="flex-1 opacity-40 grayscale">
          {children}
        </div>
      </div>
    </Card>
  );
}

function Extra({ title, body, href, cta, done }: { title: string; body: string; href: string; cta: string; done: string | false }) {
  return (
    <li className="flex items-center gap-4 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[13px] font-medium leading-5">{title}</p>
        <p className="m-0 mt-0.5 text-[12px] leading-[18px] text-muted-foreground">{body}</p>
      </div>
      {done ? (
        <span className="shrink-0 text-[12px] text-muted-foreground">{done}</span>
      ) : (
        <Button asChild variant="outline" size="sm">
          <Link href={href} aria-label={`${cta}: ${title.toLowerCase()}`}>
            {cta}
          </Link>
        </Button>
      )}
    </li>
  );
}
