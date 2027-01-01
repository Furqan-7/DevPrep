/** Client for the signed-in user's account (apps/backend account.controller.ts). */

import api, { call } from "@/lib/api";

export interface AccountInfo {
  username: string;
  email: string;
  hasPassword: boolean;
  providers: string[];
  emailVerified: boolean;
}

export const PASSWORD_MIN = 8;
export const NAME_MIN = 2;
export const NAME_MAX = 50;

export const getAccount = () => call(api.get<{ account: AccountInfo }>("/api/account")).then((d) => d.account);

export const updateName = (username: string) => call(api.patch<{ username: string }>("/api/account", { username })).then((d) => d.username);

/** Changing the password signs out every other device; this one carries on with the new token. */
export async function changePassword(newPassword: string, currentPassword?: string) {
  keepSignedIn(await call(api.post<{ token?: string }>("/api/account/password", { currentPassword, newPassword })));
}

/** Ends every other sign-in; this device carries on with the new token. */
export async function signOutEverywhere() {
  keepSignedIn(await call(api.post<{ token?: string }>("/api/account/sign-out-everywhere")));
}

function keepSignedIn({ token }: { token?: string }) {
  if (token) localStorage.setItem("token", token);
}

/* ───────── email ───────── */

/** Sends a link to the new address; the email changes when it is opened. */
export const requestEmailChange = (email: string, password: string) =>
  call(api.post<{ message: string }>("/api/account/email", { email, password })).then((d) => d.message);

export const resendConfirmation = () => call(api.post("/api/account/email/verify"));

export const confirmEmail = (token: string) => call(api.post<{ email: string; changed: boolean }>("/api/auth/confirm-email", { token }));

/* ───────── Google ───────── */

export const isGoogleAvailable = () => call(api.get<{ google: boolean }>("/api/auth/providers")).then((d) => d.google);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
/** Pages on the API that go on to Google and come back to the app. */
export const GOOGLE_SIGN_IN_URL = `${API_URL}/api/auth/google`;
export const GOOGLE_CONNECT_URL = `${API_URL}/api/auth/google?connect=1`;

export const connectGoogle = (proof: string) => call(api.post("/api/account/google", { proof }));
export const disconnectGoogle = () => call(api.delete("/api/account/google"));

/* ───────── data ───────── */

export interface SharedLink {
  id: number;
  role: string;
  difficulty: string;
  createdAt: string;
  shareToken: string;
  overallScore: number | null;
}

export const getSharedLinks = () => call(api.get<{ links: SharedLink[] }>("/api/account/shared-links")).then((d) => d.links);
export const disableSharedLinks = () => call(api.delete("/api/account/shared-links"));
export const deleteInterviewHistory = () => call(api.delete<{ deleted: number }>("/api/account/interviews", { data: { confirm: "DELETE" } })).then((d) => d.deleted);

/** Everything in the account as a JSON file. */
export const downloadData = () => call(api.get<Blob>("/api/account/export", { responseType: "blob" }));

/* ───────── plan and help ───────── */

export interface Limit {
  max: number;
  used: number;
  resetsAt: string | null;
}

export interface Usage {
  plan: string;
  interviews: number;
  hourly: { interviews: Limit; answers: Limit; aiFeedback: Limit };
}

export const getUsage = () => call(api.get<Usage>("/api/account/usage"));

export type SupportKind = "help" | "bug" | "idea";
export const SUPPORT_MIN = 10;
/** Saved for the people who run DevPrep, with where it was sent from: the page and the browser. */
export const contactSupport = (kind: SupportKind, message: string) =>
  call(api.post("/api/account/support", { kind, message, page: `${window.location.pathname}${window.location.search} · ${navigator.userAgent}`.slice(0, 300) }));

export const deleteAccount = (password?: string) => call(api.delete("/api/account", { data: { confirm: "DELETE", password } }));
