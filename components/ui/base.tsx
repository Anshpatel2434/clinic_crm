"use client";

import clsx from "clsx";
import Link from "next/link";
import React from "react";
import { ArrowDownRight, ArrowUpRight, LucideIcon } from "lucide-react";

// ---------------------------------------------------------------------------
// The UI kit. Every screen is built from these, so the look is decided here
// once rather than negotiated on each page.
//
// The rules, from lib/design-tokens.ts:
//   · one blue, everything else cool grey
//   · icons live in soft chips
//   · numbers big and tight, labels small and grey
//   · separate with space, not lines
// ---------------------------------------------------------------------------

// --- Card ------------------------------------------------------------------

export function Card({
  className,
  children,
  as: As = "div",
  interactive,
}: {
  className?: string;
  children: React.ReactNode;
  as?: React.ElementType;
  interactive?: boolean;
}) {
  return <As className={clsx(interactive ? "card-interactive" : "card", className)}>{children}</As>;
}

export function CardHead({
  title,
  hint,
  right,
  icon: Icon,
  className,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  right?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={clsx("flex items-start justify-between gap-4 px-5 pt-5", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="icon-chip mt-0.5 h-8 w-8">
            <Icon className="h-4 w-4" strokeWidth={2} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-h3 text-ink">{title}</h3>
          {hint && <p className="mt-1 text-caption leading-snug text-ink-faint">{hint}</p>}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

// --- Icon chip -------------------------------------------------------------

/** The soft blue square every icon in this app sits in. */
export function IconChip({
  icon: Icon,
  size = "md",
  tone = "brand",
  round,
  className,
}: {
  icon: LucideIcon;
  size?: "sm" | "md" | "lg";
  tone?: "brand" | "good" | "warn" | "bad" | "neutral" | "invert" | "dark";
  round?: boolean;
  className?: string;
}) {
  const sizes = {
    sm: "h-7 w-7",
    md: "h-9 w-9",
    lg: "h-11 w-11",
  };
  const glyph = { sm: "h-3.5 w-3.5", md: "h-4 w-4", lg: "h-5 w-5" };
  const tones = {
    brand: "bg-brand-50 text-brand-500",
    good: "bg-good-50 text-good-700",
    warn: "bg-warn-50 text-warn-700",
    bad: "bg-bad-50 text-bad-700",
    neutral: "bg-sunken text-ink-muted",
    invert: "bg-sheet text-brand-600",
    dark: "bg-ink text-white",
  };
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center",
        round ? "rounded-full" : "rounded-md",
        sizes[size],
        tones[tone],
        className
      )}
    >
      <Icon className={glyph[size]} strokeWidth={2} />
    </span>
  );
}

// --- Button ----------------------------------------------------------------

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success" | "dark";
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  full?: boolean;
  children?: React.ReactNode;
  className?: string;
  href?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const VARIANT: Record<string, string> = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 border-transparent",
  secondary: "bg-sheet text-ink border-line-strong hover:bg-hover active:bg-track",
  ghost: "bg-transparent text-ink-muted border-transparent hover:bg-hover hover:text-ink",
  danger: "bg-sheet text-bad-700 border-bad-500/25 hover:bg-bad-50",
  success: "bg-good-500 text-white border-transparent hover:bg-good-700",
  dark: "bg-ink text-white border-transparent hover:bg-ink/90",
};

const SIZE: Record<string, string> = {
  sm: "h-8 px-3 text-caption gap-1.5",
  md: "h-10 px-4 text-label gap-2",
  lg: "h-11 px-5 text-label gap-2",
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
    "inline-flex items-center justify-center rounded-full border font-medium transition-colors duration-150 focus-ring disabled:cursor-not-allowed disabled:opacity-45",
    VARIANT[variant],
    SIZE[size],
    full && "w-full",
    className
  );
  const glyph = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const inner = (
    <>
      {Icon && <Icon className={glyph} strokeWidth={2} />}
      {children}
      {IconRight && <IconRight className={glyph} strokeWidth={2} />}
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
  dot,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  className?: string;
  tone?: "default" | "brand" | "plain";
  /** A small blue dot in the corner — something is waiting. */
  dot?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={clsx(
        "relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-ring",
        tone === "brand"
          ? "border-transparent bg-brand-500 text-white hover:bg-brand-600"
          : tone === "plain"
            ? "border-transparent text-ink-muted hover:bg-hover hover:text-ink"
            : "border-line-strong bg-sheet text-ink-muted hover:bg-hover hover:text-ink",
        className
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={2} />
      {dot && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-bad-500 ring-2 ring-sheet" />
      )}
    </button>
  );
}

// --- Segmented control -----------------------------------------------------

/** "This month / All time". The active segment goes solid dark. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div className={clsx("pill-group", className)}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={clsx(
              "rounded-full font-medium transition-colors duration-150 focus-ring",
              size === "sm" ? "px-3 py-1 text-caption" : "px-3.5 py-1.5 text-label",
              on ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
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
  tone?: "neutral" | "brand" | "good" | "warn" | "bad" | "dark" | "outline";
  className?: string;
  dot?: boolean;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-sunken text-ink-muted",
    brand: "bg-brand-50 text-brand-700",
    good: "bg-good-50 text-good-700",
    warn: "bg-warn-50 text-warn-700",
    bad: "bg-bad-50 text-bad-700",
    dark: "bg-ink text-white",
    outline: "border border-line-strong bg-sheet text-ink-muted",
  };
  const dots: Record<string, string> = {
    neutral: "bg-ink-faint",
    brand: "bg-brand-500",
    good: "bg-good-500",
    warn: "bg-warn-500",
    bad: "bg-bad-500",
    dark: "bg-white",
    outline: "bg-ink-faint",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-micro font-medium leading-none",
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
  tone = "bg-ink-faint",
  size = "md",
  className,
  ring,
}: {
  name?: string;
  initials: string;
  tone?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  ring?: boolean;
}) {
  const sizes = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-micro",
    md: "h-9 w-9 text-caption",
    lg: "h-11 w-11 text-label",
  };
  return (
    <span
      title={name}
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide text-white",
        sizes[size],
        tone,
        ring && "ring-2 ring-sheet",
        className
      )}
    >
      {initials}
    </span>
  );
}

// --- Checkbox --------------------------------------------------------------

export function Checkbox({
  checked,
  onChange,
  label,
  indeterminate,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  indeterminate?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        "inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors focus-ring",
        checked || indeterminate
          ? "border-brand-500 bg-brand-500 text-white"
          : "border-line-strong bg-sheet hover:border-brand-300",
        className
      )}
    >
      {indeterminate ? (
        <span className="h-0.5 w-2 rounded-full bg-white" />
      ) : checked ? (
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
          <path d="M2.5 6.2 4.8 8.5 9.5 3.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </button>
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
      <span className="icon-chip-round mb-3 h-12 w-12 bg-sunken text-ink-faint">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
      </span>
      <p className="text-label font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-caption leading-relaxed text-ink-faint">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// --- Misc ------------------------------------------------------------------

/**
 * The ruler rail behind every meter in the app.
 *
 * Drawn as a repeating gradient rather than a row of elements: the tick pitch
 * then stays the same whether the bar is 60px wide in a table cell or 600px
 * across a card, and a list of ten meters costs ten nodes instead of a
 * thousand. Ticks sitting under the fill are simply covered by it.
 */
function tickRail(pitch: number, width = 2) {
  return {
    backgroundImage: `repeating-linear-gradient(to right, var(--line) 0 ${width}px, transparent ${width}px ${pitch}px)`,
  };
}

const METER_SIZE = {
  sm: { rail: "h-3.5", fill: "h-3.5", pitch: 5, handle: "h-5" },
  md: { rail: "h-5", fill: "h-5", pitch: 7, handle: "h-7" },
  lg: { rail: "h-7", fill: "h-7", pitch: 8, handle: "h-9" },
} as const;

/**
 * A progress bar drawn as a measured rule: the part that has happened is a
 * solid blue block, the part that has not is a ruler running on to the end.
 * It reads as a measurement rather than a decoration, and unlike a plain
 * track it still says *how far along* the fill sits when the fill is tiny.
 */
export function Meter({
  value,
  tone = "brand",
  className,
  thickness = "md",
  handle = false,
  pill = false,
  end,
}: {
  value: number;
  tone?: "brand" | "good" | "warn" | "bad";
  className?: string;
  thickness?: "sm" | "md" | "lg";
  /** The marker standing at the current value. Worth it on a hero bar only. */
  handle?: boolean;
  /** The percentage shown inside the fill. Needs roughly 120px to fit. */
  pill?: boolean;
  /** A label at the far end of the rule, e.g. the target. */
  end?: string;
}) {
  const fills = {
    brand: "bg-gradient-to-r from-brand-400 to-brand-600",
    good: "bg-gradient-to-r from-good-500 to-good-700",
    warn: "bg-warn-500",
    bad: "bg-bad-500",
  };
  const handles = { brand: "bg-brand-600", good: "bg-good-700", warn: "bg-warn-500", bad: "bg-bad-500" };
  const pct = Math.min(100, Math.max(0, value));
  const z = METER_SIZE[thickness];

  return (
    <div className={clsx("flex w-full items-center gap-2", className)}>
      <div className={clsx("relative min-w-0 flex-1", z.rail)}>
        {/* The rule itself, running the whole width so the pitch never moves. */}
        <div className={clsx("absolute inset-0 rounded-sm", z.rail)} style={tickRail(z.pitch)} />
        <div
          className={clsx(
            "absolute left-0 top-0 flex items-center justify-end rounded-[5px] transition-[width] duration-700",
            z.fill,
            fills[tone],
          )}
          style={{ width: `${pct}%` }}
        >
          {pill && pct > 22 && (
            <span className="mr-1.5 rounded-[4px] bg-white/25 px-1.5 py-px text-[10px] font-semibold leading-[14px] text-white">
              {Math.round(pct)}%
            </span>
          )}
        </div>
        {handle && (
          <span
            className={clsx(
              "absolute top-1/2 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full",
              z.handle,
              handles[tone],
            )}
            style={{ left: `${pct}%` }}
          />
        )}
      </div>
      {end && <span className="shrink-0 text-caption font-medium text-ink-faint">{end}</span>}
    </div>
  );
}

/**
 * A labelled bar, and the only way one should ever be drawn.
 *
 * Every list of bars in the product was spacing itself: its own gap above
 * the rule, its own gap to the next row, its own place for the number. Set
 * one at a time they came out tight and slightly different on every screen,
 * and a rule with text crowding it from both sides is unreadable at a
 * glance, which is the single thing a bar is for. The rhythm lives here
 * now: label and figure on one line, air, the rule, air, the note.
 */
export function MeterRow({
  label,
  value,
  figure,
  note,
  tone = "brand",
  thickness = "sm",
  className,
}: {
  label: React.ReactNode;
  /** 0-100, what the rule fills to. */
  value: number;
  /** The number itself, read at the end of the label line. */
  figure?: React.ReactNode;
  /** The quiet line under the rule — counts, denominators, caveats. */
  note?: React.ReactNode;
  tone?: "brand" | "good" | "warn" | "bad";
  thickness?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <div className={clsx("py-1", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-label text-ink">{label}</span>
        {figure !== undefined && (
          <span className="shrink-0 text-label font-semibold tabular-nums text-ink">{figure}</span>
        )}
      </div>
      <Meter value={value} tone={tone} thickness={thickness} className="mt-2.5" />
      {note !== undefined && <p className="mt-2 text-caption text-ink-faint">{note}</p>}
    </div>
  );
}

export function Hint({ children }: { children: React.ReactNode }) {
  return <p className="text-caption leading-relaxed text-ink-faint">{children}</p>;
}

/**
 * The change chip beside a number.
 *
 * The arrow is a drawn icon, not a "↑" character: the glyph renders at a
 * different size and baseline in every font, which is what makes a row of
 * these look slightly off without anyone being able to say why.
 */
export function Delta({
  value,
  suffix = "",
  invert,
  onDark,
}: {
  value: number;
  suffix?: string;
  /** For numbers where down is good, like no-shows. */
  invert?: boolean;
  onDark?: boolean;
}) {
  if (!isFinite(value) || value === 0) {
    return <span className="text-micro font-medium text-ink-faint">No change</span>;
  }
  const up = value > 0;
  const good = invert ? !up : up;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={clsx(
        "inline-flex translate-y-[-1px] items-center gap-0.5 rounded-full py-[3px] pl-1.5 pr-2 text-[11px] font-semibold leading-none",
        onDark
          ? "bg-white text-brand-700"
          : good
            ? "bg-good-50 text-good-700"
            : "bg-bad-50 text-bad-700"
      )}
    >
      <Arrow className="h-3 w-3" strokeWidth={2.5} />
      {Math.abs(value).toFixed(0)}
      {suffix || "%"}
    </span>
  );
}

/** A dotted divider between stat columns, as in the Summary card. */
export function VDivider({ className }: { className?: string }) {
  return <span className={clsx("w-px self-stretch bg-line", className)} />;
}
