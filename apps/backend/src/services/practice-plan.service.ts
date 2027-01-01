import { prisma, Prisma } from "@repo/database";
import { CODING_PROBLEMS } from "../data/coding-problems";
import { dayKey } from "../lib/request";
import type { Rubric } from "./evaluation.service";
import { CODING_ROLE } from "./coding-interview.service";
import { WARM_UP_LENGTH } from "./interview-engine.service";

/**
 * A practice plan: one thing to do each day until the user's interview, at most a week
 * ahead, built from their target role, weakest answers and unsolved coding problems.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const PLAN_DAYS = 7;
const RECENT_ANSWERS = 40;
const WEAK_SCORE = 7; // answers below this are worth another try
const MAX_ATTEMPTS = 5;

export type TaskKind = "interview" | "warmup" | "retry" | "coding";

export interface PlanTask {
    kind: TaskKind;
    title: string;
    why: string;
    /** Where the app opens it. */
    href: string;
}

export interface PlanDay {
    date: string; // YYYY-MM-DD
    task: PlanTask;
    /** Something was practised that day. */
    done: boolean;
}

export interface PlanInput {
    today: string;
    interviewDate: string | null;
    role: string | null;
    /** Rubric area with the lowest average, once there are enough answers to tell. */
    weakest: keyof Rubric | null;
    /** Answers worth retrying, weakest first. */
    weakAnswers: { sessionId: number; question: string; score: number }[];
    /** Unsolved coding problems, easiest first; empty for roles without a coding round. */
    unsolved: { slug: string; title: string; difficulty: string }[];
    practisedToday: boolean;
}

const FOCUS: Record<keyof Rubric, string> = {
    relevance: "Answer the question first, then add detail. Relevance is your lowest area.",
    depth: "Explain why and how, not only what. Depth is your lowest area.",
    clarity: "Use a clear start, middle and end. Clarity is your lowest area.",
    evidence: "Bring a real example or number to every answer. Evidence is your lowest area.",
};

// What each day is for, by day number, so a date keeps its task as the week moves on
const ROTATION: TaskKind[] = ["interview", "retry", "coding", "interview", "coding", "retry", "warmup"];

export function planDays(input: PlanInput): PlanDay[] {
    const first = Date.parse(input.today);
    const until = input.interviewDate ? Math.round((Date.parse(input.interviewDate) - first) / DAY_MS) : null;
    const count = until !== null && until >= 0 ? Math.min(PLAN_DAYS, until + 1) : PLAN_DAYS;
    const used = { retry: 0, coding: 0 };

    return Array.from({ length: count }, (_, i) => {
        const time = first + i * DAY_MS;
        let kind = ROTATION[(time / DAY_MS) % ROTATION.length]!;
        // Keep the last day before the interview, and the day itself, light
        if (until !== null && until >= 0 && i >= until - 1) kind = "warmup";
        // The first ever task is a full interview: everything else builds on its report
        else if (i === 0 && input.weakest === null && !input.weakAnswers.length) kind = "interview";
        if (kind === "retry" && used.retry >= input.weakAnswers.length) kind = "interview";
        if (kind === "coding" && used.coding >= input.unsolved.length) kind = "interview";
        return { date: new Date(time).toISOString().slice(0, 10), task: taskFor(kind, input, used, until !== null && i === until), done: i === 0 && input.practisedToday };
    });
}

function taskFor(kind: TaskKind, input: PlanInput, used: { retry: number; coding: number }, isInterviewDay: boolean): PlanTask {
    const rolePage = input.role ? `/dashboard/ai-interview/${input.role}` : "/dashboard/ai-interview";
    if (kind === "retry") {
        const answer = input.weakAnswers[used.retry++]!;
        return { kind, title: `Try again: ${answer.question}`, why: `You scored ${answer.score}/10. The report shows what was missing.`, href: `/dashboard/reports/${answer.sessionId}` };
    }
    if (kind === "coding") {
        const problem = input.unsolved[used.coding++]!;
        return { kind, title: `Coding interview: ${problem.title}`, why: `${problem.difficulty} problem you haven't solved yet.`, href: `/dashboard/coding/session?problem=${problem.slug}` };
    }
    if (kind === "warmup") {
        return {
            kind,
            title: "Two-question warm-up",
            why: isInterviewDay ? "Get your voice going before the real thing. Good luck!" : "A short one to stay in rhythm.",
            href: `${rolePage}?length=${WARM_UP_LENGTH}`,
        };
    }
    return { kind, title: "Mock interview", why: input.weakest ? FOCUS[input.weakest] : "Your report will show what to work on next.", href: rolePage };
}

/** Roles whose real interviews include writing code. */
const CODING_ROLES = /engineer|developer|algorithms|scientist/;

export async function buildPracticePlan(userId: number, timeZone: string) {
    const now = new Date();
    const today = dayKey(now, timeZone);
    const since = new Date(now.getTime() - DAY_MS);

    const [settings, last, answers, submissions, startedToday] = await Promise.all([
        prisma.userSettings.findUnique({ where: { userId }, select: { targetRole: true, interviewDate: true } }),
        prisma.interviewSession.findFirst({ where: { userId, role: { not: CODING_ROLE }, currentQues: { gt: 0 } }, orderBy: { createdAt: "desc" }, select: { role: true } }),
        prisma.interviewQuestion.findMany({
            where: { session: { userId }, evaluation: { not: Prisma.DbNull } },
            orderBy: { createdAt: "desc" },
            take: RECENT_ANSWERS,
            select: { sessionId: true, order: true, question: true, evaluation: true, attempts: { select: { score: true } } },
        }),
        prisma.codingSubmission.findMany({ where: { userId }, select: { problem: true, passed: true, total: true, createdAt: true } }),
        prisma.interviewSession.findMany({ where: { userId, currentQues: { gt: 0 }, createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);

    const evaluated = answers.map((a) => ({ ...a, evaluation: a.evaluation as unknown as { score: number; rubric: Rubric } })).filter((a) => a.evaluation?.rubric);
    let weakest: keyof Rubric | null = null;
    if (evaluated.length >= 3) {
        const total = (k: keyof Rubric) => evaluated.reduce((sum, a) => sum + a.evaluation.rubric[k], 0);
        weakest = (Object.keys(FOCUS) as (keyof Rubric)[]).reduce((low, k) => (total(k) < total(low) ? k : low));
    }

    const role = settings?.targetRole ?? last?.role ?? null;
    const solved = new Set(submissions.filter((s) => s.passed === s.total).map((s) => s.problem));
    const order = { Easy: 0, Medium: 1, Hard: 2 };
    const practisedToday = [...startedToday, ...submissions.filter((s) => s.createdAt >= since)].some((r) => dayKey(r.createdAt, timeZone) === today);
    const interviewDate = settings?.interviewDate?.toISOString().slice(0, 10) ?? null;

    return {
        role,
        interviewDate: interviewDate && interviewDate >= today ? interviewDate : null,
        weakest,
        days: planDays({
            today,
            interviewDate,
            role,
            weakest,
            practisedToday,
            weakAnswers: evaluated
                // The introduction is practised in every interview anyway
                .filter((a) => a.order > 0 && a.attempts.length < MAX_ATTEMPTS)
                .map((a) => ({ sessionId: a.sessionId, question: a.question, score: Math.max(a.evaluation.score, ...a.attempts.map((t) => t.score)) }))
                .filter((a) => a.score < WEAK_SCORE)
                .sort((a, b) => a.score - b.score),
            unsolved:
                role && !CODING_ROLES.test(role)
                    ? []
                    : CODING_PROBLEMS.filter((p) => !solved.has(p.slug))
                          .sort((a, b) => order[a.difficulty] - order[b.difficulty])
                          .map(({ slug, title, difficulty }) => ({ slug, title, difficulty })),
        }),
    };
}
