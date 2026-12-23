import { prisma } from "@repo/database";
import { z } from "zod";

/** Emails are stored in lower case; "Asha@Example.com" and "asha@example.com" are one account. */
export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const NAME_MIN = 2;
export const NAME_MAX = 50;

/** A display name: trimmed, with runs of spaces collapsed. */
export const nameSchema = z
    .string()
    .transform((s) => s.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(NAME_MIN, `Use at least ${NAME_MIN} characters.`).max(NAME_MAX, `Use at most ${NAME_MAX} characters.`));

export interface UserRow {
    id: number;
    username: string;
    email: string;
    password: string | null;
}

/**
 * Accounts with this email whatever its capitals, the one spelled as typed first. Accounts
 * from before emails were stored in lower case can differ only by capitals, so there may
 * be more than one.
 */
export async function findUsersByEmail(typed: string): Promise<UserRow[]> {
    const email = typed.trim();
    const users = await prisma.$queryRaw<UserRow[]>`
        SELECT id, username, email, password FROM "User" WHERE lower(email) = lower(${email}) ORDER BY id`;
    return users.sort((a, b) => Number(b.email === email) - Number(a.email === email));
}
