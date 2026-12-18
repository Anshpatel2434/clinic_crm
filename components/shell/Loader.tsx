"use client";

import {} from "lucide-react";
import { LogoMark } from "@/components/shell/Logo";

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
        <LogoMark size={54} />

        <h1 className="sr-only">Khushhi IVF</h1>

        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-line">
          <span className="block h-full w-1/3 animate-loader-sweep rounded-full bg-brand-500" />
        </div>

        <p className="mt-4 text-xs text-ink-faint">Preparing the demo clinic…</p>
      </div>
    </div>
  );
}
