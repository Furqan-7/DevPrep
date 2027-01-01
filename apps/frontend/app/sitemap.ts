import type { MetadataRoute } from "next";
import { ROLES, roleSlug } from "@/data/roles";
import { SITE_URL } from "@/lib/site";

/** The pages that search engines should know: the ones people can read without an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  const interviews = "/dashboard/ai-interview";
  return ["/", interviews, ...ROLES.map((r) => `${interviews}/${roleSlug(r.title)}`), `${interviews}/how-it-works`, "/auth/signup", "/terms", "/privacy"].map((path) => ({ url: SITE_URL + path }));
}
