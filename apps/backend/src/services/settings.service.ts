import { prisma, type UserSettings } from "@repo/database";
import { z } from "zod";

/** The user's profile details and preferences. A row is created when the first one is saved. */

export const LEVELS = ["fresher", "mid-level", "senior"] as const;
/** Zara's voices; ws-server maps them to speech models (services/voices.ts). */
export const VOICES = ["hannah", "haley", "claire", "priya", "meena"] as const;
export const VOICE_SPEED = { min: 0.8, max: 1.2, step: 0.05 };
export const ANSWER_PAUSE_MS = { min: 600, max: 3000 };

const DAY_MS = 24 * 60 * 60 * 1000;
const link = z
    .string()
    .trim()
    .max(300)
    .nullable()
    .transform((v) => (!v ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => v === null || URL.canParse(v), "Enter a full web address.");
const isTimeZone = (tz: string) => {
    try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
    } catch {
        return false;
    }
};

export const settingsSchema = z
    .object({
        targetRole: z.string().regex(/^[a-z0-9-]{2,60}$/).nullable(),
        level: z.enum(LEVELS).nullable(),
        interviewDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-01-31.")
            .refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), "That date doesn't exist.")
            .refine((d) => Date.parse(d) > Date.now() - 2 * DAY_MS, "Pick a date in the future.")
            .transform((d) => new Date(d))
            .nullable(),
        linkedinUrl: link,
        githubUrl: link,
        portfolioUrl: link,
        interviewLevel: z.enum(LEVELS).nullable(),
        voice: z.enum(VOICES),
        voiceSpeed: z
            .number()
            .min(VOICE_SPEED.min)
            .max(VOICE_SPEED.max)
            .transform((v) => Math.round(v / VOICE_SPEED.step) * VOICE_SPEED.step)
            .transform((v) => Math.round(v * 100) / 100),
        captions: z.boolean(),
        answerPauseMs: z.number().int().min(ANSWER_PAUSE_MS.min).max(ANSWER_PAUSE_MS.max),
        practiceReminders: z.boolean(),
        weeklyProgress: z.boolean(),
        productEmails: z.boolean(),
        reminderHour: z.number().int().min(0).max(23),
        setupDone: z.literal(true),
        timeZone: z.string().max(60).refine(isTimeZone, "Unknown time zone."),
    })
    .partial();

const DEFAULTS: Omit<UserSettings, "userId" | "createdAt" | "updatedAt"> = {
    targetRole: null,
    level: null,
    interviewDate: null,
    linkedinUrl: null,
    githubUrl: null,
    portfolioUrl: null,
    interviewLevel: null,
    voice: "hannah",
    voiceSpeed: 1,
    captions: true,
    answerPauseMs: 900,
    practiceReminders: false,
    weeklyProgress: false,
    productEmails: false,
    reminderHour: 18,
    timeZone: "UTC",
    lastReminderAt: null,
    lastWeeklyAt: null,
    verifiedEmail: null,
    signInEpoch: 0,
    setupDoneAt: null,
};

/** The settings as the app sees them, without the internal columns. */
export function publicSettings(row: UserSettings | null) {
    const { lastReminderAt, lastWeeklyAt, verifiedEmail, signInEpoch, setupDoneAt, ...rest } = { ...DEFAULTS, ...row };
    const { userId, createdAt, updatedAt, ...settings } = rest as Partial<UserSettings> & typeof rest;
    return { ...settings, setupDone: !!setupDoneAt, interviewDate: settings.interviewDate?.toISOString().slice(0, 10) ?? null };
}

export const loadSettings = (userId: number) => prisma.userSettings.findUnique({ where: { userId } });

export const saveSettings = (userId: number, data: Partial<Omit<UserSettings, "userId">>) =>
    prisma.userSettings.upsert({ where: { userId }, create: { userId, ...data }, update: data });
