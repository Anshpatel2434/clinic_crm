"use client";

import clsx from "clsx";
import React from "react";
import { Check, ChevronDown } from "lucide-react";

export function Field({
  label,
  hint,
  children,
  required,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={clsx("space-y-1.5", className)}>
      <label className="block text-[12.5px] font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-bad-500">*</span>}
      </label>
      {hint && <p className="text-[12px] leading-snug text-ink-faint">{hint}</p>}
      {children}
    </div>
  );
}

const CONTROL =
  "w-full rounded-xl border border-line bg-white px-3.5 text-[13.5px] text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(CONTROL, "h-10", props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={clsx(CONTROL, "py-2.5 leading-relaxed", props.className)} />;
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={clsx("relative", className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={clsx(CONTROL, "h-10 cursor-pointer appearance-none pr-9")}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
    </div>
  );
}

/** Big tappable answer choices — used for the counselling questionnaire and
 *  call outcomes, where picking from a dropdown would slow a caller down. */
export function ChoiceGroup<T extends string>({
  value,
  onChange,
  options,
  columns = 2,
}: {
  value: T | "";
  onChange: (v: T) => void;
  options: { value: T; label: string; sub?: string }[];
  columns?: 1 | 2 | 3;
}) {
  return (
    <div className={clsx("grid gap-2", columns === 1 ? "grid-cols-1" : columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={clsx(
              "group flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all focus-ring",
              on ? "border-brand-400 bg-brand-50/70 ring-2 ring-brand-500/15" : "border-line bg-white hover:border-slate-300 hover:bg-slate-50"
            )}
          >
            <span
              className={clsx(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                on ? "border-brand-500 bg-brand-500" : "border-slate-300 bg-white group-hover:border-slate-400"
              )}
            >
              {on && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
            </span>
            <span className="min-w-0">
              <span className={clsx("block text-[13px] font-medium leading-tight", on ? "text-brand-900" : "text-ink")}>{o.label}</span>
              {o.sub && <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-faint">{o.sub}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 focus-ring"
    >
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-faint">{hint}</span>}
      </span>
      <span
        className={clsx(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-brand-500" : "bg-slate-300"
        )}
      >
        <span
          className={clsx(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all",
            checked ? "left-[18px]" : "left-0.5"
          )}
        />
      </span>
    </button>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={clsx("relative", className)}>
      <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-[13.5px] text-ink placeholder:text-ink-faint/90 transition-colors focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
      />
    </div>
  );
}

/** Filter chips — the row of round buttons in the reference design. */
export function FilterChips<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors focus-ring",
              on ? "border-transparent bg-ink text-white" : "border-line bg-white text-ink-muted hover:bg-slate-50 hover:text-ink"
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={clsx("rounded-full px-1.5 text-[10.5px] font-semibold", on ? "bg-white/20 text-white" : "bg-slate-100 text-ink-faint")}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
