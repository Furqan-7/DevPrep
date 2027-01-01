import { prisma } from "@repo/database";
import type { NextFunction, Request, Response } from "express";
import { userIdOf } from "../lib/request";

/**
 * How many interviews can be held in a day. Each one costs money (the model, speech recognition
 * and Zara's voice), so neither one person nor one busy day should use up the month. To change a
 * limit, set DAILY_INTERVIEWS_PER_PERSON or DAILY_INTERVIEWS on the server and restart it.
 */

const setting = (name: string, fallback: number) => {
    const n = Number(process.env[name]?.trim() || NaN);
    return Number.isInteger(n) && n >= 0 ? n : fallback;
};
export const perPerson = () => setting("DAILY_INTERVIEWS_PER_PERSON", 5);
export const perDay = () => setting("DAILY_INTERVIEWS", 200);

/** The day starts at midnight UTC. */
const startOfDay = () => new Date(new Date().toISOString().slice(0, 10));

/** Opening an interview and leaving without an answer costs next to nothing, so it doesn't count. */
const heldToday = () => ({ createdAt: { gte: startOfDay() }, questions: { some: { answer: { not: null } } } });

// Interviews of today that were deleted, by user. They still count, or deleting one would buy another
let deleted = { day: 0, byUser: new Map<number, number>() };
function deletedToday() {
    const day = startOfDay().getTime();
    if (deleted.day !== day) deleted = { day, byUser: new Map() };
    return deleted.byUser;
}

/** Call before deleting a user's interviews. */
export async function keepCountOf(where: { userId: number; id?: number }) {
    const count = await prisma.interviewSession.count({ where: { ...where, ...heldToday() } });
    if (count) deletedToday().set(where.userId, (deletedToday().get(where.userId) ?? 0) + count);
}

/** Why this person can't start an interview now, or null when they can. */
export async function reachedLimit(userId: number): Promise<string | null> {
    const gone = deletedToday();
    const [theirs, all] = await Promise.all([prisma.interviewSession.count({ where: { userId, ...heldToday() } }), prisma.interviewSession.count({ where: heldToday() })]);
    if (theirs + (gone.get(userId) ?? 0) >= perPerson()) {
        return `You've reached today's limit of ${perPerson()} ${perPerson() === 1 ? "interview" : "interviews"}. You can start the next one tomorrow.`;
    }
    if (all + [...gone.values()].reduce((a, b) => a + b, 0) >= perDay()) {
        console.warn(`[daily-limit] Nobody can start an interview until tomorrow: ${perDay()} were held today. DAILY_INTERVIEWS changes this.`);
        return "All of today's free interviews are taken. Please come back tomorrow.";
    }
    return null;
}

/** For the routes that start an interview, after MiddleWhere. */
export async function dailyInterviewLimit(_req: Request, res: Response, next: NextFunction) {
    try {
        const message = await reachedLimit(userIdOf(res));
        if (message) return res.status(429).json({ success: false, message });
    } catch (err: any) {
        // Starting the interview needs the database too, and explains it better
        console.error("[daily-limit]", err?.message ?? err);
    }
    next();
}
