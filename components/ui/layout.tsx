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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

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
    <div className={clsx("flex items-center gap-1 overflow-x-auto scroll-thin", className)}>
      {tabs.map((t) => {
        const on = value === t.value;
        const Icon = t.icon;
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={clsx(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors focus-ring",
              on ? "bg-ink text-white" : "text-ink-muted hover:bg-slate-100 hover:text-ink"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={2} />}
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span className={clsx("rounded-full px-1.5 text-[10.5px] font-semibold", on ? "bg-white/20" : "bg-slate-100 text-ink-faint")}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** A labelled fact. Used on every detail screen so information always
 *  reads the same way. */
export function Fact({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={clsx("min-w-0", className)}>
      <dt className="text-[11.5px] font-medium uppercase tracking-wide text-ink-faint">{label}</dt>
      <dd className="mt-0.5 truncate text-[13.5px] font-medium text-ink">{value || "—"}</dd>
    </div>
  );
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-faint">{children}</h4>
      {right}
    </div>
  );
}
