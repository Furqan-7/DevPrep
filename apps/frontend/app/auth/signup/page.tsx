"use client";

/**
 * Sign up. Name + email + password against /api/auth/signup (rules mirror the
 * backend's signupSchema: name 2–50 characters, valid email; we ask for 8+ character
 * passwords). Stores the token and username in localStorage, then goes to ?next= or
 * the dashboard.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { NAME_MAX, NAME_MIN } from "@/lib/account";
import { ROLES } from "@/data/roles";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, GoogleComingSoon, PasswordField, SubmitButton, readAxiosError, safeNext } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    const n = name.trim().length;
    if (n < NAME_MIN || n > NAME_MAX) next.name = `Use ${NAME_MIN}–${NAME_MAX} characters.`;
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setServerError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/signup", { username: name.trim(), email: email.trim(), password });
      if (res.data?.success) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("username", res.data.username ?? "");
        router.push(safeNext(searchParams));
        return;
      }
      setServerError(res.data?.message || "Sign up failed. Please try again.");
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status === 400 && message) setServerError(`${message}. Try signing in instead.`);
      else if (status === 411) setServerError(`Check your details: name ${NAME_MIN}–${NAME_MAX} characters, a valid email and an 8+ character password.`);
      else if (status === 429) setServerError(message ?? "Too many attempts. Please wait a few minutes and try again.");
      else setServerError("Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  const signIn = searchParams.get("next") ? `/auth/signin?next=${encodeURIComponent(safeNext(searchParams))}` : "/auth/signin";
  return (
    <AuthShell title="Create your account." sub="It takes a minute." lead={`Free during early access. Pick one of ${ROLES.length} roles, talk to Zara and get a report.`} other={{ label: "Sign in", href: signIn }}>
      {serverError && <ErrorBanner message={serverError} />}

      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="signup-name" label="Name" autoComplete="name" maxLength={NAME_MAX} hint={`${NAME_MIN}–${NAME_MAX} characters`} value={name} onChange={setName} error={errors.name} required />
        <AuthField id="signup-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} required />
        <PasswordField id="signup-password" label="Password" autoComplete="new-password" minLength={8} hint="At least 8 characters" value={password} onChange={setPassword} error={errors.password} required />
        <SubmitButton loading={loading} label="Create account" loadingLabel="Creating account…" />
      </form>

      <p className="m-0 mt-4 text-[12px] leading-[18px] text-[#8a8a8a]">
        By creating an account you agree to our{" "}
        <Link href="/privacy" className={TEXT_LINK}>
          Privacy Policy
        </Link>
        .
      </p>

      <GoogleComingSoon />

      <p className={FOOT}>
        Already have an account?{" "}
        <Link href={signIn} className={TEXT_LINK}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <SignUpForm />
    </Suspense>
  );
}
