"use client";

import Link from "next/link";
import { Card, scoreColor } from "@/components/app/kit";
import type { Insights } from "@/lib/insights";
import { roleTitle } from "@/lib/interview/report";

const label = (score: number) => (score >= 80 ? "Interview-ready" : score >= 60 ? "Getting close" : "Keep practising");

/** How ready someone is for each of the (up to four) roles they practised last. */
export function Readiness({ readiness }: { readiness: Insights["readiness"] }) {
  return (
    <Card title="Readiness by role" aside="Last 3 reports of each" className="overflow-hidden">
      {/* the gaps are the lines; a last role on its own takes the whole row */}
      <ul className="m-0 grid list-none gap-px border-t bg-border p-0 @lg:grid-cols-2 @lg:[&>li:last-child:nth-child(odd)]:col-span-2">
        {readiness.slice(0, 4).map((r) => (
          <li key={r.role} className="bg-card">
            <Link href={`/dashboard/ai-interview/${r.role}`} className="flex items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium leading-5">{roleTitle(r.role)}</span>
                <span className="block text-[12px] leading-4 text-muted-foreground">{label(r.score)}</span>
              </span>
              <span className="text-[15px] font-medium tabular" style={{ color: scoreColor(r.score) }}>
                {r.score}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
