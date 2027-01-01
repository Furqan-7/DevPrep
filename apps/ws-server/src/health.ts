/**
 * What this server depends on and couldn't use the last time it tried. /health shows it to the
 * check that sends a warning when something is down (.github/workflows/servers.yml).
 */
type Part = "speech" | "voice" | "backend";

// An old failure is forgotten after a while without another try, so it can't hide a new one
const COUNTS_FOR_MS = 60 * 60_000;
const failedAt = new Map<Part, number>();

/** Without these the part can't work at all. */
const SETTINGS: Record<Part, string> = { speech: "GROQ_API_KEY", voice: "DEEPGRAM_API_KEY", backend: "BACKEND_URL" };

export function setFailing(part: Part, value: boolean) {
    if (value) failedAt.set(part, Date.now());
    else failedAt.delete(part);
}

export const failingParts = (): Part[] =>
    (Object.keys(SETTINGS) as Part[]).filter((part) => !process.env[SETTINGS[part]]?.trim() || Date.now() - (failedAt.get(part) ?? -Infinity) < COUNTS_FOR_MS);
