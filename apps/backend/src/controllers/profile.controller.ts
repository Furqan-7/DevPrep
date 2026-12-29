import type { Request, Response } from "express";
import { userIdOf } from "../lib/request";
import { loadProfile, loadPublicProfile } from "../services/profile.service";

/** GET /api/account/profile?tz=: the signed-in user's profile, with everything only they see. */
export const getProfile = async (req: Request, res: Response) => {
    try {
        const profile = await loadProfile(userIdOf(res), typeof req.query.tz === "string" ? req.query.tz : "UTC");
        if (!profile) return res.status(404).json({ success: false, message: "Account not found." });
        return res.json({ success: true, profile });
    } catch (err: any) {
        console.error("[getProfile]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load your profile." });
    }
};

/** GET /api/public/profiles/:username: a profile its owner made public. A private one answers like one that doesn't exist. */
export const getPublicProfile = async (req: Request, res: Response) => {
    try {
        const profile = await loadPublicProfile(String(req.params.username ?? ""));
        if (!profile) return res.status(404).json({ success: false, message: "Profile not found." });
        return res.json({ success: true, profile });
    } catch (err: any) {
        console.error("[getPublicProfile]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load this profile." });
    }
};
