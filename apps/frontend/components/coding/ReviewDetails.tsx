"use client";

/** What the code review says about a solution, on the coding page and in an interview's report. */

import { Check, Minus } from "lucide-react";
import { Ring, scoreColor } from "@/components/app/kit";
import type { CodeReview } from "@/lib/practice";
import { cn } from "@/lib/utils";

export function ReviewDetails({ review, passed, total }: { review: CodeReview; /** Null when the tests were never run on this code. */ passed: number | null; total: number | null }) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <Ring value={review.score * 10} size={60} stroke={5} color={scoreColor(review.score * 10)}>
          <span className="text-[15px]">{review.score}</span>
        </Ring>
        <div className="min-w-0">
          <p className="m-0 text-[13px] font-medium leading-[1.5] text-foreground">{review.verdict}</p>
          <p className="m-0 mt-0.5 text-[12px] text-muted-foreground">{passed === null ? "Not tested" : `${passed} of ${total} tests passed`}</p>
        </div>
      </div>
      {passed === null || passed !== total ? <p className="m-0 mt-2.5 text-[12px] text-muted-foreground">Code that doesn&rsquo;t pass every test gets at most 5 out of 10.</p> : null}

      <dl className="m-0 mt-4 grid grid-cols-2 gap-2.5">
        {(
          [
            ["Time", review.timeComplexity],
            ["Memory", review.spaceComplexity],
          ] as const
        ).map(([name, value]) => (
          <div key={name} className="rounded-lg border bg-muted/40 px-3.5 py-3">
            <dt className="text-[12px] text-muted-foreground">{name}</dt>
            <dd className="m-0 mt-1 font-mono text-[13px] text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <Points title="What worked" items={review.strengths} good />
      <Points title="To improve" items={review.improvements} />
      <h3 className={heading}>A question you could get next</h3>
      <p className="m-0 mt-2 text-[13px] leading-[1.55] text-secondary-foreground">{review.followUp}</p>
    </div>
  );
}

const heading = "m-0 mt-5 text-[12px] font-medium text-secondary-foreground";

function Points({ title, items, good = false }: { title: string; items: string[]; good?: boolean }) {
  if (!items.length) return null;
  const Icon = good ? Check : Minus;
  return (
    <>
      <h3 className={heading}>{title}</h3>
      <ul className="m-0 mt-2 grid list-none gap-2 p-0 text-[13px] leading-[1.55] text-secondary-foreground">
        {items.map((s) => (
          <li key={s} className="flex gap-2.5">
            <Icon aria-hidden className={cn("mt-[3px] size-3.5 shrink-0", good ? "text-success" : "text-warning")} />
            {s}
          </li>
        ))}
      </ul>
    </>
  );
}
