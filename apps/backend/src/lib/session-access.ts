import { prisma } from "@repo/database";

// Sessions confirmed to belong to a user; ownership never changes, so a hit skips the
// database on the next turn or prewarm. Entries are dropped when a session is deleted.
const owned = new Set<string>();
const OWNED_MAX = 5000;

/** True when the interview exists and belongs to the signed-in user. */
export async function ownsSession(sessionId: number, userId: number): Promise<boolean> {
    const key = `${sessionId}:${userId}`;
    if (owned.has(key)) return true;
    const session = await prisma.interviewSession.findFirst({ where: { id: sessionId, userId }, select: { id: true } });
    if (!session) return false;
    if (owned.size >= OWNED_MAX) owned.clear();
    owned.add(key);
    return true;
}

export function forgetOwnership(sessionId: number) {
    for (const key of owned) if (key.startsWith(`${sessionId}:`)) owned.delete(key);
}
