"use client";

import { useEffect, useState } from "react";
import { inAppBrowser } from "@/lib/browser";
import { cn } from "@/lib/utils";

/**
 * Shown to people who opened DevPrep inside another app, such as LinkedIn: interviews need the
 * microphone, which often doesn't work there. Nothing is shown in a normal browser.
 */
export function OpenInBrowser({ className }: { className?: string }) {
  const [app, setApp] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  // Only the browser knows, not the server
  useEffect(() => setApp(inAppBrowser()), []);
  if (!app) return null;

  const copy = () =>
    navigator.clipboard.writeText(window.location.href).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <div className={cn("rounded-lg border border-warning/25 bg-warning/[0.07] px-4 py-3.5 text-[13px] leading-5", className)}>
      <p className="m-0 font-medium text-foreground">Open DevPrep in Safari or Chrome</p>
      <p className="m-0 mt-1 text-secondary-foreground">You&rsquo;re inside {app}, where the microphone often doesn&rsquo;t work. Choose &ldquo;Open in browser&rdquo; in its menu, or copy the link.</p>
      <button type="button" onClick={copy} className="mt-2.5 cursor-pointer font-medium text-foreground underline decoration-[#5b5b5f] underline-offset-[3px]">
        {copied ? "Link copied" : "Copy the link"}
      </button>
      {copied === false && <p className="m-0 mt-2 break-all text-secondary-foreground">{window.location.href}</p>}
    </div>
  );
}
