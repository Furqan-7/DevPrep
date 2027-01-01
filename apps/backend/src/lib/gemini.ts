import { GoogleGenerativeAI, GoogleGenerativeAIAbortError, type GenerationConfig, type GenerativeModel, type ResponseSchema } from "@google/generative-ai";
import { setFailing } from "./health";

const geminiApiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(geminiApiKey);

// Optional override for the API host (a proxy, or a local stub in tests).
const REQUEST_OPTIONS = process.env.GEMINI_BASE_URL ? { baseUrl: process.env.GEMINI_BASE_URL } : undefined;

// Candidate models in order of priority (fastest flash-lite models first for low latency)
const MODELS = [
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-3.8-flash",
];

const MODEL = process.env.GEMINI_INTERVIEW_MODEL || "gemini-3.5-flash-lite";

// Interview turns are short, conversational replies. Extended "thinking" adds
// seconds of silence before the first token, so we ask for minimal thinking and
// cap the output. If a model rejects the thinking config we drop it once and
// remember that model for the rest of the process lifetime.
const INTERVIEW_GENERATION_CONFIG = {
    temperature: 0.7,
    maxOutputTokens: 400,
};
const THINKING_CONFIG = { thinkingConfig: { thinkingLevel: process.env.GEMINI_THINKING_LEVEL || "minimal" } };
const rejectsThinking = new Set<string>(process.env.GEMINI_DISABLE_THINKING_CONFIG === "true" ? [MODEL, ...MODELS] : []);

// Nothing arriving for this long means the model is stuck; the next one answers sooner.
const QUIET_MS = 6000;
const JSON_TIMEOUT_MS = 60_000;

/* ───────── a busy model ───────── */

// A model that is busy, over its limit or gone is left out for a while, so nobody else waits for it.
const REST_MS = 60_000;
const restingUntil = new Map<string, number>();

/** The models to ask, best first. When all of them had to rest, all of them are tried again. */
export function modelsToTry(): string[] {
    const all = [...new Set([MODEL, ...MODELS])];
    const ready = all.filter((model) => (restingUntil.get(model) ?? 0) <= Date.now());
    return ready.length ? ready : all;
}

/** Errors without a status are about the connection, not about the model. */
function restIfNeeded(model: string, err: any) {
    if (err?.status === 404 || err?.status === 429 || err?.status >= 500 || err instanceof GoogleGenerativeAIAbortError) restingUntil.set(model, Date.now() + REST_MS);
}

const modelCache = new Map<string, GenerativeModel>();

// Report scoring, code review and resume tools return JSON. They need some reasoning but
// not the model's full default, which adds seconds before the first byte.
const JSON_THINKING_CONFIG = { thinkingConfig: { thinkingLevel: process.env.GEMINI_JSON_THINKING_LEVEL || "low" } };

const GEMINI_HOST = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
const WARM_INTERVAL_MS = 2000;
let lastWarmAt = 0;

/**
 * Opens (or refreshes) the HTTPS connection to Gemini so the next interview turn reuses
 * it instead of paying for DNS, TCP and TLS on the critical path. Node's fetch keeps idle
 * connections for a few seconds, so this is called just before a turn is expected.
 */
export function warmGeminiConnection(): void {
    const now = Date.now();
    if (now - lastWarmAt < WARM_INTERVAL_MS) return;
    lastWarmAt = now;
    fetch(GEMINI_HOST, { method: "HEAD", signal: AbortSignal.timeout(4000) })
        .then((res) => res.body?.cancel())
        .catch(() => {});
}

function getInterviewModel(name: string, systemInstruction: string | undefined): GenerativeModel {
    const withThinking = !rejectsThinking.has(name);
    const key = `${name}:${withThinking ? "t" : "n"}:${systemInstruction ?? ""}`;
    let model = modelCache.get(key);
    if (!model) {
        model = genAI.getGenerativeModel({
            model: name,
            ...(systemInstruction ? { systemInstruction } : {}),
            generationConfig: {
                ...INTERVIEW_GENERATION_CONFIG,
                ...(withThinking ? THINKING_CONFIG : {}),
            } as GenerationConfig,
        }, REQUEST_OPTIONS);
        modelCache.set(key, model);
    }
    return model;
}


export interface StreamGeminiOptions {
    model: string;
    prompt: string;
    systemInstruction?: string;
    onChunk: (chunk: string) => void;
}

/**
 * Streams one model's answer, tuned for low time-to-first-token, and returns all of it.
 * Throws when the model is busy, stuck, or stops halfway.
 */
export async function streamGeminiContent({ model, prompt, systemInstruction, onChunk }: StreamGeminiOptions): Promise<string> {
    const startTime = Date.now();
    let fullText = "";

    const stuck = new AbortController();
    let timer = setTimeout(() => stuck.abort(), QUIET_MS);
    const ask = () => getInterviewModel(model, systemInstruction).generateContentStream(prompt, { ...REQUEST_OPTIONS, signal: stuck.signal });

    try {
        const { stream, response } = await ask().catch((err) => {
            if (rejectsThinking.has(model) || !/thinking/i.test(String(err?.message || err))) throw err;
            console.warn(`[Gemini] ${model} rejected thinkingConfig, retrying without it`);
            rejectsThinking.add(model);
            return ask();
        });
        // The same answer in one piece. We read the stream, but when that breaks this fails too,
        // and a failure nobody looks at would end the whole server
        response.catch(() => {});

        for await (const chunk of stream) {
            clearTimeout(timer);
            timer = setTimeout(() => stuck.abort(), QUIET_MS);

            let chunkText = "";
            try {
                chunkText = chunk.text();
            } catch {
                // Chunk may contain no text
            }
            if (!chunkText) continue;
            if (!fullText) console.log(`[Gemini] First words after ${Date.now() - startTime}ms | ${model}`);
            fullText += chunkText;
            onChunk(chunkText);
        }
    } catch (err) {
        restIfNeeded(model, err);
        throw err;
    } finally {
        clearTimeout(timer);
    }

    console.log(`[Gemini] Completed after ${Date.now() - startTime}ms`);
    return fullText;
}

export interface GenerateJsonOptions {
    responseSchema?: ResponseSchema;
    temperature?: number;
    maxOutputTokens?: number;
}

/**
 * Generate JSON with Gemini's JSON mode. Tries the configured interview model first,
 * then the fallback list; a model that errors or returns unparseable JSON is skipped.
 */
export async function generateJSON<T>(prompt: string, options: GenerateJsonOptions = {}): Promise<T> {
    let lastError: any = null;

    for (const modelName of modelsToTry()) {
        try {
            const build = (withThinking: boolean) =>
                genAI.getGenerativeModel(
                    {
                        model: modelName,
                        generationConfig: {
                            responseMimeType: "application/json",
                            ...(options.responseSchema ? { responseSchema: options.responseSchema } : {}),
                            ...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
                            ...(options.maxOutputTokens ? { maxOutputTokens: options.maxOutputTokens } : {}),
                            ...(withThinking ? JSON_THINKING_CONFIG : {}),
                        } as GenerationConfig,
                    },
                    REQUEST_OPTIONS,
                );
            const request = { contents: [{ role: "user", parts: [{ text: prompt }] }] };

            let result;
            const limit = { ...REQUEST_OPTIONS, signal: AbortSignal.timeout(JSON_TIMEOUT_MS) };
            try {
                result = await build(!rejectsThinking.has(modelName)).generateContent(request, limit);
            } catch (err: any) {
                // Same fallback as the interview stream: drop the thinking config once if rejected
                if (rejectsThinking.has(modelName) || !/thinking/i.test(String(err?.message || err))) throw err;
                console.warn(`[gemini.ts] ${modelName} rejected thinkingConfig, retrying without it`);
                rejectsThinking.add(modelName);
                result = await build(false).generateContent(request, limit);
            }

            const text = result.response.text();
            const json = JSON.parse(text) as T;
            setFailing("ai", false);
            return json;
        } catch (err: any) {
            console.warn(`[gemini.ts] generateJSON model ${modelName} failed:`, err?.message || err);
            restIfNeeded(modelName, err);
            lastError = err;
        }
    }

    setFailing("ai", true);
    throw new Error(`All Gemini models failed for generateJSON. Last error: ${lastError?.message || lastError}`);
}
