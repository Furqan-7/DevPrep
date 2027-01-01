import type { TestResult } from "@/lib/runTests";
import { cn } from "@/lib/utils";

/** One short bar per test, green when it passed. */
export const TestBars = ({ results }: { results: TestResult[] }) => (
  <span aria-hidden className="flex gap-1">
    {results.map((r, i) => (
      <span key={i} className={cn("h-1.5 w-5 rounded-full", r.pass ? "bg-success" : "bg-destructive")} />
    ))}
  </span>
);
