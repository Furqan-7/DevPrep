import { prisma } from "@repo/database";
import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import { z } from "zod";
import { forgetSignIns, issueToken } from "../lib/auth-token";
import { userIdOf } from "../lib/request";
import { nameSchema } from "../lib/users";
import { deleteInterviews } from "../services/cleanup.service";
import { loadSettings } from "../services/settings.service";
import { PASSWORD_MIN } from "./auth.controller";

/**
 * The signed-in user's account: profile, password and deleting the account with all of
 * its data. Every route runs behind MiddleWhere.
 */

const updateSchema = z.object({ username: nameSchema });
const passwordSchema = z.object({
    currentPassword: z.string().max(200).optional(),
    newPassword: z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).max(200),
});
const deleteSchema = z.object({ password: z.string().max(200).optional(), confirm: z.literal("DELETE") });

async function isEmailVerified(userId: number, email: string) {
    // Settings stay usable while the table isn't there yet
    const settings = await loadSettings(userId).catch(() => null);
    return settings?.verifiedEmail === email;
}

/** GET /api/account */
export const getAccount = async (_req: Request, res: Response) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userIdOf(res) },
            select: { username: true, email: true, password: true, accounts: { select: { provider: true } } },
        });
        if (!user) return res.status(404).json({ success: false, message: "Account not found." });
        return res.json({
            success: true,
            account: {
                username: user.username,
                email: user.email,
                hasPassword: !!user.password,
                providers: [...new Set(user.accounts.map((a) => a.provider))],
                emailVerified: await isEmailVerified(userIdOf(res), user.email),
            },
        });
    } catch (err: any) {
        console.error("[getAccount]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load your account." });
    }
};

/** PATCH /api/account { username } */
export const updateAccount = async (req: Request, res: Response) => {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid name." });
    try {
        const user = await prisma.user.update({ where: { id: userIdOf(res) }, data: { username: parsed.data.username }, select: { username: true } });
        return res.json({ success: true, username: user.username });
    } catch (err: any) {
        console.error("[updateAccount]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't save your name." });
    }
};

/**
 * POST /api/account/password { currentPassword, newPassword }
 * currentPassword is required when the account has one; Google-only accounts can set a
 * first password here. Signs out every other device; the answer has a new token for this one.
 */
export const changePassword = async (req: Request, res: Response) => {
    const parsed = passwordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid password." });
    try {
        const id = userIdOf(res);
        const user = await prisma.user.findUnique({ where: { id }, select: { password: true } });
        if (!user) return res.status(404).json({ success: false, message: "Account not found." });
        if (user.password) {
            const ok = parsed.data.currentPassword ? await bcrypt.compare(parsed.data.currentPassword, user.password) : false;
            if (!ok) return res.status(400).json({ success: false, message: "Your current password is incorrect." });
        }
        const updated = await prisma.user.update({ where: { id }, data: { password: await bcrypt.hash(parsed.data.newPassword, 10) } });
        forgetSignIns(id);
        return res.json({ success: true, message: "Password updated.", token: await issueToken(updated) });
    } catch (err: any) {
        console.error("[changePassword]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't update your password." });
    }
};

/**
 * DELETE /api/account { confirm: "DELETE", password }
 * Removes the account and everything in it: interviews and reports, resume,
 * applications, coding submissions and progress. password is required when the
 * account has one.
 */
export const deleteAccount = async (req: Request, res: Response) => {
    const parsed = deleteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Type DELETE to confirm." });
    try {
        const id = userIdOf(res);
        const user = await prisma.user.findUnique({ where: { id }, select: { password: true } });
        if (!user) return res.status(404).json({ success: false, message: "Account not found." });
        if (user.password) {
            const ok = parsed.data.password ? await bcrypt.compare(parsed.data.password, user.password) : false;
            if (!ok) return res.status(400).json({ success: false, message: "Your password is incorrect." });
        }
        // Interviews aren't linked to the user by a foreign key, so they go first;
        // everything else cascades from the user row.
        await deleteInterviews({ userId: id });
        await prisma.user.delete({ where: { id } });
        forgetSignIns(id);
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[deleteAccount]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't delete your account. Please try again." });
    }
};
