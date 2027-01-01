"use client";

/** Middle of the coding interview: the editor, and under it the result of the last test run. */

import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toTestRun, type CodingProblem } from "@/lib/practice";
import type { RunOutcome } from "@/lib/runTests";
import { cn } from "@/lib/utils";
import { CodeEditor } from "../CodeEditor";
import { TestBars } from "../TestBars";

export function EditorPanel({
  problem,
  code,
  onChange,
  locked,
  outcome,
  running,
  onRun,
  done,
  className,
}: {
  problem: CodingProblem;
  code: string;
  onChange: (code: string) => void;
  /** Before the interview starts and after it ends. */
  locked: boolean;
  outcome: RunOutcome | null;
  running: boolean;
  onRun: () => void;
  /** "I'm done", while the code is being written. */
  done?: { onClick: () => void; busy: boolean; disabled: boolean };
  className?: string;
}) {
  return (
    <section aria-label="Your code" className={cn("flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="flex h-[46px] shrink-0 items-center justify-between gap-3 border-b px-3">
        <span className="px-1 text-[12px] font-medium text-secondary-foreground">JavaScript</span>
        <span className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onRun} disabled={locked} loading={running}>
            {running ? null : <Play />} Run tests
          </Button>
          {done ? (
            <Button size="sm" onClick={done.onClick} loading={done.busy} disabled={done.disabled}>
              I&rsquo;m done
            </Button>
          ) : null}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden bg-background">
        <CodeEditor value={code} onChange={onChange} readOnly={locked} />
      </div>
      <Result problem={problem} outcome={outcome} />
    </section>
  );
}

function Result({ problem, outcome }: { problem: CodingProblem; outcome: RunOutcome | null }) {
  const run = outcome && toTestRun(problem, outcome);
  return (
    <div className="max-h-[35%] shrink-0 overflow-y-auto border-t px-4 py-3 text-[13px] leading-5" aria-live="polite">
      {!run ? (
        <p className="m-0 text-muted-foreground">Run the tests to check your code.</p>
      ) : run.error ? (
        <>
          <p className="m-0 font-medium">Your code didn&rsquo;t run</p>
          <p className="m-0 mt-2 whitespace-pre-wrap break-words font-mono text-[12px] text-destructive">{run.error}</p>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <span className="font-medium">{run.failed ? `${run.passed} of ${run.total} tests passed` : `All ${run.total} tests passed`}</span>
            {outcome && "results" in outcome ? <TestBars results={outcome.results} /> : null}
          </div>
          {run.failed ? (
            <dl className="m-0 mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[12px] text-secondary-foreground [&_dd]:m-0 [&_dd]:min-w-0 [&_dd]:break-words [&_dt]:text-muted-foreground [&>div]:flex [&>div]:min-w-0 [&>div]:gap-2">
              <div>
                <dt>Input</dt>
                <dd>{run.failed.input}</dd>
              </div>
              <div>
                <dt>Expected</dt>
                <dd>{run.failed.expected}</dd>
              </div>
              <div>
                <dt>Got</dt>
                <dd className="text-destructive">{run.failed.got}</dd>
              </div>
            </dl>
          ) : null}
        </>
      )}
    </div>
  );
}
