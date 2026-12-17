"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect } from "react";
import { BellRing, Check, TriangleAlert, X } from "lucide-react";
import { useStore } from "@/lib/store";

const ICON = { brand: BellRing, good: Check, warn: TriangleAlert };

export function Toasts() {
  const { s, dispatch } = useStore();

  useEffect(() => {
    if (s.toasts.length === 0) return;
    const timers = s.toasts.map((t) =>
      setTimeout(() => dispatch({ type: "dismissToast", id: t.id }), 7000)
    );
    return () => timers.forEach(clearTimeout);
  }, [s.toasts, dispatch]);

  if (s.toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2.5">
      {s.toasts.map((t) => {
        const Icon = ICON[t.tone];
        const body = (
          <div
            className={clsx(
              "pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-3.5 shadow-pop animate-slide-in",
              t.tone === "brand" ? "border-brand-200" : t.tone === "good" ? "border-good-500/25" : "border-warn-500/25"
            )}
          >
            <span
              className={clsx(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                t.tone === "brand" ? "bg-brand-50 text-brand-600 animate-pulse-ring" : t.tone === "good" ? "bg-good-50 text-good-700" : "bg-warn-50 text-warn-700"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold leading-snug text-ink">{t.title}</span>
              {t.body && <span className="mt-0.5 block text-[12px] leading-snug text-ink-faint">{t.body}</span>}
              {t.href && <span className="mt-1.5 block text-[12px] font-semibold text-brand-600">Open it →</span>}
            </span>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                dispatch({ type: "dismissToast", id: t.id });
              }}
              className="-mr-1 -mt-1 shrink-0 rounded-full p-1 text-ink-faint hover:bg-slate-100 hover:text-ink"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
        return t.href ? (
          <Link key={t.id} href={t.href} onClick={() => dispatch({ type: "dismissToast", id: t.id })}>
            {body}
          </Link>
        ) : (
          <div key={t.id}>{body}</div>
        );
      })}
    </div>
  );
}
