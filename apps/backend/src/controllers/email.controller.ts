import { prisma } from "@repo/database";
import bcrypt from "bcrypt";
import crypto from "crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { frontendUrl, sendMail } from "../lib/mailer";
import { parseBody, userIdOf } from "../lib/request";
import { emailSchema, findUsersByEmail } from "../lib/users";
import { saveSettings } from "../services/settings.service";
import { escapeHtml, hashToken } from "./auth.controller";

/** Confirming an email address, and changing it: the new address takes over once confirmed. */

const LINK_TTL_MS = 24 * 60 * 60 * 1000;

/** Emails a one-time link to `email`. Only the newest link works. */
export async function sendConfirmation(user: { id: number; username: string; email: string }, email: string) {
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.$transaction([
        prisma.emailToken.deleteMany({ where: { userId: user.id } }),
        prisma.emailToken.create({ data: { userId: user.id, email, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + LINK_TTL_MS) } }),
    ]);
    const link = `${frontendUrl()}/auth/confirm-email?token=${token}`;
    const what = email === user.email ? "Confirm this is your email address for DevPrep." : "Confirm this address to use it for your DevPrep account from now on.";
    await sendMail({
        to: email,
        subject: "Confirm your email for DevPrep",
        text: `Hi ${user.username},\n\n${what} The link works for 24 hours:\n\n${link}\n\nIf it wasn't you, ignore this email.\n`,
        html: `<p>Hi ${escapeHtml(user.username)},</p><p>${what} The link works for 24 hours:</p><p><a href="${link}">Confirm email</a></p><p>If it wasn't you, ignore this email.</p>`,
    });
}

/** POST /api/account/email/verify: sends the link for the current address again. */
export const resendConfirmation = async (_req: Request, res: Response) => {
    try {
        const user = await prisma.user.findUnique({ where: { id: userIdOf(res) }, include: { settings: { select: { verifiedEmail: true } } } });
        if (!user) return res.status(404).json({ success: false, message: "Account not found." });
        if (user.settings?.verifiedEmail === user.email) return res.json({ success: true, alreadyVerified: true });
        await sendConfirmation(user, user.email);
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[resendConfirmation]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't send the email. Please try again." });
    }
};

const changeSchema = z.object({ email: emailSchema, password: z.string().max(200).optional() });

/** POST /api/account/email { email, password }: the address changes when the link sent to it is opened. */
export const requestEmailChange = async (req: Request, res: Response) => {
    const body = parseBody(changeSchema, req, res);
    if (!body) return;
    try {
        const user = await prisma.user.findUnique({ where: { id: userIdOf(res) } });
        if (!user) return res.status(404).json({ success: false, message: "Account not found." });
        if (!user.password) return res.status(409).json({ success: false, message: "Set a password first, then change your email." });
        if (!body.password || !(await bcrypt.compare(body.password, user.password))) {
            return res.status(400).json({ success: false, message: "Your password is incorrect." });
        }
        if (body.email === user.email) return res.status(400).json({ success: false, message: "That's already your email." });
        // Same answer when the address has another account, so this can't be used to look people up
        const taken = (await findUsersByEmail(body.email)).some((u) => u.id !== user.id);
        if (!taken) await sendConfirmation(user, body.email);
        return res.json({ success: true, message: `We've sent a link to ${body.email}. Your email changes when you open it.` });
    } catch (err: any) {
        console.error("[requestEmailChange]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't send the email. Please try again." });
    }
};

const tokenSchema = z.object({ token: z.string().min(32).max(128) });
const EXPIRED = "This link has expired or was already used. Send a new one from Settings.";

/** POST /api/auth/confirm-email { token } */
export const confirmEmail = async (req: Request, res: Response) => {
    const parsed = tokenSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: EXPIRED });
    try {
        const record = await prisma.emailToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) }, include: { user: true } });
        if (!record || record.expiresAt.getTime() < Date.now()) return res.status(400).json({ success: false, message: EXPIRED });

        const { user, email } = record;
        const changed = email !== user.email;
        if (changed) {
            if ((await findUsersByEmail(email)).some((u) => u.id !== user.id)) {
                return res.status(409).json({ success: false, message: "Another account already uses this email." });
            }
            // Reset links sent to the old address stop working with it
            await prisma.$transaction([
                prisma.user.update({ where: { id: user.id }, data: { email } }),
                prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
            ]);
        }
        await saveSettings(user.id, { verifiedEmail: email });
        await prisma.emailToken.deleteMany({ where: { userId: user.id } });
        if (changed) {
            await sendMail({
                to: user.email,
                subject: "Your DevPrep email was changed",
                text: `Hi ${user.username},\n\nThe email for your DevPrep account is now ${email}. If it wasn't you, reply to this email straight away.\n`,
            }).catch((err) => console.error("[confirmEmail] notice failed", err?.message ?? err));
        }
        return res.json({ success: true, email, changed });
    } catch (err: any) {
        if (err?.code === "P2002") return res.status(409).json({ success: false, message: "Another account already uses this email." });
        console.error("[confirmEmail]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
    }
};
