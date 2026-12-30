"use client";

/**
 * Interviews page: a banner with a microphone test, then one plain list, by role (with category
 * tabs) or by company, and search ("/" to focus, Esc to clear). Signed-in users also see their
 * last scores. The address remembers the view and the open company (?by=company&company=Amazon).
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { AppPage, EmptyState } from "@/components/app/AppPage";
import { PageTabs } from "@/components/app/blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { COMPANIES } from "@/data/companies";
import { ROLES, ROLE_CATEGORIES, roleSlug } from "@/data/roles";
import { listSessions, type SessionSummary } from "@/lib/interview/report";
import { CompanyList } from "./CompanyList";
import { VoiceBanner } from "./VoiceBanner";

type Role = (typeof ROLES)[number];
type Entry = { role: Role; slug: string };

// Catalogue order: category order, then the order roles are listed in.
const ENTRIES: Entry[] = ROLE_CATEGORIES.flatMap((c) => ROLES.filter((r) => r.category === c)).map((role) => ({
  role,
  slug: roleSlug(role.title),
}));

const TABS = ["All", ...ROLE_CATEGORIES] as const;
type Tab = (typeof TABS)[number];
type View = "role" | "company";

const scoreKey = (role: string, company?: string | null) => (company ? `${company}|${role}` : role);

/** Latest score per role, and per role at each company. */
function useLastScores() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let alive = true;
    listSessions()
      .then((s) => alive && setSessions(s))
      .catch(() => {}); // scores are a nice-to-have here; the list works without them
    return () => {
      alive = false;
    };
  }, []);
  return useMemo(() => {
    const last = new Map<string, number>();
    // newest first, so the first score seen for a role is its latest
    for (const s of sessions) {
      if (s.overallScore === null) continue;
      for (const key of new Set([scoreKey(s.role), scoreKey(s.role, s.company)])) if (!last.has(key)) last.set(key, s.overallScore);
    }
    return last;
  }, [sessions]);
}

export function RoleCatalog() {
  const lastScores = useLastScores();
  const [view, setView] = useState<View>("role");
  const [company, setCompany] = useState("");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("by") !== "company") return;
    setView("company");
    setCompany(COMPANIES.find((c) => c.name === params.get("company"))?.name ?? "");
  }, []);

  const show = (nextView: View, nextCompany = "") => {
    if (nextView !== view) setQuery("");
    setView(nextView);
    setCompany(nextCompany);
    const params = new URLSearchParams(nextView === "company" ? { by: "company", ...(nextCompany ? { company: nextCompany } : {}) } : {});
    window.history.replaceState(null, "", params.size ? `?${params}` : window.location.pathname);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const matches = ENTRIES.filter(
    (e) => (tab === "All" || e.role.category === tab) && (!q || `${e.role.title} ${e.role.skills.join(" ")}`.toLowerCase().includes(q)),
  );

  return (
    // the layout follows the width of the page, which depends on whether the menu is open
    <AppPage className="@container">
      <VoiceBanner pick={view} />

      <div className="flex flex-col gap-3 @lg:flex-row @lg:items-center @lg:justify-between">
        <Tabs value={view} onValueChange={(v) => show(v as View)}>
          <TabsList aria-label="Show interviews" className="@max-lg:w-full">
            <TabsTrigger value="role" className="@max-lg:flex-1 @max-lg:py-1.5">
              By role
            </TabsTrigger>
            <TabsTrigger value="company" className="@max-lg:flex-1 @max-lg:py-1.5">
              By company
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative @lg:w-[260px]">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder={view === "role" ? "Search by role or skill" : "Search companies"}
            aria-label={view === "role" ? "Search roles or skills" : "Search companies"}
            className="pl-9 pr-10"
          />
          {query ? (
            <Button variant="ghost" size="icon-sm" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-0.5 top-1/2 -translate-y-1/2">
              <X />
            </Button>
          ) : (
            <Kbd className="absolute right-2 top-1/2 -translate-y-1/2">/</Kbd>
          )}
        </div>
      </div>
      {view === "company" ? (
        <CompanyList
          query={query}
          onClearQuery={() => setQuery("")}
          open={company}
          onOpen={(name) => show("company", name)}
          lastScore={(role, name) => lastScores.get(scoreKey(role, name))}
        />
      ) : (
        <>
          <div className="mt-3">
            <PageTabs
              tabs={TABS.map((t) => ({ id: t, label: t, count: t === "All" ? ROLES.length : ROLES.filter((r) => r.category === t).length }))}
              value={tab}
              onChange={(t) => setTab(t as Tab)}
            />
          </div>
          <p className="sr-only" aria-live="polite">
            {matches.length} {matches.length === 1 ? "role" : "roles"}
          </p>

          <div className="mt-4 overflow-hidden rounded-xl border bg-card">
            {matches.length === 0 ? (
              <EmptyState icon={Search} title={q ? `No roles match “${query.trim()}”` : "No roles here yet"} body="Try a skill instead, like React, SQL or Kubernetes.">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setTab("All");
                  }}
                >
                  Show all roles
                </Button>
              </EmptyState>
            ) : (
              <ul className="m-0 list-none divide-y divide-border p-0">
                {matches.map((e) => (
                  <RoleRow key={e.slug} entry={e} lastScore={lastScores.get(e.slug)} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </AppPage>
  );
}

/** One role: name, skills as tags, length, and the button. The whole row is the link. */
function RoleRow({ entry: { role, slug }, lastScore }: { entry: Entry; lastScore?: number }) {
  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-4 py-4 transition-colors hover:bg-accent/50 @lg:px-5 @4xl:grid-cols-[236px_minmax(0,1fr)_auto]">
      <h2 className="m-0 text-[15px] font-medium leading-5 tracking-[-0.02em]">{role.title}</h2>
      <ul aria-label="Skills" className="m-0 flex list-none flex-wrap gap-1.5 p-0 @max-4xl:order-last @max-4xl:col-span-2">
        {role.skills.map((s) => (
          <li key={s} className="rounded-md border border-border-strong px-2 py-0.5 text-[12px] leading-[18px] text-secondary-foreground">
            {s}
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4">
        {lastScore !== undefined && <span className="text-[12px] text-secondary-foreground tabular @max-lg:hidden">Last score {lastScore}</span>}
        <span className="w-10 text-right text-[12px] text-muted-foreground tabular">{role.duration}&nbsp;min</span>
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/ai-interview/${slug}`} aria-label={`Start ${role.title}`} className="after:absolute after:inset-0">
            Start
          </Link>
        </Button>
      </div>
    </li>
  );
}
