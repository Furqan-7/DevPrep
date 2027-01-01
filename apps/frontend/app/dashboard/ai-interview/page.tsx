import type { Metadata } from "next";
import { RoleCatalog } from "@/components/interviews/RoleCatalog";

export const metadata: Metadata = {
  title: "Choose an interview · DevPrep",
  description: "AI voice interviews for 24 tech roles, and in the style of companies such as Amazon, Google and Microsoft. Pick one, talk to Zara and get a score for every answer.",
  alternates: { canonical: "/dashboard/ai-interview" },
  robots: { index: true },
};

export default function InterviewsPage() {
  return <RoleCatalog />;
}
