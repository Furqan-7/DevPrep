"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PanelTitle, panel } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { connectGoogle, disconnectGoogle, GOOGLE_CONNECT_URL, isGoogleAvailable, type AccountInfo } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { inAppBrowser } from "@/lib/browser";

/** Says that connecting began in this tab. */
const BEGAN_KEY = "google-connect";

/** Connecting a Google account, to sign in without the password. Only there when Google sign-in is set up on the server. */
export function GoogleSection({ account, onChanged }: { account: AccountInfo; onChanged: (connected: boolean) => void }) {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const connected = account.providers.includes("google");

  const change = async (request: Promise<unknown>, nowConnected: boolean) => {
    setError("");
    setBusy(true);
    try {
      await request;
      onChanged(nowConnected);
      toast.success(nowConnected ? "Google connected. You can now sign in with it." : "Google disconnected.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "That didn't work. Please try again.");
    }
    setBusy(false);
  };

  useEffect(() => {
    if (!inAppBrowser()) isGoogleAvailable().then(setAvailable, () => {});

    // Back from Google (apps/backend google.controller.ts), with the result after the "#" of the address
    const result = new URLSearchParams(window.location.hash.slice(1));
    const proof = result.get("google");
    const failed = result.get("google-error");
    if (!proof && !failed) return;
    window.history.replaceState(null, "", window.location.pathname);
    const began = sessionStorage.getItem(BEGAN_KEY);
    sessionStorage.removeItem(BEGAN_KEY);
    // If it didn't begin here, it's somebody else's link, which would let them in to this account
    if (proof && began) void change(connectGoogle(proof), true);
    else setError(failed ?? "That took too long. Please connect Google again.");
    // Once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!available && !connected && !error) return null;
  return (
    <section className={panel}>
      <PanelTitle>Sign in with Google</PanelTitle>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="max-w-[460px] text-[13px] leading-[1.55] text-muted-foreground">
          <p className="m-0">
            {!connected ? "Connect your Google account to sign in without your password." : account.hasPassword ? "Your Google account is connected, so you can sign in with it." : "You sign in with your Google account. Set a password below if you want to disconnect it."}
          </p>
          {error ? (
            <p role="alert" className="m-0 mt-2 text-[12px] text-destructive">
              {error}
            </p>
          ) : null}
        </div>
        {connected ? (
          account.hasPassword && (
            <Button variant="outline" size="sm" loading={busy} onClick={() => void change(disconnectGoogle(), false)}>
              Disconnect
            </Button>
          )
        ) : available ? (
          <Button
            variant="outline"
            size="sm"
            loading={busy}
            onClick={() => {
              sessionStorage.setItem(BEGAN_KEY, "1");
              window.location.assign(GOOGLE_CONNECT_URL);
            }}
          >
            Connect Google
          </Button>
        ) : null}
      </div>
    </section>
  );
}
