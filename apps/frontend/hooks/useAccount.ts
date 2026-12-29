"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearInsightsCache } from "@/lib/insights";

export interface Account {
  signedIn: boolean;
  name: string;
  initials: string;
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "·";

const ACCOUNT_CHANGED = "devprep:account-changed";

/** Stores the new display name and tells every useAccount on the page. */
export function setStoredName(name: string) {
  try {
    localStorage.setItem("username", name);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(ACCOUNT_CHANGED));
}

/** Forgets the session in this browser (after the account is deleted). */
export function clearStoredSession() {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
  } catch {
    /* ignore */
  }
  clearInsightsCache();
}

/**
 * The signed-in user as stored by the auth pages. null until read after mount, so the
 * server render and the first client render match.
 */
export function useAccount() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    const read = () => {
      let name = "";
      let signedIn = false;
      try {
        signedIn = !!localStorage.getItem("token");
        name = localStorage.getItem("username") ?? "";
      } catch {
        /* storage blocked: treat as signed out */
      }
      setAccount({ signedIn, name, initials: initialsOf(name) });
    };
    read();
    // the settings page announces a new name; other tabs see the storage event
    window.addEventListener(ACCOUNT_CHANGED, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(ACCOUNT_CHANGED, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  const signOut = useCallback(() => {
    clearStoredSession();
    router.push("/");
  }, [router]);

  return { account, signOut };
}
