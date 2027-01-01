/** What the browser tells the API on its own: which kind of page was opened, and errors. Never with an id. */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const MAX_ERRORS = 5; // per page load, so a loop can't flood the log
let errors = 0;

export function send(path: string, body: object) {
  // Never in the way: failures are ignored, and it still goes out while the page closes
  void fetch(`${API_URL}/api/public/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

export function reportError(error: unknown) {
  if (errors++ >= MAX_ERRORS) return;
  const { name, message, stack } = error instanceof Error ? error : { name: "Error", message: String(error), stack: undefined };
  send("client-errors", { message: `${name}: ${message}`.slice(0, 500), stack: stack?.slice(0, 3000), path: window.location.pathname.slice(0, 200) });
}
