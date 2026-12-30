import { useEffect, useState } from "react";

// Sent as the session's "difficulty"; the backend passes it to Zara's prompt as-is.
export const LEVELS = [
  { value: "fresher", label: "Fresher", hint: "Fundamentals and how you think. Good for placements and first jobs." },
  { value: "mid-level", label: "Mid-level", hint: "Real-world trade-offs and things you've built." },
  { value: "senior", label: "Senior", hint: "Architecture, scale and leading decisions." },
] as const;
export type Level = (typeof LEVELS)[number]["value"];

const LEVEL_KEY = "devprep-level";

/** The level to practise at, remembered in this browser across the interview pages. */
export function useLevel(): [Level, (level: Level) => void] {
  const [level, setLevel] = useState<Level>("fresher");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LEVEL_KEY);
      if (LEVELS.some((l) => l.value === saved)) setLevel(saved as Level);
    } catch {
      /* storage unavailable: keep the default */
    }
  }, []);
  const choose = (next: Level) => {
    setLevel(next);
    try {
      localStorage.setItem(LEVEL_KEY, next);
    } catch {
      /* not essential */
    }
  };
  return [level, choose];
}
