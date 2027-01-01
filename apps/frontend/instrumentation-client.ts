/**
 * Runs once in the browser before the app starts. Tells the API which kind of page was
 * opened (counted without any id) and about errors nothing else caught.
 */

import { reportError, send } from "@/lib/telemetry";

window.addEventListener("error", (e) => {
  if (e.error) reportError(e.error);
});
window.addEventListener("unhandledrejection", (e) => reportError(e.reason));

send("page-views", { path: window.location.pathname });

/** Called by Next.js on every navigation inside the app. */
export function onRouterTransitionStart(url: string) {
  const { pathname } = new URL(url, window.location.href);
  if (pathname !== window.location.pathname) send("page-views", { path: pathname });
}
