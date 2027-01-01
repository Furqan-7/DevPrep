import { useCallback, useEffect, useRef } from "react";
import { ApiError } from "@/lib/api";
import { saveCodingWork, type TestRun } from "@/lib/practice";

const SAVE_EVERY_MS = 3000;

interface Work {
  code: string;
  run?: TestRun;
}

const draftKey = (id: number) => `devprep-coding-interview-${id}`;
const forgetDraft = (id: number) => {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {
    /* drafts are a convenience */
  }
};

/** Code that was typed but never reached the server, e.g. because the page was closed offline. */
export function unsavedCode(id: number): string | null {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
}

/**
 * Keeps Zara's copy of the editor up to date: every few seconds while typing, and right away
 * with a test result or before she is told something. Saves go out one at a time, in order.
 */
export function useCodingWork() {
  const id = useRef<number | null>(null);
  const waiting = useRef<Work[]>([]);
  const sending = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const send = useCallback(async (): Promise<boolean> => {
    while (waiting.current.length) {
      const session = id.current;
      if (session === null) return false;
      const work = waiting.current[0]!;
      try {
        await saveCodingWork(session, work);
      } catch (err) {
        // The interview has finished or is gone: nothing to keep up to date
        if (err instanceof ApiError && (err.kind === "conflict" || err.kind === "not_found")) {
          waiting.current = [];
          forgetDraft(session);
        }
        return false;
      }
      if (waiting.current[0] === work) waiting.current.shift();
    }
    if (id.current !== null) forgetDraft(id.current);
    return true;
  }, []);

  /** Sends what is waiting. False when it didn't arrive; it is tried again with the next change. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    sending.current ??= send().finally(() => {
      sending.current = null;
    });
    const sent = await sending.current;
    // A test run belongs to the code before it; anything typed meanwhile follows in the next round
    if (!sent && waiting.current.length && !timer.current) timer.current = setTimeout(() => void flush(), SAVE_EVERY_MS);
    return sent;
  }, [send]);

  const save = useCallback(
    (work: Work) => {
      const last = waiting.current.at(-1);
      // Newer code replaces code that hasn't been sent, but never a test result
      if (last && !last.run && !(sending.current && waiting.current.length === 1)) waiting.current.pop();
      waiting.current.push(work);
      try {
        if (id.current !== null) localStorage.setItem(draftKey(id.current), work.code);
      } catch {
        /* drafts are a convenience */
      }
      if (!work.run) timer.current ??= setTimeout(() => void flush(), SAVE_EVERY_MS);
    },
    [flush],
  );

  const open = useCallback((session: number) => {
    id.current = session;
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (waiting.current.length) void send();
    },
    [send],
  );

  return { open, save, flush };
}
