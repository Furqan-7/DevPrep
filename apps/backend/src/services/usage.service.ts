import { prisma } from "@repo/database";

/**
 * Basic usage numbers: how often something happened each day, and nothing about who did
 * it. No user ids, addresses or cookies are involved.
 */

const EVENTS = [
    "signed_up",
    "interview_started",
    "interview_finished",
    "warm_up_finished",
    "report_created",
    "answer_retried",
    "coding_submitted",
    "resume_checked",
    "cover_letter_written",
] as const;
export type UsageEvent = (typeof EVENTS)[number];

/** Pages that are counted. Ids, role names, usernames and share links are never part of the count. */
const PAGES: [RegExp, string][] = [
    [/^\/$/, "/"],
    [/^\/(privacy|terms)$/, "/$1"],
    [/^\/auth\/(signin|signup)$/, "/auth/$1"],
    [/^\/r\/[^/]+$/, "/r/[token]"],
    [/^\/u\/[^/]+$/, "/u/[username]"],
    [/^\/dashboard$/, "/dashboard"],
    [/^\/dashboard\/(ai-interview|reports|coding|resume|applications|settings|profile)$/, "/dashboard/$1"],
    [/^\/dashboard\/ai-interview\/how-it-works$/, "/dashboard/ai-interview/how-it-works"],
    [/^\/dashboard\/ai-interview\/[^/]+$/, "/dashboard/ai-interview/[role]"],
    [/^\/dashboard\/ai-interview\/[^/]+\/session$/, "/dashboard/ai-interview/[role]/session"],
    [/^\/dashboard\/reports\/[^/]+$/, "/dashboard/reports/[id]"],
    [/^\/dashboard\/coding\/session$/, "/dashboard/coding/session"],
    [/^\/dashboard\/coding\/[^/]+$/, "/dashboard/coding/[slug]"],
];

/** The page a path belongs to, or null if it isn't one we count. */
export function pageOf(path: string): string | null {
    const clean = path.split(/[?#]/)[0]!.replace(/(.)\/$/, "$1");
    for (const [pattern, page] of PAGES) if (pattern.test(clean)) return clean.replace(pattern, page);
    return null;
}

function add(name: string) {
    const day = new Date(new Date().toISOString().slice(0, 10));
    // Counting must never slow down or break what is being counted
    prisma.usageCount
        .upsert({ where: { day_name: { day, name } }, create: { day, name, count: 1 }, update: { count: { increment: 1 } } })
        .catch((err: any) => console.warn("[usage]", err?.code ?? err?.message ?? err));
}

export const countUsage = (event: UsageEvent) => add(event);

export function countPageView(path: string) {
    const page = pageOf(path);
    if (page) add(`page ${page}`);
}

/** Totals over the last `days` days, largest first. */
export async function usageTotals(days: number) {
    const since = new Date(Date.now() - (days - 1) * 24 * 60 * 60 * 1000);
    since.setUTCHours(0, 0, 0, 0);
    const rows = await prisma.usageCount.groupBy({ by: ["name"], where: { day: { gte: since } }, _sum: { count: true } });
    const totals = rows.map((r) => ({ name: r.name, count: r._sum.count ?? 0 })).sort((a, b) => b.count - a.count);
    return {
        days,
        events: EVENTS.map((name) => ({ name, count: totals.find((t) => t.name === name)?.count ?? 0 })),
        pages: totals.filter((t) => t.name.startsWith("page ")).map((t) => ({ page: t.name.slice(5), count: t.count })),
    };
}
