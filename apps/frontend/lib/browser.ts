/** Apps that open links in a browser of their own, and what it adds to the browser's name. */
const APPS: [RegExp, string][] = [
  [/LinkedInApp/i, "LinkedIn"],
  [/Instagram/i, "Instagram"],
  [/Barcelona/, "Threads"],
  [/FBAN|FBAV|FB_IAB/, "Facebook"],
  [/Twitter/i, "X"],
  [/Snapchat/i, "Snapchat"],
  [/TikTok|musical_ly|Bytedance/i, "TikTok"],
  [/WhatsApp/i, "WhatsApp"],
  [/Telegram/i, "Telegram"],
  [/MicroMessenger/i, "WeChat"],
  [/\bLine\//, "LINE"],
];

/**
 * The app whose own browser shows this page, e.g. "LinkedIn", or null in a normal browser.
 * The microphone and signing in with Google often don't work in these.
 */
export function inAppBrowser(): string | null {
  const name = navigator.userAgent;
  const app = APPS.find(([mark]) => mark.test(name));
  if (app) return app[1];
  // Android marks them with "wv". On an iPhone they leave out "Safari", as do pages saved to the home screen
  const onIphone = /iPhone|iPad|iPod/.test(name) && !/Safari\//.test(name) && !(navigator as { standalone?: boolean }).standalone;
  return onIphone || /; wv\)/.test(name) ? "another app" : null;
}

/** What to tell someone whose microphone or camera can't be used, from the error the browser gave. */
export function deviceHelp(device: "microphone" | "camera", error?: unknown): string {
  const app = inAppBrowser();
  if (app) return `The ${device} often doesn't work inside ${app}. Open this page in Safari or Chrome.`;
  if (!navigator.mediaDevices?.getUserMedia) return `This browser can't use your ${device}. Open this page in Safari or Chrome.`;
  const name = (error as { name?: string } | undefined)?.name;
  if (name === "NotFoundError" || name === "OverconstrainedError") return `No ${device} was found. Connect one, then try again.`;
  if (name === "NotReadableError" || name === "AbortError") return `Your ${device} is busy. Close other apps and calls that use it, then try again.`;
  return `Your browser is blocking the ${device}. Press the icon at the left end of the address bar, allow the ${device}, then try again.`;
}
