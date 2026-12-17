"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { brand, chart, ink } from "@/lib/design-tokens";
import { Meter } from "@/components/ui/base";

// ---------------------------------------------------------------------------
// Charts. One blue carries the meaning, grey carries the context, and the
// selected thing is the only saturated shape on screen — the same rule in
// every chart, so none of them needs a legend to be understood.
//
// Colours come from lib/design-tokens.ts, never from literals here, so a
// chart can't drift away from the UI around it.
// ---------------------------------------------------------------------------

/** The floating tooltip card from the references. */
function TipCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; tone?: string }[];
}) {
  return (
    <div className="min-w-[168px] rounded-xl border border-line bg-sheet px-3.5 py-2.5 shadow-pop">
      <p className="mb-2 text-caption font-semibold text-ink">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-caption text-ink-faint">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.tone ?? chart.primary }} />
            {r.label}
          </span>
          <span className="text-caption font-semibold text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

const AXIS = { axisLine: false, tickLine: false, tick: { fill: chart.axis, fontSize: 11.5 } } as const;

/**
 * The hero chart. One bar per month: its full height is the enquiries that
 * came in, and the solid blue foot of it is the ones that reached treatment.
 *
 * Stacked rather than side by side on purpose — treatments are a small
 * fraction of enquiries, so as a separate bar they were a stub nobody could
 * read. Stacked, the blue foot growing month on month *is* the story.
 * The selected month wears the diagonal hatch from the reference.
 */
export function MonthlyBars({
  data,
  highlightKey,
  height = 268,
}: {
  data: { month: string; leads: number; treatments: number; key: string }[];
  highlightKey?: string;
  height?: number;
}) {
  const active = highlightKey ?? data[data.length - 1]?.key;
  // The grey cap is "everything that did not convert", so the two segments
  // add up to the enquiries received and the axis stays honest.
  const rows = data.map((d) => ({ ...d, rest: Math.max(0, d.leads - d.treatments) }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
        <defs>
          {/* the hatch on the selected bar */}
          <pattern id="hatch-brand" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
            <rect width="8" height="8" fill={brand[500]} />
            <rect width="4" height="8" fill={brand[300]} />
          </pattern>
          <linearGradient id="bar-soft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={brand[200]} />
            <stop offset="100%" stopColor={brand[100]} />
          </linearGradient>
        </defs>

        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={chart.grid} />
        <XAxis dataKey="month" dy={10} {...AXIS} />
        <YAxis width={48} {...AXIS} />
        <Tooltip
          cursor={{ fill: chart.cursor, radius: 8 }}
          content={({ active: a, payload, label }) => {
            if (!a || !payload?.length) return null;
            const d = payload[0]?.payload as (typeof rows)[number];
            return (
              <TipCard
                title={`${label}`}
                rows={[
                  { label: "Enquiries", value: `${d.leads}`, tone: chart.inactive },
                  { label: "Started treatment", value: `${d.treatments}`, tone: brand[500] },
                  {
                    label: "Conversion",
                    value: d.leads ? `${((d.treatments / d.leads) * 100).toFixed(1)}%` : "—",
                    tone: brand[300],
                  },
                ]}
              />
            );
          }}
        />

        {/* foot of the bar: the ones that reached treatment */}
        <Bar dataKey="treatments" stackId="m" maxBarSize={38} radius={[0, 0, 6, 6]}>
          {rows.map((d) => (
            <Cell key={d.key} fill={d.key === active ? "url(#hatch-brand)" : brand[500]} />
          ))}
        </Bar>
        {/* cap: everything else that enquired */}
        <Bar dataKey="rest" stackId="m" maxBarSize={38} radius={[6, 6, 0, 0]}>
          {rows.map((d) => (
            <Cell key={d.key} fill={d.key === active ? "url(#bar-soft)" : chart.inactive} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * The soft area chart from the references — a filled gradient under a thin
 * blue line, for anything measured day by day.
 */
export function DailyLine({
  data,
  height = 220,
}: {
  data: { day: string; leads: number; calls: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="area-brand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={brand[500]} stopOpacity={0.22} />
            <stop offset="100%" stopColor={brand[500]} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={chart.grid} />
        <XAxis
          dataKey="day"
          dy={10}
          interval={Math.max(0, Math.floor(data.length / 7) - 1)}
          {...AXIS}
        />
        <YAxis width={44} {...AXIS} />
        <Tooltip
          cursor={{ stroke: brand[300], strokeWidth: 1, strokeDasharray: "4 4" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <TipCard
                title={`${label}`}
                rows={[
                  { label: "Enquiries", value: `${payload[0]?.value}` },
                  { label: "Calls made", value: `${payload[1]?.value}`, tone: "#C9CFDA" },
                ]}
              />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey="leads"
          stroke={brand[500]}
          strokeWidth={2.5}
          fill="url(#area-brand)"
          activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
        />
        <Area type="monotone" dataKey="calls" stroke="#C9CFDA" strokeWidth={2} fill="none" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/**
 * The segmented arc from the reference. Reads as "how far through" without
 * needing a scale: lit segments step deep blue → pale blue, the rest stay
 * grey. The number sits in the mouth of the arc.
 */
export function ArcGauge({
  value,
  caption,
  label,
  segments = 24,
}: {
  value: number;
  caption: string;
  label?: string;
  segments?: number;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const lit = Math.round((pct / 100) * segments);

  // Geometry. The viewBox is deliberately taller than the arc so the
  // number and its caption have room underneath and nothing ever clips.
  const CX = 130;
  const CY = 120;
  const R_OUT = 108;
  const R_IN = 78;

  const bars = Array.from({ length: segments }, (_, i) => {
    const a = Math.PI - (i / (segments - 1)) * Math.PI;
    const on = i < lit;
    // lit segments walk the ramp from deep to pale, left to right
    const t = lit > 1 ? i / Math.max(1, lit - 1) : 0;
    const colour = on ? mix(brand[600], brand[200], Math.min(1, t)) : chart.inactive;
    return (
      <line
        key={i}
        x1={CX + Math.cos(a) * R_IN}
        y1={CY - Math.sin(a) * R_IN}
        x2={CX + Math.cos(a) * R_OUT}
        y2={CY - Math.sin(a) * R_OUT}
        stroke={colour}
        strokeWidth={11}
        strokeLinecap="round"
        style={{ transition: "stroke 400ms ease" }}
      />
    );
  });

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 260 162" className="w-full max-w-[280px]">
        {bars}
        <text
          x={CX}
          y={CY - 6}
          textAnchor="middle"
          fill={ink.DEFAULT}
          style={{ fontSize: 34, fontWeight: 650, letterSpacing: "-0.03em" }}
        >
          {pct.toFixed(1)}%
        </text>
        <text x={CX} y={CY + 16} textAnchor="middle" fill={ink.faint} style={{ fontSize: 12 }}>
          {caption}
        </text>
      </svg>
      {label && <p className="mt-1 max-w-[280px] text-center text-caption leading-snug text-ink-faint">{label}</p>}
    </div>
  );
}

/** Blend two hex colours. Keeps the gauge ramp smooth at any segment count. */
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out.join(",")})`;
}

/**
 * The drop-off funnel. Each step is a bar of the whole, and the gap to the
 * step above is spelled out underneath — the number people actually act on.
 */
/** The same ruler the shared Meter draws, for the bars that keep their own fill. */
const TICK_RAIL = {
  backgroundImage: "repeating-linear-gradient(to right, var(--line-strong) 0 2px, transparent 2px 7px)",
} as const;

export function FunnelBars({
  rows,
}: {
  rows: { label: string; count: number; pctOfTop: number; dropped: number; dropPct: number }[];
}) {
  return (
    <div className="space-y-3.5">
      {rows.map((r, i) => (
        <div key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="text-label text-ink">{r.label}</span>
            <span className="text-label font-semibold text-ink">{r.count}</span>
          </div>
          {/* Each step keeps its own shade so the funnel reads top to bottom,
              but it is now measured against the same rule as every other bar. */}
          <div className="relative h-7 rounded-sm" style={TICK_RAIL}>
            <div
              className="absolute left-0 top-0 flex h-7 items-center justify-end rounded-[5px] transition-[width] duration-700"
              style={{
                width: `${r.pctOfTop}%`,
                background: `linear-gradient(90deg, ${brand[600]} 0%, ${mix(brand[500], brand[300], Math.min(1, i / Math.max(1, rows.length - 1)))} 100%)`,
              }}
            >
              {r.pctOfTop > 18 && (
                <span className="mr-1.5 rounded-[4px] bg-white/25 px-1.5 py-px text-[10px] font-semibold leading-[14px] text-white">
                  {r.pctOfTop.toFixed(0)}%
                </span>
              )}
            </div>
            <span
              className="absolute top-1/2 h-9 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-700"
              style={{ left: `${r.pctOfTop}%` }}
            />
          </div>
          {i > 0 && r.dropped > 0 && (
            <p className="mt-1.5 text-caption text-ink-faint">
              <span className="font-semibold text-bad-700">{r.dropped} dropped off</span> here (
              {r.dropPct.toFixed(0)}% of the previous step)
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * A ranked list with a bar each — sources, lost reasons, cities. The pattern
 * from the "Top Sales Country" card: label, value, bar.
 */
export function RankedBars({
  rows,
  valueLabel,
}: {
  rows: { label: string; value: number; sub?: string }[];
  valueLabel?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label} className="group">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-label text-ink">{r.label}</span>
            <span className="shrink-0 text-label font-semibold text-brand-600">
              {r.value}
              {valueLabel && <span className="ml-1 font-normal text-ink-faint">{valueLabel}</span>}
            </span>
          </div>
          <Meter value={(r.value / max) * 100} thickness="sm" />
          {r.sub && <p className="mt-1 text-caption text-ink-faint">{r.sub}</p>}
        </div>
      ))}
    </div>
  );
}

/**
 * The "Target" card from the reference: a labelled progress row with the
 * percentage sitting out to the right of the bar.
 */
export function TargetRow({
  label,
  pct,
  tone = "brand",
}: {
  label: string;
  pct: number;
  tone?: "brand" | "good" | "warn";
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-label text-ink-muted">{label}</span>
        <span className="text-label font-semibold text-ink">{pct.toFixed(0)}%</span>
      </div>
      <Meter value={pct} tone={tone} thickness="md" />
    </div>
  );
}
