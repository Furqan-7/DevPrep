/**
 * Asks the website or one of the servers whether it works (.github/workflows/servers.yml).
 * Ends with an error when something new is wrong, so that GitHub sends an email. What is already
 * known stays in known.json: a problem is told once, and again after every day that it lasts.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const { NAME, ADDRESS, GITHUB_OUTPUT } = process.env;
const TIMEOUT_MS = 30_000;
// A sleeping server needs up to a minute to start, and a new version can take a moment
const WAITS_S = [0, 10, 20, 30, 45];
const TELL_AGAIN_MS = 24 * 60 * 60_000;

/** The parts that the servers name on their /health page (health.ts). */
const PARTS = {
    ai: "The AI isn't answering. Check the Gemini key, its limits and its billing.",
    database: "The database can't be reached. Check the project on Neon.",
    email: 'Emails aren\'t sent, so "Forgot password" doesn\'t work. Check the SMTP settings on Render.',
    speech: "Spoken answers can't be turned into text. Check the Groq key and its limits.",
    voice: "Zara has no voice. Check the Deepgram key and its balance.",
    backend: "The voice server can't reach the backend. Check BACKEND_URL on Railway.",
};

/** What is wrong now, as { id: explanation }. */
async function look() {
    try {
        const res = await fetch(ADDRESS, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!res.ok) return { down: `It answers with error ${res.status}.` };
        const { failing = [] } = await res.json().catch(() => ({})); // the website answers with a page
        return Object.fromEntries(failing.map((part) => [part, PARTS[part] ?? `This part isn't working: ${part}.`]));
    } catch (err) {
        return { down: `It doesn't answer (${err.cause?.code ?? err.name}).` };
    }
}

let problems;
for (const seconds of WAITS_S) {
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    problems = await look();
    if (!Object.keys(problems).length) break;
}

const known = existsSync("known.json") ? JSON.parse(readFileSync("known.json", "utf8")) : {};
const now = {};
let news = 0;
for (const [id, explanation] of Object.entries(problems)) {
    const isNews = !(Date.now() - Date.parse(known[id]) < TELL_AGAIN_MS);
    now[id] = isNews ? new Date().toISOString() : known[id];
    if (isNews) news++;
    console.log(`::${isNews ? "error" : "warning"} title=${NAME}::${explanation}`);
}
if (!Object.keys(problems).length) console.log(`${NAME} works.`);

if (JSON.stringify(now) !== JSON.stringify(known)) {
    writeFileSync("known.json", JSON.stringify(now));
    if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, "changed=true\n");
}
process.exitCode = news ? 1 : 0;
