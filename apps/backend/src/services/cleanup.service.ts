import { prisma } from "@repo/database";
import { forgetSession } from "./interview-engine.service";
import { forgetOwnership } from "../lib/session-access";
import { keepCountOf } from "./daily-limit.service";

/**
 * Deletes interviews with everything under them. Questions and reports reference the
 * session without cascading deletes, so they go first; answer retries cascade from
 * their question. Returns how many interviews were deleted.
 */
export async function deleteInterviews(where: { userId: number; id?: number }): Promise<number> {
    const sessions = await prisma.interviewSession.findMany({ where, select: { id: true } });
    const ids = sessions.map((s) => s.id);
    if (!ids.length) return 0;
    await keepCountOf(where);
    await prisma.$transaction([
        prisma.interviewReport.deleteMany({ where: { sessionId: { in: ids } } }),
        prisma.interviewQuestion.deleteMany({ where: { sessionId: { in: ids } } }),
        prisma.interviewSession.deleteMany({ where: { id: { in: ids } } }),
    ]);
    for (const id of ids) {
        forgetSession(id);
        forgetOwnership(id);
    }
    return ids.length;
}
