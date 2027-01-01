/**
 * What this server depends on and couldn't use the last time it tried. /health shows it to the
 * check that sends a warning when something is down (.github/workflows/servers.yml).
 */
export type Part = "ai" | "database" | "email";

// An old failure is forgotten after a while without another try, so it can't hide a new one
const COUNTS_FOR_MS = 60 * 60_000;
const failedAt = new Map<Part, number>();

export function setFailing(part: Part, value: boolean) {
    if (value) failedAt.set(part, Date.now());
    else failedAt.delete(part);
}

export const failingParts = (): Part[] => [...failedAt].filter(([, at]) => Date.now() - at < COUNTS_FOR_MS).map(([part]) => part);
