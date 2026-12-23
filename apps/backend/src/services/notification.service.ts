import { prisma, type User, type UserSettings } from "@repo/database";
import jwt from "jsonwebtoken";
import { escapeHtml } from "../controllers/auth.controller";
import { apiUrl, canSendMail, frontendUrl, sendMail } from "../lib/mailer";
import { dayKey } from "../lib/request";

/**
 * Emails people have switched on in Settings: a reminder on days without practice, and a
 * weekly summary, plus reminders set on job applications. runDueEmails is safe to call as often as you like, from several places:
 * each email is claimed in the database before it is sent, so it goes out once.
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEKLY = { weekday: "Mon", hour: 9 }; // the reader's own time
const BATCH = 200;

export type EmailKind = "practiceReminders" | "weeklyProgress";

/** The hour (0-23) and weekday ("Mon") in a time zone. */
export function localTime(now: Date, timeZone: string) {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23", weekday: "short" }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return { hour: Number(get("hour")), weekday: get("weekday") };
}

type Timing = Pick<UserSettings, "timeZone" | "reminderHour" | "lastReminderAt" | "lastWeeklyAt">;

/** Once a day, from the chosen hour until the day ends. */
export const reminderDue = (s: Timing, now: Date) =>
    localTime(now, s.timeZone).hour >= s.reminderHour && (!s.lastReminderAt || dayKey(s.lastReminderAt, s.timeZone) !== dayKey(now, s.timeZone));

/** Mondays from 9:00. */
export const weeklyDue = (s: Timing, now: Date) => {
    const { hour, weekday } = localTime(now, s.timeZone);
    return weekday === WEEKLY.weekday && hour >= WEEKLY.hour && (!s.lastWeeklyAt || now.getTime() - s.lastWeeklyAt.getTime() > 2 * DAY_MS);
};

/* ───────── unsubscribe links ───────── */

const unsubscribeUrl = (userId: number, kind: EmailKind) =>
    `${apiUrl()}/api/public/unsubscribe?token=${jwt.sign({ userId, kind, purpose: "unsubscribe" }, process.env.JWT_TOKEN as string)}`;

/** Switches off the email a link belongs to; false when the link isn't valid. */
export async function unsubscribe(token: string): Promise<boolean> {
    let claims: jwt.JwtPayload;
    try {
        claims = jwt.verify(token, process.env.JWT_TOKEN as string) as jwt.JwtPayload;
    } catch {
        return false;
    }
    if (claims.purpose !== "unsubscribe" || !["practiceReminders", "weeklyProgress"].includes(claims.kind)) return false;
    await prisma.userSettings.updateMany({ where: { userId: Number(claims.userId) }, data: { [claims.kind]: false } });
    return true;
}

/* ───────── sending ───────── */

type Row = UserSettings & { user: Pick<User, "id" | "username" | "email"> };

async function send(row: Row, kind: EmailKind, subject: string, lines: string[], action: { label: string; path: string }) {
    const stop = unsubscribeUrl(row.userId, kind);
    const url = `${frontendUrl()}${action.path}`;
    await sendMail({
        to: row.user.email,
        subject,
        unsubscribeUrl: stop,
        text: `Hi ${row.user.username},\n\n${lines.join("\n\n")}\n\n${action.label}: ${url}\n\nStop these emails: ${stop}\n`,
        html: `<p>Hi ${escapeHtml(row.user.username)},</p>${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}<p><a href="${url}">${action.label}</a></p><p style="color:#777;font-size:12px"><a href="${stop}">Stop these emails</a></p>`,
    });
}

const answeredSince = (userId: number, since: Date) => ({ userId, currentQues: { gt: 0 }, createdAt: { gte: since } });

/** Claims an email by moving its last-sent time; false when another run got there first. */
async function claim(row: Row, column: "lastReminderAt" | "lastWeeklyAt", now: Date) {
    const { count } = await prisma.userSettings.updateMany({ where: { userId: row.userId, [column]: row[column] }, data: { [column]: now } });
    return count === 1;
}

async function sendReminder(row: Row, now: Date): Promise<boolean> {
    if (!reminderDue(row, now) || !(await claim(row, "lastReminderAt", now))) return false;
    const today = dayKey(now, row.timeZone);
    const since = new Date(now.getTime() - DAY_MS);
    const [sessions, submissions] = await Promise.all([
        prisma.interviewSession.findMany({ where: answeredSince(row.userId, since), select: { createdAt: true } }),
        prisma.codingSubmission.findMany({ where: { userId: row.userId, createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);
    if ([...sessions, ...submissions].some((r) => dayKey(r.createdAt, row.timeZone) === today)) return false;

    const days = row.interviewDate ? Math.round((row.interviewDate.getTime() - Date.parse(today)) / DAY_MS) : null;
    const countdown = days === null || days < 0 ? null : days === 0 ? "Your interview is today. Good luck!" : `Your interview is in ${days} ${days === 1 ? "day" : "days"}.`;
    await send(
        row,
        "practiceReminders",
        days !== null && days > 0 ? `${days} ${days === 1 ? "day" : "days"} to go: time to practise` : "Time for today's practice",
        [...(countdown ? [countdown] : []), "You haven't practised today yet. One interview or one coding problem keeps your streak going."],
        { label: "Start practising", path: "/dashboard" },
    );
    return true;
}

async function sendWeekly(row: Row, now: Date): Promise<boolean> {
    if (!weeklyDue(row, now) || !(await claim(row, "lastWeeklyAt", now))) return false;
    const week = new Date(now.getTime() - 7 * DAY_MS);
    const [interviews, reports, before, solved] = await Promise.all([
        prisma.interviewSession.count({ where: answeredSince(row.userId, week) }),
        prisma.interviewReport.aggregate({ where: { session: { userId: row.userId }, createdAt: { gte: week } }, _avg: { overallScore: true } }),
        prisma.interviewReport.aggregate({ where: { session: { userId: row.userId }, createdAt: { lt: week } }, _avg: { overallScore: true } }),
        prisma.codingSubmission.count({ where: { userId: row.userId, createdAt: { gte: week } } }),
    ]);
    const score = reports._avg.overallScore;
    const earlier = before._avg.overallScore;
    const lines =
        interviews || solved
            ? [
                  `Last week you did ${interviews} ${interviews === 1 ? "interview" : "interviews"} and sent ${solved} coding ${solved === 1 ? "solution" : "solutions"}.`,
                  ...(score !== null ? [`Your average score was ${Math.round(score)}${earlier !== null ? ` (${Math.round(earlier)} before that)` : ""}.`] : []),
              ]
            : ["You didn't practise last week. A short interview is an easy way back in."];
    await send(row, "weeklyProgress", "Your week on DevPrep", lines, { label: "See your progress", path: "/dashboard" });
    return true;
}

/** Reminders people set on a job application. Each was asked for, so no setting switches them off. */
async function sendApplicationReminders(now: Date): Promise<number> {
    const due = await prisma.application.findMany({
        // Not older than a day: a very late reminder is worse than none
        where: { remindAt: { lte: now, gte: new Date(now.getTime() - DAY_MS) }, remindedAt: null },
        take: BATCH,
        orderBy: { remindAt: "asc" },
        select: { id: true, title: true, company: true, url: true, notes: true, user: { select: { username: true, email: true } } },
    });
    let sent = 0;
    for (const { user, ...app } of due) {
        try {
            const { count } = await prisma.application.updateMany({ where: { id: app.id, remindedAt: null }, data: { remindedAt: now } });
            if (count === 0) continue; // another run got there first
            const url = `${frontendUrl()}/dashboard/applications`;
            const lines = [`You asked for a reminder about ${app.title} at ${app.company}.`, ...(app.notes ? [`Your notes: ${app.notes.slice(0, 500)}`] : [])];
            await sendMail({
                to: user.email,
                subject: `Reminder: ${app.title} at ${app.company}`.replace(/\s+/g, " "),
                text: `Hi ${user.username},\n\n${lines.join("\n\n")}\n\nOpen your applications: ${url}\n`,
                html: `<p>Hi ${escapeHtml(user.username)},</p>${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}<p><a href="${url}">Open your applications</a></p>`,
            });
            sent++;
        } catch (err: any) {
            console.error(`[sendApplicationReminders] application ${app.id}`, err?.message ?? err);
        }
    }
    return sent;
}

/** Sends every email that is due now and returns how many went out. */
export async function runDueEmails(now = new Date()): Promise<number> {
    // Nothing is marked as sent while there is no way to send it
    if (!canSendMail() && process.env.NODE_ENV === "production") return 0;
    let sent = await sendApplicationReminders(now);
    for (let after = 0; ; ) {
        const rows = await prisma.userSettings.findMany({
            where: { userId: { gt: after }, OR: [{ practiceReminders: true }, { weeklyProgress: true }] },
            orderBy: { userId: "asc" },
            take: BATCH,
            include: { user: { select: { id: true, username: true, email: true } } },
        });
        for (const row of rows) {
            // One failing address doesn't stop the rest
            try {
                if (row.practiceReminders && (await sendReminder(row, now))) sent++;
                if (row.weeklyProgress && (await sendWeekly(row, now))) sent++;
            } catch (err: any) {
                console.error(`[runDueEmails] user ${row.userId}`, err?.message ?? err);
            }
        }
        if (rows.length < BATCH) return sent;
        after = rows.at(-1)!.userId;
    }
}

/**
 * Checks for due emails every 15 minutes while the server is awake. A server that sleeps
 * when idle also needs an outside timer calling POST /api/public/jobs/emails.
 */
export function startEmailTimer() {
    if (!canSendMail()) return;
    const run = () => runDueEmails().catch((err) => console.error("[emails]", err?.message ?? err));
    setInterval(run, HOUR_MS / 4).unref();
}
