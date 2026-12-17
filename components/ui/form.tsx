"use client";

import clsx from "clsx";
import React from "react";
import { createPortal } from "react-dom";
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
      <label className="block text-caption font-semibold text-ink">
        {label}
        {required && <span className="ml-0.5 text-bad-500">*</span>}
      </label>
      {hint && <p className="text-caption leading-snug text-ink-faint">{hint}</p>}
      {children}
    </div>
  );
}

const CONTROL =
  "w-full rounded-xl border border-line bg-white px-3.5 text-body text-ink placeholder:text-ink-faint/80 transition-colors focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(CONTROL, "h-10", props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={clsx(CONTROL, "py-2.5 leading-relaxed", props.className)} />;
}

/**
 * Our own dropdown. Never a native `<select>`.
 *
 * The browser's select renders as an operating-system widget: a grey
 * Windows listbox here, a wheel on iOS. It ignores every token in this
 * file, so one of them in a screen is instantly the thing that looks
 * wrong. This is a button plus a listbox, styled like everything else.
 *
 * The panel is rendered through a portal and positioned from the
 * trigger's box, so a card or a modal with `overflow-hidden` cannot clip
 * it, and it flips above the trigger when the space below is short.
 */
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
  const items = React.useMemo(
    () => (placeholder ? [{ value: "", label: placeholder }, ...options] : options),
    [options, placeholder]
  );

  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [box, setBox] = React.useState<{ left: number; top: number; width: number; up: boolean } | null>(null);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const typed = React.useRef({ str: "", at: 0 });

  const selected = items.find((o) => o.value === value);
  const label = selected ? selected.label : placeholder ?? "";
  const isPlaceholder = !value;

  const place = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const wanted = Math.min(items.length * 38 + 12, 280);
    const below = window.innerHeight - r.bottom - 12;
    const up = below < wanted && r.top > below;
    setBox({ left: r.left, top: up ? r.top - 6 : r.bottom + 6, width: r.width, up });
  }, [items.length]);

  React.useLayoutEffect(() => {
    if (!open) return;
    place();
    // `true` catches scrolling in any ancestor, not just the window
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!triggerRef.current?.contains(t) && !panelRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openAt(i?: number) {
    const start = items.findIndex((o) => o.value === value);
    setActive(i ?? (start >= 0 ? start : 0));
    setOpen(true);
  }

  function choose(i: number) {
    const o = items[i];
    if (!o) return;
    onChange(o.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        openAt();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(items.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key.length === 1) {
      // jump to the next option starting with what was typed
      const now = Date.now();
      typed.current.str = now - typed.current.at > 700 ? e.key : typed.current.str + e.key;
      typed.current.at = now;
      const term = typed.current.str.toLowerCase();
      const hit = items.findIndex((o) => o.label.toLowerCase().startsWith(term));
      if (hit >= 0) setActive(hit);
    }
  }

  return (
    <div className={clsx("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => (open ? setOpen(false) : openAt())}
        onKeyDown={onKey}
        className={clsx(
          CONTROL,
          "flex h-10 cursor-pointer items-center justify-between gap-2 pr-3 text-left",
          open && "border-brand-400 ring-4 ring-brand-500/10"
        )}
      >
        <span className={clsx("truncate", isPlaceholder && "text-ink-faint")}>{label}</span>
        <ChevronDown
          className={clsx(
            "h-4 w-4 shrink-0 text-ink-faint transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open &&
        box &&
        createPortal(
          <div
            ref={panelRef}
            role="listbox"
            style={{
              left: box.left,
              top: box.up ? undefined : box.top,
              bottom: box.up ? window.innerHeight - box.top : undefined,
              width: box.width,
            }}
            className="scroll-thin fixed z-[80] max-h-[280px] animate-fade-up overflow-y-auto overscroll-contain rounded-2xl border border-line bg-sheet py-1.5 shadow-pop"
          >
            {items.map((o, i) => {
              const on = o.value === value;
              return (
                <button
                  key={o.value || "__none"}
                  type="button"
                  role="option"
                  aria-selected={on}
                  data-active={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  className={clsx(
                    "flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-label transition-colors",
                    i === active ? "bg-hover" : "bg-transparent",
                    on ? "font-semibold text-brand-700" : o.value === "" ? "text-ink-muted" : "text-ink"
                  )}
                >
                  <span className="truncate">{o.label}</span>
                  {on && <Check className="h-3.5 w-3.5 shrink-0 text-brand-500" strokeWidth={3} />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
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
              on ? "border-brand-400 bg-brand-50/70 ring-2 ring-brand-500/15" : "border-line bg-white hover:border-line-strong hover:bg-hover"
            )}
          >
            <span
              className={clsx(
                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                on ? "border-brand-500 bg-brand-500" : "border-line-strong bg-white group-hover:border-brand-300"
              )}
            >
              {on && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
            </span>
            <span className="min-w-0">
              <span className={clsx("block text-label font-medium leading-tight", on ? "text-brand-900" : "text-ink")}>{o.label}</span>
              {o.sub && <span className="mt-0.5 block text-micro leading-snug text-ink-faint">{o.sub}</span>}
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
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-hover focus-ring"
    >
      <span className="min-w-0">
        <span className="block text-label font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-micro leading-snug text-ink-faint">{hint}</span>}
      </span>
      <span
        className={clsx(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-brand-500" : "bg-ink-faint"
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
        className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-body text-ink placeholder:text-ink-faint/90 transition-colors focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
      />
    </div>
  );
}

/**
 * Search plus its dropdowns, on as few rows as the width allows.
 *
 * Full-width controls stacked one per row is what made these screens look
 * like a form rather than a tool. From `sm` everything sits on one line;
 * below it the search takes a row and the dropdowns pair up beside each
 * other, so the chrome is two rows at worst instead of three or four.
 */
export function FilterBar({
  search,
  children,
  className,
}: {
  search?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const count = React.Children.count(children);
  return (
    <div className={clsx("flex flex-col gap-2 sm:flex-row sm:items-center", className)}>
      {search && <div className="min-w-0 sm:w-[280px] sm:shrink-0">{search}</div>}
      {count > 0 && (
        <div
          className={clsx(
            "grid gap-2 sm:flex sm:flex-wrap sm:items-center",
            count === 1 ? "grid-cols-1" : "grid-cols-2"
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * The filter strip above a list.
 *
 * ONE row that scrolls sideways, never a wrapping block. Ten of these
 * allowed to wrap take five rows on a phone and push the actual data off
 * the screen, which is the single worst thing a filter can do. A rail
 * costs one row whatever the count, and the fade on the right edge says
 * there is more.
 */
export function FilterChips<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [options.length]);

  return (
    <div
      ref={ref}
      // negative margin + padding so a focus ring is not clipped by overflow
      className={clsx("rail -mx-1 gap-1.5 px-1 py-1", overflows && "rail-fade")}
    >
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={clsx(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-caption font-medium transition-colors focus-ring",
              on ? "border-transparent bg-ink text-white" : "border-line bg-white text-ink-muted hover:bg-hover hover:text-ink"
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={clsx("rounded-full px-1.5 text-[10.5px] font-semibold", on ? "bg-white/20 text-white" : "bg-track text-ink-faint")}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
