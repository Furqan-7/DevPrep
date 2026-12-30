"use client";

/**
 * Overview: headline numbers, readiness per role, score trend, answer skills, and on the right the profile
 * and what to practise next, with recent interviews below. Tabs switch to the full interview list and the
 * year of activity. Before the first report there is nothing to count, so FirstSteps stands here instead.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, Mic, RefreshCw } from "lucide-react";
import { AppPage, EmptyState, panel } from "@/components/app/AppPage";
import { Card, Chip } from "@/components/app/kit";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAccount, type Account } from "@/hooks/useAccount";
import { ApiError, signInHref } from "@/lib/api";
import { getInsights, type Insights } from "@/lib/insights";
import { listSessions, type SessionSummary } from "@/lib/interview/report";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { FirstSteps } from "./FirstSteps";
import { Numbers } from "./Numbers";
import { Readiness } from "./Readiness";
import { RecentInterviews } from "./RecentInterviews";
import { ScoreTrend } from "./ScoreTrend";
import { PractiseNext, ProfileCard } from "./SideCards";
import { SkillBars } from "./SkillBars";

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
const COLUMNS = "grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px]";

export function OverviewView() {
  const router = useRouter();
  const { account } = useAccount();
  const [data, setData] = useState<{ insights: Insights; sessions: SessionSummary[] } | null>(null);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(
    async (fresh: boolean) => {
      try {
        // both requests go out together; the menu shares the insights one
        const [insights, sessions] = await Promise.all([getInsights({ fresh }), listSessions()]);
        setData({ insights, sessions });
        setError("");
      } catch (err) {
        if (err instanceof ApiError && err.kind === "auth") router.replace(signInHref("/dashboard"));
        else setError(err instanceof ApiError ? err.message : "Couldn't load your overview.");
      }
    },
    [router],
  );

  useEffect(() => {
    if (account?.signedIn) void load(false);
  }, [account, load]);

  // drop the row right away, then refresh the numbers it counted towards
  const onDeleted = (id: number) => {
    setData((d) => (d ? { ...d, sessions: d.sessions.filter((s) => s.id !== id) } : d));
    void load(true);
  };

  const retry = async () => {
    setRetrying(true);
    await load(true);
    setRetrying(false);
  };

  if (account && !account.signedIn) {
    return (
      <AppPage>
        <div className={panel}>
          <EmptyState title="Sign in to see your progress" body="Your interviews, practice and streaks show up here once you're signed in.">
            <Button asChild>
              <Link href={signInHref("/dashboard")}>Sign in</Link>
            </Button>
          </EmptyState>
        </div>
      </AppPage>
    );
  }

  const name = account?.name.split(/\s+/)[0];
  const hello = (words: string) => `${words}${name ? `, ${name}` : ""}`;
  const isNew = data?.insights.trend.length === 0;
  // someone who never practised is welcomed; everyone else is greeted
  const title = !account ? "Overview" : hello(isNew && !data.sessions.length ? "Welcome" : greeting(new Date().getHours()));

  return (
    // the cards follow the width of the page, which depends on whether the menu is open
    <AppPage className="max-w-[1240px]">
      <Toaster position="bottom-center" />
      <header>
        <h1 className="m-0 break-words text-[22px] font-medium leading-7 tracking-[-0.04em]">{title}</h1>
        <p className="m-0 mt-1 text-[13px] leading-5 text-muted-foreground">{isNew ? "Your scores and progress show up here after your first full interview." : "Where you stand, and what to work on next."}</p>
      </header>

      <div className="@container">
        {error ? (
          <div className={`${panel} mt-6`}>
            <EmptyState icon={RefreshCw} title="We couldn't load your dashboard right now" body={`${error} Your progress is safe.`}>
              <Button variant="outline" onClick={() => void retry()} loading={retrying}>
                Try again
              </Button>
            </EmptyState>
          </div>
        ) : !data ? (
          <div aria-busy="true" className={`${COLUMNS} mt-6`}>
            <span className="sr-only">Loading your overview</span>
            <div className="grid content-start gap-4">
              <Skeleton className="h-[200px] rounded-xl" />
              <Skeleton className="h-[320px] rounded-xl" />
            </div>
            <Skeleton className="h-[236px] rounded-xl" />
          </div>
        ) : isNew ? (
          <div className="mt-6">
            <FirstSteps account={account} sessions={data.sessions} codingSolved={data.insights.stats.codingSolved} onDeleted={onDeleted} />
          </div>
        ) : (
          <Tabs defaultValue="summary" className="mt-4 gap-0">
            <TabsList variant="line">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="interviews">Interviews</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>
            <TabsContent value="summary" className="mt-6">
              <Summary insights={data.insights} sessions={data.sessions} account={account} onDeleted={onDeleted} />
            </TabsContent>
            <TabsContent value="interviews" className="mt-6">
              <RecentInterviews all sessions={data.sessions} onDeleted={onDeleted} />
            </TabsContent>
            <TabsContent value="activity" className="mt-6">
              <Activity insights={data.insights} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppPage>
  );
}

function Summary({ insights, sessions, account, onDeleted }: { insights: Insights; sessions: SessionSummary[]; account: Account | null; onDeleted: (id: number) => void }) {
  const { trend, rubric } = insights;
  return (
    <div className="grid gap-4">
      <div className={COLUMNS}>
        <div className="grid min-w-0 gap-4 @4xl:grid-rows-[auto_auto_1fr]">
          <Numbers insights={insights} />
          <Readiness readiness={insights.readiness} />
          <div className="grid min-w-0 gap-4 @xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Card title="Score trend" aside={trend.length > 1 ? `Last ${trend.length} reports` : null}>
              {trend.length > 1 ? <ScoreTrend trend={trend} /> : <EmptyState className="h-full" title={`Your first report: ${trend[0]?.score} out of 100`} body="After your next interview, this shows how your scores move." />}
            </Card>
            <Card title="Answer skills" aside="Out of 10">
              {rubric ? <SkillBars rubric={rubric} /> : <EmptyState title="Nothing scored yet" body="Your four answer skills show here once an answer is scored." />}
            </Card>
          </div>
        </div>
        <div className="grid min-w-0 gap-4 @xl:grid-cols-2 @4xl:grid-cols-none @4xl:grid-rows-[auto_1fr]">
          <ProfileCard account={account} insights={insights} />
          <PractiseNext insights={insights} />
        </div>
      </div>
      <RecentInterviews sessions={sessions} onDeleted={onDeleted} />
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
          <div key={s.label} className="rounded-xl border border-border bg-card px-4 py-3.5">
            <div className="text-[12px] text-muted-foreground">{s.label}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[22px] font-medium tracking-[-0.04em] text-foreground">
              {s.icon ? <Flame className="size-5 text-warning" /> : null}
              {s.value}
            </div>
          </div>
        ))}
      </div>
      <Card title="Activity" hint="Interviews per day, for the past year." aside={<Chip>Last 12 months</Chip>}>
        <div className="px-5 pb-5">
          <ActivityHeatmap activity={insights.activity} />
        </div>
      </Card>
      <div className="flex justify-center">
        <Button asChild variant="outline">
          <Link href="/dashboard/ai-interview">
            <Mic /> Practise today
          </Link>
        </Button>
      </div>
    </div>
  );
}
