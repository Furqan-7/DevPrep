"use client";

/** Left side of the coding workspace: the problem statement, the latest review and past submissions. */

import { ArrowRight, Check, Clock3, HardDrive, MessageCircleQuestion } from "lucide-react";
import { Ring } from "@/components/app/kit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/interview/report";
import { DIFFICULTY_CHIP, type CodingProblem, type Submission } from "@/lib/practice";
import { cn } from "@/lib/utils";

/** Parameter names from the starter code's signature, for "nums = [2,7,11,15]" style examples. */
function paramNames(problem: CodingProblem): string[] {
  const m = problem.starterCode.match(new RegExp(`function ${problem.functionName}\\(([^)]*)\\)`));
  return m?.[1] ? m[1].split(",").map((s) => s.trim()) : [];
}

const json = (v: unknown) => JSON.stringify(v);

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
  const names = paramNames(problem);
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
        <h2 className="m-0 text-[20px] font-medium tracking-[-0.04em]">{problem.title}</h2>
        <p className="m-0 mt-2 flex items-center gap-2 text-[12px]">
          <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", DIFFICULTY_CHIP[problem.difficulty])}>{problem.difficulty}</span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">{problem.topic}</span>
        </p>
        <div className="mt-5 grid gap-3 text-[13px] leading-[1.6] text-secondary-foreground">
          {problem.statement.map((p) => (
            <p key={p} className="m-0">
              {p}
            </p>
          ))}
        </div>

        {problem.tests.slice(0, problem.exampleCount).map((t, i) => (
          <div key={i} className="mt-5">
            <h3 className="m-0 text-[12px] font-medium text-secondary-foreground">Example {i + 1}</h3>
            <pre className="m-0 mt-2 overflow-x-auto rounded-lg border border-border bg-background px-3.5 py-3 font-mono text-[12px] leading-[1.6] text-secondary-foreground">
              <span className="text-muted-foreground">Input: </span>
              {t.args.map((a, j) => `${names[j] ?? `arg${j + 1}`} = ${json(a)}`).join(", ")}
              {"\n"}
              <span className="text-muted-foreground">Output: </span>
              {json(t.expected)}
            </pre>
          </div>
        ))}

        <h3 className="m-0 mt-6 text-[12px] font-medium text-secondary-foreground">Constraints</h3>
        <ul className="m-0 mt-2 grid list-none gap-1.5 p-0 font-mono text-[12px] text-secondary-foreground">
          {problem.constraints.map((c) => (
            <li key={c} className="w-fit rounded-md bg-muted px-2 py-1">
              {c}
            </li>
          ))}
        </ul>
      </TabsContent>

      <TabsContent value="review" className="min-h-0 overflow-y-auto px-5 py-5">
        {latest ? <Review submission={latest} /> : null}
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

function Review({ submission }: { submission: Submission }) {
  const { review } = submission;
  const allPassed = submission.passed === submission.total;
  const color = review.score >= 8 ? "var(--success)" : review.score >= 5 ? "var(--chart-1)" : "var(--warning)";
  return (
    <div>
      <div className="flex items-center gap-4 rounded-xl border border-border bg-muted/40 p-4">
        <Ring value={review.score * 10} size={60} stroke={5} color={color}>
          <span className="text-[15px]">{review.score}</span>
        </Ring>
        <div className="min-w-0">
          <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium", allPassed ? "bg-success/10 text-success" : "bg-warning/10 text-warning")}>
            {submission.passed}/{submission.total} tests passed
          </span>
          <p className="m-0 mt-1.5 text-[13px] font-medium leading-[1.5] text-foreground">{review.verdict}</p>
        </div>
      </div>
      {!allPassed ? <p className="m-0 mt-2.5 text-[12px] text-muted-foreground">Solutions that fail a test are capped at 5/10.</p> : null}

      <dl className="m-0 mt-4 grid grid-cols-2 gap-2.5">
        {(
          [
            ["Time", review.timeComplexity, Clock3],
            ["Space", review.spaceComplexity, HardDrive],
          ] as const
        ).map(([k, v, Icon]) => (
          <div key={k} className="rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <dt className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <Icon className="size-3.5" /> {k}
            </dt>
            <dd className="m-0 mt-1 font-mono text-[13px] text-foreground">{v}</dd>
          </div>
        ))}
      </dl>

      <ReviewList title="What worked" items={review.strengths} good />
      <ReviewList title="To improve" items={review.improvements} />

      <div className="mt-5 rounded-lg border border-border bg-muted/40 px-4 py-3.5">
        <p className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
          <MessageCircleQuestion className="size-3.5 text-info" /> The interviewer would ask next
        </p>
        <p className="m-0 mt-1.5 text-[13px] leading-[1.5] text-foreground">{review.followUp}</p>
      </div>
    </div>
  );
}

function ReviewList({ title, items, good = false }: { title: string; items: string[]; good?: boolean }) {
  if (!items.length) return null;
  return (
    <>
      <h3 className="m-0 mt-5 text-[12px] font-medium text-secondary-foreground">{title}</h3>
      <ul className="m-0 mt-2 grid list-none gap-2 p-0 text-[13px] leading-[1.55] text-secondary-foreground">
        {items.map((s) => (
          <li key={s} className="flex gap-2.5">
            <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full", good ? "bg-success/15 text-success" : "bg-warning/15 text-warning")}>
              {good ? <Check className="size-2.5" /> : <ArrowRight className="size-2.5" />}
            </span>
            {s}
          </li>
        ))}
      </ul>
    </>
  );
}
