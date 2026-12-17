"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// A single blue, with greys for context — the same rule everywhere, so a
// chart never needs a legend to be understood.
const BLUE = "#2E6BF6";
const BLUE_SOFT = "#C9DBFF";
const GREY = "#E6E9F0";

function Box({ title, rows }: { title: string; rows: { label: string; value: string; tone?: string }[] }) {
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-pop">
      <p className="mb-1.5 text-[12px] font-semibold text-ink">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-1.5 text-[12px] text-ink-faint">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.tone ?? BLUE }} />
            {r.label}
          </span>
          <span className="text-[12px] font-semibold text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Monthly enquiries with treatments started — the reference's hero chart. */
export function MonthlyBars({
  data,
  highlightKey,
}: {
  data: { month: string; leads: number; treatments: number; key: string }[];
  highlightKey?: string;
}) {
  const active = highlightKey ?? data[data.length - 1]?.key;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barGap={4}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="month" axisLine={false} tickLine={false} dy={8} />
        <YAxis axisLine={false} tickLine={false} width={44} />
        <Tooltip
          cursor={{ fill: "rgba(46,107,246,0.05)" }}
          content={({ active: a, payload, label }) =>
            a && payload?.length ? (
              <Box
                title={`${label}`}
                rows={[
                  { label: "Enquiries", value: `${payload[0]?.value}`, tone: BLUE_SOFT },
                  { label: "Started treatment", value: `${payload[1]?.value}`, tone: BLUE },
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="leads" radius={[6, 6, 6, 6]} maxBarSize={34}>
          {data.map((d) => (
            <Cell key={d.key} fill={d.key === active ? BLUE_SOFT : GREY} />
          ))}
        </Bar>
        <Bar dataKey="treatments" radius={[6, 6, 6, 6]} maxBarSize={34}>
          {data.map((d) => (
            <Cell key={d.key} fill={d.key === active ? BLUE : "#CBD2E0"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DailyLine({ data }: { data: { day: string; leads: number; calls: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="day" axisLine={false} tickLine={false} dy={8} interval={Math.max(0, Math.floor(data.length / 7) - 1)} />
        <YAxis axisLine={false} tickLine={false} width={40} />
        <Tooltip
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <Box
                title={`${label}`}
                rows={[
                  { label: "Enquiries", value: `${payload[0]?.value}` },
                  { label: "Calls made", value: `${payload[1]?.value}`, tone: "#CBD2E0" },
                ]}
              />
            ) : null
          }
        />
        <Line type="monotone" dataKey="leads" stroke={BLUE} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
        <Line type="monotone" dataKey="calls" stroke="#CBD2E0" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * The segmented arc gauge from the reference. Reads as "how far through"
 * without needing a scale.
 */
export function ArcGauge({
  value,
  caption,
  label,
  segments = 22,
}: {
  value: number;
  caption: string;
  label?: string;
  segments?: number;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const lit = Math.round((pct / 100) * segments);
  const R = 86;
  const CX = 110;
  const CY = 104;

  const bars = Array.from({ length: segments }, (_, i) => {
    const a = Math.PI - (i / (segments - 1)) * Math.PI;
    const x1 = CX + Math.cos(a) * (R - 22);
    const y1 = CY - Math.sin(a) * (R - 22);
    const x2 = CX + Math.cos(a) * R;
    const y2 = CY - Math.sin(a) * R;
    const on = i < lit;
    const fade = on ? 1 : 0.22;
    // lit bars run deep blue → light blue left to right
    const shade = on ? `hsl(${220 - (i / segments) * 8} ${92 - (i / segments) * 38}% ${48 + (i / segments) * 26}%)` : "#D7DCE6";
    return (
      <line
        key={i}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={shade}
        strokeOpacity={fade}
        strokeWidth={9}
        strokeLinecap="round"
        style={{ transition: "stroke 400ms ease" }}
      />
    );
  });

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 220 120" className="w-full max-w-[240px]">
        {bars}
        <text x={CX} y={CY - 16} textAnchor="middle" className="fill-ink" style={{ fontSize: 30, fontWeight: 650, letterSpacing: "-0.02em" }}>
          {pct.toFixed(1)}%
        </text>
        <text x={CX} y={CY + 4} textAnchor="middle" className="fill-ink-faint" style={{ fontSize: 11.5 }}>
          {caption}
        </text>
      </svg>
      {label && <p className="mt-1 max-w-[260px] text-center text-[12px] leading-snug text-ink-faint">{label}</p>}
    </div>
  );
}

/** Horizontal funnel bars — used for pipeline drop-off. */
export function FunnelBars({
  rows,
}: {
  rows: { label: string; count: number; pctOfTop: number; dropped: number; dropPct: number }[];
}) {
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-medium text-ink">{r.label}</span>
            <span className="flex items-baseline gap-2">
              <span className="text-[15px] font-semibold text-ink">{r.count}</span>
              <span className="text-[11.5px] text-ink-faint">{r.pctOfTop.toFixed(0)}%</span>
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${r.pctOfTop}%`,
                background: `linear-gradient(90deg, ${BLUE} 0%, hsl(${218 + i * 4} 80% ${56 + i * 5}%) 100%)`,
              }}
            />
          </div>
          {i > 0 && r.dropped > 0 && (
            <p className="mt-1 text-[11.5px] text-ink-faint">
              <span className="font-semibold text-bad-700">{r.dropped} dropped off</span> here ({r.dropPct.toFixed(0)}% of the previous step)
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

/** A simple ranked bar list — sources, lost reasons, cities. */
export function RankedBars({
  rows,
  valueLabel,
}: {
  rows: { label: string; value: number; sub?: string }[];
  valueLabel?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="truncate text-[13px] text-ink">{r.label}</span>
            <span className="shrink-0 text-[12.5px] font-semibold text-ink">
              {r.value}
              {valueLabel && <span className="ml-1 font-normal text-ink-faint">{valueLabel}</span>}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500 transition-all duration-500 group-hover:bg-brand-600" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          {r.sub && <p className="mt-1 text-[11.5px] text-ink-faint">{r.sub}</p>}
        </div>
      ))}
    </div>
  );
}
