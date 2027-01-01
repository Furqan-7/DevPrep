"use client";

/**
 * Where Google sign-in comes back to (apps/backend google.controller.ts). The result is in the
 * part of the address after "#", which browsers never send to a server.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ErrorBanner, GOOGLE_NEXT_KEY } from "@/components/auth/AuthFields";
import { PRIMARY } from "@/components/auth/styles";
import { cn } from "@/lib/utils";

const EXPIRED = "That Google sign-in has expired. Please try again.";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const read = useRef(false);

  useEffect(() => {
    // The address can only be read once (React runs effects twice while developing)
    if (read.current) return;
    read.current = true;
    const result = new URLSearchParams(window.location.hash.slice(1));
    const next = sessionStorage.getItem(GOOGLE_NEXT_KEY);
    const token = result.get("token");
    // Take the sign-in key out of the address, and out of the browser's history
    window.history.replaceState(null, "", window.location.pathname);
    // Without `next` the sign-in didn't begin here: somebody else's link must not sign people in to an account of theirs
    if (!token || !next) return setError(result.get("error") || EXPIRED);
    sessionStorage.removeItem(GOOGLE_NEXT_KEY);
    localStorage.setItem("token", token);
    localStorage.setItem("username", result.get("username") ?? "");
    router.replace(next);
  }, [router]);

  if (!error) {
    return (
      <div data-theme="dark" data-app role="status" className="grid min-h-dvh place-items-center bg-[#0f0f0f] font-sans text-[14px] text-[#bcbcbc]">
        Signing you in…
      </div>
    );
  }
  return (
    <AuthShell title="Sign-in didn't work." other={{ label: "Sign up", href: "/auth/signup" }}>
      <ErrorBanner message={error} />
      <Link href="/auth/signin" className={cn(PRIMARY, "mt-2")}>
        Back to sign in
      </Link>
    </AuthShell>
  );
}
