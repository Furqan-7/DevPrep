"use client";

/**
 * Frame for every page inside the app: one rounded panel on a near-black edge, with the menu, a
 * 48px top bar (where you are, search, one button) and the page, which scrolls on its own. The
 * live interview room is full screen, so it gets no frame at all.
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Mic, PanelLeft, Search } from "lucide-react";
import { MotionConfig } from "motion/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAccount } from "@/hooks/useAccount";
import { getInsights, type Insights } from "@/lib/insights";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./AppSidebar";
import { CommandMenu } from "./CommandMenu";
import { activeItem } from "./nav";

const COLLAPSE_KEY = "devprep-sidebar-collapsed";
/** The dark edge around the panel. */
const EDGE = "#090909";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { account, signOut } = useAccount();
  const [insights, setInsights] = useState<Insights | null>(null);
  const [insightsFailed, setInsightsFailed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [isMac, setIsMac] = useState(true);

  // per-viewer preferences, read after mount so the server render matches
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  }, []);

  // menu extras (recent roles, streak); the overview shares this request through the cache
  useEffect(() => {
    if (!account?.signedIn) return;
    let alive = true;
    getInsights()
      .then((i) => alive && setInsights(i))
      .catch(() => alive && setInsightsFailed(true));
    return () => {
      alive = false;
    };
  }, [account?.signedIn, pathname]);

  // The root layout paints the body white for the landing page; inside the app it should
  // stay dark even when the page overscrolls.
  useEffect(() => {
    const body = document.body;
    const previous = body.style.backgroundColor;
    body.style.backgroundColor = EDGE;
    return () => {
      body.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname.endsWith("/session")) return <>{children}</>;

  const current = activeItem(pathname);
  const onOverview = pathname === "/dashboard" && account?.signedIn !== false;
  // Not where it would lead to the page they're on, nor before the first report: the overview then has its own
  const startButton = !pathname.startsWith("/dashboard/ai-interview") && !(onOverview && insights?.trend.length === 0);
  const menu = { account, insights, onSignOut: signOut };

  return (
    <TooltipProvider delayDuration={150}>
      <div data-theme="dark" data-app className="ui-type flex h-dvh overflow-hidden bg-[#090909] font-sans text-[13px] text-foreground md:p-1.5">
        <div className="flex min-w-0 flex-1 overflow-hidden bg-sidebar md:rounded-2xl md:border">
          {/* Under 1024px there is only room for the icons */}
          <aside aria-label="Menu" className={cn("hidden w-[52px] shrink-0 border-r md:block", !collapsed && "lg:hidden")}>
            <AppSidebar {...menu} narrow />
          </aside>
          {!collapsed && (
            <aside aria-label="Menu" className="hidden w-60 shrink-0 border-r lg:block">
              <AppSidebar {...menu} />
            </aside>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetContent side="left" showCloseButton={false} className="w-[264px] gap-0 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <AppSidebar {...menu} onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="flex min-w-0 flex-1 flex-col bg-background">
            <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3 md:px-4">
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
                <Menu />
              </Button>
              <Button variant="ghost" size="icon-sm" className="hidden lg:inline-flex" aria-label={collapsed ? "Show the menu" : "Hide the menu"} aria-expanded={!collapsed} onClick={toggleCollapsed}>
                <PanelLeft />
              </Button>

              <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink-0 items-center gap-1.5 text-[13px] sm:flex">
                <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
                  DevPrep
                </Link>
                {current && (
                  <>
                    <span aria-hidden className="text-subtle-foreground">
                      /
                    </span>
                    <span className="truncate font-medium text-foreground">{current.label}</span>
                  </>
                )}
              </nav>

              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="mx-auto flex h-8 w-full min-w-0 max-w-[380px] cursor-pointer items-center gap-2 rounded-lg border bg-card px-2.5 text-[13px] text-subtle-foreground outline-none transition-colors hover:border-border-strong hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Search className="size-3.5 shrink-0" />
                <span className="truncate">Search pages, roles, problems…</span>
                <Kbd className="ml-auto hidden sm:inline-flex">{isMac ? "⌘K" : "Ctrl K"}</Kbd>
              </button>

              {startButton && (
                // White on the overview only: every other page has a main button of its own, and signed out it's "Sign in"
                <Link href="/dashboard/ai-interview" aria-label="Start interview" className={cn(buttonVariants({ variant: onOverview ? "default" : "outline" }), onOverview && !insights && !insightsFailed && "invisible")}>
                  <Mic /> <span className="hidden sm:inline">Start interview</span>
                </Link>
              )}
            </header>

            {/* The pages bring their own <main> */}
            <div className="relative min-h-0 flex-1 overflow-y-auto">
              <MotionConfig reducedMotion="user">{children}</MotionConfig>
            </div>
          </div>
        </div>

        <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} onSignOut={account?.signedIn ? signOut : undefined} />
      </div>
    </TooltipProvider>
  );
}
