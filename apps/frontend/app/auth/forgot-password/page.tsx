"use client";

/**
 * Forgot password: asks for the account's email and sends a one-time reset link
 * (/api/auth/forgot-password). The answer is the same whether or not the email has an
 * account.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { MailCheck } from "lucide-react";
import api from "@/lib/api";
import { serif } from "@/lib/fonts";
import { AuthLogo, AuthShell, useReveal } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { AuthPanel } from "@/components/auth/AuthPanel";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const linkCls = "text-[#f0f0f0] underline decoration-[#bec8ff]/40 underline-offset-4 transition-colors hover:decoration-[#bec8ff]";

function ForgotForm() {
  const reveal = useReveal();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    setError("");
    setServerError("");
    setLoading(true);
    try {
      await api.post("/api/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else setServerError(status === 429 || status === 400 ? (message ?? "Please try again.") : "Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  return (
    <AuthShell panel={<AuthPanel title="Locked out?" accent="It happens." body="We'll email you a link to choose a new password. It works for one hour." />}>
      <motion.div {...reveal(0)} className="mb-7 lg:hidden">
        <AuthLogo />
      </motion.div>
      {sent ? (
        <div role="status">
          <motion.span {...reveal(0.02)} className="mb-5 grid size-11 place-items-center rounded-xl bg-white/[0.06] text-[#bec8ff] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <MailCheck size={20} aria-hidden="true" />
          </motion.span>
          <motion.h1 {...reveal(0.05)} className="m-0 text-[32px] font-medium leading-[1.05] tracking-[-0.05em]">
            Check your email
          </motion.h1>
          <motion.p {...reveal(0.11)} className="mt-2.5 text-[15px] leading-[1.55] tracking-[-0.03em] text-white/56">
            If <span className="text-[#f0f0f0]">{email.trim()}</span> has a DevPrep account, a reset link is on its way. It works for one hour. Check spam if it
            doesn&rsquo;t arrive in a few minutes.
          </motion.p>
          <motion.p {...reveal(0.17)} className="mt-[26px] text-[13.5px] tracking-[-0.02em] text-white/50">
            <button type="button" onClick={() => setSent(false)} className={`${linkCls} cursor-pointer`}>
              Use another email
            </button>{" "}
            ·{" "}
            <Link href="/auth/signin" className={linkCls}>
              Back to sign in
            </Link>
          </motion.p>
        </div>
      ) : (
        <>
          <motion.h1 {...reveal(0.05)} className="m-0 text-[32px] font-medium leading-[1.05] tracking-[-0.05em] sm:text-[34px]">
            Reset your{" "}
            <em className={`${serif.className} font-normal tracking-normal`} style={{ fontStyle: "italic" }}>
              password
            </em>
          </motion.h1>
          <motion.p {...reveal(0.11)} className="mb-[30px] mt-2.5 text-[15px] leading-[1.5] tracking-[-0.03em] text-white/56">
            Enter the email you signed up with and we&rsquo;ll send you a reset link.
          </motion.p>

          {serverError && <ErrorBanner message={serverError} />}

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <motion.div {...reveal(0.17)}>
              <AuthField
                id="forgot-email"
                label="Email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={setEmail}
                error={error}
                required
              />
            </motion.div>
            <motion.div {...reveal(0.23)} className="pt-1.5">
              <SubmitButton loading={loading} label="Send reset link" loadingLabel="Sending…" />
            </motion.div>
          </form>

          <motion.p {...reveal(0.29)} className="mt-[22px] text-[13.5px] tracking-[-0.02em] text-white/50">
            Remembered it?{" "}
            <Link href="/auth/signin" className={linkCls}>
              Back to sign in
            </Link>
          </motion.p>
        </>
      )}
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0a0a0a]" />}>
      <ForgotForm />
    </Suspense>
  );
}
