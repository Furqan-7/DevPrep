import crypto from "crypto";
import { Router } from "express";
import { getSharedReport } from "../controllers/report.controller";
import { runDueEmails, unsubscribe } from "../services/notification.service";

/** Routes that need no sign-in. */
const router: Router = Router();

router.get("/reports/:token", getSharedReport);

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

export default router;
