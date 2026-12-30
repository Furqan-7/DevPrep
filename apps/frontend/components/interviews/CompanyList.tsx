"use client";

/**
 * Interviews by company: each company opens in place to pick a level and start a role.
 * Zara then asks questions reported from that company and writes others in its style.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/app/AppPage";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COMPANIES, COMPANY_ROLES } from "@/data/companies";
import { ROLES, roleSlug } from "@/data/roles";
import { LEVELS, useLevel, type Level } from "@/lib/interview/level";
import { StartError, startInterview } from "@/lib/interview/start";
import { CompanyLogo } from "./CompanyLogo";

const ROWS = COMPANY_ROLES.map((slug) => ({ slug, role: ROLES.find((r) => roleSlug(r.title) === slug)! }));

export function CompanyList({
  query,
  onClearQuery,
  open,
  onOpen,
  lastScore,
}: {
  query: string;
  onClearQuery: () => void;
  /** Name of the open company, or "" when all are closed. */
  open: string;
  onOpen: (name: string) => void;
  lastScore: (role: string, company: string) => number | undefined;
}) {
  const router = useRouter();
  const [level, setLevel] = useLevel();
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState("");

  const q = query.trim().toLowerCase();
  const matches = COMPANIES.filter((c) => !q || `${c.name} ${c.known} ${c.focus.join(" ")}`.toLowerCase().includes(q));

  const start = async (company: string, role: string) => {
    setStarting(role);
    setError("");
    try {
      router.push(await startInterview({ role, level, company }));
    } catch (err) {
      // the address holds the open company, so signing in comes back to it
      if (err instanceof StartError && err.signIn) return router.push(`/auth/signin?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      setError(err instanceof Error ? err.message : "Couldn't start the interview. Please try again.");
      setStarting(null);
    }
  };

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {matches.length} {matches.length === 1 ? "company" : "companies"}
      </p>
      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        {matches.length === 0 ? (
          <EmptyState icon={Search} title={`No companies match “${query.trim()}”`} body="You can still practise for it: pick a role and paste the job description.">
            <Button variant="outline" size="sm" onClick={onClearQuery}>
              Show all companies
            </Button>
          </EmptyState>
        ) : (
          <Accordion
            type="single"
            collapsible
            value={open}
            onValueChange={(name) => {
              setError("");
              onOpen(name);
            }}
          >
            {matches.map((c) => (
              <AccordionItem key={c.name} value={c.name}>
                <AccordionTrigger className="cursor-pointer items-center px-4 py-3.5 transition-colors hover:bg-accent/50 focus-visible:ring-inset @lg:px-5 [&>svg]:mt-0">
                  <span className="grid min-w-0 flex-1 items-center gap-x-4 @4xl:grid-cols-[260px_minmax(0,1fr)]">
                    <span className="flex min-w-0 items-center gap-3.5">
                      <CompanyLogo name={c.name} />
                      <span className="min-w-0">
                        <span className="block text-[15px] font-medium leading-5 tracking-[-0.02em] text-foreground">{c.name}</span>
                        <span className="block truncate text-[12px] font-normal leading-[18px] text-muted-foreground">{c.known}</span>
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1.5 @max-4xl:hidden">
                      {c.focus.map((f) => (
                        <Tag key={f}>{f}</Tag>
                      ))}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="border-t bg-background/60 pb-0">
                  <div className="flex flex-col gap-3 px-4 py-3 @lg:flex-row @lg:items-center @lg:justify-between @lg:px-5">
                    <p className="m-0 text-[13px] leading-5">Choose your level, then start a role.</p>
                    <Tabs value={level} onValueChange={(v) => setLevel(v as Level)}>
                      <TabsList aria-label="Level">
                        {LEVELS.map((l) => (
                          <TabsTrigger key={l.value} value={l.value}>
                            {l.label}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  </div>
                  {error && (
                    <p role="alert" className="m-0 border-t px-4 py-3 text-[13px] leading-5 text-destructive @lg:px-5">
                      {error}
                    </p>
                  )}
                  <ul className="m-0 list-none divide-y divide-border border-t p-0">
                    {ROWS.map(({ slug, role }) => {
                      const last = lastScore(slug, c.name);
                      return (
                        <li key={slug} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-3 @lg:px-5 @4xl:grid-cols-[260px_minmax(0,1fr)_auto]">
                          <h4 className="m-0 text-[13px] font-medium leading-5 text-foreground">{role.title}</h4>
                          <span className="flex flex-wrap gap-1.5 @max-4xl:hidden">
                            {role.skills.map((s) => (
                              <Tag key={s}>{s}</Tag>
                            ))}
                          </span>
                          <span className="flex items-center gap-4">
                            {last !== undefined && <span className="text-[12px] text-secondary-foreground tabular @max-lg:hidden">Last score {last}</span>}
                            <span className="w-10 text-right text-[12px] tabular">{role.duration}&nbsp;min</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => start(c.name, slug)}
                              loading={starting === slug}
                              disabled={starting !== null}
                              aria-label={`Start ${role.title}, ${c.name} style`}
                            >
                              Start
                            </Button>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
      <p className="m-0 mt-4 max-w-[640px] text-[12px] leading-[18px] text-muted-foreground">
        Practice in the style of each company. DevPrep isn&rsquo;t connected with them, and these aren&rsquo;t their official questions.
      </p>
    </>
  );
}

const Tag = ({ children }: { children: string }) => (
  <span className="rounded-md border border-border-strong px-2 py-0.5 text-[12px] font-normal leading-[18px] text-secondary-foreground">{children}</span>
);
