import { streamGeminiContent } from "./gemini";

/** Characters held back while streaming, so a closing tag that arrives in pieces is never spoken. */
const TAG_ROOM = 15;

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

/** Asks the model for Zara's reply and streams the spoken part while it is being written. */
export async function streamSpokenReply(prompt: string, onSpokenChunk: (chunk: string) => void, onSpokenEnd?: () => void): Promise<SpokenReply> {
    const filter = spokenFilter(onSpokenChunk, onSpokenEnd);
    await streamGeminiContent({ prompt, onChunk: filter.feed });
    return filter.finish();
}
