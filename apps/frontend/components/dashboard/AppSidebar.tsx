"use client";

/**
 * The menu of the app: pages, recent roles, help, settings and the account at the bottom. It has two widths:
 * 240px with names, and `narrow`, 52px with only the icons and a tooltip each. A phone shows the wide one in a sheet.
 */

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Ellipsis, Flag, LogIn, LogOut, Settings, UserRound, type LucideIcon } from "lucide-react";
import { LogoTile } from "@/components/brand/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Account } from "@/hooks/useAccount";
import type { Insights } from "@/lib/insights";
import { practiseHref, roleTitle } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, activeItem } from "./nav";

const HOW = "/dashboard/ai-interview/how-it-works";
const SETTINGS = "/dashboard/settings";
const PROFILE = "/dashboard/profile";

const FOCUS = "outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
const ROW = cn("flex h-8 w-full shrink-0 items-center gap-2.5 rounded-lg px-2 text-[13px] text-sidebar-foreground [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground", FOCUS);
const ROW_ON = "bg-accent font-medium text-foreground [&>svg]:text-foreground";
const ICON = cn("flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground [&>svg]:size-[18px]", FOCUS);

interface MenuProps {
  account: Account | null;
  insights: Insights | null;
  onSignOut: () => void;
  /** Opens the window for reporting a problem. */
  onReport: () => void;
  narrow?: boolean;
  /** Called when something in the menu is chosen, so the phone's sheet can close. */
  onNavigate?: () => void;
}

export function AppSidebar({ account, insights, onSignOut, onReport, narrow, onNavigate }: MenuProps) {
  const pathname = usePathname();
  // "How it works" lives under Interviews but has its own row here
  const active = pathname === HOW ? null : activeItem(pathname);
  const recent = insights?.readiness.slice(0, 4) ?? [];
  const item = (href: string, label: string, Icon: LucideIcon, on: boolean) => <Item key={href} href={href} label={label} icon={Icon} on={on} narrow={narrow} onClick={onNavigate} />;

  return (
    <div className="flex h-full w-full flex-col">
      <div className={cn("flex shrink-0 items-center", narrow ? "h-14 justify-center" : "h-12 px-4")}>
        <Link href="/dashboard" onClick={onNavigate} aria-label={narrow ? "DevPrep overview" : undefined} className="flex items-center gap-2.5 rounded-lg text-[14px] font-semibold tracking-[-0.02em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <LogoTile className={narrow ? undefined : "size-6 rounded-[7px]"} />
          {!narrow && "DevPrep"}
        </Link>
      </div>

      <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto px-2 pb-2", narrow ? "items-center gap-1" : "gap-5 pt-2")}>
        <nav aria-label="Main" className={cn("flex flex-col", narrow ? "gap-1" : "gap-5")}>
          {NAV_GROUPS.map((group) => {
            const links = group.items.map((i) => item(i.href, i.label, i.icon, active?.href === i.href));
            return narrow ? links : <Section key={group.label} title={group.label}>{links}</Section>;
          })}
        </nav>

        {!narrow && recent.length > 0 && (
          <Section title="Recent roles">
            {recent.map((r) => (
              <Link key={r.role} href={practiseHref(r)} onClick={onNavigate} className={ROW}>
                <span className="truncate">{roleTitle(r.role)}</span>
                <span className="ml-auto text-[12px] tabular text-muted-foreground">
                  <span className="sr-only">Readiness </span>
                  {r.score}
                </span>
              </Link>
            ))}
          </Section>
        )}

        <div className={cn("mt-auto flex flex-col", narrow ? "gap-1" : "gap-0.5")}>
          {item(HOW, "How it works", CircleHelp, pathname === HOW)}
          {account?.signedIn && (
            <Item
              label="Report a problem"
              icon={Flag}
              narrow={narrow}
              onClick={() => {
                onNavigate?.();
                onReport();
              }}
            />
          )}
          {item(SETTINGS, "Settings", Settings, active?.href === SETTINGS)}
          {account && !account.signedIn && item(`/auth/signin?next=${encodeURIComponent(pathname)}`, "Sign in", LogIn, false)}
        </div>
      </div>

      {account?.signedIn && <AccountMenu account={account} streak={insights?.stats.currentStreak ?? 0} on={active?.href === PROFILE} narrow={narrow} onNavigate={onNavigate} onSignOut={onSignOut} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="m-0 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle-foreground">{title}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

/** A row of the menu: a link, or a button when it has no `href`. */
function Item({ href, label, icon: Icon, on, narrow, onClick }: { href?: string; label: string; icon: LucideIcon; on?: boolean; narrow?: boolean; onClick?: () => void }) {
  const shared = {
    onClick,
    "aria-label": narrow ? label : undefined,
    "aria-current": on ? ("page" as const) : undefined,
    className: narrow ? cn(ICON, "cursor-pointer", on && "bg-accent text-foreground") : cn(ROW, "cursor-pointer", on && ROW_ON),
    children: (
      <>
        <Icon />
        {!narrow && <span className="truncate">{label}</span>}
      </>
    ),
  };
  const row = href ? <Link href={href} {...shared} /> : <button type="button" {...shared} />;
  if (!narrow) return row;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{row}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Who is signed in. Opens the profile and signing out. */
function AccountMenu({ account, streak, on, narrow, onNavigate, onSignOut }: { account: Account; streak: number; on: boolean; narrow?: boolean; onNavigate?: () => void; onSignOut: () => void }) {
  const picture = (
    <Avatar className="size-8 border border-border-strong">
      <AvatarFallback>{account.initials}</AvatarFallback>
    </Avatar>
  );
  return (
    <div className={cn("shrink-0 border-t p-2", narrow && "flex justify-center")}>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Account menu"
          className={cn("flex cursor-pointer items-center gap-2.5 text-left data-[state=open]:bg-accent", FOCUS, narrow ? "rounded-full" : "w-full rounded-lg p-2", on && (narrow ? "ring-2 ring-foreground/70" : "bg-accent"))}
        >
          {picture}
          {!narrow && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium leading-[18px] text-foreground">{account.name || "Your account"}</span>
                <span className="block text-[12px] leading-4 text-muted-foreground">{streak > 0 ? `${streak}-day streak` : "Early access"}</span>
              </span>
              <Ellipsis aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent side={narrow ? "right" : "top"} align={narrow ? "end" : "start"} className="w-[222px]">
          <DropdownMenuItem asChild>
            <Link href={PROFILE} onClick={onNavigate}>
              <UserRound /> Your profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onSignOut}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
