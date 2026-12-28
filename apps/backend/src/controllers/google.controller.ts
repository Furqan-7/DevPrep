import { prisma } from "@repo/database";
import { countUsage } from "../services/usage.service";
import axios from "axios";
import crypto from "crypto";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { issueToken } from "../lib/auth-token";
import { frontendUrl } from "../lib/mailer";
import { parseBody, userIdOf } from "../lib/request";
import { findUsersByEmail, NAME_MAX } from "../lib/users";
import { z } from "zod";

/**
 * Google sign-in, and connecting Google to an existing account from Settings.
 *
 * Both start at GET /api/auth/google. A random value is kept in a cookie and in Google's
 * `state`, so a sign-in can only finish in the browser that started it. Afterwards the
 * browser returns to the app with the result in the URL's fragment, which is never sent
 * to a server:
 *   sign in   /auth/callback#token=…&username=…
 *   connect   /dashboard/settings#google=<proof>, which the app posts to
 *             /api/account/google with the user's own token. Connecting therefore always
 *             applies to the account signed in to the app.
 *   failure   /auth/callback#error=… or /dashboard/settings#google-error=…
 */

const STATE_COOKIE = "google_state";
const STATE_TTL_MS = 10 * 60 * 1000;

const getConfig = () => {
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

/** GET /api/auth/providers: whether Google sign-in is set up on this server. */
export const providers = (_req: Request, res: Response) => {
    const config = getConfig();
    res.json({ success: true, google: config.missing.length === 0 && !config.redirectUrlError });
};

const appUrl = (purpose: string, params: Record<string, string>) =>
    `${frontendUrl()}${purpose === "connect" ? "/dashboard/settings" : "/auth/callback"}#${new URLSearchParams(params)}`;

const failure = (purpose: string, message: string) => appUrl(purpose, { [purpose === "connect" ? "google-error" : "error"]: message });

/** GET /api/auth/google, or /api/auth/google?connect=1 from Settings. */
export const google = async (req: Request, res: Response) => {
    const purpose = req.query.connect ? "connect" : "signin";
    const config = getConfig();
    if (config.missing.length > 0 || config.redirectUrlError || !config.clientId || !config.redirectUrl) {
        console.error("[google] configuration is invalid", { missing: config.missing, redirectUrlError: config.redirectUrlError ?? null });
        return res.redirect(failure(purpose, "Google sign-in isn't available right now."));
    }

    const state = `${purpose}.${crypto.randomBytes(24).toString("base64url")}`;
    res.cookie(STATE_COOKIE, state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: STATE_TTL_MS,
        path: "/api/auth/google",
    });
    const params = new URLSearchParams({
        redirect_uri: config.redirectUrl,
        client_id: config.clientId,
        response_type: "code",
        prompt: "select_account",
        scope: "openid email profile",
        state,
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
};

interface GoogleProfile {
    id: string;
    email: string;
    name?: string;
    verified_email?: boolean;
}

async function fetchProfile(code: string): Promise<GoogleProfile> {
    const config = getConfig();
    const { data } = await axios.post("https://oauth2.googleapis.com/token", {
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUrl,
        grant_type: "authorization_code",
    });
    const profile = await axios.get("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${data.access_token}` } });
    return profile.data;
}

/** GET /api/auth/google/callback */
export const googleCallback = async (req: Request, res: Response) => {
    const { code, state } = req.query;
    const expected = req.cookies?.[STATE_COOKIE];
    res.clearCookie(STATE_COOKIE, { path: "/api/auth/google" });
    const purpose = String(state ?? "").startsWith("connect.") ? "connect" : "signin";

    if (!expected || state !== expected) return res.redirect(failure(purpose, "That Google sign-in has expired. Please try again."));
    if (typeof code !== "string") return res.redirect(failure(purpose, "Google sign-in was cancelled."));

    try {
        const profile = await fetchProfile(code);
        // An unconfirmed address could belong to someone else's account here
        if (!profile.id || !profile.email || !profile.verified_email) {
            return res.redirect(failure(purpose, "Confirm your email address with Google first, then try again."));
        }

        if (purpose === "connect") {
            const proof = jwt.sign({ googleId: profile.id, purpose: "google-connect" }, process.env.JWT_TOKEN as string, { expiresIn: "5m" });
            return res.redirect(appUrl(purpose, { google: proof }));
        }

        const user = await findOrCreateUser(profile);
        if (!user) {
            return res.redirect(failure(purpose, "You already have an account with this email. Sign in with your password, then connect Google in Settings."));
        }
        return res.redirect(appUrl(purpose, { token: await issueToken(user), username: user.username }));
    } catch (err: any) {
        console.error("[googleCallback]", err?.response?.status ?? "", err?.message ?? err);
        return res.redirect(failure(purpose, "Google sign-in failed. Please try again."));
    }
};

/**
 * The account linked to this Google account, or a new one. Null when an account with the
 * same email exists but isn't linked: whoever made it may not own the address, so the two
 * are only joined by someone who can sign in to it, or once it has confirmed the address.
 */
async function findOrCreateUser(profile: GoogleProfile) {
    const key = { provider: "google", providerAccountId: profile.id };
    const linked = await prisma.account.findUnique({ where: { provider_providerAccountId: key }, include: { user: true } });
    if (linked) return linked.user;

    const email = profile.email.toLowerCase();
    const [existing] = await findUsersByEmail(profile.email);
    if (existing) {
        const settings = await prisma.userSettings.findUnique({ where: { userId: existing.id }, select: { verifiedEmail: true } });
        if (existing.password && settings?.verifiedEmail !== existing.email) return null;
        await prisma.account.create({ data: { ...key, userId: existing.id } });
        return existing;
    }
    countUsage("signed_up");
    return prisma.user.create({
        data: {
            username: String(profile.name || email.split("@")[0]).slice(0, NAME_MAX),
            email,
            accounts: { create: key },
            settings: { create: { verifiedEmail: email } },
        },
    });
}

/* ───────── Settings ───────── */

const connectSchema = z.object({ proof: z.string().max(2000) });

/** POST /api/account/google { proof } */
export const connectGoogle = async (req: Request, res: Response) => {
    const body = parseBody(connectSchema, req, res);
    if (!body) return;
    let googleId: string;
    try {
        const claims = jwt.verify(body.proof, process.env.JWT_TOKEN as string) as jwt.JwtPayload;
        if (claims.purpose !== "google-connect") throw new Error("wrong purpose");
        googleId = String(claims.googleId);
    } catch {
        return res.status(400).json({ success: false, message: "That took too long. Please connect Google again." });
    }
    try {
        const key = { provider: "google", providerAccountId: googleId };
        const linked = await prisma.account.findUnique({ where: { provider_providerAccountId: key } });
        if (linked && linked.userId !== userIdOf(res)) {
            return res.status(409).json({ success: false, message: "That Google account is already connected to another DevPrep account." });
        }
        if (!linked) await prisma.account.create({ data: { ...key, userId: userIdOf(res) } });
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[connectGoogle]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't connect Google. Please try again." });
    }
};

/** DELETE /api/account/google. Needs a password first, or there would be no way to sign in. */
export const disconnectGoogle = async (_req: Request, res: Response) => {
    try {
        const id = userIdOf(res);
        const user = await prisma.user.findUnique({ where: { id }, select: { password: true } });
        if (!user?.password) {
            return res.status(409).json({ success: false, message: "Set a password first, so you can still sign in." });
        }
        await prisma.account.deleteMany({ where: { userId: id, provider: "google" } });
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[disconnectGoogle]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't disconnect Google. Please try again." });
    }
};
