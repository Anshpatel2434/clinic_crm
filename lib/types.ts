// ---------------------------------------------------------------------------
// Khushhi IVF CRM — domain model
//
// One lead record flows through six stages. Everything else in the product
// (calls, counselling, appointments, WhatsApp, campaign results, reports)
// hangs off that single record, so any change anywhere is visible everywhere.
// ---------------------------------------------------------------------------

export type Role = "admin" | "manager" | "caller" | "counsellor" | "frontdesk";

export interface User {
  id: string;
  name: string;
  role: Role;
  title: string;
  initials: string;
  tone: string; // tailwind bg class for the avatar chip
  languages: Language[];
  shift?: string;
  active: boolean;
}

export type Language = "Gujarati" | "Hindi" | "English";

export type Source = "meta" | "whatsapp" | "website" | "walkin" | "phone";

/** The six stages from the proposal, plus the terminal "lost" state. */
export type Stage =
  | "new"
  | "followup"
  | "counselling"
  | "appointment"
  | "visited"
  | "treatment"
  | "lost";

export const STAGE_ORDER: Stage[] = [
  "new",
  "followup",
  "counselling",
  "appointment",
  "visited",
  "treatment",
];

export const STAGE_LABEL: Record<Stage, string> = {
  new: "New enquiry",
  followup: "Caller follow-up",
  counselling: "Pre-counselling",
  appointment: "Appointment booked",
  visited: "Clinic visit done",
  treatment: "Treatment started",
  lost: "Closed — not proceeding",
};

export const STAGE_HELP: Record<Stage, string> = {
  new: "Just arrived. Nobody has called yet.",
  followup: "A caller is trying to reach them.",
  counselling: "Counsellor is taking them through the questions.",
  appointment: "A clinic appointment is booked.",
  visited: "They came to the clinic.",
  treatment: "Treatment has begun.",
  lost: "They told us they are not going ahead.",
};

export const SOURCE_LABEL: Record<Source, string> = {
  meta: "Facebook / Instagram",
  whatsapp: "WhatsApp",
  website: "Website form",
  walkin: "Walk-in",
  phone: "Phone call",
};

export const SOURCE_SHORT: Record<Source, string> = {
  meta: "Meta ad",
  whatsapp: "WhatsApp",
  website: "Website",
  walkin: "Walk-in",
  phone: "Phone",
};

export type CallOutcome =
  | "connected"
  | "no_answer"
  | "busy"
  | "switched_off"
  | "wrong_number"
  | "callback"
  | "not_interested";

export const CALL_OUTCOME_LABEL: Record<CallOutcome, string> = {
  connected: "Spoke to them",
  no_answer: "No answer",
  busy: "Line busy",
  switched_off: "Phone switched off",
  wrong_number: "Wrong number",
  callback: "Asked to call back later",
  not_interested: "Not interested",
};

export type AppointmentStatus =
  | "booked"
  | "confirmed"
  | "visited"
  | "no_show"
  | "cancelled";

export const APPT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  booked: "Booked",
  confirmed: "Confirmed",
  visited: "Came in",
  no_show: "Did not come",
  cancelled: "Cancelled",
};

export type ActivityKind =
  | "lead_created"
  | "assigned"
  | "call"
  | "whatsapp_in"
  | "whatsapp_out"
  | "counselling"
  | "appointment"
  | "appointment_status"
  | "stage_change"
  | "note"
  | "consent";

export interface Activity {
  id: string;
  leadId: string;
  kind: ActivityKind;
  at: string; // ISO
  userId?: string;
  /** One plain-language line shown on every timeline. */
  summary: string;
  detail?: string;
  outcome?: CallOutcome;
  durationSec?: number;
  fromStage?: Stage;
  toStage?: Stage;
}

export interface Appointment {
  id: string;
  leadId: string;
  at: string; // ISO
  kind: "First consultation" | "Follow-up consultation" | "Scan" | "Report review";
  doctor: string;
  status: AppointmentStatus;
  createdBy: string;
  note?: string;
}

/** The guided pre-counselling questionnaire from the proposal. */
export interface CounsellingRecord {
  leadId: string;
  at: string;
  counsellorId: string;
  treatmentInterest: "IVF" | "IUI" | "Not sure yet" | "Fertility check-up" | "ICSI";
  tryingSince: "Under 1 year" | "1–2 years" | "2–4 years" | "More than 4 years";
  priorTreatment: "None" | "IUI elsewhere" | "IVF elsewhere" | "Medication only";
  budgetBand: "Under ₹1.5L" | "₹1.5L – ₹3L" | "₹3L – ₹5L" | "Above ₹5L" | "Not discussed";
  readiness: "Ready to start" | "Within 3 months" | "Just exploring" | "Waiting on partner";
  partnerInvolved: boolean;
  notes: string;
  outcome: "Book appointment" | "Needs more time" | "Refer to doctor" | "Not proceeding";
}

export interface WaMessage {
  id: string;
  leadId: string;
  at: string;
  direction: "in" | "out";
  /** Who sent it — the bot answers out of hours, staff take over in the day. */
  author: "patient" | "bot" | "staff";
  userId?: string;
  text: string;
  templateName?: string;
}

export interface Lead {
  id: string;
  mrd?: string;
  name: string;
  partnerName?: string;
  phone: string;
  email?: string;
  age?: number;
  partnerAge?: number;
  dob?: string;
  city: string;
  language: Language;
  source: Source;
  campaignId?: string;
  adSetId?: string;
  adId?: string;
  createdAt: string;
  stage: Stage;
  stageChangedAt: string;
  callerId?: string;
  counsellorId?: string;
  lastContactAt?: string;
  nextFollowUpAt?: string;
  lostReason?: string;
  consentWhatsapp: boolean;
  isNew?: boolean; // highlights a lead that arrived during the session
}

export interface Ad {
  id: string;
  adSetId: string;
  name: string;
  spend: number;
}

export interface AdSet {
  id: string;
  campaignId: string;
  name: string;
}

export interface Campaign {
  id: string;
  name: string;
  platform: "Facebook" | "Instagram";
  status: "Active" | "Paused";
  startedAt: string;
}

export interface Integration {
  id: string;
  name: string;
  purpose: string;
  status: "connected" | "action_needed" | "not_connected";
  lastSyncAt?: string;
  recordsPulled?: number;
  detail: string;
  accent: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  userId: string;
  action: string;
  target: string;
}

export interface LostReasonOption {
  value: string;
  label: string;
}

export const LOST_REASONS: LostReasonOption[] = [
  { value: "cost", label: "Cost — treatment too expensive" },
  { value: "distance", label: "Distance — too far to travel" },
  { value: "other_clinic", label: "Went to another clinic" },
  { value: "postponed", label: "Postponed — not the right time" },
  { value: "partner", label: "Partner not ready" },
  { value: "unreachable", label: "Could not reach after many attempts" },
  { value: "medical", label: "Not medically suitable" },
];

export interface Toast {
  id: string;
  title: string;
  body?: string;
  tone: "brand" | "good" | "warn";
  href?: string;
}

// ---------------------------------------------------------------------------
// Treatment cycles — the clinical spine.
//
// A lead reaching "treatment" is where the old model stopped. In an IVF clinic
// that is where the work actually starts: a cycle runs for weeks, is counted
// in days from the first stimulation injection, and only ends months later
// when there is a birth or there is not. Everything the clinic is judged on —
// the success rate on the front page — is derived from these records, so each
// one carries its own lab numbers and the patient's age at the time rather
// than reading them off the patient record, which changes.
// ---------------------------------------------------------------------------

export type CycleType = "IVF" | "ICSI" | "IUI" | "FET";

export const CYCLE_TYPE_LABEL: Record<CycleType, string> = {
  IVF: "IVF",
  ICSI: "ICSI",
  IUI: "IUI",
  FET: "Frozen transfer",
};

export const CYCLE_TYPE_HELP: Record<CycleType, string> = {
  IVF: "Eggs and sperm put together in the lab",
  ICSI: "A single sperm injected into each egg",
  IUI: "Washed sperm placed in the womb",
  FET: "An embryo frozen earlier, thawed and put back",
};

/** The steps a cycle moves through, in order. */
export type CycleStep =
  | "stimulation"
  | "monitoring"
  | "trigger"
  | "retrieval"
  | "lab"
  | "transfer"
  | "beta"
  | "done";

export const CYCLE_STEP_ORDER: CycleStep[] = [
  "stimulation",
  "monitoring",
  "trigger",
  "retrieval",
  "lab",
  "transfer",
  "beta",
  "done",
];

export const CYCLE_STEP_LABEL: Record<CycleStep, string> = {
  stimulation: "Stimulation",
  monitoring: "Monitoring scans",
  trigger: "Trigger given",
  retrieval: "Egg collection",
  lab: "Fertilisation and culture",
  transfer: "Embryo transfer",
  beta: "Waiting on the blood test",
  done: "Finished",
};

/** Short enough to sit under a step marker without truncating. */
export const CYCLE_STEP_SHORT: Record<CycleStep, string> = {
  stimulation: "Stimulation",
  monitoring: "Scans",
  trigger: "Trigger",
  retrieval: "Collection",
  lab: "Lab",
  transfer: "Transfer",
  beta: "Blood test",
  done: "Done",
};

export const CYCLE_STEP_HELP: Record<CycleStep, string> = {
  stimulation: "Daily injections have started.",
  monitoring: "Scans are tracking how the follicles are growing.",
  trigger: "The final injection is given, timed to the hour.",
  retrieval: "Eggs are collected in theatre.",
  lab: "The embryologist fertilises and grows the embryos.",
  transfer: "An embryo is placed back in the womb.",
  beta: "The two-week wait, ending in a blood test.",
  done: "The cycle is closed and the result is recorded.",
};

/** Where a cycle ended up. Only `live_birth` counts as a success. */
export type CycleOutcome =
  | "ongoing"
  | "cancelled"
  | "freeze_all"
  | "not_pregnant"
  | "biochemical"
  | "miscarriage"
  | "clinical_pregnancy"
  | "live_birth";

export const CYCLE_OUTCOME_LABEL: Record<CycleOutcome, string> = {
  ongoing: "Still going",
  cancelled: "Cycle cancelled",
  freeze_all: "All embryos frozen",
  not_pregnant: "Not pregnant",
  biochemical: "Early loss",
  miscarriage: "Miscarriage",
  clinical_pregnancy: "Pregnant — heartbeat seen",
  live_birth: "Baby born",
};

export const CYCLE_OUTCOME_HELP: Record<CycleOutcome, string> = {
  ongoing: "The cycle has not finished yet.",
  cancelled: "Stopped before egg collection — usually a poor response.",
  freeze_all: "No transfer this time; the embryos are in storage.",
  not_pregnant: "The blood test was negative.",
  biochemical: "The blood test was positive but the pregnancy did not hold.",
  miscarriage: "A pregnancy was confirmed and then lost.",
  clinical_pregnancy: "A heartbeat was seen on the scan.",
  live_birth: "The pregnancy ended in a birth.",
};

/**
 * The age bands the field reports in. Success falls off sharply with age, so a
 * single clinic-wide number says almost nothing — these are the bands a
 * patient can actually place herself in.
 */
export const AGE_BANDS = [
  { key: "u30", label: "Under 30", min: 0, max: 29 },
  { key: "30-34", label: "30 to 34", min: 30, max: 34 },
  { key: "35-37", label: "35 to 37", min: 35, max: 37 },
  { key: "38-40", label: "38 to 40", min: 38, max: 40 },
  { key: "41-42", label: "41 to 42", min: 41, max: 42 },
  { key: "43+", label: "43 and over", min: 43, max: 200 },
] as const;

export type Protocol = "Antagonist" | "Long agonist" | "Mild" | "Natural";

export interface Cycle {
  id: string;
  leadId: string;
  /** 1 for her first attempt here, 2 for the next, and so on. */
  number: number;
  type: CycleType;
  protocol: Protocol;
  doctor: string;
  embryologist?: string;
  /** Day 1 — the first stimulation injection. Day numbers count from here. */
  startedAt: string;
  step: CycleStep;
  outcome: CycleOutcome;
  /** Her age when the cycle started, kept here because a birthday moves. */
  ageAtStart: number;
  eggsRetrieved?: number;
  matureEggs?: number;
  fertilised?: number;
  blastocysts?: number;
  embryosTransferred?: number;
  embryosFrozen?: number;
  retrievalAt?: string;
  transferAt?: string;
  betaAt?: string;
  betaValue?: number;
  endedAt?: string;
  cancelReason?: string;
  note?: string;
}

export type CycleEventKind = "scan" | "medication" | "lab" | "step" | "note" | "result";

export interface CycleEvent {
  id: string;
  cycleId: string;
  leadId: string;
  at: string;
  kind: CycleEventKind;
  summary: string;
  detail?: string;
  userId?: string;
  /** Scan readings, the numbers a monitoring visit actually produces. */
  follicles?: number;
  endometrium?: number;
}
