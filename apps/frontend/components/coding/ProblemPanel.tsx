"use client";

/** Left side of the coding workspace: the problem statement, the latest review and past submissions. */

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/interview/report";
import type { CodingProblem, Submission } from "@/lib/practice";
import { cn } from "@/lib/utils";
import { ProblemText } from "./ProblemText";
import { ReviewDetails } from "./ReviewDetails";

export function ProblemPanel({
  problem,
  submissions,
  tab,
  onTab,
}: {
  problem: CodingProblem;
  submissions: Submission[];
  tab: string;
  onTab: (tab: string) => void;
}) {
  const latest = submissions[0];

  return (
    <Tabs value={tab} onValueChange={onTab} className="flex min-h-0 flex-col gap-0">
      <div className="border-b border-border px-3 py-2">
        <TabsList className="p-0.5">
          <TabsTrigger value="problem">Problem</TabsTrigger>
          <TabsTrigger value="review" disabled={!latest}>
            Review
          </TabsTrigger>
          <TabsTrigger value="submissions" disabled={!submissions.length}>
            Submissions{submissions.length ? ` (${submissions.length})` : ""}
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="problem" className="min-h-0 overflow-y-auto px-5 py-5">
        <ProblemText problem={problem} />
      </TabsContent>

      <TabsContent value="review" className="min-h-0 overflow-y-auto px-5 py-5">
        {latest ? <ReviewDetails review={latest.review} passed={latest.passed} total={latest.total} /> : null}
      </TabsContent>

      <TabsContent value="submissions" className="min-h-0 overflow-y-auto">
        <ul className="m-0 list-none p-0">
          {submissions.map((s) => (
            <li key={s.id} className="border-b border-border px-5 py-3.5">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className={cn("flex items-center gap-2 font-medium", s.passed === s.total ? "text-success" : "text-warning")}>
                  <span className={cn("size-1.5 rounded-full", s.passed === s.total ? "bg-success" : "bg-warning")} />
                  {s.passed}/{s.total} tests passed
                </span>
                <span className="font-medium tabular text-foreground">{s.score}/10</span>
              </div>
              <p className="m-0 mt-1 text-[12px] text-muted-foreground">
                {formatDate(s.createdAt)} · {s.review.verdict}
              </p>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}
