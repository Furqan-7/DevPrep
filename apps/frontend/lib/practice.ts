/** Client for the coding problems and the coding interview (apps/backend coding.controller.ts, coding-interview.controller.ts). */

import api, { call } from "@/lib/api";
import type { RunOutcome } from "@/lib/runTests";

export interface CodingTest {
  args: unknown[];
  expected: unknown;
}

export type Language = "javascript" | "typescript" | "python";

export interface CodingProblem {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  statement: string[];
  constraints: string[];
  functionName: string;
  starterCode: string; // JavaScript
  starters: Record<Language, string>;
  exampleCount: number;
  tests: CodingTest[];
}

export interface CodeReview {
  score: number;
  verdict: string;
  timeComplexity: string;
  spaceComplexity: string;
  strengths: string[];
  improvements: string[];
  followUp: string;
}

export interface Submission {
  id: number;
  problem: string;
  language: string;
  code: string;
  passed: number;
  total: number;
  score: number;
  review: CodeReview;
  createdAt: string;
}

export const listCodingProblems = () => call(api.get<{ problems: CodingProblem[] }>("/api/coding/problems")).then((d) => d.problems);

export const listSubmissions = (problem?: string) =>
  call(api.get<{ submissions: Submission[] }>("/api/coding/submissions", { params: problem ? { problem } : undefined })).then((d) => d.submissions);

export const submitSolution = (input: { problem: string; language?: Language; code: string; passed: number; total: number }) =>
  call(api.post<{ submission: Submission }>("/api/coding/submissions", { language: "javascript", ...input })).then((d) => d.submission);

/* ───────── the coding interview ───────── */

/** What Zara is told about a test run. */
export interface TestRun {
  passed: number;
  total: number;
  /** The first test that failed. */
  failed?: { input: string; expected: string; got: string };
  /** Why the code didn't run at all. */
  error?: string;
}

/** The parts of a coding interview: explain a plan, write the code, then two questions about it. */
export const PLAN = 0;
export const CODE = 1;

export interface CodingInterview {
  id: number;
  problem: string; // slug
  level: string;
  status: string;
  step: number;
  /** Turns so far; the voice connection continues from this number. */
  turn: number;
  language: Language;
  code: string;
  talk: { from: "zara" | "you"; text: string }[];
  /** What Zara says when the candidate joins. */
  opening: string;
  /** Continuing an interview that was left. */
  resumed: boolean;
}

const INTERVIEWS = "/api/coding/interviews";

export const startCodingInterview = (input: { problem: string; level: string }) =>
  call(api.post<{ interview: CodingInterview }>(INTERVIEWS, input)).then((d) => d.interview);

export const getCodingInterview = (id: number) => call(api.get<{ interview: CodingInterview }>(`${INTERVIEWS}/${id}`)).then((d) => d.interview);

export const saveCodingWork = (id: number, work: { code: string; run?: TestRun }) => call(api.put(`${INTERVIEWS}/${id}/work`, { language: "javascript", ...work }));

/** Address of the interview room for a problem. */
export const codingInterviewHref = (problem: string) => `/dashboard/coding/session?${new URLSearchParams({ problem })}`;

/* ───────── display helpers ───────── */

/** Parameter names from the starter code's signature, for "nums = [2,7,11,15]" style examples. */
function paramNames(problem: CodingProblem): string[] {
  const m = problem.starterCode.match(new RegExp(`function ${problem.functionName}\\(([^)]*)\\)`));
  return m?.[1] ? m[1].split(",").map((s) => s.trim()) : [];
}

/** What a test puts in: "nums = [3,3]" and "target = 6". */
export function inputs(problem: CodingProblem, test: CodingTest): string[] {
  const names = paramNames(problem);
  return test.args.map((a, i) => `${names[i] ?? `arg${i + 1}`} = ${JSON.stringify(a)}`);
}

/** The result of running the code, as Zara needs it. */
export function toTestRun(problem: CodingProblem, outcome: RunOutcome): TestRun {
  const clip = (s: string) => (s.length > 300 ? `${s.slice(0, 300)}…` : s);
  const total = problem.tests.length;
  if ("error" in outcome) return { passed: 0, total, error: clip(outcome.error) };
  const passed = outcome.results.filter((r) => r.pass).length;
  const at = outcome.results.findIndex((r) => !r.pass);
  if (at === -1) return { passed, total };
  const test = problem.tests[at]!;
  const result = outcome.results[at]!;
  return { passed, total, failed: { input: clip(inputs(problem, test).join(", ")), expected: clip(JSON.stringify(test.expected)), got: clip(result.error ?? result.actual ?? "undefined") } };
}
