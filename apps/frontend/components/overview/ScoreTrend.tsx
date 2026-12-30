"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { Insights } from "@/lib/insights";
import { roleTitle } from "@/lib/interview/report";

const config = { score: { label: "Score", color: "var(--secondary-foreground)" } } satisfies ChartConfig;
const tick = { fill: "var(--muted-foreground)", fontSize: 11 };

/** Overall report scores over the last interviews, oldest to newest. Fills the card it's in. */
export function ScoreTrend({ trend }: { trend: Pick<Insights["trend"][number], "role" | "date" | "score">[] }) {
  const data = trend.map((t, i) => ({
    i,
    score: t.score,
    role: roleTitle(t.role),
    label: new Date(t.date).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
  }));
  return (
    <div className="relative h-full min-h-[224px]">
      <ChartContainer config={config} className="absolute inset-x-2 bottom-3 top-0 aspect-auto">
        <LineChart data={data} margin={{ top: 12, right: 18, bottom: 0, left: -18 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="i" tickLine={false} axisLine={false} tickMargin={10} padding={{ left: 12, right: 12 }} tick={tick} tickFormatter={(i: number) => data[i]?.label ?? ""} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={tick} />
          <ChartTooltip cursor={{ stroke: "var(--border-strong)" }} content={<ChartTooltipContent labelFormatter={(_, p) => (p[0] ? `${p[0].payload.role}, ${p[0].payload.label}` : "")} />} />
          <Line dataKey="score" type="linear" stroke="var(--color-score)" strokeWidth={1.5} dot={{ r: 3, fill: "var(--color-score)", strokeWidth: 0 }} activeDot={{ r: 4, fill: "var(--foreground)", strokeWidth: 0 }} />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
