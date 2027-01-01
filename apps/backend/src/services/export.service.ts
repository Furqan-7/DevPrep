import { prisma } from "@repo/database";
import { codingStateOf } from "./coding-interview.service";
import { publicSettings } from "./settings.service";

const withoutUserId = <T extends { userId: number }>({ userId, ...row }: T) => row;

/** Everything stored about a user, for them to download. Leaves out password hashes and tokens. */
export async function exportAccount(userId: number) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            username: true,
            email: true,
            accounts: { select: { provider: true } },
            settings: true,
            resume: { select: { fileName: true, text: true, updatedAt: true } },
            applications: true,
            problemProgress: true,
            codingSubmissions: true,
            supportMessages: true,
            coverLetters: true,
        },
    });
    if (!user) return null;

    const interviews = await prisma.interviewSession.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        select: {
            id: true,
            role: true,
            difficulty: true,
            company: true,
            status: true,
            introduction: true,
            jobDescription: true,
            plan: true,
            createdAt: true,
            questions: {
                orderBy: { order: "asc" },
                select: {
                    order: true,
                    question: true,
                    answer: true,
                    skipped: true,
                    score: true,
                    feedback: true,
                    speakingMs: true,
                    evaluation: true,
                    attempts: { orderBy: { createdAt: "asc" }, select: { answer: true, score: true, evaluation: true, createdAt: true } },
                },
            },
            report: {
                select: { overallScore: true, technical: true, communication: true, confidence: true, summary: true, strengths: true, improvements: true, createdAt: true },
            },
        },
    });

    const { accounts, settings, resume, ...rest } = user;
    return {
        exportedAt: new Date().toISOString(),
        account: { name: rest.username, email: rest.email, signInWith: accounts.map((a) => a.provider) },
        settings: publicSettings(settings),
        resume,
        // `plan` is how an interview runs; only a coding interview keeps something of the user's in it
        interviews: interviews.map(({ plan, ...interview }) => {
            const coding = codingStateOf(plan);
            return coding ? { ...interview, coding: { problem: coding.problem, language: coding.language, code: coding.code, conversation: coding.talk, review: coding.review } } : interview;
        }),
        applications: rest.applications.map(withoutUserId),
        coverLetters: rest.coverLetters.map(withoutUserId),
        coding: { submissions: rest.codingSubmissions.map(withoutUserId), problems: rest.problemProgress.map(withoutUserId) },
        supportMessages: rest.supportMessages.map(withoutUserId),
    };
}
