import { signinSchema, signupSchema } from "../types";
import { prisma } from "@repo/database";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import crypto from "crypto";
import { z } from "zod";
import { frontendUrl, sendMail } from "../lib/mailer";
import dotenv from "dotenv";
import path from "path";
// Load .env file for local dev; in production (Render), env vars are injected directly.
// `override: false` ensures platform-injected vars are never overwritten.
dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: false });
dotenv.config({ path: path.resolve(__dirname, "../../../packages/database/.env"), override: false });
import axios from "axios";


const getGoogleOAuthConfig = () => {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_SECRET_KEY?.trim();
    const redirectUrl = (
        process.env.GOOGLE_REDIRECT_URL?.trim() ??
        process.env.GOOGLE_REDIRECT_URI?.trim()
    );

    const missing = [
        !clientId && "GOOGLE_CLIENT_ID",
        !clientSecret && "GOOGLE_SECRET_KEY",
        !redirectUrl && "GOOGLE_REDIRECT_URL or GOOGLE_REDIRECT_URI",
    ].filter((name): name is string => Boolean(name));

    let redirectUrlError: string | undefined;
    if (redirectUrl) {
        try {
            const parsedUrl = new URL(redirectUrl);
            if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
                redirectUrlError = "redirect URL must use HTTPS outside localhost";
            }
        } catch {
            redirectUrlError = "redirect URL is not a valid URL";
        }
    }

    return {
        clientId,
        clientSecret,
        redirectUrl,
        missing,
        redirectUrlError,
    };
};

export const signup = async (req: Request, res: Response) => {
    const Response = signupSchema.safeParse(req.body);

    if (!Response.success) {
        return res.status(411).json({
            message: "Invalid input",
            success: false
        });
    }

    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;



    const HashedPassword = await bcrypt.hash(password, 10);

    try {
        const UserExist = await prisma.user.findUnique({
            where: { email }
        });

        if (UserExist) {
            return res.status(400).json({
                message: "User already exists with this email",
                success: false
            });
        }

        const user = await prisma.user.create({
            data: {
                username,
                email,
                password: HashedPassword
            }
        });

        const token = jwt.sign({
            userId: user.id, username: user.username
        }, process.env.JWT_TOKEN as string, {
            expiresIn: "7d"
        });

        return res.status(200).json({
            message: "User created successfully",
            username: user.username,
            token: token,
            id: user.id,
            success: true
        });

    } catch (e: any) {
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

        const email = req.body.email;
        const password = req.body.password;

        const user = await prisma.user.findUnique({
            where: {
                email
            }
        });

        // Same answer for an unknown email and a wrong password, so the API doesn't
        // reveal which addresses have accounts.
        const isPasswordCorrect = user?.password ? await bcrypt.compare(password, user.password) : false;
        if (!user || !isPasswordCorrect) {
            return res.status(400).json({
                message: "Email or password is incorrect.",
                success: false
            })
        };

        const token = jwt.sign({
            userId: user.id, username: user.username
        }, process.env.JWT_TOKEN as string, {
            expiresIn: "7d"
        });

        return res.status(200).json({
            message: "User logged in successfully",
            success: true,
            username: user.username,
            id: user.id,
            token
        });

    } catch (error: any) {
        console.error("[SIGNIN ERROR]", error?.message ?? error);
        return res.status(500).json({
            message: "Internal Server Error",
            success: false
        });
    }
};

export const google = async (req: Request, res: Response) => {
    const config = getGoogleOAuthConfig();
    if (
        config.missing.length > 0 ||
        config.redirectUrlError ||
        !config.clientId ||
        !config.redirectUrl
    ) {
        console.error("[Google OAuth] configuration is invalid", {
            missing: config.missing,
            redirectUrlError: config.redirectUrlError ?? null,
            clientIdFormat: config.clientId
                ? config.clientId.endsWith(".apps.googleusercontent.com")
                    ? "valid-looking"
                    : "unexpected-format"
                : "missing",
            clientSecretPresent: Boolean(config.clientSecret),
        });
        return res.status(503).json({ error: "Google sign-in isn't available right now." });
    }

    const clientId = config.clientId;
    const redirectUrl = config.redirectUrl;
    const rootUrl = "https://accounts.google.com/o/oauth2/v2/auth";

    const options = {
        redirect_uri: redirectUrl,
        client_id: clientId,
        access_type: "offline",
        response_type: "code",
        prompt: "consent",
        scope: [
            "https://www.googleapis.com/auth/userinfo.email",
            "https://www.googleapis.com/auth/userinfo.profile"
        ].join(" "),
    };

    const qs = new URLSearchParams(options);
    res.redirect(`${rootUrl}?${qs.toString()}`);
}

export const googleCallback = async (req: Request, res: Response) => {
    const code = req.query.code as string;

    if (!code) {
        return res.status(400).json({ error: "No code provided by Google" });
    }

    try {
        const config = getGoogleOAuthConfig();
        if (config.missing.length > 0 || config.redirectUrlError) {
            console.error("[Google OAuth] callback configuration is invalid", {
                missing: config.missing,
                redirectUrlError: config.redirectUrlError ?? null,
            });
            return res.status(503).json({ error: "Google sign-in isn't available right now." });
        }

        // 1. Exchange the code for tokens
        const tokenRes = await axios.post("https://oauth2.googleapis.com/token", {
            code,
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: config.redirectUrl,
            grant_type: "authorization_code",
        });

        const { access_token } = tokenRes.data;

        // 2. Use the access_token to fetch the user's Google profile
        const profileRes = await axios.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            { headers: { Authorization: `Bearer ${access_token}` } }
        );

        const { id: googleId, email, name } = profileRes.data;

        // 3. Upsert the user — handles both new sign-ups and returning users
        const user = await prisma.user.upsert({
            where: { email },
            update: { username: name },
            create: { username: name, email },
        });

        // 4. Upsert the linked OAuth account
        await prisma.account.upsert({
            where: {
                provider_providerAccountId: {
                    provider: "google",
                    providerAccountId: googleId,
                },
            },
            update: {},
            create: {
                provider: "google",
                providerAccountId: googleId,
                userId: user.id,
            },
        });

        // 5. Sign a JWT and set it as a cookie
        const token = jwt.sign(
            { userId: user.id, username: user.username },
            process.env.JWT_TOKEN as string,
            { expiresIn: "7d" }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        const redirectTo = process.env.NODE_ENV === "production"
            ? "https://devprep-frontend.vercel.app/dashboard"
            : "http://localhost:3000/dashboard";

        res.redirect(redirectTo);

    } catch (error) {
        if (axios.isAxiosError(error)) {
            console.error("[Google OAuth] Google API request failed", {
                status: error.response?.status ?? null,
                data: error.response?.data ?? null,
            });
            return res.status(502).json({ error: "Google sign-in failed. Please try again." });
        }

        console.error("[Google OAuth] Unexpected callback error", error);
        return res.status(500).json({ error: "Google OAuth callback failed" });
    }
};

/**
 * GET /api/auth/me
 *
 * A lightweight "who am I?" endpoint used exclusively by the Google OAuth path.
 *
 * After a successful Google sign-in the backend sets an httpOnly "token" cookie
 * (see googleCallback above). Because httpOnly cookies are inaccessible to JS,
 * the frontend can't read the JWT directly. This endpoint:
 *   1. Reads the "token" cookie from the request (cookie-parser middleware must
 *      be registered in index.ts for req.cookies to be populated).
 *   2. Verifies the JWT signature and expiry.
 *   3. Fetches the user's username & email from the database.
 *   4. Returns { username, email } so the frontend can display the correct name.
 *
 * For JWT-login users this endpoint is never called — the frontend reads
 * "username" from localStorage directly (set during sign-in / sign-up).
 */
export const me = async (req: Request, res: Response) => {
    // req.cookies is populated by the cookie-parser middleware in index.ts.
    const token = (req as any).cookies?.token;

    if (!token) {
        return res.status(401).json({ error: "Not authenticated" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_TOKEN as string) as {
            userId: number;
            username: string;
        };

        // Fetch fresh data from DB so we always return the current username/email,
        // even if the JWT was issued before a profile update.
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { username: true, email: true },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json({
            username: user.username,
            email: user.email,
        });

    } catch (err) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};

/* ───────── password reset ───────── */

const RESET_TTL_MS = 60 * 60 * 1000; // links work for an hour
export const PASSWORD_MIN = 8;

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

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
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, username: true, email: true } });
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

/** POST /api/auth/reset-password { token, password } */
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
        return res.json({ success: true, message: "Password updated. You can sign in now." });
    } catch (err: any) {
        console.error("[resetPassword]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
    }
};

function escapeHtml(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
