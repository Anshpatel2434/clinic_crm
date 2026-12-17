"use client";

import { Stethoscope } from "lucide-react";

/**
 * The splash shown while the demo clinic is being generated.
 *
 * It is deliberately quiet: the clinic mark, the name, and a progress bar
 * that moves on its own. Nothing to read, nothing to decide — it is on
 * screen for well under a second and its only job is to not look broken
 * while it is.
 */
export function Loader() {
  return (
    <div className="flex h-screen items-center justify-center bg-canvas">
      <div className="flex w-[280px] flex-col items-center">
        {/* the ring pulses outward, so the mark reads as working, not frozen */}
        <span className="inline-flex h-14 w-14 animate-pulse-ring items-center justify-center rounded-2xl bg-brand-500 text-white">
          <Stethoscope size={26} strokeWidth={2} />
        </span>

        <h1 className="mt-5 text-base font-semibold text-ink">Khushi IVF</h1>
        <p className="mt-1 text-[13px] text-ink-muted">Patient CRM</p>

        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-line">
          <span className="block h-full w-1/3 animate-loader-sweep rounded-full bg-brand-500" />
        </div>

        <p className="mt-4 text-xs text-ink-faint">Preparing the demo clinic…</p>
      </div>
    </div>
  );
}
