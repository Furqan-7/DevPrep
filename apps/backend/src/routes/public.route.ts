import crypto from "crypto";
import { Router } from "express";
import { getPublicProfile } from "../controllers/profile.controller";
import { getSharedReport } from "../controllers/report.controller";
import { z } from "zod";
import { clientErrorLimit, pageViewLimit, publicProfileLimit } from "../lib/rate-limit";
import { runDueEmails, unsubscribe } from "../services/notification.service";
import { countPageView } from "../services/usage.service";

/** Routes that need no sign-in. */
const router: Router = Router();

router.get("/reports/:token", getSharedReport);
router.get("/profiles/:username", publicProfileLimit, getPublicProfile);

const page = (message: string) =>
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>DevPrep</title><body style="font:16px/1.5 system-ui;max-width:32rem;margin:20vh auto;padding:0 1.5rem"><p>${message}</p>`;

// Opened from an email, or posted by the mail app's own "Unsubscribe" button
router.all("/unsubscribe", async (req, res) => {
    if (req.method !== "GET" && req.method !== "POST") return res.status(405).end();
    try {
        const ok = await unsubscribe(String(req.query.token ?? ""));
        return res.status(ok ? 200 : 400).send(page(ok ? "You won't get these emails any more. You can switch them back on in Settings." : "This link isn't valid. You can change your emails in Settings."));
    } catch (err: any) {
        console.error("[unsubscribe]", err?.message ?? err);
        return res.status(500).send(page("Something went wrong. Please try again."));
    }
});

/** Sends the emails that are due. For an outside timer, with CRON_SECRET in the x-cron-secret header. */
router.post("/jobs/emails", async (req, res) => {
    const secret = process.env.CRON_SECRET?.trim();
    const given = String(req.headers["x-cron-secret"] ?? "");
    const same = secret && given.length === secret.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
    if (!same) return res.status(404).json({ success: false, message: "Not found." });
    try {
        return res.json({ success: true, sent: await runDueEmails() });
    } catch (err: any) {
        console.error("[jobs/emails]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't send the emails." });
    }
});

/** Counts a page view; see usage.service.ts for what is kept. */
router.post("/page-views", pageViewLimit, (req, res) => {
    if (typeof req.body?.path === "string") countPageView(req.body.path.slice(0, 300));
    res.status(204).end();
});

const clientErrorSchema = z.object({ message: z.string().min(1).max(500), stack: z.string().max(3000).optional(), path: z.string().max(200).optional() });

/** Errors in the browser that nothing caught, logged like the server's own. */
router.post("/client-errors", clientErrorLimit, (req, res) => {
    const body = clientErrorSchema.safeParse(req.body);
    // One line, so a made-up report can't pass for other log entries
    if (body.success) console.error("[browser]", JSON.stringify(body.data));
    res.status(204).end();
});

export default router;
