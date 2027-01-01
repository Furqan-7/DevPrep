"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/telemetry";

/** The last resort, when the frame around every page broke. Nothing else may have loaded, so it brings its own look. */
export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => reportError(error), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#0f0f0f", color: "#ededed", fontFamily: "system-ui, sans-serif" }}>
        <title>Something broke · DevPrep</title>
        <main style={{ maxWidth: 400, padding: 24 }}>
          <h1 style={{ margin: 0, fontSize: 30, fontWeight: 500, letterSpacing: "-0.04em" }}>Something broke.</h1>
          <p style={{ margin: "16px 0 28px", fontSize: 15, lineHeight: 1.6, color: "#bcbcbc" }}>It&apos;s our mistake, not yours, and we&apos;ve been told about it. Your saved answers and reports are safe.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ height: 40, padding: "0 20px", border: 0, borderRadius: 7, background: "#ededed", color: "#161616", font: "600 13px system-ui, sans-serif", cursor: "pointer" }}
          >
            Load it again
          </button>
        </main>
      </body>
    </html>
  );
}
