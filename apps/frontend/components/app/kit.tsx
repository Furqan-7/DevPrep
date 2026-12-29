"use client";

/** Small building blocks shared by the cards of the app. */

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export const ease = [0.22, 1, 0.36, 1] as const;

export function InfoTip({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label="More info" className="grid size-4 cursor-help place-items-center rounded-full text-subtle-foreground transition-colors hover:text-secondary-foreground">
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[240px] leading-[1.45]">{children}</TooltipContent>
    </Tooltip>
  );
}

/** Bordered card with an optional header row. */
export function Card({
  title,
  hint,
  aside,
  children,
  className,
  bodyClassName,
  delay = 0,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  delay?: number;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease }} className={cn("flex min-w-0 flex-col rounded-xl border bg-card", className)}>
      {title ? (
        <header className="flex min-h-[46px] items-center justify-between gap-3 px-4 pt-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="m-0 truncate text-[13px] font-medium tracking-[-0.01em] text-foreground">{title}</h2>
            {hint ? <InfoTip>{hint}</InfoTip> : null}
          </div>
          {aside ? <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{aside}</div> : null}
        </header>
      ) : null}
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </motion.section>
  );
}

/** Small label for card headers ("Last 10 reports"). */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-md border bg-muted/60 px-2 text-[11px] font-medium text-secondary-foreground", className)}>{children}</span>;
}

/** Progress ring with a value in the middle. */
export function Ring({ value, size = 36, stroke = 3, color = "var(--foreground)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, value)) / 100) }}
          transition={{ duration: 0.9, ease }}
        />
      </svg>
      <span className={cn("absolute inset-0 grid place-items-center font-semibold tabular text-foreground", size >= 60 ? "text-lg" : size >= 40 ? "text-[13px]" : "text-[11px]")}>{children}</span>
    </span>
  );
}

/** Shades for a day on a practice graph, from none to four interviews or more. */
export const DAY_SHADES = ["bg-muted", "bg-brand/30", "bg-brand/55", "bg-brand/80", "bg-brand"];
export const dayShade = (interviews: number) => DAY_SHADES[Math.min(interviews, DAY_SHADES.length - 1)];

/** Colour for a score out of 100. The limits are DevPrep's own; only the colours are new. */
export const scoreColor = (score: number) => (score >= 80 ? "var(--success)" : score >= 60 ? "var(--info)" : score >= 40 ? "var(--warning)" : "var(--destructive)");
