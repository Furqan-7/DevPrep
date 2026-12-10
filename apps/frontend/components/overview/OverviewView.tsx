"use client";

/**
 * Overview: headline numbers, readiness per role, score trend, answer skills and recent
 * interviews, with the profile column on the right. Tabs switch to the full interview
 * list and the year of activity.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Code, FileText, Flame, Mic, RefreshCw, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { EmptyState, panel } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccount } from "@/hooks/useAccount";
import { ApiError, signInHref } from "@/lib/api";
import { getInsights, type Insights } from "@/lib/insights";
import { listSessions, type SessionSummary } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { Card, Chip, ease } from "@/components/app/kit";
import { ProfilePanel } from "./ProfilePanel";
import { ReadinessStrip } from "./Readiness";
import { RecentInterviews } from "./RecentInterviews";
import { ScoreTrend } from "./ScoreTrend";
import { SkillBars } from "./SkillBars";
import { StatCards } from "./StatCards";

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

export function OverviewView() {
  const router = useRouter();
  const { account } = useAccount();
  const [data, setData] = useState<{ insights: Insights; sessions: SessionSummary[]; at: number } | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [hello, setHello] = useState("Overview");

  const load = useCallback(
    async (fresh: boolean) => {
      try {
        // both requests go out together; the sidebar shares the insights one
        const [insights, sessions] = await Promise.all([getInsights({ fresh }), listSessions()]);
        setData({ insights, sessions, at: Date.now() });
        setError("");
      } catch (err) {
        if (err instanceof ApiError && err.kind === "auth") router.replace(signInHref("/dashboard"));
        else setError(err instanceof ApiError ? err.message : "Couldn't load your overview.");
      }
    },
    [router],
  );

  useEffect(() => {
    if (!account?.signedIn) return;
    const first = account.name.split(/\s+/)[0];
    setHello(`${greeting(new Date().getHours())}${first ? `, ${first}` : ""}`);
    void load(false);
  }, [account, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  // drop the row right away, then refresh the numbers it counted towards
  const onDeleted = (id: number) => {
    setData((d) => (d ? { ...d, sessions: d.sessions.filter((s) => s.id !== id) } : d));
    void load(true);
  };

  const retry = async () => {
    setRefreshing(true);
    setError("");
    await load(true);
    setRefreshing(false);
  };

  if (account && !account.signedIn) {
    return (
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        <div className={panel}>
          <EmptyState title="Sign in to see your progress" body="Your interviews, practice and streaks show up here once you're signed in.">
            <Button asChild>
              <Link href={signInHref("/dashboard")}>Sign in</Link>
            </Button>
          </EmptyState>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <Toaster position="bottom-center" />
      <Tabs defaultValue="summary" className="gap-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="m-0 text-[24px] font-semibold leading-[1.2] tracking-[-0.035em] text-white">{hello}</h1>
            <p className="m-0 mt-1 text-[13.5px] text-white/45">Where you stand across interviews and practice, and what to work on next.</p>
          </div>
          <div className="flex items-center gap-2">
            {data ? (
              <Chip>
                <Clock className="size-3.5" /> Updated {new Date(data.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </Chip>
            ) : null}
            <Button variant="outline" size="icon-sm" className="size-7 border-white/[0.08] bg-white/[0.02]" aria-label="Refresh" onClick={refresh} disabled={!data || refreshing}>
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
            </Button>
          </div>
        </div>

        <TabsList variant="line" className="mt-4 h-auto w-full justify-start gap-4 rounded-none border-b border-white/[0.06] p-0">
          {[
            ["summary", "Summary"],
            ["interviews", "Interviews"],
            ["activity", "Activity"],
          ].map(([v = "", label]) => (
            <TabsTrigger key={v} value={v} className="h-10 flex-none rounded-none px-0.5 text-[13.5px] after:!bottom-[-1px] data-[state=active]:text-white">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {error ? (
          <div className={cn(panel, "mt-6")}>
            <EmptyState icon={RefreshCw} title="We couldn't load your dashboard right now" body={`${error} Your progress is safe.`}>
              <Button variant="outline" onClick={() => void retry()} disabled={refreshing}>
                <RefreshCw className={cn(refreshing && "animate-spin")} /> Try again
              </Button>
              <Button asChild>
                <Link href="/dashboard/ai-interview">
                  <Mic /> Start an interview
                </Link>
              </Button>
            </EmptyState>
          </div>
        ) : !data ? (
          <div aria-busy="true" className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-[124px] rounded-2xl bg-white/[0.04]" />
                ))}
              </div>
              <Skeleton className="h-[120px] rounded-2xl bg-white/[0.04]" />
              <Skeleton className="h-[300px] rounded-2xl bg-white/[0.04]" />
            </div>
            <Skeleton className="h-[520px] rounded-2xl bg-white/[0.04]" />
          </div>
        ) : (
          <>
            <TabsContent value="summary" className="mt-6">
              <Summary insights={data.insights} sessions={data.sessions} account={account} onDeleted={onDeleted} />
            </TabsContent>
            <TabsContent value="interviews" className="mt-6">
              <RecentInterviews sessions={data.sessions} limit={50} onDeleted={onDeleted} />
            </TabsContent>
            <TabsContent value="activity" className="mt-6">
              <Activity insights={data.insights} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </main>
  );
}

function Summary({
  insights,
  sessions,
  account,
  onDeleted,
}: {
  insights: Insights;
  sessions: SessionSummary[];
  account: ReturnType<typeof useAccount>["account"];
  onDeleted: (id: number) => void;
}) {
  const { trend, rubric } = insights;
  const isNew = sessions.length === 0 && insights.stats.interviews === 0 && insights.stats.codingSolved === 0 && insights.activity.length === 0;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid min-w-0 content-start gap-4">
        {isNew ? <Welcome name={account?.name.split(/\s+/)[0] ?? ""} /> : null}
        <StatCards insights={insights} />
        <ReadinessStrip readiness={insights.readiness} delay={0.08} />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Card delay={0.12} title="Score trend" hint="Overall score of each report, oldest to newest." aside={trend.length > 1 ? <Chip>Last {trend.length} reports</Chip> : null}>
            {trend.length >= 2 ? (
              <div className="px-2 pb-3">
                <ScoreTrend trend={trend} />
              </div>
            ) : (
              <EmptyState
                className="py-12"
                title={trend.length === 1 ? `First report: ${trend[0]!.score}/100` : "No reports yet"}
                body={trend.length === 1 ? "Take another interview to see your trend." : "Finish an interview and open its report to start your trend."}
              />
            )}
          </Card>

          <Card delay={0.16} title="Answer skills" hint="Average rubric score, out of 10, across your recent evaluated answers." aside={rubric ? <Chip>{rubric.answers} answers</Chip> : null}>
            {rubric ? <SkillBars rubric={rubric} /> : <EmptyState className="py-12" title="Nothing scored yet" body="Your four answer skills show here after your first report." />}
          </Card>
        </div>

        <RecentInterviews sessions={sessions} delay={0.2} onDeleted={onDeleted} />
      </div>

      <ProfilePanel account={account} insights={insights} />
    </div>
  );
}

function Activity({ insights }: { insights: Insights }) {
  const total = insights.activity.reduce((s, a) => s + a.count, 0);
  const activeDays = insights.activity.filter((a) => a.count > 0).length;
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Practice actions this year", value: total },
          { label: "Days you practised", value: activeDays },
          { label: "Current streak", value: `${insights.stats.currentStreak} ${insights.stats.currentStreak === 1 ? "day" : "days"}`, icon: true },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/[0.07] bg-card px-4 py-3.5">
            <div className="text-[12.5px] text-white/45">{s.label}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[24px] font-semibold tracking-[-0.04em] text-white">
              {s.icon ? <Flame className="size-5 text-[#fbbf24]" /> : null}
              {s.value}
            </div>
          </div>
        ))}
      </div>
      <Card title="Activity" hint="Interviews and code submissions per day, for the past year." aside={<Chip>Last 12 months</Chip>}>
        <div className="px-5 pb-5">
          <ActivityHeatmap activity={insights.activity} />
        </div>
      </Card>
      <div className="flex justify-center">
        <Button asChild>
          <Link href="/dashboard/ai-interview">
            <Mic /> Practise today
          </Link>
        </Button>
      </div>
    </div>
  );
}

const FIRST_STEPS = [
  {
    icon: Mic,
    title: "Take a mock interview",
    body: "Pick a role, answer 10 questions out loud and get a scored report on every answer.",
    href: "/dashboard/ai-interview",
    cta: "Choose a role",
  },
  {
    icon: Code,
    title: "Solve a coding problem",
    body: "Write JavaScript in the browser, run the tests and get your code reviewed.",
    href: "/dashboard/coding",
    cta: "Open problems",
  },
  {
    icon: FileText,
    title: "Add your resume",
    body: "Upload it once and interviews can ask about your own projects.",
    href: "/dashboard/resume",
    cta: "Upload resume",
  },
] as const;

/** First-run card: what DevPrep does and three ways to get started. */
function Welcome({ name }: { name: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-card p-5 sm:p-6"
    >
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-[#4d7cff]/15 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-[560px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11.5px] font-medium text-white/70">
            <Sparkles className="size-3.5 text-[#8fb0ff]" /> Getting started
          </span>
          <h2 className="m-0 mt-3 text-[20px] font-semibold tracking-[-0.03em] text-white">Welcome to DevPrep{name ? `, ${name}` : ""}</h2>
          <p className="m-0 mt-1.5 text-[13.5px] leading-[1.55] text-white/55">
            Your dashboard is empty for now. Do any of these and your scores, streaks and readiness start filling in here.
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="h-8 text-[12.5px] text-white/70">
          <Link href="/dashboard/ai-interview/how-it-works">
            How it works <ArrowRight />
          </Link>
        </Button>
      </div>
      <ol className="relative m-0 mt-5 grid list-none gap-3 p-0 md:grid-cols-3">
        {FIRST_STEPS.map((step, i) => (
          <li key={step.href}>
            <Link
              href={step.href}
              className="group flex h-full flex-col rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition-colors hover:border-white/[0.14] hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-white/80">
                  <step.icon className="size-4" />
                </span>
                <span className="text-[11.5px] tabular-nums text-white/30">0{i + 1}</span>
              </span>
              <span className="mt-3 text-[14px] font-semibold tracking-[-0.015em] text-white">{step.title}</span>
              <span className="mt-1 flex-1 text-[12.5px] leading-[1.5] text-white/50">{step.body}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-white/75 group-hover:text-white">
                {step.cta} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </motion.section>
  );
}
