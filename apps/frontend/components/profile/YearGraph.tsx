"use client";

/** The last 12 months in days, one block per month, shaded by how many interviews were done that day. */

import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Flame } from "lucide-react";
import { DAY_SHADES, dayShade } from "@/components/app/kit";
import { dayLabel, graphMonths, type PublicProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function YearGraph({ profile: p, className }: { profile: Pick<PublicProfile, "today" | "days" | "streak">; className?: string }) {
  const months = useMemo(() => graphMonths(p.today, p.days), [p.today, p.days]);
  const days = months.flatMap((m) => m.days);
  const interviews = days.reduce((s, d) => s + d.count, 0);
  const practised = days.filter((d) => d.count > 0).length;

  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<{ text: string; x: number; y: number } | null>(null);

  // On a phone the year is wider than the screen: start at today
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const showLabel = (e: PointerEvent) => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-day]");
    if (!cell || !box.current) return setLabel(null);
    const c = cell.getBoundingClientRect();
    const b = box.current.getBoundingClientRect();
    const n = Number(cell.dataset.count);
    const x = Math.min(Math.max(c.left - b.left + c.width / 2, 84), b.width - 84);
    setLabel({ text: `${n ? count(n, "interview") : "No interviews"}, ${dayLabel(cell.dataset.day!, p.today)}`, x, y: c.top - b.top });
  };

  // One grid for the whole year, so every day has the same size; a thin column keeps the months apart
  const weeksOf = months.map((m) => Math.ceil((m.lead + m.days.length) / 7));
  const startOf = weeksOf.map((_, i) => 1 + weeksOf.slice(0, i).reduce((s, w) => s + w + 1, 0));
  const columns = weeksOf.map((w) => `repeat(${w}, minmax(0, 1fr))`).join(" 5px ");

  return (
    <section className={cn("min-w-0 rounded-xl border bg-card p-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <h2 className="m-0 text-[13px] font-normal text-secondary-foreground">
          <b className="text-[17px] font-medium tabular tracking-[-0.03em] text-foreground">{interviews}</b> {interviews === 1 ? "interview" : "interviews"} in the last 12 months
        </h2>
        <dl className="m-0 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-muted-foreground [&_dd]:m-0 [&_dd]:font-medium [&_dd]:tabular [&_dd]:text-foreground [&>div]:flex [&>div]:items-center [&>div]:gap-1.5">
          <div>
            <dt>Days practised</dt>
            <dd>{practised}</dd>
          </div>
          <div>
            <dt>Longest streak</dt>
            <dd>{p.streak.longest}</dd>
          </div>
          <div>
            <Flame aria-hidden className={cn("size-3.5", p.streak.current ? "text-warning" : "text-muted-foreground")} />
            <dt>Current streak</dt>
            <dd>{p.streak.current}</dd>
          </div>
        </dl>
      </div>

      <div ref={box} className="relative mt-4">
        <div ref={scroller} className="overflow-x-auto pb-1" onScroll={() => setLabel(null)}>
          <div
            role="img"
            aria-label={`${count(interviews, "interview")} on ${count(practised, "day")} in the last 12 months`}
            className="grid min-w-[620px] gap-[2px]"
            style={{ gridTemplateColumns: columns }}
            onPointerOver={showLabel}
            onPointerLeave={() => setLabel(null)}
          >
            {months.map((m, i) => (
              <Fragment key={m.days[0]!.date}>
                {m.days.map((d, n) => (
                  <span
                    key={d.date}
                    data-day={d.date}
                    data-count={d.count}
                    className={cn("aspect-square w-full rounded-[2.5px] hover:outline hover:outline-1 hover:outline-foreground/60", dayShade(d.count))}
                    style={{ gridColumn: startOf[i]! + Math.floor((m.lead + n) / 7), gridRow: 1 + ((m.lead + n) % 7) }}
                  />
                ))}
                <span aria-hidden className="mt-1.5 text-center text-[11px] text-muted-foreground" style={{ gridColumn: `${startOf[i]} / span ${weeksOf[i]}`, gridRow: 8 }}>
                  {m.label}
                </span>
              </Fragment>
            ))}
          </div>
        </div>
        {label ? (
          <div role="presentation" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-border-strong bg-popover px-2 py-1 text-[11px] text-foreground shadow-lg shadow-black/40" style={{ left: label.x, top: label.y - 5 }}>
            {label.text}
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex items-center justify-end gap-[3px] text-[11px] text-muted-foreground">
        <span className="mr-1">Less</span>
        {DAY_SHADES.map((c) => (
          <span key={c} className={cn("size-[11px] rounded-[2.5px]", c)} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </section>
  );
}
