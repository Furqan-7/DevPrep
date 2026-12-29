import { prisma, Prisma } from "@repo/database";
import type { Request, Response } from "express";
import { dayKey, userIdOf } from "../lib/request";
import type { Rubric } from "../services/evaluation.service";
import { CODING_PROBLEMS } from "../data/coding-problems";
import { WARM_UP_LENGTH } from "../services/interview-engine.service";
import { buildPracticePlan } from "../services/practice-plan.service";
import { YEAR_DAYS, countDays, loadPracticeTimes, since, streaksOf } from "../services/streak.service";

/**
 * Overview of the user's practice: headline numbers, score trend, interviews per day for the
 * heatmap and streaks, rubric averages (where answers are weakest) and readiness per role.
 * Days are counted in the time zone given as ?tz= (an IANA name), defaulting to UTC.
 */

const TREND_LENGTH = 12;
const RUBRIC_SAMPLE = 60; // most recent evaluated answers
const READINESS_WEIGHTS = [3, 2, 1]; // newest report counts most

export const getInsights = async (req: Request, res: Response) => {
    const userId = userIdOf(res);
    const tz = typeof req.query.tz === "string" ? req.query.tz : "UTC";

    try {
        const [reports, evaluated, times, submissions] = await Promise.all([
            prisma.interviewReport.findMany({
                // Warm-ups are too short to say how ready someone is
                where: { session: { userId, length: { gt: WARM_UP_LENGTH } } },
                orderBy: { createdAt: "asc" },
                select: { sessionId: true, overallScore: true, improvements: true, createdAt: true, session: { select: { role: true } } },
            }),
            prisma.interviewQuestion.findMany({
                where: { session: { userId }, evaluation: { not: Prisma.DbNull } },
                orderBy: { createdAt: "desc" },
                take: RUBRIC_SAMPLE,
                select: { evaluation: true },
            }),
            loadPracticeTimes(userId),
            prisma.codingSubmission.findMany({ where: { userId }, select: { problem: true, passed: true, total: true, createdAt: true } }),
        ]);

        // interviews per day, and the streaks they make
        const now = new Date();
        const days = countDays(times, tz);
        const streak = streaksOf(days, dayKey(now, tz));

        // rubric averages across recent answers
        const rubrics = evaluated.map((q) => (q.evaluation as { rubric?: Rubric } | null)?.rubric).filter((r): r is Rubric => !!r);
        const avg = (k: keyof Rubric) => Math.round((rubrics.reduce((sum, r) => sum + r[k], 0) / rubrics.length) * 10) / 10;
        const rubric = rubrics.length
            ? { relevance: avg("relevance"), depth: avg("depth"), clarity: avg("clarity"), evidence: avg("evidence"), answers: rubrics.length }
            : null;

        // readiness per role: weighted mean of its last three reports
        const byRole = new Map<string, typeof reports>();
        for (const r of reports) byRole.set(r.session.role, [...(byRole.get(r.session.role) ?? []), r]);
        const readiness = [...byRole.entries()]
            .map(([role, list]) => {
                const recent = list.slice(-READINESS_WEIGHTS.length).reverse();
                const weights = READINESS_WEIGHTS.slice(0, recent.length);
                const score = Math.round(recent.reduce((sum, r, i) => sum + r.overallScore * weights[i]!, 0) / weights.reduce((a, b) => a + b, 0));
                return { role, score, interviews: list.length, lastAt: recent[0]!.createdAt };
            })
            .sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());

        const latest = reports.at(-1);
        const lastFive = reports.slice(-5);
        let nextSteps: string[] = [];
        try {
            nextSteps = latest ? JSON.parse(latest.improvements) : [];
        } catch {
            /* older reports stored plain text */
        }

        return res.json({
            success: true,
            insights: {
                stats: {
                    interviews: reports.length,
                    averageScore: lastFive.length ? Math.round(lastFive.reduce((s, r) => s + r.overallScore, 0) / lastFive.length) : null,
                    codingTotal: CODING_PROBLEMS.length,
                    codingSolved: new Set(submissions.filter((s) => s.passed === s.total).map((s) => s.problem)).size,
                    currentStreak: streak.current,
                    longestStreak: streak.longest,
                },
                trend: reports.slice(-TREND_LENGTH).map((r) => ({ sessionId: r.sessionId, role: r.session.role, date: r.createdAt, score: r.overallScore })),
                activity: since(days, dayKey(now, tz), YEAR_DAYS),
                rubric,
                readiness,
                nextSteps: { sessionId: latest?.sessionId ?? null, items: Array.isArray(nextSteps) ? nextSteps.slice(0, 3) : [] },
            },
        });
    } catch (err: any) {
        console.error("[getInsights]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load your overview." });
    }
};

/** GET /api/insights/plan?tz=: what to practise each day until the interview, at most a week ahead. */
export const getPracticePlan = async (req: Request, res: Response) => {
    try {
        const plan = await buildPracticePlan(userIdOf(res), typeof req.query.tz === "string" ? req.query.tz : "UTC");
        return res.json({ success: true, plan });
    } catch (err: any) {
        console.error("[getPracticePlan]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load your practice plan." });
    }
};
