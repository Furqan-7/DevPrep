import type { NextFunction, Request, Response } from "express";

/**
 * Fixed-window request limits kept in memory: enough for one server process. Each
 * limiter counts per signed-in user when MiddleWhere has run first, else per IP.
 */

interface Window {
    count: number;
    resetAt: number;
}

const limiters: Map<string, Window>[] = [];

// Drop expired windows once a minute so the maps don't grow without bound.
setInterval(() => {
    const now = Date.now();
    for (const hits of limiters) for (const [key, w] of hits) if (w.resetAt <= now) hits.delete(key);
}, 60_000).unref();

type KeyFn = (req: Request, res: Response) => string;

const byUserOrIp: KeyFn = (req, res) => (res.locals.userId !== undefined ? `user:${res.locals.userId}` : `ip:${req.ip}`);

export function rateLimit({ windowMs, max, message, key = byUserOrIp }: { windowMs: number; max: number; message: string; key?: KeyFn }) {
    const hits = new Map<string, Window>();
    limiters.push(hits);
    const limit = (req: Request, res: Response, next: NextFunction) => {
        const k = key(req, res);
        const now = Date.now();
        let w = hits.get(k);
        if (!w || w.resetAt <= now) {
            w = { count: 0, resetAt: now + windowMs };
            hits.set(k, w);
        }
        w.count++;
        if (w.count > max) {
            res.setHeader("Retry-After", String(Math.ceil((w.resetAt - now) / 1000)));
            return res.status(429).json({ success: false, message });
        }
        next();
    };
    /** What a signed-in user has used of this limit, for the settings page. */
    limit.usage = (userId: number) => {
        const w = hits.get(`user:${userId}`);
        const active = w && w.resetAt > Date.now() ? w : null;
        return { max, used: Math.min(max, active?.count ?? 0), resetsAt: active ? new Date(active.resetAt) : null };
    };
    return limit;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

// Per address and account, so one person guessing a password is stopped quickly while
// many students behind one campus IP can still sign in.
const perAccount = rateLimit({
    windowMs: 15 * MINUTE,
    max: 10,
    message: TOO_MANY,
    key: (req, res) => {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        return `${byUserOrIp(req, res)}|${email}`;
    },
});
const perAddress = rateLimit({ windowMs: 15 * MINUTE, max: 100, message: TOO_MANY, key: (req) => `ip:${req.ip}` });

/** Sign in, sign up, password resets and checks of the current password. */
export const authLimit = [perAddress, perAccount];

/** Emails sent for password resets: per address and email, and per address overall. */
export const resetEmailLimit = [
    rateLimit({ windowMs: HOUR, max: 30, message: "Too many reset requests. Please try again later.", key: (req) => `ip:${req.ip}` }),
    rateLimit({
        windowMs: HOUR,
        max: 3,
        message: "Too many reset requests. Please try again later.",
        key: (req) => `ip:${req.ip}|${String(req.body?.email ?? "").trim().toLowerCase()}`,
    }),
];

/** Starting interviews (each one plans questions with the model). */
export const interviewStartLimit = rateLimit({ windowMs: HOUR, max: 15, message: "You've started a lot of interviews this hour. Please try again later." });

/** Live interview turns: about 11 per interview, and many short ones while someone codes out loud. */
export const interviewTurnLimit = rateLimit({ windowMs: HOUR, max: 300, message: "Too many answers this hour. Please take a break and try again later." });

/** Saving the code during a coding interview: every few seconds while typing. */
export const codingWorkLimit = rateLimit({ windowMs: HOUR, max: 2000, message: "Your code is being saved too often. Please try again in a few minutes." });

/** Reports, answer retries, resume tools and code reviews. */
export const aiLimit = rateLimit({ windowMs: HOUR, max: 40, message: "You've reached the hourly limit for AI feedback. Please try again later." });

/** Prewarm calls from the voice server; cheap, but still a database read each. */
export const prewarmLimit = rateLimit({ windowMs: MINUTE, max: 30, message: "Too many requests." });

/** Emails confirming an address, and support messages: enough for real use, not for flooding an inbox. */
export const accountEmailLimit = rateLimit({ windowMs: HOUR, max: 5, message: "Too many emails sent. Please try again in an hour." });
export const supportLimit = rateLimit({ windowMs: HOUR, max: 5, message: "You've sent several messages this hour. Please try again later." });

/** Recordings turned into text by the website, for retrying answers in a report. */
export const transcriptionLimit = rateLimit({ windowMs: HOUR, max: 60, message: "You've sent a lot of recordings this hour. Please type your answer or try again later." });

/** Page counts and browser errors, sent without signing in. */
export const pageViewLimit = rateLimit({ windowMs: MINUTE, max: 60, message: "Too many requests." });
export const clientErrorLimit = rateLimit({ windowMs: HOUR, max: 30, message: "Too many requests." });

/** Public profiles, opened without signing in. */
export const publicProfileLimit = rateLimit({ windowMs: MINUTE, max: 60, message: "Too many requests. Please wait a minute and try again." });

/** Exports read everything in the account. */
export const exportLimit = rateLimit({ windowMs: HOUR, max: 5, message: "You've downloaded your data several times this hour. Please try again later." });
