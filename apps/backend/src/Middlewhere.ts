import { NextFunction, Request, Response } from "express";
import { config } from "dotenv";
import { verifyToken } from "./lib/auth-token";
config();

/** Requires a valid sign-in token in the `token` header and sets res.locals.userId. */
export async function MiddleWhere(req: Request, res: Response, next: NextFunction) {
    const token = req.headers.token;

    if (!token || typeof token !== "string") {
        return res.status(411).json({ message: "Invalid Token" });
    }

    try {
        const userId = await verifyToken(token);
        if (!userId) return res.status(403).json({ message: "Invalid or Expired Token" });
        res.locals.userId = userId;
    } catch (err: any) {
        // The database is unreachable: not a reason to sign anyone out
        console.error("[MiddleWhere]", err?.message ?? err);
        return res.status(503).json({ success: false, message: "Something went wrong on our side. Please try again." });
    }
    next();
}
