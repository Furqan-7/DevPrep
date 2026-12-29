import { prisma } from "@repo/database";
import { dayKey } from "../lib/request";

/**
 * The days someone practised. Only interviews count: a day has one once a question was
 * answered. The overview, the profile and the streak all read their days from here, so
 * they always agree. Days are YYYY-MM-DD keys in the person's time zone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const YEAR_DAYS = 371; // 53 weeks, one full heatmap

/** Moves a day key by a number of days. */
export const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

/** When each of the user's interviews started, oldest first. */
export async function loadPracticeTimes(userId: number): Promise<Date[]> {
    // currentQues moves past 0 with the first answer: opening an interview isn't practice yet
    const sessions = await prisma.interviewSession.findMany({ where: { userId, currentQues: { gt: 0 } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } });
    return sessions.map((s) => s.createdAt);
}

/** Interviews per day. */
export function countDays(times: Date[], timeZone: string): Map<string, number> {
    const days = new Map<string, number>();
    for (const t of times) {
        const key = dayKey(t, timeZone);
        days.set(key, (days.get(key) ?? 0) + 1);
    }
    return days;
}

/** The days of the last `length` days, oldest first. */
export function since(days: Map<string, number>, today: string, length: number) {
    const first = addDays(today, 1 - length);
    return [...days.entries()]
        .filter(([date]) => date >= first)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Current and longest run of days in a row. A run stays current until a full day is
 * missed. `reached` is the day each run length was first reached.
 */
export function streaksOf(days: ReadonlyMap<string, unknown>, today: string) {
    const reached = new Map<number, string>();
    let longest = 0;
    let run = 0;
    let previous = "";
    for (const day of [...days.keys()].sort()) {
        run = previous && addDays(previous, 1) === day ? run + 1 : 1;
        if (run > longest) {
            longest = run;
            reached.set(run, day);
        }
        previous = day;
    }
    let current = 0;
    for (let day = days.has(today) ? today : addDays(today, -1); days.has(day); day = addDays(day, -1)) current++;
    return { current, longest, reached };
}
