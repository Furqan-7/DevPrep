import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Search engines may read everything. Pages that aren't for them say so themselves (`robots: { index: false }`). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
