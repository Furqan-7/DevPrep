"use client";

/**
 * Forgot password: asks for the account's email and sends a one-time reset link
 * (/api/auth/forgot-password). The answer is the same whether or not the email has an
 * account.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotForm() {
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

  const other = { label: "Sign in", href: "/auth/signin" };
  if (sent)
    return (
      <AuthShell title="Check your email." sub="A link is on its way." other={other}>
        <p role="status" className="m-0 text-[14.5px] leading-[22px] text-[#bcbcbc]">
          If <span className="text-white">{email.trim()}</span> has a DevPrep account, you&rsquo;ll get a link that works for one hour. Check spam if it doesn&rsquo;t arrive in a few minutes.
        </p>
        <p className={FOOT}>
          <button type="button" onClick={() => setSent(false)} className={TEXT_LINK}>
            Use another email
          </button>
        </p>
      </AuthShell>
    );
  return (
    <AuthShell title="Forgot your password?" sub="We'll send you a link." lead="Enter the email you signed up with." other={other}>
      {serverError && <ErrorBanner message={serverError} />}
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="forgot-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={error} required />
        <SubmitButton loading={loading} label="Send the link" loadingLabel="Sending…" />
      </form>
      <p className={FOOT}>
        Remembered it?{" "}
        <Link href="/auth/signin" className={TEXT_LINK}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <ForgotForm />
    </Suspense>
  );
}
