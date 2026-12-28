import crypto from "crypto";
import jwt from "jsonwebtoken";
import { prisma } from "@repo/database";

/**
 * Sign-in tokens. Each one carries a fingerprint of the password it was issued under, so
 * changing or resetting the password ends every older sign-in. The fingerprint is a hash
 * of the stored bcrypt hash and reveals nothing about the password.
 */

const TOKEN_TTL = "7d";
const secret = () => process.env.JWT_TOKEN as string;

export interface TokenUser {
    id: number;
    username: string;
    password: string | null;
}

const fingerprint = (password: string | null) =>
    crypto.createHmac("sha256", secret()).update(password ?? "no-password").digest("hex").slice(0, 16);

// The current fingerprint per user, so a live interview turn doesn't wait for the database.
// Entries are dropped when this server changes a password and expire soon otherwise.
const CACHE_MS = 30_000;
const CACHE_MAX = 5000;
const current = new Map<number, { value: string; until: number }>();

export function issueToken(user: TokenUser): string {
    return jwt.sign({ userId: user.id, username: user.username, pw: fingerprint(user.password) }, secret(), { expiresIn: TOKEN_TTL });
}

/** Call after changing a user's password or deleting the account. */
export function forgetSignIns(userId: number) {
    current.delete(userId);
}

/**
 * The user id a token signs in, or null when it is invalid, expired, from before a password
 * change, or for a deleted account. Database errors are thrown, not treated as signed out.
 */
export async function verifyToken(token: string): Promise<number | null> {
    let claims: jwt.JwtPayload;
    try {
        const decoded = jwt.verify(token, secret());
        if (typeof decoded !== "object") return null;
        claims = decoded;
    } catch {
        return null;
    }
    const userId = Number(claims.userId);
    if (!Number.isInteger(userId) || typeof claims.pw !== "string") return null;

    const cached = current.get(userId);
    if (cached && cached.until > Date.now()) return cached.value === claims.pw ? userId : null;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { password: true } });
    if (!user) return null;
    const value = fingerprint(user.password);
    if (current.size >= CACHE_MAX) current.clear();
    current.set(userId, { value, until: Date.now() + CACHE_MS });
    return value === claims.pw ? userId : null;
}
