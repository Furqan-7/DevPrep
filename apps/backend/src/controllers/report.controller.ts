import { randomBytes } from "crypto";
import { countUsage } from "../services/usage.service";
import { prisma } from "@repo/database";
import type { Request, Response } from "express";
import { z } from "zod";
import { answerDelivery, sessionDelivery } from "../services/delivery.service";
import { evaluateAttempt, evaluateSession, type AnswerEvaluation } from "../services/evaluation.service";
import { forgetSession } from "../services/interview-engine.service";
import { deleteInterviews } from "../services/cleanup.service";
import { CODE } from "../services/coding-interview.prompts";
import { CODING_EVALUATION_ROLE, aboutCoding, codingStateOf, hasWritten, problemTitleOf, reviewCodingState } from "../services/coding-interview.service";

/**
 * Post-interview feedback: the session report (per-answer rubric feedback plus an
 * overall assessment), the user's interview history, retries of single questions, and
 * read-only share links. All routes except the public report run behind MiddleWhere,
 * so res.locals.userId is set.
 */

const MAX_ATTEMPTS_PER_QUESTION = 5;
const MAX_ANSWER_CHARS = 4000;

const attemptSchema = z.object({ answer: z.string().trim().min(1).max(MAX_ANSWER_CHARS) });

const userIdOf = (res: Response) => Number(res.locals.userId);
const idParam = (req: Request) => {
    const n = Number(req.params.id);
    return Number.isInteger(n) && n > 0 ? n : null;
};
const parseList = (s: string | null | undefined): string[] => {
    if (!s) return [];
    try {
        const v = JSON.parse(s);
        return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    } catch {
        return s.split("\n").map((x) => x.trim()).filter(Boolean);
    }
};
const hasAnswer = (a: string | null): a is string => !!a && a.trim().length > 0;

/* ───────── shared loader + serializer ───────── */

const sessionInclude = {
    questions: {
        orderBy: { order: "asc" as const },
        include: { attempts: { orderBy: { createdAt: "asc" as const } } },
    },
    report: true,
};

async function loadOwnedSession(sessionId: number, userId: number) {
    const session = await prisma.interviewSession.findUnique({ where: { id: sessionId }, include: sessionInclude });
    // Same response for "missing" and "someone else's", so ids can't be probed.
    return session && session.userId === userId ? session : null;
}

type LoadedSession = NonNullable<Awaited<ReturnType<typeof loadOwnedSession>>>;

/** Questions answered. In a coding interview the code is an answer too, also when nothing was said while writing it. */
function countAnswered(plan: unknown, questions: { order: number; answer: string | null }[]): number {
    const coding = codingStateOf(plan);
    return questions.filter((q) => hasAnswer(q.answer) || (q.order === CODE && coding && hasWritten(coding))).length;
}

function serialize(session: LoadedSession) {
    const report = session.report;
    const coding = codingStateOf(session.plan);
    const answered = session.questions.filter((q) => hasAnswer(q.answer));
    return {
        id: session.id,
        role: session.role,
        difficulty: session.difficulty,
        status: session.status,
        // order of the question being asked; an unfinished interview resumes here
        currentQues: session.currentQues,
        totalQuestions: session.length, // after the intro
        company: session.company,
        // Coding interviews: the problem's title, and the code with its review
        problem: problemTitleOf(session.plan),
        coding:
            coding && hasWritten(coding)
                ? {
                      language: coding.language,
                      code: coding.code,
                      run: coding.run && !coding.changedSinceRun ? { passed: coding.run.passed, total: coding.run.total } : null,
                      review: coding.review ?? null,
                  }
                : null,
        createdAt: session.createdAt,
        tailored: { resume: !!session.resume, job: !!session.jobDescription },
        shareToken: session.shareToken,
        delivery: sessionDelivery(answered.map((q) => ({ answer: q.answer as string, speakingMs: q.speakingMs }))),
        report: report
            ? {
                  overallScore: report.overallScore,
                  technical: report.technical,
                  communication: report.communication,
                  confidence: report.confidence,
                  summary: report.summary,
                  strengths: parseList(report.strengths),
                  improvements: parseList(report.improvements),
                  createdAt: report.createdAt,
              }
            : null,
        questions: session.questions
            // Placeholder rows for questions Zara never got to ask have no answer and are left out.
            .filter((q) => hasAnswer(q.answer) || q.order <= session.currentQues)
            .map((q) => {
                const evaluation = (q.evaluation as AnswerEvaluation | null) ?? null;
                return {
                    id: q.id,
                    order: q.order,
                    question: q.question,
                    answer: hasAnswer(q.answer) ? q.answer : null,
                    skipped: q.skipped,
                    delivery: hasAnswer(q.answer) ? answerDelivery(q.answer, q.speakingMs) : null,
                    // Only rubric scores are shown; the quick live score is not. The code is scored by its review.
                    score: evaluation ? evaluation.score : q.order === CODE ? (coding?.review?.score ?? null) : null,
                    evaluation,
                    attempts: q.attempts.map((a) => ({
                        id: a.id,
                        answer: a.answer,
                        score: a.score,
                        evaluation: a.evaluation,
                        createdAt: a.createdAt,
                    })),
                };
            }),
    };
}

/* ───────── GET /sessions ───────── */

export const listSessions = async (_req: Request, res: Response) => {
    try {
        const sessions = await prisma.interviewSession.findMany({
            // Interviews opened and left before the first answer have nothing to show or continue
            where: { userId: userIdOf(res), currentQues: { gt: 0 } },
            orderBy: { createdAt: "desc" },
            take: 50,
            include: {
                report: { select: { overallScore: true } },
                questions: { select: { order: true, answer: true } },
            },
        });
        return res.json({
            success: true,
            sessions: sessions.map((s) => ({
                id: s.id,
                role: s.role,
                difficulty: s.difficulty,
                status: s.status,
                createdAt: s.createdAt,
                answered: countAnswered(s.plan, s.questions),
                totalQuestions: s.length + 1, // intro + questions
                company: s.company,
                problem: problemTitleOf(s.plan),
                overallScore: s.report?.overallScore ?? null,
            })),
        });
    } catch (err: any) {
        console.error("[listSessions]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load your interviews." });
    }
};

/* ───────── GET /sessions/:id ───────── */

export const getSession = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid session id." });
    try {
        const session = await loadOwnedSession(id, userIdOf(res));
        if (!session) return res.status(404).json({ success: false, message: "Interview not found." });
        return res.json({ success: true, session: serialize(session) });
    } catch (err: any) {
        console.error("[getSession]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load this interview." });
    }
};

/* ───────── DELETE /sessions/:id ───────── */

/** Deletes one of the user's interviews, with its answers, retries and report. */
export const deleteSession = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid session id." });
    try {
        const count = await deleteInterviews({ id, userId: userIdOf(res) });
        if (!count) return res.status(404).json({ success: false, message: "Interview not found." });
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[deleteSession]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't delete this interview." });
    }
};

/* ───────── POST /sessions/:id/report ───────── */

// One generation per session at a time; concurrent requests share the same promise.
const inFlight = new Map<number, Promise<void>>();

async function generateReport(session: LoadedSession) {
    const coding = codingStateOf(session.plan);
    const answered = session.questions.filter((q) => hasAnswer(q.answer));
    // What was said while writing code is no answer to a question, unless it's all there is; the code itself gets a review
    const toQuestions = coding ? answered.filter((q) => q.order !== CODE) : answered;
    const pairs = (toQuestions.length ? toQuestions : answered).map((q) => ({ order: q.order, question: q.question, answer: q.answer as string }));

    const [result, reviewed] = coding
        ? await Promise.all([
              evaluateSession(CODING_EVALUATION_ROLE, session.difficulty, pairs, aboutCoding(coding, session.questions.find((q) => q.order === CODE)?.answer)),
              reviewCodingState(coding),
          ])
        : [await evaluateSession(session.role, session.difficulty, pairs), null];
    const scores = [...result.answers.values()].map((e) => e.score);
    if (reviewed) scores.push(reviewed.review.score);
    const overallScore = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10);

    const updates = session.questions
        .filter((q) => result.answers.has(q.order))
        .map((q) => {
            const evaluation = result.answers.get(q.order)!;
            return prisma.interviewQuestion.update({
                where: { id: q.id },
                data: { score: evaluation.score, evaluation: evaluation as object },
            });
        });

    await prisma.$transaction([
        ...updates,
        prisma.interviewReport.create({
            data: {
                sessionId: session.id,
                overallScore,
                technical: result.overall.technical,
                communication: result.overall.communication,
                confidence: result.overall.confidence,
                summary: result.overall.summary,
                strengths: JSON.stringify(result.overall.strengths),
                improvements: JSON.stringify(result.overall.improvements),
            },
        }),
        // Generating a report ends the interview, including one the candidate left early.
        prisma.interviewSession.update({
            where: { id: session.id },
            data: { status: "completed", ...(coding && reviewed ? { plan: { ...coding, review: reviewed.review } as object } : {}) },
        }),
        // Also among the submissions for that problem, where solved problems are counted
        ...(coding && reviewed
            ? [
                  prisma.codingSubmission.create({
                      data: {
                          userId: session.userId,
                          problem: coding.problem,
                          language: coding.language,
                          code: coding.code,
                          passed: reviewed.passed,
                          total: reviewed.total,
                          score: reviewed.review.score,
                          review: reviewed.review as object,
                      },
                  }),
              ]
            : []),
    ]);
    forgetSession(session.id);
    countUsage("report_created");
}

export const createReport = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid session id." });
    const userId = userIdOf(res);
    try {
        let session = await loadOwnedSession(id, userId);
        if (!session) return res.status(404).json({ success: false, message: "Interview not found." });
        if (session.report) return res.json({ success: true, session: serialize(session) });
        if (!session.questions.some((q) => hasAnswer(q.answer))) {
            return res.status(409).json({ success: false, message: "Answer at least one question to get a report." });
        }

        let job = inFlight.get(id);
        if (!job) {
            job = generateReport(session).finally(() => inFlight.delete(id));
            inFlight.set(id, job);
        }
        await job;

        session = await loadOwnedSession(id, userId);
        return res.json({ success: true, session: serialize(session!) });
    } catch (err: any) {
        // A request that lost a race with another process: the report exists now.
        if (err?.code === "P2002") {
            const session = await loadOwnedSession(id, userId);
            if (session?.report) return res.json({ success: true, session: serialize(session) });
        }
        console.error("[createReport]", err?.message ?? err);
        return res.status(502).json({ success: false, message: "Couldn't generate your report right now. Please try again." });
    }
};

/* ───────── POST /questions/:id/attempts ───────── */

export const createAttempt = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid question id." });
    const parsed = attemptSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ success: false, message: `Answer must be 1–${MAX_ANSWER_CHARS} characters.` });
    }

    try {
        const question = await prisma.interviewQuestion.findUnique({
            where: { id },
            include: {
                session: { include: { report: { select: { id: true } } } },
                attempts: { orderBy: { createdAt: "asc" } },
            },
        });
        if (!question || question.session.userId !== userIdOf(res)) {
            return res.status(404).json({ success: false, message: "Question not found." });
        }
        if (!question.session.report || !question.evaluation) {
            return res.status(409).json({ success: false, message: "Get the interview report before retrying a question." });
        }
        if (question.attempts.length >= MAX_ATTEMPTS_PER_QUESTION) {
            return res.status(429).json({ success: false, message: `You've retried this question ${MAX_ATTEMPTS_PER_QUESTION} times.` });
        }

        // Compare against the most recent try, so "fixed" reflects the last feedback read.
        const last = question.attempts.at(-1);
        const previous = (last?.evaluation ?? question.evaluation) as unknown as AnswerEvaluation;
        const coding = codingStateOf(question.session.plan);
        const evaluation = await evaluateAttempt(
            coding ? CODING_EVALUATION_ROLE : question.session.role,
            question.session.difficulty,
            question.question,
            parsed.data.answer,
            previous.gaps ?? [],
            coding ? aboutCoding(coding) : "",
        );

        const attempt = await prisma.answerAttempt.create({
            data: { questionId: id, answer: parsed.data.answer, score: evaluation.score, evaluation: evaluation as object },
        });
        countUsage("answer_retried");

        return res.json({
            success: true,
            attempt: { id: attempt.id, answer: attempt.answer, score: attempt.score, evaluation, createdAt: attempt.createdAt },
            previousScore: last?.score ?? (question.evaluation as unknown as AnswerEvaluation).score,
            attemptsLeft: MAX_ATTEMPTS_PER_QUESTION - question.attempts.length - 1,
        });
    } catch (err: any) {
        console.error("[createAttempt]", err?.message ?? err);
        return res.status(502).json({ success: false, message: "Couldn't score your answer right now. Please try again." });
    }
};

/* ───────── share links ───────── */

/** POST /sessions/:id/share: turns on the read-only link (reusing an existing token). */
export const shareSession = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid session id." });
    try {
        const session = await loadOwnedSession(id, userIdOf(res));
        if (!session) return res.status(404).json({ success: false, message: "Interview not found." });
        if (!session.report) return res.status(409).json({ success: false, message: "Get the report before sharing it." });
        const shareToken = session.shareToken ?? randomBytes(18).toString("base64url");
        if (!session.shareToken) await prisma.interviewSession.update({ where: { id }, data: { shareToken } });
        return res.json({ success: true, shareToken });
    } catch (err: any) {
        console.error("[shareSession]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't create a share link." });
    }
};

/** DELETE /sessions/:id/share: the old link stops working. */
export const unshareSession = async (req: Request, res: Response) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ success: false, message: "Invalid session id." });
    try {
        const { count } = await prisma.interviewSession.updateMany({ where: { id, userId: userIdOf(res) }, data: { shareToken: null } });
        if (count === 0) return res.status(404).json({ success: false, message: "Interview not found." });
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[unshareSession]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't turn off the share link." });
    }
};

/**
 * GET /api/public/reports/:token: the shared report. Scores and feedback only; the
 * candidate's answers, the suggested answers and their retries stay private.
 */
export const getSharedReport = async (req: Request, res: Response) => {
    const token = String(req.params.token ?? "");
    if (!/^[\w-]{16,64}$/.test(token)) return res.status(404).json({ success: false, message: "Report not found." });
    try {
        const session = await prisma.interviewSession.findUnique({ where: { shareToken: token }, include: sessionInclude });
        if (!session?.report) return res.status(404).json({ success: false, message: "Report not found." });
        const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { username: true } });
        const full = serialize(session);
        return res.json({
            success: true,
            report: {
                candidate: user?.username ?? "",
                role: full.role,
                problem: full.problem,
                difficulty: full.difficulty,
                createdAt: full.createdAt,
                report: full.report,
                delivery: full.delivery,
                questions: full.questions
                    .filter((q) => q.evaluation)
                    .map((q) => ({ order: q.order, question: q.question, score: q.score, verdict: q.evaluation!.verdict, rubric: q.evaluation!.rubric })),
            },
        });
    } catch (err: any) {
        console.error("[getSharedReport]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load this report." });
    }
};
