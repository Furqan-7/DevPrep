import { Prisma, prisma } from "@repo/database";
import type { Request, Response } from "express";
import { z } from "zod";
import { forgetSignIns, issueToken } from "../lib/auth-token";
import { sendMail } from "../lib/mailer";
import { aiLimit, interviewStartLimit, interviewTurnLimit } from "../lib/rate-limit";
import { parseBody, userIdOf } from "../lib/request";
import { deleteInterviews } from "../services/cleanup.service";
import { exportAccount } from "../services/export.service";
import { ANSWER_PAUSE_MS, loadSettings, publicSettings, saveSettings, settingsSchema, VOICE_SPEED, VOICES } from "../services/settings.service";

/**
 * The settings page beyond name and password: preferences, data export, interview
 * history, shared links, signing out everywhere, usage and support. Every route runs
 * behind MiddleWhere.
 */

/** Runs a handler, answering 500 with `message` when it throws. */
const guarded = (name: string, message: string, run: (req: Request, res: Response, userId: number) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
        await run(req, res, userIdOf(res));
    } catch (err: any) {
        console.error(`[${name}]`, err?.message ?? err);
        if (!res.headersSent) res.status(500).json({ success: false, message });
    }
};

/** GET /api/account/settings */
export const getSettings = guarded("getSettings", "Couldn't load your settings.", async (_req, res, userId) => {
    const settings = publicSettings(await loadSettings(userId));
    res.json({ success: true, settings, options: { voices: VOICES, voiceSpeed: VOICE_SPEED, answerPauseMs: ANSWER_PAUSE_MS } });
});

/** PATCH /api/account/settings: any subset of the settings. */
export const updateSettings = guarded("updateSettings", "Couldn't save your settings.", async (req, res, userId) => {
    const body = parseBody(settingsSchema, req, res);
    if (!body) return;
    const { setupDone, ...changes } = body;
    if (changes.publicProfile && !changes.handle && !(await loadSettings(userId))?.handle) {
        return res.status(400).json({ success: false, message: "Choose a username first." });
    }
    try {
        const saved = await saveSettings(userId, { ...changes, ...(setupDone ? { setupDoneAt: new Date() } : {}) });
        return res.json({ success: true, settings: publicSettings(saved) });
    } catch (err) {
        // The username is the only value here that two people can't share
        const taken = changes.handle && err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
        if (!taken) throw err;
        return res.status(409).json({ success: false, message: "That username is taken." });
    }
});

/** GET /api/account/export: everything in the account, as a JSON file. */
export const downloadData = guarded("downloadData", "Couldn't prepare your data. Please try again.", async (_req, res, userId) => {
    const data = await exportAccount(userId);
    if (!data) return res.status(404).json({ success: false, message: "Account not found." });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="devprep-data-${new Date().toISOString().slice(0, 10)}.json"`);
    res.setHeader("Cache-Control", "no-store");
    return res.send(JSON.stringify(data, null, 2));
});

const confirmSchema = z.object({ confirm: z.literal("DELETE") });

/** DELETE /api/account/interviews { confirm: "DELETE" }: every interview and report; the rest of the account stays. */
export const deleteInterviewHistory = guarded("deleteInterviewHistory", "Couldn't delete your interviews. Please try again.", async (req, res, userId) => {
    if (!confirmSchema.safeParse(req.body).success) return res.status(400).json({ success: false, message: "Type DELETE to confirm." });
    return res.json({ success: true, deleted: await deleteInterviews({ userId }) });
});

/** GET /api/account/shared-links: reports anyone with the link can open. */
export const listSharedLinks = guarded("listSharedLinks", "Couldn't load your shared links.", async (_req, res, userId) => {
    const links = await prisma.interviewSession.findMany({
        where: { userId, shareToken: { not: null } },
        orderBy: { createdAt: "desc" },
        select: { id: true, role: true, difficulty: true, createdAt: true, shareToken: true, report: { select: { overallScore: true } } },
    });
    res.json({ success: true, links: links.map(({ report, ...l }) => ({ ...l, overallScore: report?.overallScore ?? null })) });
});

/** DELETE /api/account/shared-links: turns all of them off. */
export const disableSharedLinks = guarded("disableSharedLinks", "Couldn't turn off your links. Please try again.", async (_req, res, userId) => {
    const { count } = await prisma.interviewSession.updateMany({ where: { userId, shareToken: { not: null } }, data: { shareToken: null } });
    res.json({ success: true, disabled: count });
});

/** POST /api/account/sign-out-everywhere: ends every sign-in; the answer has a new token for this device. */
export const signOutEverywhere = guarded("signOutEverywhere", "Couldn't sign out your other devices. Please try again.", async (_req, res, userId) => {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, username: true, password: true } });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    await prisma.userSettings.upsert({ where: { userId }, create: { userId, signInEpoch: 1 }, update: { signInEpoch: { increment: 1 } } });
    forgetSignIns(userId);
    return res.json({ success: true, token: await issueToken(user) });
});

/** GET /api/account/usage: the plan and this hour's limits. */
export const getUsage = guarded("getUsage", "Couldn't load your usage.", async (_req, res, userId) => {
    const interviews = await prisma.interviewSession.count({ where: { userId, currentQues: { gt: 0 } } });
    res.json({
        success: true,
        plan: "Free",
        interviews,
        hourly: { interviews: interviewStartLimit.usage(userId), answers: interviewTurnLimit.usage(userId), aiFeedback: aiLimit.usage(userId) },
    });
});

const supportSchema = z.object({
    kind: z.enum(["help", "bug", "idea"]),
    message: z.string().trim().min(10, "Tell us a little more.").max(4000),
    page: z.string().max(300).optional(),
});
const KIND_LABEL = { help: "Help request", bug: "Bug report", idea: "Idea" };

/** POST /api/account/support { kind, message, page? }: saved, and emailed to SUPPORT_EMAIL when that is set. */
export const contactSupport = guarded("contactSupport", "Couldn't send your message. Please try again.", async (req, res, userId) => {
    const body = parseBody(supportSchema, req, res);
    if (!body) return;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true, email: true } });
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    const saved = await prisma.supportMessage.create({ data: { userId, ...body } });

    const to = process.env.SUPPORT_EMAIL?.trim();
    if (to) {
        // Already saved, so a mail problem doesn't lose it
        await sendMail({
            to,
            replyTo: user.email,
            subject: `[DevPrep] ${KIND_LABEL[body.kind]} #${saved.id}`,
            text: `${user.username} <${user.email}>\nPage: ${body.page ?? "-"}\n\n${body.message}\n`,
        }).catch((err) => console.error("[contactSupport] email failed", err?.message ?? err));
    }
    return res.status(201).json({ success: true });
});
