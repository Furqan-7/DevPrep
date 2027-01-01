import { Prisma, prisma, type UserSettings } from "@repo/database";
import { questionById } from "../data/question-bank";
import { skillKey, skillOf } from "../data/skills";
import { dayKey } from "../lib/request";
import { CODING_ROLE, problemTitleOf } from "./coding-interview.service";
import { WARM_UP_LENGTH } from "./interview-engine.service";
import { HANDLE_MAX, HANDLE_MIN, HANDLE_PATTERN, isReservedHandle, publicSettings } from "./settings.service";
import { YEAR_DAYS, countDays, loadPracticeTimes, since, streaksOf } from "./streak.service";

/**
 * The profile page: who someone is, what they're good at, and their practice. The owner
 * sees all of it. The public page has less: publicView() decides what leaves the account.
 */

const SCORE_SAMPLE = 5; // reports behind the average, as on the overview
const LIST_LENGTH = 6;

/* ───────── skills ───────── */

export interface Skill {
    name: string;
    /** Average answer score out of 10; null when no interview has tested it yet. */
    score: number | null;
    answers: number;
}

/** Skills from scored answers, best first, then the ones added by hand that no answer has tested. */
export function measureSkills(answers: { bankId: string | null; score: number | null }[], added: string[]): Skill[] {
    const measured = new Map<string, { name: string; total: number; answers: number }>();
    for (const { bankId, score } of answers) {
        const question = bankId ? questionById.get(bankId) : undefined;
        if (!question || score === null) continue;
        const name = skillOf(question);
        const entry = measured.get(skillKey(name)) ?? { name, total: 0, answers: 0 };
        entry.total += score;
        entry.answers++;
        measured.set(skillKey(name), entry);
    }
    const untested: Skill[] = [];
    for (const name of added) {
        const entry = measured.get(skillKey(name));
        if (entry) entry.name = name; // the way they write it
        else untested.push({ name, score: null, answers: 0 });
    }
    const tested = [...measured.values()].map((s) => ({ name: s.name, score: Math.round((s.total / s.answers) * 10) / 10, answers: s.answers }));
    return [...tested.sort((a, b) => b.score - a.score || b.answers - a.answers || a.name.localeCompare(b.name)), ...untested];
}

/** Below this average a skill needs work. Only its owner sees that. */
export const WEAK_BELOW = 6;

/* ───────── badges ───────── */

// In the order they are usually earned
const BADGES = [
    { kind: "interviews", at: 1, label: "First interview" },
    { kind: "streak", at: 3, label: "3-day streak" },
    { kind: "interviews", at: 10, label: "10 interviews" },
    { kind: "score", at: 80, label: "Scored 80 or more" },
    { kind: "streak", at: 7, label: "7-day streak" },
    { kind: "interviews", at: 25, label: "25 interviews" },
    { kind: "score", at: 90, label: "Scored 90 or more" },
    { kind: "interviews", at: 50, label: "50 interviews" },
    { kind: "streak", at: 21, label: "21-day streak" },
    { kind: "interviews", at: 100, label: "100 interviews" },
    { kind: "streak", at: 60, label: "60-day streak" },
    { kind: "interviews", at: 200, label: "200 interviews" },
    { kind: "interviews", at: 500, label: "500 interviews" },
] as const;

export interface Badge {
    kind: "interviews" | "streak" | "score";
    at: number;
    label: string;
    /** The day it was earned, or null. */
    earnedAt: string | null;
}

export function badgesFor(input: { interviewDays: string[]; reached: ReadonlyMap<number, string>; currentStreak: number; scores: { score: number; day: string }[] }) {
    const badges: Badge[] = BADGES.map((b) => {
        const earnedAt =
            b.kind === "interviews" ? input.interviewDays[b.at - 1] : b.kind === "streak" ? input.reached.get(b.at) : input.scores.find((s) => s.score >= b.at)?.day;
        return { ...b, earnedAt: earnedAt ?? null };
    });
    // The one they are closest to, by the share already done. A score isn't something to count down to.
    const done = { interviews: input.interviewDays.length, streak: input.currentStreak };
    const next = badges
        .flatMap((b) => (b.earnedAt || b.kind === "score" ? [] : [{ label: b.label, at: b.at, remaining: b.at - done[b.kind], share: done[b.kind] / b.at }]))
        .sort((a, b) => b.share - a.share || a.at - b.at)[0];
    return { badges, next: next ? { label: next.label, remaining: next.remaining } : null };
}

/* ───────── username ───────── */

/** Usernames to offer for a name, best first. */
export function handleIdeas(name: string): string[] {
    const plain = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, HANDLE_MAX - 3);
    const base = plain.length >= HANDLE_MIN && !isReservedHandle(plain) ? plain : `${plain}dev`;
    return [base, ...Array.from({ length: 98 }, (_, i) => `${base}${i + 2}`)];
}

async function suggestHandle(name: string): Promise<string> {
    const ideas = handleIdeas(name);
    const taken = await prisma.userSettings.findMany({ where: { handle: { in: ideas } }, select: { handle: true } });
    const used = new Set(taken.map((t) => t.handle));
    return ideas.find((i) => !used.has(i)) ?? "";
}

/* ───────── the page ───────── */

const average = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / values.length);

async function buildProfile(userId: number, name: string, row: UserSettings | null, timeZone: string) {
    const settings = publicSettings(row);
    const [times, reports, answers, recent] = await Promise.all([
        loadPracticeTimes(userId),
        prisma.interviewReport.findMany({
            // Warm-ups are too short to score someone by
            where: { session: { userId, length: { gt: WARM_UP_LENGTH } } },
            orderBy: { createdAt: "asc" },
            select: { overallScore: true, technical: true, communication: true, confidence: true, createdAt: true, session: { select: { id: true, role: true, difficulty: true, createdAt: true } } },
        }),
        // Scores as the reports show them; the ones given while an interview runs are only a first guess
        prisma.interviewQuestion.findMany({ where: { session: { userId }, bankId: { not: null }, evaluation: { not: Prisma.DbNull } }, select: { bankId: true, score: true } }),
        prisma.interviewSession.findMany({
            where: { userId, currentQues: { gt: 0 } },
            orderBy: { createdAt: "desc" },
            take: LIST_LENGTH,
            select: { id: true, role: true, difficulty: true, status: true, createdAt: true, plan: true, report: { select: { overallScore: true } } },
        }),
    ]);

    const best = [...reports].sort((a, b) => b.overallScore - a.overallScore || b.createdAt.getTime() - a.createdAt.getTime()).slice(0, LIST_LENGTH);
    const bestCoding = best.filter((r) => r.session.role === CODING_ROLE).map((r) => r.session.id);
    const plans = bestCoding.length ? await prisma.interviewSession.findMany({ where: { id: { in: bestCoding } }, select: { id: true, plan: true } }) : [];
    const problems = new Map(plans.map((s) => [s.id, problemTitleOf(s.plan)]));
    const coding = reports.filter((r) => r.session.role === CODING_ROLE).map((r) => r.overallScore);

    const day = (d: Date) => dayKey(d, timeZone);
    const today = day(new Date());
    const days = countDays(times, timeZone);
    const { current, longest, reached } = streaksOf(days, today);
    // Coding interviews have their own card
    const last = reports.filter((r) => r.session.role !== CODING_ROLE).slice(-SCORE_SAMPLE);
    const outOf100 = (key: "technical" | "communication" | "confidence") => average(last.map((r) => r[key] * 10));

    return {
        name,
        handle: settings.handle,
        publicProfile: settings.publicProfile,
        location: settings.location,
        targetRole: settings.targetRole,
        level: settings.level,
        githubUrl: settings.githubUrl,
        linkedinUrl: settings.linkedinUrl,
        portfolioUrl: settings.portfolioUrl,
        /** The skills added by hand, as they were typed. */
        addedSkills: settings.skills,
        skills: measureSkills(answers, settings.skills),
        scores: last.length
            ? { overall: average(last.map((r) => r.overallScore)), technical: outOf100("technical"), speaking: outOf100("communication"), confidence: outOf100("confidence"), reports: last.length }
            : null,
        coding: coding.length ? { interviews: coding.length, average: average(coding.slice(-SCORE_SAMPLE)), best: Math.max(...coding) } : null,
        today,
        days: since(days, today, YEAR_DAYS),
        streak: { current, longest },
        ...badgesFor({ interviewDays: times.map(day), reached, currentStreak: current, scores: reports.map((r) => ({ score: r.overallScore, day: day(r.createdAt) })) }),
        recent: recent.map((s) => ({ id: s.id, role: s.role, problem: problemTitleOf(s.plan), level: s.difficulty, status: s.status, score: s.report?.overallScore ?? null, day: day(s.createdAt) })),
        best: best.map((r) => ({ id: r.session.id, role: r.session.role, problem: problems.get(r.session.id) ?? null, level: r.session.difficulty, score: r.overallScore as number | null, day: day(r.session.createdAt) })),
    };
}
export type Profile = Awaited<ReturnType<typeof buildProfile>>;

/** The owner's own profile, or null when the account is gone. */
export async function loadProfile(userId: number, timeZone: string) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true, settings: true } });
    if (!user) return null;
    const profile = await buildProfile(userId, user.username, user.settings, timeZone);
    return { ...profile, suggestedHandle: profile.handle ? null : await suggestHandle(user.username) };
}

/**
 * What a visitor gets. Fields are picked one by one, so a new private field stays
 * private: no ids, no list of recent interviews, and no word about weak skills. A weak
 * skill the person added themselves is listed without its score.
 */
export function publicView(p: Profile) {
    const added = new Set(p.addedSkills.map(skillKey));
    const strong = p.skills.filter((s) => s.score !== null && s.score >= WEAK_BELOW);
    const others = p.skills.filter((s) => (s.score === null || s.score < WEAK_BELOW) && added.has(skillKey(s.name)));
    return {
        name: p.name,
        handle: p.handle,
        location: p.location,
        targetRole: p.targetRole,
        level: p.level,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        portfolioUrl: p.portfolioUrl,
        skills: [...strong, ...others.map((s) => ({ name: s.name, score: null, answers: 0 })).sort((a, b) => a.name.localeCompare(b.name))],
        scores: p.scores,
        coding: p.coding,
        today: p.today,
        days: p.days,
        streak: p.streak,
        badges: p.badges.filter((b) => b.earnedAt),
        best: p.best.map(({ role, problem, level, score, day }) => ({ role, problem, level, score, day })),
    };
}

/** The profile at /u/<handle>, or null when there is none or it isn't public. */
export async function loadPublicProfile(typed: string) {
    const handle = typed.toLowerCase();
    if (handle.length > HANDLE_MAX || !HANDLE_PATTERN.test(handle)) return null;
    const row = await prisma.userSettings.findUnique({ where: { handle }, include: { user: { select: { username: true } } } });
    if (!row?.publicProfile) return null;
    const { user, ...settings } = row;
    return publicView(await buildProfile(settings.userId, user.username, settings, settings.timeZone));
}
