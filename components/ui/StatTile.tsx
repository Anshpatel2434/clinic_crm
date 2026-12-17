"use client";

import clsx from "clsx";
import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { Delta } from "./base";

/**
 * The stat tile from the reference design. One tile per idea:
 * a plain-English label, the number, how it compares, and a tappable
 * explanation of what it means.
 */
export function StatTile({
  label,
  value,
  icon: Icon,
  compare,
  compareLabel,
  delta,
  deltaSuffix,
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
  featured?: boolean;
  href?: string;
  note?: string;
}) {
  const body = (
    <div
      className={clsx(
        "group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all",
        featured
          ? "border-transparent bg-gradient-to-br from-brand-500 via-brand-500 to-brand-600 text-white shadow-brand"
          : "border-line/70 bg-white shadow-card hover:border-slate-300",
        href && "cursor-pointer"
      )}
    >
      {featured && (
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl" />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <p className={clsx("text-[13px] font-medium leading-snug", featured ? "text-white/85" : "text-ink-muted")}>{label}</p>
        <span
          className={clsx(
            "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            featured ? "bg-white text-brand-600" : "bg-brand-50 text-brand-600"
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
      </div>

      <div className="relative mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={clsx("text-[32px] font-semibold leading-none tracking-[-0.03em]", featured ? "text-white" : "text-ink")}>
            {value}
          </span>
          {delta !== undefined && !featured && <Delta value={delta} suffix={deltaSuffix} />}
          {delta !== undefined && featured && (
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold text-white">
              {delta > 0 ? "↑" : "↓"} {Math.abs(delta).toFixed(0)}
              {deltaSuffix || "%"}
            </span>
          )}
        </div>
        {(compare || note) && (
          <p className={clsx("mt-2 text-[12px] leading-snug", featured ? "text-white/75" : "text-ink-faint")}>
            {compareLabel && <span>{compareLabel} </span>}
            {compare && <span className={featured ? "font-semibold text-white/95" : "font-semibold text-ink-muted"}>{compare}</span>}
            {note && <span>{note}</span>}
          </p>
        )}
      </div>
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
