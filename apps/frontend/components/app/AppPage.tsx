import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Content frame for the pages inside the app (DashboardShell draws the menu and the top bar), with an
 * optional header: a way back, the title, one line under it and actions on the right.
 */
export function AppPage({
  title,
  description,
  actions,
  icon: Icon,
  back,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  icon?: LucideIcon;
  back?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <main data-theme="dark" className={cn("mx-auto w-full max-w-6xl px-4 py-6 text-foreground md:px-8 md:py-8", className)}>
      {back ? (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-3.5" />
          {back.label}
        </Link>
      ) : null}
      {title ? (
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {Icon ? (
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-muted text-muted-foreground">
                <Icon className="size-4" />
              </span>
            ) : null}
            <div className="min-w-0">
              <h1 className="m-0 text-[22px] font-medium leading-[28px] tracking-[-0.04em]">{title}</h1>
              {description ? <p className="m-0 mt-1 max-w-[640px] text-[13px] leading-5 text-muted-foreground">{description}</p> : null}
            </div>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2 sm:max-w-[60%] sm:shrink-0">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </main>
  );
}

/** The bordered surface of every panel. */
export const panel = "rounded-xl border bg-card";

/** Heading row at the top of a panel, with optional text on the right. */
export function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center justify-between gap-3 border-b px-4 py-3">
      <h2 className="m-0 text-[13px] font-medium tracking-[-0.01em]">{children}</h2>
      {aside ? <div className="flex items-center gap-2 text-xs text-muted-foreground">{aside}</div> : null}
    </div>
  );
}

/** Centred message for a place with nothing in it yet. */
export function EmptyState({ title, body, children, className, icon: Icon }: { title: ReactNode; body?: ReactNode; children?: ReactNode; className?: string; icon?: LucideIcon }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-12 text-center", className)}>
      {Icon ? (
        <span className="mb-1 grid size-10 place-items-center rounded-lg border bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
      ) : null}
      <p className="m-0 text-[13px] font-medium">{title}</p>
      {body ? <p className="m-0 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p> : null}
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
