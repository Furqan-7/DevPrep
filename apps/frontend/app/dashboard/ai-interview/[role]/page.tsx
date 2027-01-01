import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoleBrief } from "@/components/interviews/RoleBrief";
import { ROLES, roleSlug } from "@/data/roles";

type Params = { params: Promise<{ role: string }> };

const findRole = (slug: string) => ROLES.find((r) => roleSlug(r.title) === slug);

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { role: slug } = await params;
  const role = findRole(slug);
  if (!role) return { title: "Interview · DevPrep" };
  return {
    title: `${role.title} interview · DevPrep`,
    description: `Practice a ${role.title} interview out loud with an AI interviewer: ${role.skills.slice(0, 4).join(", ")}. About ${role.duration} minutes, with a score and feedback for every answer.`,
    alternates: { canonical: `/dashboard/ai-interview/${slug}` },
    robots: { index: true },
  };
}

export default async function RolePage({ params }: Params) {
  const { role: slug } = await params;
  if (!findRole(slug)) notFound();
  return <RoleBrief slug={slug} />;
}
