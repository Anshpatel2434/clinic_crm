"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  Activity,
  Appointment,
  AppointmentStatus,
  AuditEntry,
  CallOutcome,
  CounsellingRecord,
  Lead,
  Role,
  Stage,
  Toast,
  User,
  WaMessage,
  CALL_OUTCOME_LABEL,
  STAGE_LABEL,
  CycleOutcome,
  CYCLE_STEP_ORDER,
  CYCLE_STEP_LABEL,
  CYCLE_OUTCOME_LABEL,
} from "./types";
import { buildSeed, CALLERS, makeLiveLead, SeedData } from "./seed";
import { Loader } from "@/components/shell/Loader";

// ---------------------------------------------------------------------------

const ROLE_USER: Record<Role, string> = {
  admin: "u-admin",
  manager: "u-mgr",
  caller: "u-call-1",
  counsellor: "u-couns-1",
  frontdesk: "u-front",
};

interface State extends SeedData {
  role: Role;
  currentUserId: string;
  toasts: Toast[];
  liveFeed: boolean;
  botPaused: string[]; // leadIds where a human has taken over
  seq: number;
  /** Nobody sees a patient record until they have picked a staff login. */
  signedIn: boolean;
}

type Action =
  | { type: "tick"; now: number }
  | { type: "setRole"; role: Role }
  | { type: "advanceCycle"; cycleId: string }
  | { type: "cycleResult"; cycleId: string; outcome: CycleOutcome; betaValue?: number }
  | { type: "logScan"; cycleId: string; follicles: number; endometrium: number }
  | { type: "signIn"; userId: string }
  | { type: "restoreSession"; userId: string }
  | { type: "signOut" }
  | { type: "reset"; now: number }
  | { type: "toast"; toast: Toast }
  | { type: "dismissToast"; id: string }
  | { type: "toggleLive" }
  | { type: "logCall"; leadId: string; outcome: CallOutcome; notes: string; nextFollowUpAt?: string; durationSec: number }
  | { type: "saveCounselling"; record: CounsellingRecord }
  | { type: "bookAppointment"; leadId: string; at: string; kind: Appointment["kind"]; doctor: string; note?: string }
  | { type: "apptStatus"; apptId: string; status: AppointmentStatus }
  | { type: "changeStage"; leadId: string; toStage: Stage; lostReason?: string }
  | { type: "assign"; leadId: string; callerId: string }
  | { type: "note"; leadId: string; text: string }
  | { type: "sendWa"; leadId: string; text: string; templateName?: string }
  | { type: "toggleBot"; leadId: string }
  | { type: "addLead"; input: { name: string; phone: string; partnerName?: string; city: string; language: Lead["language"]; source: Lead["source"]; callerId?: string; note?: string } }
  | { type: "liveLead"; now: number };

// ---------------------------------------------------------------------------

function nid(s: State, p: string) {
  return `${p}-${(s.seq + 1).toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
}

function audit(s: State, action: string, target: string): AuditEntry {
  return {
    id: nid(s, "aud"),
    at: new Date(s.now).toISOString(),
    userId: s.currentUserId,
    action,
    target,
  };
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "tick":
      return { ...state, now: a.now };

    case "setRole":
      return { ...state, role: a.role, currentUserId: ROLE_USER[a.role] };

    // -- treatment cycles ---------------------------------------------------
    case "advanceCycle": {
      const c = state.cycles.find((x) => x.id === a.cycleId);
      if (!c || c.outcome !== "ongoing") return state;
      const i = CYCLE_STEP_ORDER.indexOf(c.step);
      const next = CYCLE_STEP_ORDER[Math.min(i + 1, CYCLE_STEP_ORDER.length - 1)];
      if (next === c.step) return state;
      const at = new Date(state.now).toISOString();
      const moved = { ...c, step: next };
      return {
        ...state,
        seq: state.seq + 1,
        cycles: state.cycles.map((x) => (x.id === c.id ? moved : x)),
        cycleEvents: [
          ...state.cycleEvents,
          {
            id: nid(state, "cev"),
            cycleId: c.id,
            leadId: c.leadId,
            at,
            kind: "step" as const,
            summary: `Moved to ${CYCLE_STEP_LABEL[next].toLowerCase()}`,
            userId: state.currentUserId,
          },
        ],
        audit: [audit(state, `Moved a cycle to ${CYCLE_STEP_LABEL[next]}`, c.id), ...state.audit],
      };
    }

    case "logScan": {
      const c = state.cycles.find((x) => x.id === a.cycleId);
      if (!c) return state;
      const at = new Date(state.now).toISOString();
      const day = Math.max(1, Math.floor((state.now - +new Date(c.startedAt)) / 86_400_000) + 1);
      return {
        ...state,
        seq: state.seq + 1,
        // A scan is what moves a cycle out of plain stimulation.
        cycles: state.cycles.map((x) =>
          x.id === c.id && x.step === "stimulation" ? { ...x, step: "monitoring" as const } : x
        ),
        cycleEvents: [
          ...state.cycleEvents,
          {
            id: nid(state, "cev"),
            cycleId: c.id,
            leadId: c.leadId,
            at,
            kind: "scan" as const,
            summary: `Day ${day} scan`,
            userId: state.currentUserId,
            follicles: a.follicles,
            endometrium: a.endometrium,
          },
        ],
      };
    }

    case "cycleResult": {
      const c = state.cycles.find((x) => x.id === a.cycleId);
      if (!c) return state;
      const at = new Date(state.now).toISOString();
      const ended =
        a.outcome === "clinical_pregnancy" || a.outcome === "ongoing" ? undefined : at;
      const done = {
        ...c,
        outcome: a.outcome,
        step: "done" as const,
        betaValue: a.betaValue ?? c.betaValue,
        betaAt: a.betaValue !== undefined ? at : c.betaAt,
        endedAt: ended,
      };
      return {
        ...state,
        seq: state.seq + 1,
        cycles: state.cycles.map((x) => (x.id === c.id ? done : x)),
        cycleEvents: [
          ...state.cycleEvents,
          {
            id: nid(state, "cev"),
            cycleId: c.id,
            leadId: c.leadId,
            at,
            kind: "result" as const,
            summary: CYCLE_OUTCOME_LABEL[a.outcome],
            detail: a.betaValue !== undefined ? `Blood test read ${a.betaValue}.` : undefined,
            userId: state.currentUserId,
          },
        ],
        // The result is a clinical record, so it is audited like one.
        audit: [audit(state, `Recorded a cycle result — ${CYCLE_OUTCOME_LABEL[a.outcome]}`, c.id), ...state.audit],
      };
    }

    case "signIn": {
      const u = state.users.find((x) => x.id === a.userId);
      if (!u) return state;
      // The sign-in is itself an audited event: the quotation promises every
      // login is recorded, so it has to land in the same log as everything else.
      const next = { ...state, signedIn: true, role: u.role, currentUserId: u.id };
      return { ...next, audit: [audit(next, "Signed in", u.name), ...state.audit] };
    }

    // A refresh resumes the session that is already open; it is not a fresh
    // login, so it writes no audit entry. Only "signIn" does that.
    case "restoreSession": {
      const u = state.users.find((x) => x.id === a.userId);
      if (!u) return state;
      return { ...state, signedIn: true, role: u.role, currentUserId: u.id };
    }

    case "signOut":
      return { ...state, signedIn: false, toasts: [] };

    case "reset": {
      const fresh = buildSeed(a.now);
      return {
        ...fresh,
        role: state.role,
        currentUserId: state.currentUserId,
        signedIn: state.signedIn,
        toasts: [],
        liveFeed: state.liveFeed,
        botPaused: [],
        seq: 0,
      };
    }

    case "toast":
      return { ...state, toasts: [...state.toasts, a.toast].slice(-4) };

    case "dismissToast":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== a.id) };

    case "toggleLive":
      return { ...state, liveFeed: !state.liveFeed };

    // -- the caller logs a call -------------------------------------------
    case "logCall": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      if (!lead) return state;
      const at = new Date(state.now).toISOString();
      const who = state.users.find((u) => u.id === state.currentUserId)!;

      const act: Activity = {
        id: nid(state, "act"),
        leadId: a.leadId,
        kind: "call",
        at,
        userId: state.currentUserId,
        outcome: a.outcome,
        durationSec: a.durationSec,
        summary: `${who.name} called — ${CALL_OUTCOME_LABEL[a.outcome].toLowerCase()}`,
        detail: a.notes || undefined,
      };

      const extra: Activity[] = [];
      let nextStage = lead.stage;
      // Reaching someone for the first time moves a new enquiry forward.
      if (lead.stage === "new") {
        nextStage = "followup";
        extra.push({
          id: nid(state, "act2"),
          leadId: a.leadId,
          kind: "stage_change",
          at,
          userId: state.currentUserId,
          fromStage: "new",
          toStage: "followup",
          summary: `Moved to ${STAGE_LABEL.followup}`,
        });
      }
      if (a.outcome === "not_interested") {
        nextStage = "lost";
        extra.push({
          id: nid(state, "act3"),
          leadId: a.leadId,
          kind: "stage_change",
          at,
          userId: state.currentUserId,
          fromStage: lead.stage,
          toStage: "lost",
          summary: "Closed — not proceeding",
        });
      }

      const connected = a.outcome === "connected";

      return {
        ...state,
        seq: state.seq + 3,
        activities: [...state.activities, act, ...extra],
        leads: state.leads.map((l) =>
          l.id === a.leadId
            ? {
                ...l,
                stage: nextStage,
                stageChangedAt: nextStage !== lead.stage ? at : l.stageChangedAt,
                lastContactAt: connected ? at : l.lastContactAt,
                nextFollowUpAt: a.nextFollowUpAt ?? l.nextFollowUpAt,
                isNew: false,
                lostReason: nextStage === "lost" ? "Not interested" : l.lostReason,
              }
            : l
        ),
        audit: [audit(state, "Logged a call", lead.name), ...state.audit],
      };
    }

    // -- counsellor saves the questionnaire --------------------------------
    case "saveCounselling": {
      const lead = state.leads.find((l) => l.id === a.record.leadId);
      if (!lead) return state;
      const at = a.record.at;
      const who = state.users.find((u) => u.id === a.record.counsellorId)!;
      const acts: Activity[] = [
        {
          id: nid(state, "act"),
          leadId: lead.id,
          kind: "counselling",
          at,
          userId: who.id,
          summary: `${who.name} completed pre-counselling`,
          detail: a.record.notes || `Interested in ${a.record.treatmentInterest}. ${a.record.readiness}.`,
        },
      ];
      let stage = lead.stage;
      if (lead.stage === "new" || lead.stage === "followup") {
        stage = "counselling";
        acts.push({
          id: nid(state, "actb"),
          leadId: lead.id,
          kind: "stage_change",
          at,
          userId: who.id,
          fromStage: lead.stage,
          toStage: "counselling",
          summary: `Moved to ${STAGE_LABEL.counselling}`,
        });
      }
      if (a.record.outcome === "Not proceeding") {
        stage = "lost";
        acts.push({
          id: nid(state, "actc"),
          leadId: lead.id,
          kind: "stage_change",
          at,
          userId: who.id,
          fromStage: lead.stage,
          toStage: "lost",
          summary: "Closed — not proceeding",
        });
      }

      return {
        ...state,
        seq: state.seq + 3,
        counselling: [...state.counselling.filter((c) => c.leadId !== lead.id), a.record],
        activities: [...state.activities, ...acts],
        leads: state.leads.map((l) =>
          l.id === lead.id
            ? { ...l, stage, stageChangedAt: at, counsellorId: who.id, lastContactAt: at, isNew: false }
            : l
        ),
        audit: [audit(state, "Completed pre-counselling", lead.name), ...state.audit],
      };
    }

    // -- booking --------------------------------------------------------------
    case "bookAppointment": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      if (!lead) return state;
      const at = new Date(state.now).toISOString();
      const appt: Appointment = {
        id: nid(state, "appt"),
        leadId: a.leadId,
        at: a.at,
        kind: a.kind,
        doctor: a.doctor,
        status: "booked",
        createdBy: state.currentUserId,
        note: a.note,
      };
      const when = new Date(a.at).toLocaleString("en-IN", {
        day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
      });

      const acts: Activity[] = [
        {
          id: nid(state, "act"),
          leadId: a.leadId,
          kind: "appointment",
          at,
          userId: state.currentUserId,
          summary: `Appointment booked for ${when} with ${a.doctor}`,
        },
      ];
      const msgs: WaMessage[] = [];
      if (lead.consentWhatsapp) {
        msgs.push({
          id: nid(state, "wa"),
          leadId: a.leadId,
          at: new Date(state.now + 2000).toISOString(),
          direction: "out",
          author: "bot",
          templateName: "appointment_confirmation",
          text: `Your appointment at Khushhi IVF is confirmed for ${when} with ${a.doctor}. Address: 5th Floor, Soham Pristine, Opp. Sindhu Bhavan Road, Thaltej, Ahmedabad. Reply 1 to confirm, 2 to reschedule.`,
        });
        acts.push({
          id: nid(state, "actw"),
          leadId: a.leadId,
          kind: "whatsapp_out",
          at: new Date(state.now + 2000).toISOString(),
          summary: "WhatsApp confirmation sent automatically",
        });
      }

      let stage = lead.stage;
      if (["new", "followup", "counselling"].includes(lead.stage)) {
        stage = "appointment";
        acts.push({
          id: nid(state, "acts"),
          leadId: a.leadId,
          kind: "stage_change",
          at,
          userId: state.currentUserId,
          fromStage: lead.stage,
          toStage: "appointment",
          summary: `Moved to ${STAGE_LABEL.appointment}`,
        });
      }

      const mrd = lead.mrd ?? `KIV-${1200 + state.leads.filter((l) => l.mrd).length}`;

      return {
        ...state,
        seq: state.seq + 4,
        appointments: [...state.appointments, appt],
        activities: [...state.activities, ...acts],
        messages: [...state.messages, ...msgs],
        leads: state.leads.map((l) =>
          l.id === a.leadId ? { ...l, stage, stageChangedAt: at, mrd, isNew: false } : l
        ),
        audit: [audit(state, "Booked an appointment", lead.name), ...state.audit],
      };
    }

    case "apptStatus": {
      const appt = state.appointments.find((x) => x.id === a.apptId);
      if (!appt) return state;
      const lead = state.leads.find((l) => l.id === appt.leadId);
      const at = new Date(state.now).toISOString();
      const label =
        a.status === "visited" ? "Marked as arrived at the front desk"
        : a.status === "no_show" ? "Did not come for the appointment"
        : a.status === "confirmed" ? "Patient confirmed the appointment"
        : a.status === "cancelled" ? "Appointment cancelled"
        : "Appointment updated";

      const acts: Activity[] = [
        { id: nid(state, "act"), leadId: appt.leadId, kind: "appointment_status", at, userId: state.currentUserId, summary: label },
      ];
      let leads = state.leads;
      if (a.status === "visited" && lead && lead.stage === "appointment") {
        acts.push({
          id: nid(state, "acts"), leadId: appt.leadId, kind: "stage_change", at,
          userId: state.currentUserId, fromStage: "appointment", toStage: "visited",
          summary: `Moved to ${STAGE_LABEL.visited}`,
        });
        leads = leads.map((l) => (l.id === appt.leadId ? { ...l, stage: "visited" as Stage, stageChangedAt: at, lastContactAt: at } : l));
      }

      return {
        ...state,
        seq: state.seq + 2,
        appointments: state.appointments.map((x) => (x.id === a.apptId ? { ...x, status: a.status } : x)),
        activities: [...state.activities, ...acts],
        leads,
        audit: [audit(state, label, lead?.name ?? "Appointment"), ...state.audit],
      };
    }

    // -- dragging a card on the pipeline ------------------------------------
    case "changeStage": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      if (!lead || lead.stage === a.toStage) return state;
      const at = new Date(state.now).toISOString();
      const act: Activity = {
        id: nid(state, "act"),
        leadId: a.leadId,
        kind: "stage_change",
        at,
        userId: state.currentUserId,
        fromStage: lead.stage,
        toStage: a.toStage,
        summary: a.toStage === "lost" ? "Closed — not proceeding" : `Moved to ${STAGE_LABEL[a.toStage]}`,
        detail: a.lostReason,
      };
      return {
        ...state,
        seq: state.seq + 1,
        activities: [...state.activities, act],
        leads: state.leads.map((l) =>
          l.id === a.leadId
            ? { ...l, stage: a.toStage, stageChangedAt: at, lostReason: a.lostReason ?? l.lostReason, isNew: false }
            : l
        ),
        audit: [audit(state, `Moved to ${STAGE_LABEL[a.toStage]}`, lead.name), ...state.audit],
      };
    }

    case "assign": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      const who = state.users.find((u) => u.id === a.callerId);
      if (!lead || !who) return state;
      const at = new Date(state.now).toISOString();
      return {
        ...state,
        seq: state.seq + 1,
        activities: [
          ...state.activities,
          { id: nid(state, "act"), leadId: a.leadId, kind: "assigned", at, userId: state.currentUserId, summary: `Given to ${who.name} to call` },
        ],
        leads: state.leads.map((l) => (l.id === a.leadId ? { ...l, callerId: a.callerId } : l)),
        audit: [audit(state, `Assigned to ${who.name}`, lead.name), ...state.audit],
      };
    }

    case "note": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      if (!lead) return state;
      const at = new Date(state.now).toISOString();
      const who = state.users.find((u) => u.id === state.currentUserId)!;
      return {
        ...state,
        seq: state.seq + 1,
        activities: [
          ...state.activities,
          { id: nid(state, "act"), leadId: a.leadId, kind: "note", at, userId: who.id, summary: `${who.name} added a note`, detail: a.text },
        ],
        audit: [audit(state, "Added a note", lead.name), ...state.audit],
      };
    }

    case "sendWa": {
      const lead = state.leads.find((l) => l.id === a.leadId);
      if (!lead) return state;
      const at = new Date(state.now).toISOString();
      return {
        ...state,
        seq: state.seq + 2,
        messages: [
          ...state.messages,
          { id: nid(state, "wa"), leadId: a.leadId, at, direction: "out", author: "staff", userId: state.currentUserId, text: a.text, templateName: a.templateName },
        ],
        activities: [
          ...state.activities,
          { id: nid(state, "act"), leadId: a.leadId, kind: "whatsapp_out", at, userId: state.currentUserId, summary: "Sent a WhatsApp message", detail: a.text },
        ],
        botPaused: state.botPaused.includes(a.leadId) ? state.botPaused : [...state.botPaused, a.leadId],
        leads: state.leads.map((l) => (l.id === a.leadId ? { ...l, lastContactAt: at } : l)),
        audit: [audit(state, "Sent a WhatsApp message", lead.name), ...state.audit],
      };
    }

    case "toggleBot":
      return {
        ...state,
        botPaused: state.botPaused.includes(a.leadId)
          ? state.botPaused.filter((x) => x !== a.leadId)
          : [...state.botPaused, a.leadId],
      };

    // -- someone types an enquiry in by hand (walk-in, phone call) ----------
    case "addLead": {
      // `state.now` is the display clock, and it only ticks every 30 seconds so
      // that "2 hours ago" stays honest without re-rendering constantly. It is
      // the wrong thing to stamp a new record with: the live feed stamps with
      // the real clock, so a hand-entered enquiry could be dated behind
      // enquiries that arrived before it and sink down a newest-first list.
      // Take the real clock, and pull the display clock along with it.
      const nowMs = Math.max(state.now, Date.now());
      const at = new Date(nowMs).toISOString();
      const existing = state.leads.find(
        (l) => l.phone.replace(/\D/g, "").slice(-10) === a.input.phone.replace(/\D/g, "").slice(-10)
      );
      // The proposal calls for duplicates to be merged on phone number.
      if (existing) {
        return {
          ...state,
          now: nowMs,
          seq: state.seq + 1,
          activities: [
            ...state.activities,
            {
              id: nid(state, "act"),
              leadId: existing.id,
              kind: "note",
              at,
              userId: state.currentUserId,
              summary: "Enquired again — merged into this record",
              detail: a.input.note || `Came in again through ${a.input.source}.`,
            },
          ],
          toasts: [
            ...state.toasts,
            {
              id: `t-${Date.now()}`,
              title: "This number already exists",
              body: `Merged into ${existing.name}'s record instead of creating a duplicate.`,
              tone: "warn" as const,
              href: `/enquiries/${existing.id}`,
            },
          ].slice(-4),
        };
      }

      const counts = CALLERS.map((c) => state.leads.filter((l) => l.callerId === c.id).length);
      const caller = a.input.callerId ?? CALLERS[counts.indexOf(Math.min(...counts))].id;
      const leadId = `lead-man-${Date.now().toString(36)}`;

      const lead: Lead = {
        id: leadId,
        name: a.input.name,
        partnerName: a.input.partnerName,
        phone: a.input.phone,
        city: a.input.city,
        language: a.input.language,
        source: a.input.source,
        createdAt: at,
        stage: "new",
        stageChangedAt: at,
        callerId: caller,
        consentWhatsapp: true,
        isNew: true,
        nextFollowUpAt: new Date(nowMs + 2 * 60 * 60 * 1000).toISOString(),
      };

      const acts: Activity[] = [
        { id: nid(state, "act"), leadId, kind: "lead_created", at, userId: state.currentUserId, summary: `Entered by hand by ${state.users.find((u) => u.id === state.currentUserId)!.name}`, detail: a.input.note },
        { id: nid(state, "act2"), leadId, kind: "assigned", at, userId: state.currentUserId, summary: `Given to ${state.users.find((u) => u.id === caller)!.name} to call` },
      ];

      return {
        ...state,
        now: nowMs,
        seq: state.seq + 3,
        leads: [lead, ...state.leads],
        activities: [...state.activities, ...acts],
        audit: [audit(state, "Added an enquiry by hand", lead.name), ...state.audit],
        toasts: [
          ...state.toasts,
          { id: `t-${Date.now()}`, title: "Enquiry added", body: `${lead.name} is now in the list and assigned to a caller.`, tone: "good" as const, href: `/enquiries/${leadId}` },
        ].slice(-4),
      };
    }

    // -- a brand new enquiry lands while you are watching -------------------
    case "liveLead": {
      const counts = CALLERS.map((c) => state.leads.filter((l) => l.callerId === c.id).length);
      const nextCaller = CALLERS[counts.indexOf(Math.min(...counts))];
      const { lead, activities } = makeLiveLead(a.now, nextCaller.id);
      return {
        ...state,
        seq: state.seq + 3,
        leads: [lead, ...state.leads],
        activities: [...state.activities, ...activities.map((x, i) => ({ id: nid(state, `actl${i}`), ...x }))],
        toasts: [
          ...state.toasts,
          {
            id: `t-${a.now}`,
            title: "New enquiry just came in",
            body: `${lead.name} from a Facebook ad · given to ${nextCaller.name}`,
            tone: "brand" as const,
            href: `/enquiries/${lead.id}`,
          },
        ].slice(-4),
      };
    }

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------

interface Ctx {
  s: State;
  dispatch: React.Dispatch<Action>;
  me: User;
  toast: (t: Omit<Toast, "id">) => void;
}

const StoreCtx = createContext<Ctx | null>(null);

/** Only the signed-in user id is kept between visits. */
const SESSION_KEY = "khushi-crm.session";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [state, dispatch] = useReducer(reducer, null, (): State => {
    const now = Date.now();
    return {
      ...buildSeed(now),
      role: "admin",
      currentUserId: "u-admin",
      toasts: [],
      liveFeed: true,
      botPaused: [],
      seq: 0,
      signedIn: false,
    };
  });

  // Who is signed in survives a refresh. Nothing else does, and nothing
  // else should: the demo data is rebuilt on every load, so persisting a
  // lead id or a filter would point at records that no longer exist. Only
  // the user id is stored, and it is checked against the staff list before
  // it is trusted.
  useEffect(() => {
    try {
      const id = window.localStorage.getItem(SESSION_KEY);
      if (id) dispatch({ type: "restoreSession", userId: id });
    } catch {
      // private mode, or storage is full or blocked — just show the login
    }
    setMounted(true);
  }, []);

  // Mirror the session out. Runs after mount so it never clobbers the stored
  // id with the signed-out initial state during hydration.
  useEffect(() => {
    if (!mounted) return;
    try {
      if (state.signedIn) window.localStorage.setItem(SESSION_KEY, state.currentUserId);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // not being able to remember the login is not worth breaking the app
    }
  }, [mounted, state.signedIn, state.currentUserId]);

  // keep "2 hours ago" honest
  useEffect(() => {
    const t = setInterval(() => dispatch({ type: "tick", now: Date.now() }), 30_000);
    return () => clearInterval(t);
  }, []);

  // the live feed: a new Meta lead drops in now and then
  const liveRef = useRef(state.liveFeed);
  liveRef.current = state.liveFeed;
  // The feed is there to show that enquiries arrive on their own, which takes
  // a handful of them. It stops after that: an app left open for an hour
  // before a meeting would otherwise bury the real demo data under ~85 new
  // leads and skew every chart for the current month.
  const injected = useRef(0);
  const LIVE_LEAD_LIMIT = 12;
  useEffect(() => {
    const t = setInterval(() => {
      if (!liveRef.current) return;
      if (injected.current >= LIVE_LEAD_LIMIT) return;
      injected.current += 1;
      dispatch({ type: "liveLead", now: Date.now() });
    }, 42_000);
    return () => clearInterval(t);
  }, []);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    dispatch({ type: "toast", toast: { ...t, id: `t-${Date.now()}-${Math.random()}` } });
  }, []);

  const me = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId)!,
    [state.users, state.currentUserId]
  );

  const value = useMemo(() => ({ s: state, dispatch, me, toast }), [state, me, toast]);

  if (!mounted) return <Loader />;

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
