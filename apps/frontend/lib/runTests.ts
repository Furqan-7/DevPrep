/**
 * Runs a coding-round solution against its tests in a Web Worker, so a bad solution (an
 * infinite loop, a thrown error) can't freeze or break the page. TypeScript has its types
 * removed and runs as JavaScript; Python runs in Pyodide.
 */

import type { CodingTest, Language } from "@/lib/practice";

export interface TestResult {
  pass: boolean;
  actual?: string; // JSON of the returned value
  error?: string;
  ms?: number;
}

export type RunOutcome = { results: TestResult[] } | { error: string };

const TIME_LIMIT_MS = 4000;
const PYTHON_LOAD_LIMIT_MS = 60_000; // about 5 MB the first time, then cached by the browser

// Plain JS so it can run from a Blob URL. Values are compared structurally, like JSON.
const WORKER_SOURCE = `
const equal = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => equal(a[k], b[k]));
};
const show = (v) => (v === undefined ? "undefined" : JSON.stringify(v));
self.onmessage = (e) => {
  const { code, functionName, tests } = e.data;
  let fn;
  try {
    fn = new Function('"use strict";\\n' + code + '\\n;return typeof ' + functionName + ' === "function" ? ' + functionName + ' : undefined;')();
  } catch (err) {
    self.postMessage({ error: String(err && err.message ? err.message : err) });
    return;
  }
  if (!fn) {
    self.postMessage({ error: "Define a function named " + functionName + "." });
    return;
  }
  const results = tests.map((t) => {
    const start = performance.now();
    try {
      const actual = fn(...structuredClone(t.args));
      return { pass: equal(actual, t.expected), actual: show(actual), ms: performance.now() - start };
    } catch (err) {
      return { pass: false, error: String(err && err.message ? err.message : err) };
    }
  });
  self.postMessage({ results });
};
`;

export async function runTests(code: string, functionName: string, tests: CodingTest[], language: Language = "javascript"): Promise<RunOutcome> {
  if (language === "python") return runPython(code, functionName, tests);
  if (language === "javascript") return runJavaScript(code, functionName, tests);
  const { transform } = await import("sucrase");
  try {
    return await runJavaScript(transform(code, { transforms: ["typescript"], disableESTransforms: true }).code, functionName, tests);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Your code couldn't be read." };
  }
}

function runJavaScript(code: string, functionName: string, tests: CodingTest[]): Promise<RunOutcome> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const done = (outcome: RunOutcome) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(outcome);
    };
    const timer = setTimeout(() => done({ error: `Stopped after ${TIME_LIMIT_MS / 1000} seconds. Check for an infinite loop.` }), TIME_LIMIT_MS);
    worker.onmessage = (e: MessageEvent<RunOutcome>) => done(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      done({ error: e.message || "Your code couldn't run." });
    };
    worker.postMessage({ code, functionName, tests });
  });
}

/* ───────── Python ───────── */

// Every run gets fresh globals. Results travel as JSON, so tuples compare equal to lists.
const PYTHON_RUNNER = `
import json, sys, time, traceback

def _where(err):
    line = err.lineno if isinstance(err, SyntaxError) and err.filename == "solution.py" else None
    for frame in traceback.extract_tb(err.__traceback__):
        if frame.filename == "solution.py":
            line = frame.lineno
    text = err.msg if isinstance(err, SyntaxError) else str(err)
    message = type(err).__name__ + (": " + text if text else "")
    return message + (f" (line {line})" if line else "")

def _run(code, name, tests):
    scope = {"__name__": "solution"}
    exec("import collections, functools, heapq, itertools, math, bisect\\nfrom collections import *\\nfrom typing import *", scope)
    try:
        exec(compile(code, "solution.py", "exec"), scope)
    except BaseException as err:
        return json.dumps({"error": _where(err)})
    fn = scope.get(name)
    if not callable(fn):
        return json.dumps({"error": f"Define a function named {name}."})
    results = []
    for args in json.loads(tests):
        start = time.perf_counter()
        try:
            value = fn(*args)
            ms = (time.perf_counter() - start) * 1000
            try:
                results.append({"value": json.dumps(value, allow_nan=False), "ms": ms})
            except (TypeError, ValueError):
                results.append({"error": f"Returned a {type(value).__name__}, which can't be compared. Return a number, string, bool or list."})
        except BaseException as err:
            results.append({"error": _where(err)})
    return json.dumps({"results": results})
`;

const PYTHON_WORKER_SOURCE = `
let run;
const ready = (async () => {
  const { loadPyodide } = await import(BASE + "pyodide.mjs");
  const python = await loadPyodide({ indexURL: BASE, stdout: () => {}, stderr: () => {} });
  python.runPython(RUNNER);
  run = python.globals.get("_run");
})();
ready.then(() => self.postMessage({ ready: true }), (err) => self.postMessage({ failed: String(err) }));
self.onmessage = async (e) => {
  await ready;
  self.postMessage({ output: run(e.data.code, e.data.functionName, e.data.args) });
};
`;

interface PythonWorker {
  worker: Worker;
  ready: Promise<void>;
}
let python: PythonWorker | null = null;

function stopPython() {
  python?.worker.terminate();
  python = null;
}

/** Starts Python, or returns the one already running. Call early to have it ready for the first run. */
export function preparePython(): Promise<void> {
  if (python) return python.ready;
  const source = `const BASE = ${JSON.stringify(`${window.location.origin}/python/`)};\nconst RUNNER = ${JSON.stringify(PYTHON_RUNNER)};\n${PYTHON_WORKER_SOURCE}`;
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url, { type: "module" });
  const ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), PYTHON_LOAD_LIMIT_MS);
    const settle = (error?: string) => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      if (error) reject(new Error(error));
      else resolve();
    };
    worker.onmessage = (e: MessageEvent<{ ready?: boolean; failed?: string }>) => settle(e.data.failed);
    worker.onerror = (e) => settle(e.message || "Python couldn't start");
  });
  python = { worker, ready };
  ready.catch(stopPython); // the next run tries again
  return ready;
}

/** Same rules as the JavaScript runner: compared by structure. */
function equal(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  return false;
}

async function runPython(code: string, functionName: string, tests: CodingTest[]): Promise<RunOutcome> {
  try {
    await preparePython();
  } catch {
    return { error: "Python couldn't be loaded. Check your connection and run it again." };
  }
  const { worker } = python!;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      stopPython(); // the only way to end an infinite loop
      resolve({ error: `Stopped after ${TIME_LIMIT_MS / 1000} seconds. Check for an infinite loop.` });
    }, TIME_LIMIT_MS);
    worker.onmessage = (e: MessageEvent<{ output: string }>) => {
      clearTimeout(timer);
      const output = JSON.parse(e.data.output) as { error: string } | { results: ({ value: string; ms: number } | { error: string })[] };
      if ("error" in output) return resolve(output);
      resolve({
        results: output.results.map((r, i) =>
          "error" in r ? { pass: false, error: r.error } : { pass: equal(JSON.parse(r.value), tests[i]!.expected), actual: r.value, ms: r.ms },
        ),
      });
    };
    worker.onerror = (e) => {
      e.preventDefault();
      clearTimeout(timer);
      stopPython();
      resolve({ error: e.message || "Your code couldn't run." });
    };
    worker.postMessage({ code, functionName, args: JSON.stringify(tests.map((t) => t.args)) });
  });
}
