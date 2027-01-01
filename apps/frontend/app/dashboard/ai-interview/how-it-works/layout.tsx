import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself is a client component, so its title is set here.
export const metadata: Metadata = {
  title: "How it works · DevPrep",
  description: "What happens in a DevPrep interview: you pick a role, talk to Zara, and get a report with a score for every answer.",
  alternates: { canonical: "/dashboard/ai-interview/how-it-works" },
  robots: { index: true },
};

export default function HowItWorksLayout({ children }: { children: ReactNode }) {
  return children;
}
