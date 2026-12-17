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
  CycleOutcome,
  CYCLE_OUTCOME_LABEL,
  CycleType,
  CYCLE_TYPE_LABEL,
} from "@/lib/types";
import { Pill } from "./base";

// One blue ladder in journey order, matching the `stage` tokens: the badge
// deepens as the enquiry advances. Treatment and lost are outcomes rather
// than steps, so they take the product's standard green and grey.

const STAGE_TONE: Record<Stage, string> = {
  new: "bg-sunken text-ink-muted",
  followup: "bg-brand-50 text-brand-600",
  counselling: "bg-brand-50 text-brand-700",
  appointment: "bg-brand-100 text-brand-800",
  visited: "bg-brand-100 text-brand-900",
  treatment: "bg-good-50 text-good-700",
  lost: "bg-sunken text-ink-faint",
};

export const STAGE_DOT: Record<Stage, string> = {
  new: "bg-stage-new",
  followup: "bg-stage-followup",
  counselling: "bg-stage-counselling",
  appointment: "bg-stage-appointment",
  visited: "bg-stage-visited",
  treatment: "bg-stage-treatment",
  lost: "bg-stage-lost",
};

export const STAGE_BAR: Record<Stage, string> = STAGE_DOT;

export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-micro font-medium leading-none",
        STAGE_TONE[stage],
        className
      )}
    >
      <span className={clsx("h-1.5 w-1.5 rounded-full", STAGE_DOT[stage])} />
      {STAGE_LABEL[stage]}
    </span>
  );
}

// Channel badges keep each platform's own colour — people recognise them
// faster than any label.
const SOURCE_TONE: Record<Source, string> = {
  meta: "bg-[#1877F2]/10 text-[#1554b0]",
  whatsapp: "bg-[#25D366]/15 text-[#0b7a3d]",
  website: "bg-sunken text-ink-muted",
  phone: "bg-brand-50 text-brand-700",
  walkin: "bg-sunken text-ink-muted",
};

export function SourceBadge({ source, className }: { source: Source; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-xs px-2 py-1 text-micro font-semibold leading-none",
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
  return (
    <Pill tone={tone as any} dot>
      {APPT_STATUS_LABEL[status]}
    </Pill>
  );
}

// Cycle outcomes carry real weight, so they keep meaning in the colour: a
// birth and a confirmed pregnancy are the two good results, a loss is red,
// and everything else is a neutral fact rather than a judgement.
const CYCLE_OUTCOME_TONE: Record<CycleOutcome, string> = {
  ongoing: "bg-brand-50 text-brand-700",
  cancelled: "bg-sunken text-ink-muted",
  freeze_all: "bg-brand-50 text-brand-600",
  not_pregnant: "bg-sunken text-ink-muted",
  biochemical: "bg-warn-50 text-warn-700",
  miscarriage: "bg-bad-50 text-bad-700",
  clinical_pregnancy: "bg-good-50 text-good-700",
  live_birth: "bg-good-100 text-good-800",
};

export function CycleOutcomeBadge({ outcome }: { outcome: CycleOutcome }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-caption font-semibold",
        CYCLE_OUTCOME_TONE[outcome]
      )}
    >
      {CYCLE_OUTCOME_LABEL[outcome]}
    </span>
  );
}

/** The treatment kind — a label, not a status, so it stays quiet. */
export function CycleTypeBadge({ type }: { type: CycleType }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md bg-ink/5 px-2 py-0.5 text-micro font-semibold uppercase tracking-wide text-ink-muted">
      {CYCLE_TYPE_LABEL[type]}
    </span>
  );
}
