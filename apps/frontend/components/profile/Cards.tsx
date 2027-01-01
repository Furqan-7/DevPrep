"use client";

/** The row of cards at the top of a profile: interview scores, coding interviews and badges. */

import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { InfoTip } from "@/components/app/kit";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { dayLabel, type Badge, type Profile, type PublicProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";

// Each card is a container, so what's in it follows the card's own width and not the screen's
const card = "@container flex min-w-0 flex-col rounded-xl border bg-card p-4";
const heading = "m-0 text-[13px] font-medium tracking-[-0.01em] text-foreground";
const bigNumber = "text-[28px] font-medium leading-none tracking-[-0.04em] tabular text-foreground";

/* ───────── scores ───────── */

/** Three quarters of a circle, filled as far as the score out of 100. */
function Gauge({ value, children }: { value: number; children: ReactNode }) {
  const r = 50;
  const around = 2 * Math.PI * r;
  const arc = (share: number) => `${share * 0.75 * around} ${around}`;
  return (
    <div className="relative size-[90px] shrink-0 @[14.4rem]:size-[124px]">
      <svg viewBox="0 0 124 124" aria-hidden className="size-full rotate-[135deg] fill-none stroke-foreground [stroke-width:5]">
        <circle cx="62" cy="62" r={r} strokeOpacity="0.2" strokeDasharray={arc(1)} />
        {value > 0 ? <circle cx="62" cy="62" r={r} strokeDasharray={arc(value / 100)} /> : null}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

export function ScoresCard({ scores, className }: { scores: PublicProfile["scores"]; className?: string }) {
  const parts = [
    ["Technical", scores?.technical],
    ["Speaking", scores?.speaking],
    ["Confidence", scores?.confidence],
  ] as const;
  return (
    <section className={cn(card, className)}>
      <div className="flex items-center gap-1.5">
        <h2 className={heading}>Interviews</h2>
        <InfoTip>{scores && scores.reports < 5 ? "The average of every scored interview so far." : "The average of the last five scored interviews."} Out of 100. Warm-ups don&rsquo;t count.</InfoTip>
      </div>
      <div className="mt-3 flex flex-1 items-center gap-2.5 @[14.4rem]:gap-4">
        <Gauge value={scores?.overall ?? 0}>
          <span className={bigNumber}>{scores?.overall ?? "–"}</span>
          <span className="mt-1 text-[11px] text-muted-foreground">{scores ? "avg score" : "no score yet"}</span>
        </Gauge>
        <dl className="m-0 grid min-w-0 flex-1 gap-1.5 @md:grid-cols-3">
          {parts.map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-md bg-muted px-1.5 py-1.5 @[14.4rem]:px-2 @md:px-3 @md:py-2.5">
              <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
              <dd className="m-0 text-[13px] font-medium tabular text-foreground">{value ?? "–"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ───────── coding ───────── */

/** How the coding interviews with Zara went. */
export function CodingCard({ coding, className }: { coding: PublicProfile["coding"]; className?: string }) {
  return (
    <section className={cn(card, className)}>
      <h2 className={heading}>Coding interviews</h2>
      {coding ? (
        <div className="mt-3 flex flex-1 items-center gap-2.5 @[14.4rem]:gap-4">
          <Gauge value={coding.average}>
            <span className={bigNumber}>{coding.average}</span>
            <span className="mt-1 text-[11px] text-muted-foreground">avg score</span>
          </Gauge>
          <dl className="m-0 grid min-w-0 flex-1 gap-1.5">
            {(
              [
                ["Best", coding.best],
                ["Done", coding.interviews],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-md bg-muted px-1.5 py-1.5 @[14.4rem]:px-2">
                <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
                <dd className="m-0 text-[13px] font-medium tabular text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-3 text-center">
          <p className="m-0 text-[13px] font-medium text-foreground">No coding interviews yet</p>
          <p className="m-0 mt-1 max-w-[210px] text-[12px] leading-[1.5] text-muted-foreground">Talk through a problem with Zara while you write the code.</p>
          <Link href="/dashboard/coding" className="mt-2.5 rounded text-[12px] font-medium text-foreground underline decoration-subtle-foreground underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring">
            See the problems
          </Link>
        </div>
      )}
    </section>
  );
}

/* ───────── badges ───────── */

/** A hexagon with the badge's number in it; dashed until it's earned. */
function Medal({ badge, className }: { badge: Badge; className?: string }) {
  const earned = !!badge.earnedAt;
  return (
    <span className={cn("relative grid size-10 shrink-0 place-items-center text-[12px] font-semibold tabular", earned ? "text-foreground" : "text-muted-foreground", className)}>
      <svg viewBox="0 0 48 48" aria-hidden className={cn("absolute inset-0 size-full [stroke-width:1.5]", earned ? "fill-accent stroke-subtle-foreground" : "fill-none stroke-border-strong [stroke-dasharray:3_3]")}>
        <path d="M21.5 3.4a5 5 0 0 1 5 0l13.2 7.6a5 5 0 0 1 2.5 4.4v17.2a5 5 0 0 1-2.5 4.4l-13.2 7.6a5 5 0 0 1-5 0L8.3 37a5 5 0 0 1-2.5-4.4V15.4a5 5 0 0 1 2.5-4.4z" />
      </svg>
      <span aria-hidden className="relative">
        {badge.kind === "score" ? `${badge.at}+` : badge.at}
      </span>
    </span>
  );
}

const SHOWN = 4;

/** `next` is only known on the person's own profile; there, badges still to earn are shown too. */
export function BadgesCard({ badges, today, next, own = false, className }: { badges: Badge[]; today: string; next?: Profile["next"]; own?: boolean; className?: string }) {
  const earned = badges.filter((b) => b.earnedAt);
  const newest = earned.reduce<Badge | null>((a, b) => (!a || b.earnedAt! >= a.earnedAt! ? b : a), null);
  const shown = [...earned.slice(-SHOWN), ...badges.filter((b) => !b.earnedAt)].slice(0, SHOWN);

  return (
    <section className={cn(card, className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={heading}>Badges</h2>
        {badges.length ? (
          <Dialog>
            <DialogTrigger asChild>
              <button type="button" aria-label="See all badges" className="-m-1.5 grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                <ChevronRight className="size-4" />
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[460px]">
              <DialogHeader>
                <DialogTitle>Badges</DialogTitle>
                <DialogDescription>{own ? `${earned.length} of ${badges.length} earned. They come from interviews, streaks and scores.` : "Earned from interviews, streaks and scores."}</DialogDescription>
              </DialogHeader>
              <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
                {badges.map((b) => (
                  <li key={b.label} className="flex min-w-0 items-center gap-2.5 rounded-lg border p-2.5">
                    <Medal badge={b} />
                    <div className="min-w-0">
                      <p className={cn("m-0 text-[12px] font-medium leading-[1.3]", b.earnedAt ? "text-foreground" : "text-muted-foreground")}>{b.label}</p>
                      <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{b.earnedAt ? dayLabel(b.earnedAt, today) : "Not earned yet"}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
      <p className={cn("m-0 mt-3", bigNumber)}>{earned.length}</p>
      {shown.length ? (
        <ul className="m-0 -ml-1 mt-3 flex max-w-[260px] list-none justify-between p-0">
          {shown.map((b) => (
            <li key={b.label} title={b.label}>
              <Medal badge={b} className="@[14.4rem]:size-[52px] @[14.4rem]:text-[15px]" />
              <span className="sr-only">{b.earnedAt ? b.label : `${b.label}, not earned yet`}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="m-0 mt-auto grid gap-1 pt-3 text-[12px]">
        {newest || own ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Newest</dt>
            <dd className="m-0 truncate text-foreground">{newest?.label ?? "None yet"}</dd>
          </div>
        ) : null}
        {next ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Next</dt>
            <dd className="m-0 truncate text-foreground">
              {next.remaining === 1 && next.label.startsWith("First") ? next.label : `${next.label}, ${next.remaining} to go`}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
