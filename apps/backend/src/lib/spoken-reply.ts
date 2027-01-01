import { modelsToTry, streamGeminiContent } from "./gemini";
import { setFailing } from "./health";

/** Characters held back while streaming, so a closing tag that arrives in pieces is never spoken. */
const TAG_ROOM = 15;
/** Models asked for one reply. Someone is waiting to hear it, so there's no time for more. */
const MAX_MODELS = 3;

export interface SpokenReply {
    /** What was said out loud; empty when the model chose to say nothing. */
    spoken: string;
    /** Everything the model wrote, including the [METRICS] block. */
    full: string;
}

/** Passes on only the text inside [SPOKEN]…[/SPOKEN], as it arrives. */
export function spokenFilter(onSpokenChunk: (chunk: string) => void, onSpokenEnd?: () => void) {
    let buffer = "";
    let inSpoken = false;
    let ended = false;
    let endSignalled = false;
    let spoken = "";
    let full = "";

    // Pieces are cut anywhere, so a space at the start of one belongs between two words
    const say = (piece: string) => {
        const text = spoken ? piece : piece.trimStart();
        if (!text) return;
        spoken += text;
        onSpokenChunk(text);
    };
    const signalEnd = () => {
        if (endSignalled) return;
        endSignalled = true;
        onSpokenEnd?.();
    };

    return {
        /** Whether something was said, and whether that was all of it. */
        said: () => spoken,
        ended: () => ended,
        feed(chunk: string) {
            full += chunk;
            if (ended) return;
            buffer += chunk;

            if (!inSpoken) {
                const start = buffer.indexOf("[SPOKEN]");
                if (start !== -1) {
                    inSpoken = true;
                    buffer = buffer.substring(start + 8);
                } else if (buffer.length > 25 && !buffer.includes("[")) {
                    // Fallback if model omitted tag and started talking immediately
                    inSpoken = true;
                }
            }
            if (!inSpoken) return;

            const end = buffer.indexOf("[/SPOKEN]");
            const cut = end !== -1 ? end : buffer.indexOf("[METRICS]");
            if (cut !== -1) {
                say(buffer.substring(0, cut).trimEnd());
                ended = true;
                buffer = "";
                // Let TTS flush the final sentence now instead of waiting for
                // the metrics block and database writes to finish.
                signalEnd();
            } else if (buffer.length > TAG_ROOM) {
                const ready = buffer.substring(0, buffer.length - TAG_ROOM);
                buffer = buffer.substring(buffer.length - TAG_ROOM);
                say(ready);
            }
        },
        finish(): SpokenReply {
            if (!ended && buffer) {
                say(buffer.replace(/\[\/?SPOKEN\]/g, "").replace(/\[METRICS\][\s\S]*/, "").trimEnd());
            }
            signalEnd();
            return { spoken: spoken.trim(), full };
        },
    };
}

/**
 * Asks for Zara's reply and streams the spoken part while it is being written. A model that
 * is busy is replaced by the next one, as long as nothing was said yet: people would hear the
 * start of a reply twice. When none of them can answer, Zara says `fallback`; without one
 * this throws.
 */
export async function streamSpokenReply(
    prompt: string,
    onSpokenChunk: (chunk: string) => void,
    onSpokenEnd?: () => void,
    fallback?: string | null,
): Promise<SpokenReply> {
    let said = "";
    let reason: unknown;
    for (const model of modelsToTry().slice(0, MAX_MODELS)) {
        const filter = spokenFilter(onSpokenChunk, onSpokenEnd);
        try {
            const full = await streamGeminiContent({ model, prompt, onChunk: filter.feed });
            reason = "an empty answer";
            if (!full.trim()) continue;
        } catch (err: any) {
            console.warn(`[Zara] ${model} failed:`, err?.message ?? err);
            reason = err;
            said = filter.said();
            // Only the notes after the spoken part are missing, and those have defaults
            if (!filter.ended()) {
                if (said) break;
                continue;
            }
        }
        setFailing("ai", false);
        return filter.finish();
    }

    setFailing("ai", true);
    if (!fallback) throw reason instanceof Error ? reason : new Error(`The AI couldn't reply: ${reason}`);
    console.error("[Zara] The AI couldn't reply, so the interview goes on without it:", reason instanceof Error ? reason.message : reason);
    onSpokenChunk(said ? ` ${fallback}` : fallback);
    onSpokenEnd?.();
    return { spoken: said ? `${said.trim()} ${fallback}` : fallback, full: "" };
}
