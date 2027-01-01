import path from "path";
import dotenv from "dotenv";
import Groq, { toFile } from "groq-sdk";
import { setFailing } from "../health";

// Load environment variables (checking local, backend, frontend, and package .env files)
dotenv.config();
if (!process.env.GROQ_API_KEY) {
    dotenv.config({ path: path.resolve(__dirname, "../../../backend/.env") });
}
if (!process.env.GROQ_API_KEY) {
    dotenv.config({ path: path.resolve(__dirname, "../../../frontend/.env") });
}
if (!process.env.GROQ_API_KEY) {
    dotenv.config({ path: path.resolve(__dirname, "../../../../packages/database/.env") });
}

const groqApiKey = process.env.GROQ_API_KEY;
if (!groqApiKey) {
    console.warn("[transcription.service] WARNING: GROQ_API_KEY is not defined in any .env file!");
} else {
    console.log("[transcription.service] GROQ_API_KEY loaded successfully.");
}

const groq = new Groq({ apiKey: groqApiKey });

// whisper-large-v3-turbo is several times faster than whisper-large-v3 with near-identical
// accuracy for English speech, which matters on the live interview critical path.
const STT_MODEL = process.env.GROQ_STT_MODEL || "whisper-large-v3-turbo";
const STT_LANGUAGE = process.env.GROQ_STT_LANGUAGE || "en";
const TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const MAX_WAIT_MS = 6000;

export function getFileInfoFromMimeType(mimeType: string): { filename: string; type: string } {
    const lower = (mimeType || "").toLowerCase();
    if (lower.includes("webm")) {
        return { filename: "interview_audio.webm", type: "audio/webm" };
    }
    if (lower.includes("mp4") || lower.includes("m4a") || lower.includes("aac")) {
        return { filename: "interview_audio.m4a", type: "audio/mp4" };
    }
    if (lower.includes("ogg")) {
        return { filename: "interview_audio.ogg", type: "audio/ogg" };
    }
    if (lower.includes("wav")) {
        return { filename: "interview_audio.wav", type: "audio/wav" };
    }
    return { filename: "interview_audio.webm", type: "audio/webm" };
}

// After "too many requests", the early attempts made while someone pauses are left out for a
// minute, so what is left goes to finished answers
const BUSY_MS = 60_000;
let busyUntil = 0;

/** The speech service has recently refused a request. */
export const isTranscriptionBusy = () => Date.now() < busyUntil;

/**
 * Turns speech into text, trying again when the service is briefly busy. `early` is for an
 * attempt that only saves time, which isn't worth trying twice.
 */
export async function transcribeAudio(audioBuffer: Buffer, mimeType: string, { early = false } = {}): Promise<{ text: string; latencyMs: number }> {
    const { filename, type } = getFileInfoFromMimeType(mimeType);
    const startTime = Date.now();

    for (let attempt = 0; ; attempt++) {
        try {
            const file = await toFile(audioBuffer, filename, { type });
            const transcription = await groq.audio.transcriptions.create(
                {
                    file,
                    model: STT_MODEL,
                    language: STT_LANGUAGE,
                    temperature: 0,
                    response_format: "json",
                },
                // The library would wait as long as the service asks, which is minutes or
                // hours once a daily limit is reached
                { timeout: TIMEOUT_MS, maxRetries: 0 },
            );
            setFailing("speech", false);
            return { text: (transcription.text ?? "").trim(), latencyMs: Date.now() - startTime };
        } catch (err: any) {
            if (err?.status === 429) busyUntil = Date.now() + BUSY_MS;
            const wait = early || attempt >= MAX_RETRIES || Date.now() - startTime > TIMEOUT_MS ? null : retryIn(err, attempt);
            if (wait === null) {
                // Other answers, like 400, are about this recording
                if (!early && (!err?.status || [401, 403, 429].includes(err.status) || err.status >= 500)) setFailing("speech", true);
                throw err;
            }
            console.warn(`[transcription.service] ${err?.message || err}; trying again in ${wait}ms`);
            await new Promise((resolve) => setTimeout(resolve, wait));
        }
    }
}

/** How long to wait before the next try, or null when another one won't help the person waiting. */
export function retryIn(err: any, attempt: number): number | null {
    const status: number | undefined = err?.status; // none when the service couldn't be reached
    if (status !== undefined && status !== 408 && status !== 429 && status < 500) return null;
    const asked = Number(err?.headers?.get?.("retry-after")) * 1000;
    const wait = asked > 0 ? asked : 400 * 3 ** attempt;
    return wait <= MAX_WAIT_MS ? wait : null;
}
