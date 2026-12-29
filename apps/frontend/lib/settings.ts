/** Client for the user's preferences (apps/backend settings.controller.ts). */

import api, { call } from "@/lib/api";

export type Level = "fresher" | "mid-level" | "senior";

export interface VoiceSettings {
  voice: string;
  voiceSpeed: number;
  captions: boolean;
  /** Silence before Zara replies, in milliseconds. */
  answerPauseMs: number;
}

export interface UserSettings extends VoiceSettings {
  targetRole: string | null; // role slug
  level: Level | null;
  interviewDate: string | null; // YYYY-MM-DD
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  /** The username in the profile's address, /u/<handle>. */
  handle: string | null;
  location: string | null;
  /** Skills added by hand. */
  skills: string[];
  /** Anyone with the address can open the profile. */
  publicProfile: boolean;
  /** Level picked by default for interviews; null follows `level`. */
  interviewLevel: Level | null;
  practiceReminders: boolean;
  weeklyProgress: boolean;
  productEmails: boolean;
  reminderHour: number;
  /** First-time setup was finished or skipped. */
  setupDone: boolean;
  timeZone: string;
}

export interface SettingsOptions {
  voices: string[];
  voiceSpeed: { min: number; max: number; step: number };
  answerPauseMs: { min: number; max: number };
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = { voice: "hannah", voiceSpeed: 1, captions: true, answerPauseMs: 900 };

export const getSettings = () => call(api.get<{ settings: UserSettings; options: SettingsOptions }>("/api/account/settings"));

export const saveSettings = (changes: Partial<UserSettings>) =>
  call(api.patch<{ settings: UserSettings }>("/api/account/settings", changes)).then((d) => d.settings);
