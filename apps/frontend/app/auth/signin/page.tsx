"use client";

/**
 * Sign in. Email + password against /api/auth/signin; stores the token and username
 * in localStorage and returns to ?next= (same-origin paths only) or the dashboard.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, GoogleComingSoon, PasswordField, SubmitButton, readAxiosError, safeNext } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// One message for unknown email and wrong password, so the form doesn't reveal which
// addresses have accounts.
const BAD_CREDENTIALS = "Email or password is incorrect.";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    // No length rule here: older accounts may have shorter passwords than sign-up now requires.
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setServerError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/signin", { email: email.trim(), password });
      if (res.data?.success) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("username", res.data.username ?? "");
        router.push(safeNext(searchParams));
        return;
      }
      setServerError(BAD_CREDENTIALS);
    } catch (err) {
      const { status, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status && status >= 500) setServerError("Something went wrong on our side. Please try again.");
      else if (status === 429) setServerError(readAxiosError(err).message ?? "Too many attempts. Please wait a few minutes and try again.");
      else setServerError(BAD_CREDENTIALS);
    }
    setLoading(false);
  };

  const signUp = searchParams.get("next") ? `/auth/signup?next=${encodeURIComponent(safeNext(searchParams))}` : "/auth/signup";
  const forgot = email.trim() ? `/auth/forgot-password?email=${encodeURIComponent(email.trim())}` : "/auth/forgot-password";
  return (
    <AuthShell title="Welcome back." sub="Ready when you are." lead="Zara and all 24 interview roles are waiting." other={{ label: "Sign up", href: signUp }}>
      {serverError && <ErrorBanner message={serverError} />}

      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="signin-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} required />
        <PasswordField
          id="signin-password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          required
          aside={
            <Link href={forgot} className="text-[12px] text-[#8a8a8a] transition-colors hover:text-white">
              Forgot it?
            </Link>
          }
        />
        <SubmitButton loading={loading} label="Sign in" loadingLabel="Signing in…" />
      </form>

      <GoogleComingSoon />

      <p className={FOOT}>
        New to DevPrep?{" "}
        <Link href={signUp} className={TEXT_LINK}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <SignInForm />
    </Suspense>
  );
}
