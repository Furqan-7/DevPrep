import { signinSchema, signupSchema } from "../types";
import { countUsage } from "../services/usage.service";
import { prisma } from "@repo/database";
import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { frontendUrl, sendMail } from "../lib/mailer";
import { forgetSignIns, issueToken } from "../lib/auth-token";
import { findUsersByEmail } from "../lib/users";
import dotenv from "dotenv";
import path from "path";
// Load .env file for local dev; in production (Render), env vars are injected directly.
// `override: false` ensures platform-injected vars are never overwritten.
dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: false });
dotenv.config({ path: path.resolve(__dirname, "../../../packages/database/.env"), override: false });


export const signup = async (req: Request, res: Response) => {
    const Response = signupSchema.safeParse(req.body);

    if (!Response.success) {
        return res.status(411).json({
            message: "Invalid input",
            success: false
        });
    }

    const { username, email, password } = Response.data;

    try {
        if ((await findUsersByEmail(email)).length) {
            return res.status(400).json({
                message: "User already exists with this email",
                success: false
            });
        }

        const user = await prisma.user.create({
            data: { username, email, password: await bcrypt.hash(password, 10) }
        });
        countUsage("signed_up");

        return res.status(200).json({
            message: "User created successfully",
            username: user.username,
            token: await issueToken(user),
            id: user.id,
            success: true
        });

    } catch (e: any) {
        // Two sign-ups with the same email at the same moment
        if (e?.code === "P2002") {
            return res.status(400).json({ message: "User already exists with this email", success: false });
        }
        console.error("[SIGNUP ERROR]", e?.message ?? e);
        return res.status(500).json({
            message: "Internal Server Error",
            success: false
        });
    }
};

export const signin = async (req: Request, res: Response) => {
    const Response = signinSchema.safeParse(req.body);
    if (!Response.success) {
        return res.status(411).json({
            message: "Invalid Format",
            success: false
        })
    };

    try {
        const { email, password } = Response.data;

        // Usually one account; older ones may differ only by capitals, and the password tells them apart
        let user: Awaited<ReturnType<typeof findUsersByEmail>>[number] | undefined;
        for (const candidate of await findUsersByEmail(email)) {
            if (candidate.password && (await bcrypt.compare(password, candidate.password))) {
                user = candidate;
                break;
            }
        }

        // Same answer for an unknown email and a wrong password, so the API doesn't
        // reveal which addresses have accounts.
        if (!user) {
            return res.status(400).json({
                message: "Email or password is incorrect.",
                success: false
            })
        };

        return res.status(200).json({
            message: "User logged in successfully",
            success: true,
            username: user.username,
            id: user.id,
            token: await issueToken(user)
        });

    } catch (error: any) {
        console.error("[SIGNIN ERROR]", error?.message ?? error);
        return res.status(500).json({
            message: "Internal Server Error",
            success: false
        });
    }
};

/* ───────── password reset ───────── */

const RESET_TTL_MS = 60 * 60 * 1000; // links work for an hour
export const PASSWORD_MIN = 8;

export const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

const forgotSchema = z.object({ email: z.string().trim().email() });
const resetSchema = z.object({ token: z.string().min(32).max(128), password: z.string().min(PASSWORD_MIN).max(200) });

/**
 * POST /api/auth/forgot-password { email }
 * Emails a one-time reset link. Answers the same whether or not the address has an
 * account, so the form can't be used to find out who has signed up.
 */
export const forgotPassword = async (req: Request, res: Response) => {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, message: "Enter a valid email address." });
    const done = () => res.json({ success: true, message: "If that email has an account, a reset link is on its way." });

    try {
        const [user] = await findUsersByEmail(parsed.data.email);
        if (!user) return done();

        const token = crypto.randomBytes(32).toString("hex");
        await prisma.$transaction([
            // only the newest link works
            prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
            prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) } }),
        ]);

        const link = `${frontendUrl()}/auth/reset-password?token=${token}`;
        await sendMail({
            to: user.email,
            subject: "Reset your DevPrep password",
            text: `Hi ${user.username},\n\nSomeone asked to reset the password for your DevPrep account. Open this link within an hour to choose a new one:\n\n${link}\n\nIf it wasn't you, ignore this email; your password stays the same.\n`,
            html: `<p>Hi ${escapeHtml(user.username)},</p><p>Someone asked to reset the password for your DevPrep account. Open this link within an hour to choose a new one:</p><p><a href="${link}">Reset your password</a></p><p>If it wasn't you, ignore this email; your password stays the same.</p>`,
        });
        return done();
    } catch (err: any) {
        console.error("[forgotPassword]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "We couldn't send the email. Please try again." });
    }
};

/** POST /api/auth/reset-password { token, password }. Ends every existing sign-in. */
export const resetPassword = async (req: Request, res: Response) => {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
        const short = parsed.error.issues.some((i) => i.path[0] === "password");
        return res.status(400).json({ success: false, message: short ? `Use at least ${PASSWORD_MIN} characters.` : "This reset link isn't valid." });
    }
    try {
        const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(parsed.data.token) } });
        if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
            return res.status(400).json({ success: false, message: "This reset link has expired or was already used. Ask for a new one." });
        }
        const password = await bcrypt.hash(parsed.data.password, 10);
        await prisma.$transaction([
            prisma.user.update({ where: { id: record.userId }, data: { password } }),
            prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
        ]);
        forgetSignIns(record.userId);
        return res.json({ success: true, message: "Password updated. You can sign in now." });
    } catch (err: any) {
        console.error("[resetPassword]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
    }
};

export function escapeHtml(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
