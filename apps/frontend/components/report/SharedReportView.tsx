"use client";

/** Read-only report behind a share link: scores, feedback and delivery, without the answers. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, Link2Off, Target } from "lucide-react";
import { formatDate, getSharedReport, interviewTitle, levelLabel, questionLabel, ReportApiError, type SharedReport } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { DeliveryCard } from "./Delivery";
import { scoreColor } from "@/components/app/kit";
import { PageShell, ScoreChip, StateMessage, bandColor, card, primaryBtn } from "./ui";

export function SharedReportView({ token }: { token: string }) {
  const [report, setReport] = useState<SharedReport | null>(null);
  const [error, setError] = useState<ReportApiError | null>(null);

  useEffect(() => {
    getSharedReport(token)
      .then(setReport)
      .catch((err: unknown) => setError(err instanceof ReportApiError ? err : new ReportApiError("server", "Couldn't load this report.")));
  }, [token]);

  return (
    <PageShell standalone>
      {error ? (
        <StateMessage
          icon={<Link2Off className="size-5" />}
          title={error.kind === "not_found" ? "This link isn't active" : "Something went wrong"}
          body={error.kind === "not_found" ? "The report was unshared, or the link is wrong." : error.message}
        >
          <Link href="/" className={primaryBtn}>
            Go to DevPrep
          </Link>
        </StateMessage>
      ) : !report ? (
        <i aria-busy="true" className="block h-[260px] animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
      ) : (
        <Shared report={report} />
      )}
    </PageShell>
  );
}

function Shared({ report: r }: { report: SharedReport }) {
  const { report } = r;
  return (
    <div className="grid gap-4">
      <section className={cn(card, "grid gap-6 p-6 sm:grid-cols-[170px_1fr] sm:p-8")}>
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-muted/40 py-6">
          <b className="text-[58px] font-medium leading-none tabular tracking-[-0.04em]" style={{ color: scoreColor(report.overallScore) }}>
            {report.overallScore}
          </b>
          <span className="mt-1.5 text-[12px] text-muted-foreground">out of 100</span>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5">
            {[interviewTitle(r), levelLabel(r.difficulty), formatDate(r.createdAt)].map((m) => (
              <span key={m} className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[12px] text-muted-foreground">
                {m}
              </span>
            ))}
          </div>
          <h1 className="m-0 break-words mt-4 text-[28px] font-medium leading-[1.1] tracking-[-0.04em] sm:text-[28px]">
            {r.candidate ? `${r.candidate}'s` : "A"} mock interview
          </h1>
          {report.summary ? <p className="m-0 mt-3 max-w-[560px] text-[14px] leading-[1.6] text-muted-foreground">{report.summary}</p> : null}
          <dl className="m-0 mt-5 grid gap-2.5 sm:grid-cols-3">
            {(
              [
                ["Technical", report.technical],
                ["Communication", report.communication],
                ["Confidence", report.confidence],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className="rounded-lg border border-border bg-muted/40 px-3.5 py-3">
                <div className="flex items-baseline justify-between text-[12px]">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="m-0 text-[14px] font-medium tabular">{v}/10</dd>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-accent">
                  <span className="block h-full rounded-full" style={{ width: `${v * 10}%`, background: bandColor(v) }} />
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["Strengths", report.strengths, CircleCheck, "bg-success/12 text-success", "var(--success)"],
            ["Working on", report.improvements, Target, "bg-warning/12 text-warning", "var(--warning)"],
          ] as const
        ).map(([title, items, Icon, tone, dot]) =>
          items.length ? (
            <section key={title} className={cn(card, "p-5")}>
              <h2 className="m-0 flex items-center gap-2 text-[13px] font-medium tracking-[-0.01em]">
                <span className={cn("grid size-7 place-items-center rounded-lg", tone)}>
                  <Icon className="size-4" />
                </span>
                {title}
              </h2>
              <ul className="m-0 mt-4 grid list-none gap-2.5 p-0">
                {items.map((s) => (
                  <li key={s} className="flex gap-2.5 text-[13px] leading-[1.5] text-secondary-foreground">
                    <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: dot }} />
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
      </div>

      {r.delivery ? <DeliveryCard delivery={r.delivery} /> : null}

      <section className={cn(card, "overflow-hidden")}>
        <h2 className="m-0 border-b border-border px-5 py-3.5 text-[13px] font-medium tracking-[-0.01em]">Question by question</h2>
        <ul className="m-0 list-none divide-y divide-border p-0">
          {r.questions.map((q) => (
            <li key={q.order} className="flex items-start gap-3.5 px-5 py-4">
              <span className="mt-0.5 grid h-6 min-w-10 shrink-0 place-items-center rounded-md bg-muted text-[11px] font-medium text-muted-foreground">{questionLabel(q.order, r.role)}</span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[13px] font-medium leading-[1.4] text-foreground">{q.question}</p>
                <p className="m-0 mt-1.5 text-[13px] leading-[1.5] text-muted-foreground">{q.verdict}</p>
              </div>
              <ScoreChip value={q.score} />
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-4 text-center text-[13px] text-muted-foreground">
        Practised on{" "}
        <Link href="/" className="font-medium text-foreground underline decoration-subtle-foreground underline-offset-4 hover:decoration-foreground">
          DevPrep
        </Link>
        , AI mock interviews with feedback on every answer.
      </p>
    </div>
  );
}
