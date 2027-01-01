"use client";

/** Form building blocks for the pages around signing in. */

import { Suspense, useEffect, useState, type ComponentProps, type InputHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { GOOGLE_SIGN_IN_URL, isGoogleAvailable } from "@/lib/account";
import { inAppBrowser } from "@/lib/browser";
import { cn } from "@/lib/utils";
import { FIELD, LABEL, PRIMARY, SECONDARY, TEXT_LINK } from "./styles";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  /** On the right of the label, like "Forgot it?" */
  aside?: ReactNode;
  /** Inside the field, on the right */
  trailing?: ReactNode;
};

export function AuthField({ id, label, value, onChange, hint, error, aside, trailing, className, ...rest }: FieldProps) {
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={note ? noteId : undefined} className={cn(FIELD, trailing && "pr-10", className)} {...rest} />
        {trailing}
      </div>
      {note && (
        <p id={noteId} className={cn("m-0", error ? "text-[12px] text-[#efa7a7]" : "font-mono text-[10.5px] text-[#666]")}>
          {note}
        </p>
      )}
    </div>
  );
}

/** Password with an eye to show it (stands in for a "confirm password" field). */
export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <AuthField
      {...props}
      type={shown ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-controls={props.id}
          className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-[7px] text-[#8a8a8a] transition-colors hover:text-[#ededed]"
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </button>
      }
    />
  );
}

export function SubmitButton({ loading, label, loadingLabel }: { loading: boolean; label: string; loadingLabel: string }) {
  return (
    <button type="submit" disabled={loading} className={cn(PRIMARY, "mt-2")}>
      {loading ? (
        <>
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> {loadingLabel}
        </>
      ) : (
        label
      )}
    </button>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="m-0 mb-4 flex items-start gap-2 rounded-[7px] border border-[#3a2424] bg-[#1a1313] px-3 py-2.5 text-[12.5px] leading-[18px] text-[#efa7a7]">
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

export function DoneBanner({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="m-0 mb-4 flex items-start gap-2 rounded-[7px] border border-[#22362a] bg-[#121a15] px-3 py-2.5 text-[12.5px] leading-[18px] text-[#a9dcbb]">
      <CircleCheck className="mt-px size-3.5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

/** Where to go after signing in with Google. Also shows the callback page that the sign-in began in this tab. */
export const GOOGLE_NEXT_KEY = "google-next";

/**
 * "or" and the Google button, once the server says that Google sign-in is set up. Google
 * refuses to work in the browsers inside other apps, so it isn't offered there.
 */
export function GoogleSignIn({ next, children }: { next: string; children?: ReactNode }) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!inAppBrowser()) isGoogleAvailable().then(setAvailable, () => {});
  }, []);
  if (!available) return null;
  return (
    <>
      <div className="my-5 flex items-center gap-3 text-[11px] text-[#5f5f5f] before:h-px before:flex-1 before:bg-[#232323] after:h-px after:flex-1 after:bg-[#232323]">or</div>
      <a href={GOOGLE_SIGN_IN_URL} onClick={() => sessionStorage.setItem(GOOGLE_NEXT_KEY, next)} className={cn(SECONDARY, "h-[40px] w-full gap-2.5 text-[12px]")}>
        <GoogleIcon />
        Continue with Google
      </a>
      {children}
    </>
  );
}

/** What someone agrees to by making an account: "By creating an account you agree to…". */
export function Agreement({ by }: { by: string }) {
  return (
    <p className="m-0 mt-4 text-[12px] leading-[18px] text-[#8a8a8a]">
      By {by} you agree to our{" "}
      <Link href="/terms" className={TEXT_LINK}>
        Terms
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className={TEXT_LINK}>
        Privacy Policy
      </Link>
      , and confirm that you&apos;re 18 or older.
    </p>
  );
}

/**
 * The page of this website in ?next= / ?returnUrl=, or the dashboard. The address is read the way
 * a browser does it first: "/\\example.com" and "/.//example.com" lead to another website too.
 */
export function safeNext(params: { get(name: string): string | null } | null): string {
  const next = params?.get("next") || params?.get("returnUrl");
  if (!next?.startsWith("/")) return "/dashboard";
  try {
    const here = "https://here.invalid";
    const url = new URL(next, here);
    const path = url.pathname + url.search + url.hash;
    return url.origin === here && !path.startsWith("//") ? path : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

type AuthLinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

function LinkWithNext({ href, ...rest }: AuthLinkProps) {
  const params = useSearchParams();
  return <Link href={params.get("next") ? `${href}?next=${encodeURIComponent(safeNext(params))}` : href} {...rest} />;
}

/**
 * A link between the sign-in pages that keeps where someone was heading (?next=). The address is only
 * known in the browser, so the page starts with the plain link instead of waiting for the scripts.
 */
export function AuthLink(props: AuthLinkProps) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <LinkWithNext {...props} />
    </Suspense>
  );
}

/** Status and server message from an axios error; `network` means no response came back. */
export function readAxiosError(err: unknown): { status?: number; message?: string; network: boolean } {
  const e = err as { response?: { status?: number; data?: { message?: string } }; request?: unknown };
  if (e.response) return { status: e.response.status, message: e.response.data?.message, network: false };
  return { network: Boolean(e.request) };
}
