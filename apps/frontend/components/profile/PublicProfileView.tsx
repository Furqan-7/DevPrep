"use client";

/** A profile its owner made public, for anyone with the link. The server decides what is in it. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserRoundX } from "lucide-react";
import { MotionConfig } from "motion/react";
import { EmptyState } from "@/components/app/AppPage";
import { PageShell, StateMessage, primaryBtn, secondaryBtn } from "@/components/report/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api";
import { getPublicProfile, type PublicProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { BadgesCard, CodingCard, ScoresCard } from "./Cards";
import { InterviewRows } from "./InterviewRows";
import { PersonCard, groupSkills } from "./PersonCard";
import { YearGraph } from "./YearGraph";

export function PublicProfileView({ username }: { username: string }) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    getPublicProfile(username)
      .then(setProfile)
      .catch((err: unknown) => setError(err instanceof ApiError ? err : new ApiError("server", "Couldn't load this profile.")));
  }, [username]);

  return (
    <PageShell standalone label="DevPrep profile">
      <TooltipProvider delayDuration={150}>
        <MotionConfig reducedMotion="user">
          {profile ? (
            <Shown profile={profile} />
          ) : error ? (
            <StateMessage
              icon={<UserRoundX className="size-5" />}
              title={error.kind === "not_found" ? "This profile isn't public" : "Something went wrong"}
              body={error.kind === "not_found" ? "Its owner may have turned sharing off, or the link is wrong." : error.message}
            >
              <Link href="/" className={error.kind === "not_found" ? primaryBtn : secondaryBtn}>
                Go to DevPrep
              </Link>
            </StateMessage>
          ) : (
            <div aria-busy="true">
              <span className="sr-only">Loading the profile</span>
              <Skeleton className="h-[420px] rounded-xl" />
            </div>
          )}
        </MotionConfig>
      </TooltipProvider>
    </PageShell>
  );
}

function Shown({ profile: p }: { profile: PublicProfile }) {
  return (
    <div className="@container">
      <div className="grid items-start gap-4 @4xl:grid-cols-[248px_minmax(0,1fr)]">
        <PersonCard profile={p} skillGroups={groupSkills(p.skills, "Also works with")} className="@2xl:@max-4xl:grid @2xl:@max-4xl:grid-cols-2 @2xl:@max-4xl:gap-4" />
        <div className="grid min-w-0 gap-4">
          <div className={cn("grid gap-4 @xl:grid-cols-2", p.coding && "@3xl:grid-cols-3")}>
            <ScoresCard scores={p.scores} className={p.coding ? "@xl:@max-3xl:col-span-2" : undefined} />
            {p.coding ? <CodingCard coding={p.coding} /> : null}
            <BadgesCard badges={p.badges} today={p.today} />
          </div>
          <YearGraph profile={p} />
          <section className="rounded-xl border bg-card p-2">
            <h2 className="m-0 px-3 pb-2.5 pt-2 text-[13px] font-medium tracking-[-0.01em] sm:px-4">Best scores</h2>
            {p.best.length ? <InterviewRows rows={p.best} today={p.today} /> : <EmptyState title="No scores yet" body={`${p.name} hasn't had an interview scored yet.`} />}
          </section>
        </div>
      </div>
      <p className="mt-8 text-center text-[13px] text-muted-foreground">
        Practised on{" "}
        <Link href="/" className="font-medium text-foreground underline decoration-subtle-foreground underline-offset-4 hover:decoration-foreground">
          DevPrep
        </Link>
        , AI mock interviews with feedback on every answer.
      </p>
    </div>
  );
}
