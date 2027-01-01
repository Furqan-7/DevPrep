import { setFailing } from "../health";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3001";

export type Access = "yes" | "signed-out" | "not-theirs" | "unknown";

// Waits between tries while the backend can't answer, e.g. because it is just starting
const RETRY_DELAYS_MS = [500, 1500, 3000, 5000];
const TIMEOUT_MS = 8000;

/**
 * Asks the backend whether this sign-in owns this interview. The request also loads the interview
 * there, ready for its next turn, so asking first costs the candidate next to nothing.
 */
export async function checkAccess(sessionId: number, token: string, stillHere: () => boolean): Promise<Access> {
    for (let attempt = 0; ; attempt++) {
        const status = await ask(sessionId, token);
        setFailing("backend", status === 0 || status >= 500);
        if (status >= 200 && status < 300) return "yes";
        if (status === 401 || status === 403 || status === 411) return "signed-out";
        if (status === 400 || status === 404) return "not-theirs";
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined || !stillHere()) return "unknown";
        console.warn(`[access] The backend answered ${status || "nothing"} for session #${sessionId}; asking again in ${delay}ms`);
        await new Promise((resolve) => setTimeout(resolve, delay));
    }
}

/** The status of the answer, or 0 without one. */
async function ask(sessionId: number, token: string): Promise<number> {
    try {
        const res = await fetch(`${BACKEND_URL}/api/interview/prewarm`, {
            method: "POST",
            headers: { "Content-Type": "application/json", token },
            body: JSON.stringify({ sessionId }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        await res.body?.cancel();
        return res.status;
    } catch {
        return 0;
    }
}
