import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { SITE_URL } from "@/lib/site";

// One address for search engines, also when a link has something added to it
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Tells Google the site's name, which it can't know from an address like …vercel.app. */
const SITE_NAME = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "DevPrep", url: `${SITE_URL}/` });

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_NAME }} />
      <LandingPage />
    </>
  );
}
