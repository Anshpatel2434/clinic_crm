"use client";

import clsx from "clsx";
import React from "react";
import { LucideIcon } from "lucide-react";

/** Every screen opens the same way: what this screen is, in one line,
 *  then the controls. Nobody should have to guess where they are. */
export function PageHeader({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-display text-ink">{title}</h1>
          <p className="mt-1.5 text-body text-ink-muted">{subtitle}</p>
        </div>
        {/* Full width below `sm` so a control can stretch to fill the row
            instead of sitting at a fixed width with dead space beside it. */}
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>
        )}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

/** Filter tabs. The selected one goes solid dark, as in the reference nav. */
export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string; icon?: LucideIcon; count?: number }[];
  className?: string;
}) {
  return (
    <div className={clsx("scroll-thin flex items-center gap-1.5 overflow-x-auto pb-0.5", className)}>
      {tabs.map((t) => {
        const on = value === t.value;
        const Icon = t.icon;
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={clsx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-label transition-colors duration-150 focus-ring",
              on
                ? "bg-ink text-white"
                : "border border-line bg-sheet text-ink-muted hover:border-line-strong hover:text-ink"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={2} />}
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span
                className={clsx(
                  "rounded-full px-1.5 text-[10.5px] font-semibold",
                  on ? "bg-white/20 text-white" : "bg-sunken text-ink-faint"
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** A labelled fact. Used on every detail screen so information always
 *  reads the same way. */
export function Fact({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("min-w-0", className)}>
      <dt className="overline">{label}</dt>
      <dd className="mt-1 truncate text-label text-ink">{value || "—"}</dd>
    </div>
  );
}

export function SectionLabel({
  children,
  right,
}: {
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h4 className="overline">{children}</h4>
      {right}
    </div>
  );
}

/** The card-grid row every screen lays its content out on. */
export function Grid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={clsx("grid gap-4", className)}>{children}</div>;
}
