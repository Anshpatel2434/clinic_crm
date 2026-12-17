// ---------------------------------------------------------------------------
// Khushi IVF CRM — domain model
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
