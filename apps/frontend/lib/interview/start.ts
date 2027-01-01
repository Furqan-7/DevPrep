import api from "@/lib/api";
import { ROLES, roleSlug } from "@/data/roles";
import type { Level } from "./level";

export interface StartOptions {
  /** Role slug, as in the page address. */
  role: string;
  level: Level;
  company?: string;
  useResume?: boolean;
  jobDescription?: string;
}

/** Why an interview didn't start; `signIn` when the person has to sign in first. */
export class StartError extends Error {
  constructor(
    message: string,
    readonly signIn = false,
  ) {
    super(message);
  }
}

/** Creates the interview and returns the address of its session page. Throws a StartError. */
export async function startInterview({ role: slug, level, company, useResume, jobDescription }: StartOptions): Promise<string> {
  const role = ROLES.find((r) => roleSlug(r.title) === slug)!;
  if (!localStorage.getItem("token")) throw new StartError("Sign in to start.", true);
  try {
    const { data } = await api.post<{
      success: boolean;
      sessionId: number;
      question: string;
      totalQuestions: number;
      candidateName?: string | null;
      message?: string;
    }>("/api/interview/generate", {
      role: slug,
      difficulty: level,
      ...(company ? { company } : {}),
      ...(useResume ? { useResume: true } : {}),
      ...(jobDescription ? { jobDescription } : {}),
    });
    if (!data.success) throw new Error(data.message ?? "start failed");
    // read by the session page (app/dashboard/ai-interview/[role]/session)
    sessionStorage.setItem(
      `interview_session_${slug}`,
      JSON.stringify({
        sessionId: data.sessionId,
        firstQuestion: data.question,
        totalQuestions: data.totalQuestions,
        candidateName: data.candidateName ?? null,
        title: company ? `${role.title}, ${company} style` : role.title,
        duration: role.duration,
        skills: [...role.skills],
        level,
        company: company ?? null,
      }),
    );
    return `/dashboard/ai-interview/${slug}/session?session=${data.sessionId}`;
  } catch (err) {
    const { response } = err as { response?: { status?: number; data?: { message?: string } } };
    const message = response?.data?.message;
    // MiddleWhere answers 411 (no token), 403 (expired) or 404 "Invalid Token"
    if (response?.status === 411 || response?.status === 403 || message === "Invalid Token") throw new StartError("Sign in to start.", true);
    // A resume is missing, or a limit is reached: the server says which
    if ((response?.status === 409 || response?.status === 429) && message) throw new StartError(message);
    throw new StartError(response ? "Couldn't start the interview. Please try again." : "Can't reach the server. Check your connection and try again.");
  }
}
