"use client";

/** A problem as people read it: title, what to do, examples and limits. */

import { memo } from "react";
import { inputs, type CodingProblem } from "@/lib/practice";

const heading = "m-0 mt-5 text-[12px] font-medium text-secondary-foreground";

export const ProblemText = memo(function ProblemText({ problem }: { problem: CodingProblem }) {
  return (
    <>
      <h1 className="m-0 text-balance text-[20px] font-medium leading-[26px] tracking-[-0.03em]">{problem.title}</h1>
      <div className="mt-3 grid gap-2.5 text-[13px] leading-[1.6] text-secondary-foreground">
        {problem.statement.map((p) => (
          <p key={p} className="m-0">
            {p}
          </p>
        ))}
      </div>
      {problem.tests.slice(0, problem.exampleCount).map((t, i) => (
        <section key={i}>
          <h2 className={heading}>Example {i + 1}</h2>
          <dl className="m-0 mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-lg border bg-background px-3.5 py-3 font-mono text-[12px] leading-[1.65] text-secondary-foreground">
            <dt className="text-muted-foreground">Input</dt>
            <dd className="m-0 break-words">
              {inputs(problem, t).map((input, n, all) => (
                // kept in one piece, so "target = 9" doesn't break after the "="
                <span key={input} className="mr-[1ch] inline-block max-w-full">
                  {input}
                  {n < all.length - 1 ? "," : ""}
                </span>
              ))}
            </dd>
            <dt className="text-muted-foreground">Output</dt>
            <dd className="m-0 break-words">{JSON.stringify(t.expected)}</dd>
          </dl>
        </section>
      ))}
      <h2 className={heading}>Limits</h2>
      <ul className="m-0 mt-2 grid list-none gap-1 p-0 text-[13px] leading-5 text-secondary-foreground">
        {problem.constraints.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </>
  );
});
