"use client";

/** The left column of a profile: who it is, how to reach them, and their skills in groups. */

import type { ReactNode } from "react";
import { BriefcaseBusiness, Globe, MapPin } from "lucide-react";
import { InfoTip } from "@/components/app/kit";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initialsOf } from "@/hooks/useAccount";
import { levelLabel, roleTitle } from "@/lib/interview/report";
import { FINE_FROM, STRONG_FROM, linkLabel, type PublicProfile, type Skill } from "@/lib/profile";
import { cn } from "@/lib/utils";

const BRANDS = {
  github:
    "M8 .3a7.8 7.8 0 0 0-2.5 15.2c.4.1.5-.2.5-.4v-1.4c-2.2.5-2.6-1-2.6-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.7-.2-3.6-.9-3.6-3.9 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.1.8a7 7 0 0 1 3.8 0c1.5-1 2.1-.8 2.1-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3-1.8 3.7-3.6 3.9.3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A7.8 7.8 0 0 0 8 .3",
  linkedin: "M3.6 5.5H1.2V15h2.4zM2.4 1.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8M15 9.8c0-2.6-1.4-4.5-3.8-4.5-1.2 0-2 .6-2.4 1.2V5.5H6.5V15h2.4v-5c0-1.3.3-2.5 1.8-2.5s1.6 1.4 1.6 2.6V15H15z",
};
const Brand = ({ name }: { name: keyof typeof BRANDS }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d={BRANDS[name]} />
  </svg>
);

/** `actions` goes under the name; `skillsAside` and `about` are the owner's edit buttons. */
export function PersonCard({ profile: p, skillGroups, actions, about, skillsAside, className }: { profile: Omit<PublicProfile, "best">; skillGroups: SkillGroup[]; actions?: ReactNode; about?: ReactNode; skillsAside?: ReactNode; className?: string }) {
  const links = [
    { url: p.githubUrl, name: "GitHub", icon: <Brand name="github" /> },
    { url: p.linkedinUrl, name: "LinkedIn", icon: <Brand name="linkedin" /> },
    { url: p.portfolioUrl, name: "Website", icon: <Globe /> },
  ].filter((l): l is typeof l & { url: string } => !!l.url);

  return (
    <aside aria-label={`About ${p.name}`} className={cn("rounded-xl border bg-card p-4", className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <Avatar className="size-[68px] rounded-xl border border-border-strong">
            <AvatarFallback className="rounded-[inherit] bg-accent text-[22px] font-medium tracking-[-0.03em] text-foreground">{initialsOf(p.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="m-0 break-words text-[17px] font-medium leading-[1.2] tracking-[-0.03em] text-foreground">{p.name}</h1>
            {p.handle ? <p className="m-0 mt-0.5 truncate text-[12px] text-muted-foreground">@{p.handle}</p> : null}
            {p.targetRole ? <p className="m-0 mt-1.5 text-[12px] leading-[1.35] text-secondary-foreground">{roleTitle(p.targetRole)}</p> : null}
          </div>
        </div>
        {actions}
        {p.level || p.location || links.length ? (
          <ul className="m-0 mt-4 grid list-none gap-2 p-0 text-[12px] text-secondary-foreground [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
            {p.level ? (
              <li className="flex items-center gap-2">
                <BriefcaseBusiness aria-hidden /> {levelLabel(p.level)}
              </li>
            ) : null}
            {p.location ? (
              <li className="flex items-center gap-2">
                <MapPin aria-hidden /> <span className="min-w-0 break-words">{p.location}</span>
              </li>
            ) : null}
            {links.map((l) => (
              <li key={l.name}>
                <a href={l.url} target="_blank" rel="nofollow noopener noreferrer" className="flex items-center gap-2 rounded transition-colors hover:text-foreground">
                  {l.icon}
                  <span className="sr-only">{l.name}: </span>
                  <span className="min-w-0 truncate">{linkLabel(l.url)}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {about}
      </div>

      <section className="mt-4 min-w-0 border-t pt-4 @2xl:@max-4xl:mt-0 @2xl:@max-4xl:border-l @2xl:@max-4xl:border-t-0 @2xl:@max-4xl:pl-4 @2xl:@max-4xl:pt-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <h2 className="m-0 text-[13px] font-medium tracking-[-0.01em] text-foreground">Skills</h2>
            <InfoTip>Skills are scored from interview answers. ×12 means 12 answers so far.</InfoTip>
          </div>
          {skillsAside}
        </div>
        {skillGroups.length ? (
          skillGroups.map((g) => (
            <div key={g.label} className="mt-3.5">
              <h3 className="m-0 text-[11px] font-normal text-muted-foreground">{g.label}</h3>
              <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-x-2 gap-y-1.5 p-0">
                {g.skills.map((s) => (
                  <li key={s.name} className="inline-flex max-w-full items-center gap-1.5 text-[12px]">
                    <span className="min-w-0 break-words rounded-full bg-accent px-2.5 py-[3px] text-secondary-foreground">{s.name}</span>
                    {s.answers ? (
                      <span className="text-[11px] tabular text-muted-foreground" title={`${s.score} out of 10 on average, from ${s.answers} ${s.answers === 1 ? "answer" : "answers"}`}>
                        ×{s.answers}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p className="m-0 mt-2 text-[12px] leading-[1.5] text-muted-foreground">Nothing here yet.</p>
        )}
      </section>
    </aside>
  );
}

export interface SkillGroup {
  label: string;
  skills: Skill[];
}

/** `untested` names the group of skills without a score. */
export function groupSkills(skills: Skill[], untested: string): SkillGroup[] {
  const scored = (from: number, to: number) => skills.filter((s) => s.score !== null && s.score >= from && s.score < to);
  return [
    { label: "Strong", skills: scored(STRONG_FROM, Infinity) },
    { label: "Getting there", skills: scored(FINE_FROM, STRONG_FROM) },
    { label: "Needs work", skills: scored(-Infinity, FINE_FROM) },
    { label: untested, skills: skills.filter((s) => s.score === null) },
  ].filter((g) => g.skills.length > 0);
}
