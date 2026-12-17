"use client";

import clsx from "clsx";
import {
  AppointmentStatus,
  APPT_STATUS_LABEL,
  CallOutcome,
  CALL_OUTCOME_LABEL,
  Source,
  SOURCE_SHORT,
  Stage,
  STAGE_LABEL,
} from "@/lib/types";
import { Pill } from "./base";

// Stage colours run cool → warm → green, so the board reads left to right
// without anyone needing to learn a key.
const STAGE_TONE: Record<Stage, string> = {
  new: "bg-slate-100 text-slate-700",
  followup: "bg-sky-50 text-sky-700",
  counselling: "bg-violet-50 text-violet-700",
  appointment: "bg-amber-50 text-amber-700",
  visited: "bg-teal-50 text-teal-700",
  treatment: "bg-good-50 text-good-700",
  lost: "bg-slate-100 text-slate-500",
};

export const STAGE_DOT: Record<Stage, string> = {
  new: "bg-slate-400",
  followup: "bg-sky-500",
  counselling: "bg-violet-500",
  appointment: "bg-amber-500",
  visited: "bg-teal-500",
  treatment: "bg-good-500",
  lost: "bg-slate-300",
};

export const STAGE_BAR: Record<Stage, string> = {
  new: "bg-slate-400",
  followup: "bg-sky-500",
  counselling: "bg-violet-500",
  appointment: "bg-amber-500",
  visited: "bg-teal-500",
  treatment: "bg-good-500",
  lost: "bg-slate-300",
};

export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none",
        STAGE_TONE[stage],
        className
      )}
    >
      <span className={clsx("h-1.5 w-1.5 rounded-full", STAGE_DOT[stage])} />
      {STAGE_LABEL[stage]}
    </span>
  );
}

const SOURCE_TONE: Record<Source, string> = {
  meta: "bg-[#1877F2]/10 text-[#1554b0]",
  whatsapp: "bg-[#25D366]/15 text-[#0b7a3d]",
  website: "bg-slate-900/[0.07] text-slate-700",
  phone: "bg-indigo-50 text-indigo-700",
  walkin: "bg-orange-50 text-orange-700",
};

export function SourceBadge({ source, className }: { source: Source; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold leading-none",
        SOURCE_TONE[source],
        className
      )}
    >
      {SOURCE_SHORT[source]}
    </span>
  );
}

export function OutcomeBadge({ outcome }: { outcome: CallOutcome }) {
  const tone =
    outcome === "connected" ? "good"
    : outcome === "not_interested" || outcome === "wrong_number" ? "bad"
    : outcome === "callback" ? "brand"
    : "neutral";
  return <Pill tone={tone as any}>{CALL_OUTCOME_LABEL[outcome]}</Pill>;
}

export function ApptStatusBadge({ status }: { status: AppointmentStatus }) {
  const tone =
    status === "visited" ? "good"
    : status === "no_show" ? "bad"
    : status === "confirmed" ? "brand"
    : status === "cancelled" ? "neutral"
    : "warn";
  return <Pill tone={tone as any} dot>{APPT_STATUS_LABEL[status]}</Pill>;
}
