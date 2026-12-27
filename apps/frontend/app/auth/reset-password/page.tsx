"use client";

/**
 * Reset password: the page the emailed link opens (?token=). Sets a new password with
 * /api/auth/reset-password, then sends the user to sign in.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { DoneBanner, ErrorBanner, PasswordField, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { FOOT, PRIMARY, TEXT_LINK } from "@/components/auth/styles";

const MIN = 8;
function ResetForm() {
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

  const other = { label: "Sign in", href: "/auth/signin" };
  const newLink = (
    <Link href="/auth/forgot-password" className={TEXT_LINK}>
      Send a new reset link
    </Link>
  );
  if (!token)
    return (
      <AuthShell title="This link isn't complete." sub="Open it from the email." lead="This page needs the full link from the reset email. Open it again from there, or ask for a new one." other={other}>
        {newLink}
      </AuthShell>
    );
  if (done)
    return (
      <AuthShell title="All set." sub="Sign in to go on." other={other}>
        <DoneBanner>Your password is changed. Sign in with the new one.</DoneBanner>
        <Link href="/auth/signin" className={PRIMARY}>
          Sign in
        </Link>
      </AuthShell>
    );
  return (
    <AuthShell title="Choose a new password." sub="Then you're back in." lead="You'll use it the next time you sign in." other={other}>
      {serverError && <ErrorBanner message={serverError} />}
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <PasswordField id="reset-password" label="New password" autoComplete="new-password" minLength={MIN} hint={`At least ${MIN} characters`} value={password} onChange={setPassword} error={errors.password} required />
        <PasswordField id="reset-confirm" label="The same password again" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm} required />
        <SubmitButton loading={loading} label="Change password" loadingLabel="Changing…" />
      </form>
      {serverError && <p className={FOOT}>{newLink}</p>}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <ResetForm />
    </Suspense>
  );
}
