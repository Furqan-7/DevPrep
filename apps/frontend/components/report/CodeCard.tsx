"use client";

/** A coding interview's final code, next to its review. */

import { CodeEditor } from "@/components/coding/CodeEditor";
import { ReviewDetails } from "@/components/coding/ReviewDetails";
import type { SessionDetail } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { card } from "./ui";

const ignore = () => {};

export function CodeCard({ coding }: { coding: NonNullable<SessionDetail["coding"]> }) {
  const { code, run, review } = coding;
  return (
    <section aria-labelledby="your-code" className={cn(card, "overflow-hidden")}>
      <h2 id="your-code" className="m-0 border-b px-5 py-3.5 text-[13px] font-medium tracking-[-0.01em]">
        Your code
      </h2>
      <div className={cn("grid", review && "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
        <div className="max-h-[560px] min-w-0 overflow-auto bg-background">
          <CodeEditor value={code} onChange={ignore} readOnly />
        </div>
        {review ? (
          <div className="border-t p-5 lg:border-l lg:border-t-0">
            <ReviewDetails review={review} passed={run?.passed ?? null} total={run?.total ?? null} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
