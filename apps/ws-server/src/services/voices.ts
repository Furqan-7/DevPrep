/** Zara's voices, by the names the app saves (apps/backend settings.service.ts). */
const VOICE_MODELS: Record<string, string> = {
    hannah: "flux-hannah-en",
    haley: "flux-haley-en", // American
    claire: "flux-claire-en", // British
    priya: "flux-priya-en", // Indian
    meena: "flux-meena-en", // Indian
};

const DEFAULT_MODEL = "flux-hannah-en";
const SPEED = { min: 0.8, max: 1.2, step: 0.05 };

export interface VoiceChoice {
    model: string;
    /** Speaking rate; 1 is normal. */
    speed: number;
}

/** The voice to use for what the browser asked for, falling back to the default. */
export function chooseVoice(voice: unknown, speed: unknown): VoiceChoice {
    const model = (typeof voice === "string" && Object.hasOwn(VOICE_MODELS, voice) && VOICE_MODELS[voice]) || DEFAULT_MODEL;
    const n = typeof speed === "number" && Number.isFinite(speed) ? speed : 1;
    const clamped = Math.min(SPEED.max, Math.max(SPEED.min, n));
    return { model, speed: Number((Math.round(clamped / SPEED.step) * SPEED.step).toFixed(2)) };
}
