"use client";

/**
 * The coding problems as one plain list, to do with Zara or alone. The same look and controls as
 * the Interviews page: a switch, search ("/" to focus, Esc to clear), and tabs, here for how hard
 * a problem is. The address remembers the switch (?on=own).
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { AppPage, EmptyState } from "@/components/app/AppPage";
import { PageTabs } from "@/components/app/blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api";
import { codingInterviewHref, listCodingProblems, type CodingProblem } from "@/lib/practice";

const LEVELS = ["All", "Easy", "Medium", "Hard"] as const;
type Level = (typeof LEVELS)[number];
type Way = "zara" | "own";

const ABOUT: Record<Way, string> = {
  zara: "Explain your idea out loud, write the code, and answer Zara’s questions. You get a report at the end.",
  own: "A quiet editor with tests. Ask for a review when your code works.",
};

export function CodingList() {
  const [problems, setProblems] = useState<CodingProblem[] | null>(null);
  const [error, setError] = useState("");
  const [way, setWay] = useState<Way>("zara");
  const [level, setLevel] = useState<Level>("All");
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("on") === "own") setWay("own");
    let alive = true;
    listCodingProblems()
      .then((p) => alive && setProblems(p))
      .catch((err: unknown) => alive && setError(err instanceof ApiError ? err.message : "Couldn't load the problems."));
    return () => {
      alive = false;
    };
  }, []);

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

  const choose = (next: Way) => {
    setWay(next);
    window.history.replaceState(null, "", next === "own" ? "?on=own" : window.location.pathname);
  };

  const q = query.trim().toLowerCase();
  const shown = (problems ?? []).filter((p) => (level === "All" || p.difficulty === level) && (!q || `${p.title} ${p.topic}`.toLowerCase().includes(q)));

  return (
    // the layout follows the width of the page, which depends on whether the menu is open
    <AppPage className="@container" title="Coding" description={ABOUT[way]}>
      <div className="flex flex-col gap-3 @lg:flex-row @lg:items-center @lg:justify-between">
        <Tabs value={way} onValueChange={(v) => choose(v as Way)}>
          <TabsList aria-label="How to practise" className="@max-lg:w-full">
            <TabsTrigger value="zara" className="@max-lg:flex-1 @max-lg:py-1.5">
              With Zara
            </TabsTrigger>
            <TabsTrigger value="own" className="@max-lg:flex-1 @max-lg:py-1.5">
              On your own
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
            placeholder="Search by name or topic"
            aria-label="Search problems"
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
      <div className="mt-3">
        <PageTabs tabs={LEVELS.map((l) => ({ id: l, label: l }))} value={level} onChange={setLevel} />
      </div>

      {!problems && !error ? (
        <Skeleton className="mt-4 h-[560px] rounded-xl" />
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border bg-card">
          {error ? (
            <EmptyState title="The problems didn’t load" body={error}>
              <Button variant="outline" onClick={() => location.reload()}>
                Try again
              </Button>
            </EmptyState>
          ) : shown.length === 0 ? (
            <EmptyState icon={Search} title={`No problems match “${query.trim()}”`} body="Try a topic instead, like arrays, graphs or strings.">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setLevel("All");
                }}
              >
                Show all problems
              </Button>
            </EmptyState>
          ) : (
            <ul className="m-0 list-none divide-y divide-border p-0">
              {shown.map((p) => (
                <li key={p.slug} className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-4 py-4 transition-colors hover:bg-accent/50 @lg:px-5 @4xl:grid-cols-[minmax(0,1fr)_200px_auto]">
                  <h2 className="m-0 text-[15px] font-medium leading-5 tracking-[-0.02em]">{p.title}</h2>
                  <ul aria-label="About" className="m-0 flex list-none flex-wrap gap-1.5 p-0 @max-4xl:order-last @max-4xl:col-span-2">
                    {[p.topic, p.difficulty].map((t) => (
                      <li key={t} className="rounded-md border border-border-strong px-2 py-0.5 text-[12px] leading-[18px] text-secondary-foreground">
                        {t}
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" size="sm">
                    <Link href={way === "zara" ? codingInterviewHref(p.slug) : `/dashboard/coding/${p.slug}`} aria-label={way === "zara" ? `Start ${p.title} with Zara` : `Open ${p.title}`} className="after:absolute after:inset-0">
                      {way === "zara" ? "Start" : "Open"}
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </AppPage>
  );
}
