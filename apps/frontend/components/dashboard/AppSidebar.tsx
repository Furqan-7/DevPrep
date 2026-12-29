"use client";

/**
 * The two parts of the menu, on one surface:
 * AppRail, the 52px column of icons on the far left (help, settings, account, and the pages whenever the
 * wide menu isn't there), and AppSidebar, the 232px menu with names. On a phone the sheet shows AppSidebar.
 */

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Flame, LogIn, LogOut, Plus, Settings, UserRound, type LucideIcon } from "lucide-react";
import { LogoTile } from "@/components/brand/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Account } from "@/hooks/useAccount";
import type { Insights } from "@/lib/insights";
import { roleTitle } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, NAV_ITEMS, activeItem, roleColor } from "./nav";

const HOW = "/dashboard/ai-interview/how-it-works";
const SETTINGS = "/dashboard/settings";
const PROFILE = "/dashboard/profile";
const signInHref = (pathname: string) => `/auth/signin?next=${encodeURIComponent(pathname)}`;

// ------------------------------------------------------------------ rail
const RAIL_BUTTON = "flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

function RailLink({ href, label, icon: Icon, active, className }: { href: string; label: string; icon: LucideIcon; active?: boolean; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className={cn(RAIL_BUTTON, active && "bg-accent text-foreground", className)}>
          <Icon className="size-[18px]" />
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

export function AppRail({ account, menuOpen, onSignOut }: { account: Account | null; menuOpen: boolean; onSignOut: () => void }) {
  const pathname = usePathname();
  const active = activeItem(pathname);
  return (
    <nav aria-label="Primary" className="hidden w-[52px] shrink-0 flex-col items-center gap-1 py-3 md:flex">
      <Link href="/dashboard" aria-label="DevPrep overview" className="mb-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <LogoTile />
      </Link>
      {/* On a wide screen the menu next to it has these */}
      {NAV_ITEMS.map((item) => (
        <RailLink key={item.href} {...item} active={active?.href === item.href} className={menuOpen ? "lg:hidden" : undefined} />
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <RailLink href={HOW} label="How it works" icon={CircleHelp} active={pathname === HOW} />
        <RailLink href={SETTINGS} label="Settings" icon={Settings} active={active?.href === SETTINGS} />
        {account?.signedIn ? (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Account menu" className="mt-1 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar className={cn("size-8 border border-border-strong", active?.href === PROFILE && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-sidebar")}>
                <AvatarFallback>{account.initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="end" className="w-56">
              <DropdownMenuLabel className="normal-case tracking-normal">
                <p className="m-0 truncate text-[13px] font-medium text-foreground">{account.name || "Your account"}</p>
                <p className="m-0 text-[11px] font-normal text-muted-foreground">Free · Early access</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={PROFILE}>
                  <UserRound /> Your profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={SETTINGS}>
                  <Settings /> Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={HOW}>
                  <CircleHelp /> How it works
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onSignOut}>
                <LogOut /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : account ? (
          <RailLink href={signInHref(pathname)} label="Sign in" icon={LogIn} />
        ) : (
          <div className="size-9" />
        )}
      </div>
    </nav>
  );
}

// ------------------------------------------------------------------ menu
const ROW = "flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-sidebar-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground";
const ROW_ON = "bg-accent font-medium text-foreground [&>svg]:text-foreground";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="m-0 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle-foreground">{title}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

/** `onNavigate` is only passed in the phone's sheet: it closes the sheet, and there the account rows are here. */
export function AppSidebar({ account, insights, onSignOut, onNavigate }: { account: Account | null; insights: Insights | null; onSignOut: () => void; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeItem(pathname);
  const recent = insights?.readiness.slice(0, 4) ?? [];
  const streak = insights?.stats.currentStreak ?? 0;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <p className="m-0 text-[13px] font-semibold text-foreground">DevPrep</p>
        <span className="text-[11px] text-subtle-foreground">Early access</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2 pb-3">
        <Link href="/dashboard/ai-interview" onClick={onNavigate} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
          <Plus /> New interview
        </Link>

        <nav aria-label="Main" className="flex flex-col gap-5">
          {NAV_GROUPS.map((group) => (
            <Section key={group.label} title={group.label}>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={active?.href === item.href ? "page" : undefined} className={cn(ROW, active?.href === item.href && ROW_ON)}>
                  <item.icon />
                  <span className="truncate">{item.label}</span>
                </Link>
              ))}
            </Section>
          ))}
        </nav>

        {recent.length > 0 && (
          <Section title="Recent roles">
            {recent.map((r) => (
              <Link key={r.role} href={`/dashboard/ai-interview/${r.role}`} onClick={onNavigate} className={ROW}>
                <span className="flex size-4 shrink-0 items-center justify-center">
                  <span className="size-1.5 rounded-full" style={{ background: roleColor(r.role) }} />
                </span>
                <span className="truncate">{roleTitle(r.role)}</span>
                <span className="ml-auto text-[11px] tabular text-muted-foreground">{r.score}</span>
              </Link>
            ))}
          </Section>
        )}

        {onNavigate && account && (
          // On a phone the column of icons isn't there, so its buttons are here
          <div className="flex flex-col gap-0.5 border-t pt-3 md:hidden">
            {account.signedIn && (
              <Link href={PROFILE} onClick={onNavigate} className={cn(ROW, active?.href === PROFILE && ROW_ON)}>
                <UserRound /> Your profile
              </Link>
            )}
            <Link href={HOW} onClick={onNavigate} className={ROW}>
              <CircleHelp /> How it works
            </Link>
            <Link href={SETTINGS} onClick={onNavigate} className={cn(ROW, active?.href === SETTINGS && ROW_ON)}>
              <Settings /> Settings
            </Link>
            {account.signedIn ? (
              <button type="button" onClick={onSignOut} className={ROW}>
                <LogOut /> Sign out
              </button>
            ) : (
              <Link href={signInHref(pathname)} className={ROW}>
                <LogIn /> Sign in
              </Link>
            )}
          </div>
        )}
      </div>

      {account?.signedIn && (
        <div className="m-2 rounded-xl border bg-card p-3">
          <p className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-foreground">
            <Flame className={cn("size-3.5", streak > 0 ? "text-warning" : "text-muted-foreground")} />
            {streak > 0 ? `${streak}-day streak` : "Start a streak"}
          </p>
          <div className="mt-2.5 flex gap-1" aria-hidden>
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className={cn("h-1 flex-1 rounded-full", i < Math.min(streak, 7) ? "bg-warning" : "bg-border-strong")} />
            ))}
          </div>
          <p className="m-0 mt-2.5 text-[11px] leading-[1.45] text-muted-foreground">{streak > 0 ? "Practise today to keep it going." : "One interview a day builds it."}</p>
        </div>
      )}
    </div>
  );
}
