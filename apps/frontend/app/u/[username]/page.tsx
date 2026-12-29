import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/PublicProfileView";
import { HANDLE_PATTERN } from "@/lib/profile";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const username = (await params).username.toLowerCase();
  // For people with the link, not for search engines
  return { title: `${HANDLE_PATTERN.test(username) ? `@${username}` : "Profile"} · DevPrep`, robots: { index: false } };
}

export default async function PublicProfilePage({ params }: Props) {
  return <PublicProfileView username={(await params).username} />;
}
