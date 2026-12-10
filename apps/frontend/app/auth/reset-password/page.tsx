"use client";

/**
 * Reset password: the page the emailed link opens (?token=). Sets a new password with
 * /api/auth/reset-password, then sends the user to sign in.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { CircleCheck } from "lucide-react";
import api from "@/lib/api";
import { serif } from "@/lib/fonts";
import { AuthLogo, AuthShell, useReveal } from "@/components/auth/AuthShell";
import { ErrorBanner, PasswordField, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { AuthPanel } from "@/components/auth/AuthPanel";

const MIN = 8;
const linkCls = "text-[#f0f0f0] underline decoration-[#bec8ff]/40 underline-offset-4 transition-colors hover:decoration-[#bec8ff]";

function ResetForm() {
  const reveal = useReveal();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < MIN) next.password = `Use at least ${MIN} characters.`;
    if (confirm !== password) next.confirm = "The passwords don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setServerError("");
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status && status < 500) setServerError(message ?? "This reset link isn't valid.");
      else setServerError("Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  const heading = (text: string, accent: string) => (
    <motion.h1 {...reveal(0.05)} className="m-0 text-[32px] font-medium leading-[1.05] tracking-[-0.05em] sm:text-[34px]">
      {text}{" "}
      <em className={`${serif.className} font-normal tracking-normal`} style={{ fontStyle: "italic" }}>
        {accent}
      </em>
    </motion.h1>
  );

  return (
    <AuthShell panel={<AuthPanel title="A fresh start," accent="same progress." body="Your interviews, reports and streaks are all still here once you're back in." />}>
      <motion.div {...reveal(0)} className="mb-7 lg:hidden">
        <AuthLogo />
      </motion.div>

      {!token ? (
        <>
          {heading("Link", "incomplete")}
          <motion.p {...reveal(0.11)} className="mt-2.5 text-[15px] leading-[1.55] tracking-[-0.03em] text-white/56">
            This page needs the full link from the reset email. Open it again from the email, or ask for a new one.
          </motion.p>
          <motion.p {...reveal(0.17)} className="mt-[26px] text-[13.5px] tracking-[-0.02em] text-white/50">
            <Link href="/auth/forgot-password" className={linkCls}>
              Send a new reset link
            </Link>
          </motion.p>
        </>
      ) : done ? (
        <div role="status">
          <motion.span {...reveal(0.02)} className="mb-5 grid size-11 place-items-center rounded-xl bg-white/[0.06] text-[#6ee7b7] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <CircleCheck size={20} aria-hidden="true" />
          </motion.span>
          {heading("Password", "updated")}
          <motion.p {...reveal(0.11)} className="mb-[26px] mt-2.5 text-[15px] leading-[1.55] tracking-[-0.03em] text-white/56">
            Sign in with your new password to pick up where you left off.
          </motion.p>
          <motion.div {...reveal(0.17)}>
            <Link
              href="/auth/signin"
              className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[#f0f0f0] text-[14.5px] font-medium tracking-[-0.03em] text-[#0a0a0a] transition-colors hover:bg-white"
            >
              Sign in
            </Link>
          </motion.div>
        </div>
      ) : (
        <>
          {heading("Choose a new", "password")}
          <motion.p {...reveal(0.11)} className="mb-[30px] mt-2.5 text-[15px] leading-[1.5] tracking-[-0.03em] text-white/56">
            At least {MIN} characters. You&rsquo;ll use it the next time you sign in.
          </motion.p>

          {serverError && <ErrorBanner message={serverError} />}

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <motion.div {...reveal(0.17)}>
              <PasswordField
                id="reset-password"
                label="New password"
                autoComplete="new-password"
                placeholder={`At least ${MIN} characters`}
                value={password}
                onChange={setPassword}
                error={errors.password}
                minLength={MIN}
                required
              />
            </motion.div>
            <motion.div {...reveal(0.21)}>
              <PasswordField
                id="reset-confirm"
                label="Confirm new password"
                autoComplete="new-password"
                placeholder="Type it again"
                value={confirm}
                onChange={setConfirm}
                error={errors.confirm}
                required
              />
            </motion.div>
            <motion.div {...reveal(0.25)} className="pt-1.5">
              <SubmitButton loading={loading} label="Update password" loadingLabel="Updating…" />
            </motion.div>
          </form>

          {serverError ? (
            <motion.p {...reveal(0.31)} className="mt-[22px] text-[13.5px] tracking-[-0.02em] text-white/50">
              <Link href="/auth/forgot-password" className={linkCls}>
                Send a new reset link
              </Link>
            </motion.p>
          ) : null}
        </>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0a0a0a]" />}>
      <ResetForm />
    </Suspense>
  );
}
