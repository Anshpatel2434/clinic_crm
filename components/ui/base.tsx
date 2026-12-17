"use client";

import clsx from "clsx";
import Link from "next/link";
import React from "react";
import { LucideIcon } from "lucide-react";

// --- Card ------------------------------------------------------------------

export function Card({
  className,
  children,
  as: As = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: React.ElementType;
}) {
  return <As className={clsx("card", className)}>{children}</As>;
}

export function CardHead({
  title,
  hint,
  right,
  className,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("flex items-start justify-between gap-4 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
        {hint && <p className="mt-0.5 text-[12.5px] leading-snug text-ink-faint">{hint}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

// --- Button ----------------------------------------------------------------

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  full?: boolean;
  children?: React.ReactNode;
  className?: string;
  href?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const VARIANT: Record<string, string> = {
  primary: "bg-brand-500 text-white shadow-brand hover:bg-brand-600 active:bg-brand-700 border-transparent",
  secondary: "bg-white text-ink border-line hover:bg-slate-50 active:bg-slate-100",
  ghost: "bg-transparent text-ink-muted border-transparent hover:bg-slate-100 hover:text-ink",
  danger: "bg-white text-bad-700 border-bad-500/25 hover:bg-bad-50",
  success: "bg-good-500 text-white border-transparent hover:bg-good-700",
};

const SIZE: Record<string, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-[13.5px] gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  full,
  children,
  className,
  href,
  ...rest
}: ButtonProps) {
  const cls = clsx(
    "inline-flex items-center justify-center rounded-full border font-medium transition-colors focus-ring disabled:cursor-not-allowed disabled:opacity-45",
    VARIANT[variant],
    SIZE[size],
    full && "w-full",
    className
  );
  const inner = (
    <>
      {Icon && <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} strokeWidth={2} />}
      {children}
      {IconRight && <IconRight className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} strokeWidth={2} />}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onClick,
  className,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  className?: string;
  tone?: "default" | "brand";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={clsx(
        "inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-ring",
        tone === "brand"
          ? "border-transparent bg-brand-500 text-white hover:bg-brand-600"
          : "border-line bg-white text-ink-muted hover:bg-slate-50 hover:text-ink",
        className
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={2} />
    </button>
  );
}

// --- Pill / Badge ----------------------------------------------------------

export function Pill({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "good" | "warn" | "bad" | "dark";
  className?: string;
  dot?: boolean;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-100 text-ink-muted",
    brand: "bg-brand-50 text-brand-700",
    good: "bg-good-50 text-good-700",
    warn: "bg-warn-50 text-warn-700",
    bad: "bg-bad-50 text-bad-700",
    dark: "bg-ink text-white",
  };
  const dots: Record<string, string> = {
    neutral: "bg-slate-400",
    brand: "bg-brand-500",
    good: "bg-good-500",
    warn: "bg-warn-500",
    bad: "bg-bad-500",
    dark: "bg-white",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none",
        tones[tone],
        className
      )}
    >
      {dot && <span className={clsx("h-1.5 w-1.5 rounded-full", dots[tone])} />}
      {children}
    </span>
  );
}

// --- Avatar ----------------------------------------------------------------

export function Avatar({
  name,
  initials,
  tone = "bg-slate-400",
  size = "md",
  className,
}: {
  name?: string;
  initials: string;
  tone?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-9 w-9 text-xs",
    lg: "h-12 w-12 text-sm",
  };
  return (
    <span
      title={name}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide text-white",
        sizes[size],
        tone,
        className
      )}
    >
      {initials}
    </span>
  );
}

// --- Empty state -----------------------------------------------------------

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-ink-faint">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
      </span>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-faint">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// --- Misc ------------------------------------------------------------------

export function Meter({ value, tone = "brand", className }: { value: number; tone?: "brand" | "good" | "warn" | "bad"; className?: string }) {
  const tones = { brand: "bg-brand-500", good: "bg-good-500", warn: "bg-warn-500", bad: "bg-bad-500" };
  return (
    <div className={clsx("h-1.5 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div className={clsx("h-full rounded-full transition-all duration-500", tones[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-[12.5px] leading-relaxed text-ink-faint">{children}</p>;
}

export function Delta({ value, suffix = "" }: { value: number; suffix?: string }) {
  if (!isFinite(value) || value === 0) {
    return <span className="text-[11.5px] font-medium text-ink-faint">No change</span>;
  }
  const up = value > 0;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
        up ? "bg-good-50 text-good-700" : "bg-bad-50 text-bad-700"
      )}
    >
      {up ? "↑" : "↓"} {Math.abs(value).toFixed(0)}
      {suffix || "%"}
    </span>
  );
}
