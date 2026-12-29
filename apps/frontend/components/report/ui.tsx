"use client";

/** Shared pieces for the interview report and history pages. */

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoTile } from "@/components/brand/Logo";
import { band } from "@/lib/interview/report";
import { scoreColor } from "@/components/app/kit";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const ease = [0.16, 1, 0.3, 1] as const;

/** Reduced-motion preference, read after mount so server and client HTML match. */
export function useReducedMotionFlag() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduce;
}

/** Fade-up entrance; with reduced motion the element simply appears. */
export function reveal(reduce: boolean, delay = 0) {
  return reduce
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.6, delay, ease },
      };
}

const CHIP: Record<ReturnType<typeof band>, string> = {
  hi: "bg-success/12 text-success ring-success/20",
  mid: "bg-accent text-info ring-border-strong",
  lo: "bg-warning/12 text-warning ring-warning/20",
};

const CHIP_100: Record<string, string> = {
  "var(--success)": CHIP.hi,
  "var(--info)": CHIP.mid,
  "var(--warning)": CHIP.lo,
  "var(--destructive)": "bg-destructive/12 text-destructive ring-destructive/20",
};

/** Colour for a 0–10 score band, for bars and dots. */
export const bandColor = (score10: number) => ({ hi: "var(--success)", mid: "var(--chart-1)", lo: "var(--warning)" })[band(score10)];

/** Score pill. A score out of 100 has the same colours as in the rest of the app; an answer out of 10 uses its band. */
export function ScoreChip({ value, outOf = 10, suffix = true, className = "" }: { value: number; outOf?: 10 | 100; suffix?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 min-w-[46px] shrink-0 items-center justify-center rounded-lg px-2 text-[13px] font-medium tabular ring-1 ring-inset transition-colors duration-500",
        outOf === 100 ? CHIP_100[scoreColor(value)] : CHIP[band(value)],
        className,
      )}
    >
      {value}
      {suffix && outOf === 10 ? <span className="ml-px text-[11px] font-medium opacity-60">/10</span> : ""}
    </span>
  );
}

/**
 * Frame for the report pages. Inside the app the dashboard shell draws the canvas; the
 * public shared report is standalone, so it brings its own dark background and header.
 */
export function PageShell({ children, standalone = false, label = "Shared interview report" }: { children: ReactNode; standalone?: boolean; label?: string }) {
  const inner = <main className="mx-auto max-w-[1080px] px-4 pb-20 pt-6 sm:px-6 lg:px-8">{children}</main>;
  if (!standalone) return <div data-theme="dark">{inner}</div>;
  return (
    <div data-theme="dark" data-app className="min-h-dvh bg-background font-sans text-foreground">
      <header className="mx-auto flex h-16 max-w-[1080px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[14px] font-medium tracking-[-0.01em] text-foreground">
          <LogoTile /> DevPrep
        </Link>
        <span className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[12px] text-muted-foreground">{label}</span>
      </header>
      {inner}
    </div>
  );
}

/** Row above a single report: a way back to every report, and the report's actions. */
export function ReportHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <Link href="/dashboard/reports" className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-3.5" /> All reports
      </Link>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export const card = "rounded-xl border border-border bg-card";

export const primaryBtn = buttonVariants();
export const secondaryBtn = buttonVariants({ variant: "outline" });

/** Renders [placeholder] spans in a stronger answer as highlighted slots to fill in. */
export function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[") && p.endsWith("]") ? (
          <span key={i} className="rounded-[5px] bg-accent px-1 py-px text-info [box-decoration-break:clone]">
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** Centered message used for empty, error and not-found states. */
export function StateMessage({ title, body, children, icon }: { title: ReactNode; body: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className={cn(card, "flex flex-col items-center px-6 py-20 text-center")}>
      {icon ? <span className="mb-5 grid size-12 place-items-center rounded-xl border border-border bg-muted/40 text-secondary-foreground">{icon}</span> : null}
      <h1 className="m-0 text-[22px] font-medium leading-[1.15] tracking-[-0.04em]">{title}</h1>
      <p className="mx-auto mt-2.5 max-w-[440px] text-[13px] leading-[1.55] text-muted-foreground">{body}</p>
      {children ? <div className="mt-6 flex flex-wrap justify-center gap-2.5">{children}</div> : null}
    </div>
  );
}

/** Small uppercase-free label above a block of report content. */
export function Label({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}
