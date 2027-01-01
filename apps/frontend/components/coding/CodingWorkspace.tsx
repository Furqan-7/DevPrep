"use client";

/**
 * Coding workspace: the problem on the left; the editor, test results and actions on the
 * right. "Run tests" runs the code in the browser; "Get a review" runs it again and sends the
 * code with its result for an AI review. Drafts are kept per problem in localStorage.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Play } from "lucide-react";
import { toast } from "sonner";
import { AppPage, EmptyState } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { ApiError, signInHref } from "@/lib/api";
import { codingInterviewHref, listCodingProblems, listSubmissions, submitSolution, type CodingProblem, type Submission } from "@/lib/practice";
import { runTests, type RunOutcome } from "@/lib/runTests";
import { cn } from "@/lib/utils";
import { CodeEditor } from "./CodeEditor";
import { ProblemPanel } from "./ProblemPanel";
import { TestBars } from "./TestBars";

const draftKey = (slug: string) => `devprep-code-${slug}`;

export function CodingWorkspace({ slug }: { slug: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState<CodingProblem | null | undefined>(undefined);
  const [code, setCode] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [tab, setTab] = useState("problem");
  const signedIn = useRef(false);

  useEffect(() => {
    signedIn.current = !!localStorage.getItem("token");
    let alive = true;
    listCodingProblems()
      .then((all) => {
        if (!alive) return;
        const p = all.find((x) => x.slug === slug) ?? null;
        setProblem(p);
        if (p) setCode(localStorage.getItem(draftKey(slug)) ?? p.starterCode);
      })
      .catch(() => alive && setProblem(null));
    if (signedIn.current) {
      listSubmissions(slug)
        .then((s) => alive && setSubmissions(s))
        .catch(() => {}); // history is optional here
    }
    return () => {
      alive = false;
    };
  }, [slug]);

  const onChange = useCallback(
    (value: string) => {
      setCode(value);
      try {
        localStorage.setItem(draftKey(slug), value);
      } catch {
        /* drafts are a convenience */
      }
    },
    [slug],
  );

  const run = async () => {
    if (!problem) return null;
    const result = await runTests(code, problem.functionName, problem.tests);
    setOutcome(result);
    return result;
  };

  const onRun = async () => {
    setBusy("run");
    await run();
    setBusy(null);
  };

  const onSubmit = async () => {
    if (!problem) return;
    if (!signedIn.current) return router.push(signInHref(`/dashboard/coding/${slug}`));
    setBusy("submit");
    const result = await run();
    if (!result || "error" in result) {
      setBusy(null);
      toast.error("Fix the error before submitting.");
      return;
    }
    try {
      const submission = await submitSolution({ problem: slug, code, passed: result.results.filter((r) => r.pass).length, total: result.results.length });
      setSubmissions((s) => [submission, ...s]);
      setTab("review");
    } catch (err) {
      if (err instanceof ApiError && err.kind === "auth") return router.push(signInHref(`/dashboard/coding/${slug}`));
      toast.error(err instanceof ApiError ? err.message : "Couldn't review your code. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const reset = () => {
    if (!problem) return;
    onChange(problem.starterCode);
    setOutcome(null);
  };

  const passed = useMemo(() => (outcome && "results" in outcome ? outcome.results.filter((r) => r.pass).length : 0), [outcome]);

  if (problem === null) {
    return (
      <AppPage>
        <EmptyState title="Problem not found" body="It may have been renamed. Pick one from the list.">
          <Button asChild variant="outline">
            <Link href="/dashboard/coding">All problems</Link>
          </Button>
        </EmptyState>
      </AppPage>
    );
  }

  const total = outcome && "results" in outcome ? outcome.results.length : 0;
  const allPassed = total > 0 && passed === total;

  return (
    <AppPage className="max-w-[1480px] pb-5 pt-4">
      <Toaster position="bottom-center" />
      {/* header bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="outline">
          <Link href="/dashboard/coding?on=own">All problems</Link>
        </Button>
        {problem ? (
          <ul aria-label="About this problem" className="m-0 flex list-none gap-1.5 p-0">
            {[problem.topic, problem.difficulty].map((t) => (
              <li key={t} className="rounded-md border border-border-strong px-2 py-0.5 text-[12px] leading-[18px] text-secondary-foreground">
                {t}
              </li>
            ))}
          </ul>
        ) : (
          <Skeleton className="h-6 w-48 rounded-md" />
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button asChild variant="ghost">
            <Link href={codingInterviewHref(slug)}>Do it with Zara</Link>
          </Button>
          <Button onClick={onSubmit} disabled={!!busy || !problem} loading={busy === "submit"}>
            Get a review
          </Button>
        </div>
      </div>

      {!problem ? (
        <Skeleton className="mt-3 h-[calc(100dvh-158px)] rounded-xl" />
      ) : (
        <div className="mt-3 grid gap-3 lg:h-[calc(100dvh-158px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <section className="flex min-h-[420px] flex-col overflow-hidden rounded-xl border border-border bg-card lg:min-h-0">
            <ProblemPanel problem={problem} submissions={submissions} tab={tab} onTab={setTab} />
          </section>

          <section className="flex min-h-[560px] flex-col overflow-hidden rounded-xl border border-border bg-background lg:min-h-0">
            <div className="flex h-[46px] shrink-0 items-center justify-between border-b border-border bg-card px-3">
              <span className="px-1 text-[12px] font-medium text-secondary-foreground">JavaScript</span>
              <span className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={reset}>
                  Start over
                </Button>
                <Button variant="outline" size="sm" onClick={onRun} disabled={!!busy} loading={busy === "run"}>
                  {busy === "run" ? null : <Play />} Run tests
                </Button>
              </span>
            </div>
            <div className="min-h-[260px] flex-1 overflow-hidden">
              <CodeEditor value={code} onChange={onChange} />
            </div>

            <div className="max-h-[42%] min-h-[128px] overflow-y-auto border-t border-border bg-card">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5">
                <span className="flex items-center gap-2 text-[13px] font-medium" aria-live="polite">
                  {!outcome ? (
                    "Tests"
                  ) : "error" in outcome ? (
                    <span className="text-destructive">Couldn&rsquo;t run</span>
                  ) : (
                    <span className={allPassed ? "text-success" : "text-warning"}>
                      {passed}/{total} tests passed
                    </span>
                  )}
                </span>
                {outcome && "results" in outcome ? <TestBars results={outcome.results} /> : null}
              </div>
              {outcome && "error" in outcome ? (
                <pre className="m-3 whitespace-pre-wrap rounded-lg border border-destructive/20 bg-destructive/[0.06] px-3 py-2.5 font-mono text-[12px] text-destructive">{outcome.error}</pre>
              ) : outcome ? (
                <ol className="m-0 grid list-none gap-1.5 p-3">
                  {outcome.results.map((r, i) => {
                    const test = problem.tests[i]!;
                    return (
                      <li key={i} className={cn("rounded-lg border px-3 py-2 font-mono text-[12px]", r.pass ? "border-border bg-muted/40" : "border-destructive/20 bg-destructive/[0.04]")}>
                        <div className="flex items-center gap-2">
                          {r.pass ? <CircleCheck className="size-3.5 text-success" /> : <CircleX className="size-3.5 text-destructive" />}
                          <span className={cn(r.pass ? "text-secondary-foreground" : "text-foreground")}>Test {i + 1}</span>
                          {r.ms !== undefined ? <span className="ml-auto text-muted-foreground">{r.ms < 1 ? "<1" : Math.round(r.ms)} ms</span> : null}
                        </div>
                        {!r.pass ? (
                          <div className="mt-1.5 grid gap-0.5 pl-[22px] text-secondary-foreground">
                            <span>
                              <span className="text-muted-foreground">input </span>
                              {test.args.map((a) => JSON.stringify(a)).join(", ")}
                            </span>
                            <span>
                              <span className="text-muted-foreground">expected </span>
                              {JSON.stringify(test.expected)}
                            </span>
                            <span>
                              <span className="text-muted-foreground">{r.error ? "error " : "got "}</span>
                              <span className={r.error ? "text-destructive" : undefined}>{r.error ?? r.actual}</span>
                            </span>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="m-0 px-4 py-3 text-[12px] text-muted-foreground">Run your code against {problem.tests.length} tests. “Get a review” runs them again and checks how good the code is.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </AppPage>
  );
}
