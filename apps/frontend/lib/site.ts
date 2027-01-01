/**
 * The website's own address, for links seen from outside: shared links and search engines.
 * Vercel fills in its variable, also when the site gets its own domain.
 */
const fromVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || (fromVercel ? `https://${fromVercel}` : "https://dev-prep-frontend.vercel.app");

export const CONTACT_EMAIL = "bodarnifurqan07@gmail.com";
