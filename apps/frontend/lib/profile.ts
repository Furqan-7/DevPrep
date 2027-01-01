/** Client for the profile page (apps/backend profile.controller.ts), and its dates and links. */

import api, { call } from "@/lib/api";
import type { Level } from "@/lib/settings";

export interface Skill {
  name: string;
  /** Average answer score out of 10; null when no interview has tested it yet. */
  score: number | null;
  answers: number;
}

export interface Badge {
  kind: "interviews" | "streak" | "score";
  at: number;
  label: string;
  earnedAt: string | null; // YYYY-MM-DD
}

export interface ScoredInterview {
  role: string; // role slug
  /** Coding interviews: the title of the problem. */
  problem: string | null;
  level: string;
  score: number | null;
  day: string; // YYYY-MM-DD
}

/** What a visitor of a public profile sees. */
export interface PublicProfile {
  name: string;
  handle: string | null;
  location: string | null;
  targetRole: string | null;
  level: Level | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  skills: Skill[];
  scores: { overall: number; technical: number; speaking: number; confidence: number; reports: number } | null;
  /** Scored coding interviews, out of 100; null before the first one. */
  coding: { interviews: number; average: number; best: number } | null;
  /** Today in the time zone the days are counted in. */
  today: string;
  days: { date: string; count: number }[];
  streak: { current: number; longest: number };
  badges: Badge[];
  best: ScoredInterview[];
}

/** The owner's own profile: all of the above, and what only they see. */
export interface Profile extends Omit<PublicProfile, "best"> {
  publicProfile: boolean;
  suggestedHandle: string | null;
  addedSkills: string[];
  next: { label: string; remaining: number } | null;
  recent: (ScoredInterview & { id: number; status: string })[];
  best: (ScoredInterview & { id: number })[];
}

export const getProfile = () =>
  call(api.get<{ profile: Profile }>("/api/account/profile", { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } })).then((d) => d.profile);

export const getPublicProfile = (username: string) => call(api.get<{ profile: PublicProfile }>(`/api/public/profiles/${encodeURIComponent(username)}`)).then((d) => d.profile);

/* ───────── username ───────── */

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 30;
export const SKILLS_MAX = 20;
export const HANDLE_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

/** The username as it is stored: lower case, without the @. */
export const cleanHandle = (typed: string) => typed.trim().replace(/^@/, "").toLowerCase();

/** What's wrong with a username, or "" when it can be saved. Whether it's free is up to the server. */
export function handleProblem(handle: string): string {
  if (handle.length < HANDLE_MIN || handle.length > HANDLE_MAX) return `Use ${HANDLE_MIN} to ${HANDLE_MAX} characters.`;
  return HANDLE_PATTERN.test(handle) ? "" : "Use letters and numbers, with single hyphens or underscores between them.";
}

/* ───────── skills ───────── */

/** Averages out of 10 where a skill counts as strong, and where it stops needing work. */
export const STRONG_FROM = 7.5;
export const FINE_FROM = 6;

/* ───────── days ───────── */

const DAY_MS = 86_400_000;
const keyOf = (t: number) => new Date(t).toISOString().slice(0, 10);

export interface GraphMonth {
  label: string;
  /** Weekday of the first day, 0 = Sunday. */
  lead: number;
  days: { date: string; count: number }[];
}

/** The last 12 months up to today, the current one last. Day keys have no time zone, so everything here is UTC. */
export function graphMonths(today: string, days: { date: string; count: number }[]): GraphMonth[] {
  const counts = new Map(days.map((d) => [d.date, d.count]));
  const now = new Date(today);
  return Array.from({ length: 12 }, (_, i) => {
    const first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1);
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 10 + i, 1);
    const list = [];
    for (let t = first; t < next && t <= now.getTime(); t += DAY_MS) list.push({ date: keyOf(t), count: counts.get(keyOf(t)) ?? 0 });
    return { label: new Date(first).toLocaleDateString(undefined, { month: "short", timeZone: "UTC" }), lead: new Date(first).getUTCDay(), days: list };
  });
}

/** "Today", "Yesterday", "27 Dec", or "27 Dec 2025" in another year. */
export function dayLabel(day: string, today: string): string {
  const ago = Math.round((Date.parse(today) - Date.parse(day)) / DAY_MS);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return new Date(day).toLocaleDateString(undefined, { day: "numeric", month: "short", year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric", timeZone: "UTC" });
}

/* ───────── links ───────── */

/** A short name for a link: the account on GitHub or LinkedIn, and the address anywhere else. */
export function linkLabel(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const path = decodeURIComponent(u.pathname).replace(/^\/|\/$/g, "");
    if ((host === "github.com" || host === "linkedin.com" || host.endsWith(".linkedin.com")) && path) return path;
    return path ? `${host}/${path}` : host;
  } catch {
    return url;
  }
}
