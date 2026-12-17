"use client";

import clsx from "clsx";
import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { Delta } from "./base";

/**
 * The KPI card from the references.
 *
 *   label ................... icon chip
 *   28px number   ↑4.9%
 *   Last month: 2345
 *
 * One tile holds one idea: what it is, the number, how it moved, and what it
 * is being compared against. The first tile of a row can be `featured`, which
 * fills it with the brand gradient — the reference uses that to say "this is
 * the number the screen is about".
 */
export function StatTile({
  label,
  value,
  icon: Icon,
  compare,
  compareLabel,
  delta,
  deltaSuffix,
  deltaInvert,
  featured,
  href,
  note,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  compare?: string;
  compareLabel?: string;
  delta?: number;
  deltaSuffix?: string;
  deltaInvert?: boolean;
  featured?: boolean;
  href?: string;
  note?: string;
}) {
  const body = (
    <div
      className={clsx(
        // Deliberately NOT justify-between: the row stretches to the tallest
        // card, and spreading the content to fill it opens a dead gap in the
        // middle of every tile. Fixed rhythm from the top, slack at the foot.
        // Two of these sit side by side on a phone, so padding and the
        // number step down below `sm` rather than overflowing the tile.
        "relative flex h-full flex-col overflow-hidden rounded-2xl border p-4 transition-colors duration-150 sm:px-5 sm:py-[18px]",
        featured
          ? "border-transparent bg-brand-500 text-white"
          : "border-line bg-sheet shadow-card hover:border-line-strong",
        href && "cursor-pointer"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        {/* wraps rather than truncates: half a label is worse than two lines */}
        <p className={clsx("text-label leading-snug", featured ? "text-white/80" : "text-ink-muted")}>
          {label}
        </p>
        <span
          className={clsx(
            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8",
            featured ? "bg-white/15 text-white" : "bg-brand-50 text-brand-500"
          )}
        >
          <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
        </span>
      </div>

      {/* number and its change share a baseline — the chip is not centred
          against the number, it sits on the line the number sits on */}
      <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-3.5">
        <span
          className={clsx(
            "text-[26px] font-semibold leading-none tracking-[-0.03em] sm:text-[30px]",
            featured ? "text-white" : "text-ink"
          )}
        >
          {value}
        </span>
        {delta !== undefined && (
          <Delta value={delta} suffix={deltaSuffix} invert={deltaInvert} onDark={featured} />
        )}
      </div>

      {(compare || note) && (
        <p
          className={clsx(
            "mt-2 truncate text-caption",
            featured ? "text-white/70" : "text-ink-faint"
          )}
        >
          {compareLabel && <span>{compareLabel} </span>}
          {compare && (
            <span className={featured ? "font-semibold text-white" : "font-semibold text-ink-muted"}>
              {compare}
            </span>
          )}
          {note && <span>{note}</span>}
        </p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus-ring block h-full rounded-2xl">
        {body}
      </Link>
    );
  }
  return body;
}

/**
 * The other KPI shape in the references: several numbers sharing one card,
 * split by hairlines. Used where four numbers belong together more than they
 * belong apart.
 */
export function StatGroup({
  items,
  className,
}: {
  items: {
    label: string;
    value: string | number;
    icon: LucideIcon;
    delta?: number;
    note?: string;
  }[];
  className?: string;
}) {
  return (
    <div className={clsx("card grid grid-cols-2", className)}>
      {items.map((it, i) => {
        const Icon = it.icon;
        return (
          <div
            key={it.label}
            className={clsx(
              "p-5",
              // hairlines between cells, never around the outside
              i % 2 === 0 && "sm:border-r sm:border-line",
              i < items.length - 2 && "border-b border-line"
            )}
          >
            <span className="icon-chip-round mb-3 h-9 w-9">
              <Icon className="h-4 w-4" strokeWidth={2} />
            </span>
            <p className="text-label text-ink-muted">{it.label}</p>
            <p className="mt-1.5 text-metric text-ink">{it.value}</p>
            <div className="mt-2 flex items-center gap-1.5">
              {it.delta !== undefined && <Delta value={it.delta} />}
              {it.note && <span className="text-caption text-ink-faint">{it.note}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
