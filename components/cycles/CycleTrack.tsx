"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { Cycle, CYCLE_STEP_LABEL, CYCLE_STEP_ORDER, CYCLE_STEP_SHORT, CycleStep } from "@/lib/types";

/**
 * The step rail for one cycle.
 *
 * A cycle is not a status, it is a position on a track with a known end, so it
 * is drawn as one. The step she is on is the only filled marker; everything
 * behind it is a tick, everything ahead is empty. "Finished" is left off the
 * rail — a cycle that is done shows its result instead, which is the thing
 * anyone actually wants to read.
 */
const STEPS: CycleStep[] = CYCLE_STEP_ORDER.filter((s) => s !== "done");

export function CycleTrack({
  step,
  done,
  className,
}: {
  step: CycleStep;
  /** A finished cycle fills the whole rail, whatever step it stopped on. */
  done?: boolean;
  className?: string;
}) {
  const at = STEPS.indexOf(step);
  return (
    <ol className={clsx("flex items-stretch gap-1", className)}>
      {STEPS.map((s, i) => {
        const passed = done || i < at;
        const here = !done && i === at;
        return (
          <li key={s} className="min-w-0 flex-1" title={CYCLE_STEP_LABEL[s]}>
            <span
              className={clsx(
                "block h-1.5 rounded-full transition-colors duration-300",
                passed ? "bg-brand-500" : here ? "bg-brand-600" : "bg-line-strong"
              )}
            />
            <span
              className={clsx(
                "mt-1.5 block truncate text-[10px] leading-tight",
                here ? "font-semibold text-brand-700" : passed ? "text-ink-faint" : "text-ink-faint/70"
              )}
            >
              {CYCLE_STEP_SHORT[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The lab's numbers, read left to right the way the cycle produced them. */
export function LabChain({ cycle }: { cycle: Cycle }) {
  const steps: [string, number | undefined][] = [
    ["Eggs", cycle.eggsRetrieved],
    ["Mature", cycle.matureEggs],
    ["Fertilised", cycle.fertilised],
    ["Blastocysts", cycle.blastocysts],
    ["Transferred", cycle.embryosTransferred],
    ["Frozen", cycle.embryosFrozen],
  ];
  const known = steps.filter(([, v]) => typeof v === "number");
  if (known.length === 0) return null;
  return (
    <div className="flex flex-wrap items-stretch gap-x-5 gap-y-3 rounded-xl bg-sunken px-4 py-3">
      {known.map(([label, v]) => (
        <div key={label}>
          <p className="text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink">{v}</p>
          <p className="mt-1 text-micro text-ink-faint">{label}</p>
        </div>
      ))}
    </div>
  );
}

/** A finished step, used on the cycle's own timeline. */
export function StepDot({ passed }: { passed: boolean }) {
  return (
    <span
      className={clsx(
        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
        passed ? "bg-brand-500 text-white" : "border border-line-strong bg-white"
      )}
    >
      {passed && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}
