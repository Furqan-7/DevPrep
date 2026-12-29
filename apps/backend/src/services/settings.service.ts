import { prisma, type UserSettings } from "@repo/database";
import { z } from "zod";
import { skillKey } from "../data/skills";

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

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 30;
export const SKILLS_MAX = 20;
/** Lower case letters and digits, with single hyphens or underscores between them. */
export const HANDLE_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;
// Names that would look like they speak for DevPrep
const RESERVED_HANDLES = new Set(["admin", "administrator", "devprep", "help", "moderator", "official", "staff", "support", "team", "zara"]);
export const isReservedHandle = (handle: string) => RESERVED_HANDLES.has(handle);

const oneLine = (s: string) => s.trim().replace(/\s+/g, " ");
const handle = z
    .string()
    .transform((v) => v.trim().replace(/^@/, "").toLowerCase())
    .pipe(
        z
            .string()
            .min(HANDLE_MIN, `Use at least ${HANDLE_MIN} characters for your username.`)
            .max(HANDLE_MAX, `Use at most ${HANDLE_MAX} characters for your username.`)
            .regex(HANDLE_PATTERN, "Use letters, numbers, hyphens and underscores in your username.")
            .refine((v) => !isReservedHandle(v), "That username is taken."),
    );
const skills = z
    .array(z.string().transform(oneLine).pipe(z.string().max(30, "Use at most 30 characters for a skill.")))
    .transform((list) => {
        const seen = new Set<string>();
        return list.filter((s) => skillKey(s) && !seen.has(skillKey(s)) && seen.add(skillKey(s)));
    })
    .refine((list) => list.length <= SKILLS_MAX, `Add at most ${SKILLS_MAX} skills.`);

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
        handle,
        location: z
            .string()
            .transform(oneLine)
            .pipe(z.string().max(60, "Use at most 60 characters for your location."))
            .nullable()
            .transform((v) => v || null),
        skills,
        publicProfile: z.boolean(),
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
    handle: null,
    location: null,
    skills: [],
    publicProfile: false,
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
