// ---------------------------------------------------------------------------
// Every figure shown anywhere in the product is computed here, from the same
// activity records. Nothing is hard-coded, so when a caller logs a call or a
// card is dragged across the pipeline, the dashboard, the campaign report and
// the leaderboards all move together.
// ---------------------------------------------------------------------------

import {
  Activity,
  Appointment,
  Campaign,
  Lead,
  Role,
  Source,
  Stage,
  STAGE_ORDER,
  User,
  WaMessage,
  LOST_REASONS,
} from "./types";
import { can } from "./rbac";

export interface Data {
  leads: Lead[];
  activities: Activity[];
  appointments: Appointment[];
  messages: WaMessage[];
  campaigns: Campaign[];
  adSets: { id: string; campaignId: string; name: string }[];
  ads: { id: string; adSetId: string; name: string; spend: number }[];
  users: User[];
  now: number;
}

const DAY = 86_400_000;

// --- visibility ------------------------------------------------------------

/** What this role is allowed to see. Callers only get their own list. */
export function visibleLeads(d: Data, role: Role, userId: string): Lead[] {
  if (can(role, "view.enquiries.all")) return d.leads;
  if (can(role, "view.enquiries.own")) return d.leads.filter((l) => l.callerId === userId);
  // front desk works from appointments, not the enquiry list
  const ids = new Set(d.appointments.map((a) => a.leadId));
  return d.leads.filter((l) => ids.has(l.id));
}

export const leadById = (d: Data, id: string) => d.leads.find((l) => l.id === id);

export const activitiesFor = (d: Data, leadId: string) =>
  d.activities.filter((a) => a.leadId === leadId).sort((a, b) => +new Date(b.at) - +new Date(a.at));

export const messagesFor = (d: Data, leadId: string) =>
  d.messages.filter((m) => m.leadId === leadId).sort((a, b) => +new Date(a.at) - +new Date(b.at));

export const appointmentsFor = (d: Data, leadId: string) =>
  d.appointments.filter((a) => a.leadId === leadId).sort((a, b) => +new Date(b.at) - +new Date(a.at));

export const callsFor = (d: Data, leadId: string) =>
  d.activities.filter((a) => a.leadId === leadId && a.kind === "call").sort((a, b) => +new Date(b.at) - +new Date(a.at));

export const userById = (d: Data, id?: string) => (id ? d.users.find((u) => u.id === id) : undefined);

// --- the funnel ------------------------------------------------------------

export function stageCounts(leads: Lead[]) {
  const m = {} as Record<Stage, number>;
  ([...STAGE_ORDER, "lost"] as Stage[]).forEach((s) => (m[s] = 0));
  leads.forEach((l) => (m[l.stage] = (m[l.stage] ?? 0) + 1));
  return m;
}

/** A lead "reached" a stage if it is there now or has moved past it. */
export function reached(lead: Lead, stage: Stage) {
  if (lead.stage === "lost") {
    // use its furthest recorded point instead
    return false;
  }
  return STAGE_ORDER.indexOf(lead.stage) >= STAGE_ORDER.indexOf(stage);
}

/** Furthest stage a lead ever got to, including ones that later went cold. */
export function furthestStage(d: Data, lead: Lead): Stage {
  if (lead.stage !== "lost") return lead.stage;
  let best: Stage = "new";
  d.activities
    .filter((a) => a.leadId === lead.id && a.kind === "stage_change" && a.toStage && a.toStage !== "lost")
    .forEach((a) => {
      if (STAGE_ORDER.indexOf(a.toStage!) > STAGE_ORDER.indexOf(best)) best = a.toStage!;
    });
  return best;
}

export function reachedCount(d: Data, leads: Lead[], stage: Stage) {
  const idx = STAGE_ORDER.indexOf(stage);
  return leads.filter((l) => STAGE_ORDER.indexOf(furthestStage(d, l)) >= idx).length;
}

// --- headline numbers ------------------------------------------------------

export interface Headline {
  total: number;
  newThisMonth: number;
  newToday: number;
  contacted: number;
  contactRate: number;
  appointments: number;
  visits: number;
  treatments: number;
  conversionRate: number;
  spend: number;
  costPerLead: number;
  costPerTreatment: number;
  prevMonthLeads: number;
  prevMonthTreatments: number;
}

export function headline(d: Data, leads: Lead[]): Headline {
  const now = d.now;
  const monthStart = new Date(now);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const prevStart = new Date(monthStart);
  prevStart.setMonth(prevStart.getMonth() - 1);
  const todayStart = new Date(now).setHours(0, 0, 0, 0);

  const ids = new Set(leads.map((l) => l.id));
  const calls = d.activities.filter((a) => a.kind === "call" && ids.has(a.leadId));
  const contactedIds = new Set(calls.filter((c) => c.outcome === "connected").map((c) => c.leadId));

  const newThisMonth = leads.filter((l) => +new Date(l.createdAt) >= +monthStart).length;
  const prevMonthLeads = leads.filter((l) => {
    const t = +new Date(l.createdAt);
    return t >= +prevStart && t < +monthStart;
  }).length;

  const treatments = reachedCount(d, leads, "treatment");
  const prevMonthTreatments = leads.filter((l) => {
    const t = +new Date(l.stageChangedAt);
    return l.stage === "treatment" && t >= +prevStart && t < +monthStart;
  }).length;

  const spend = totalSpend(d, leads);

  return {
    total: leads.length,
    newThisMonth,
    newToday: leads.filter((l) => +new Date(l.createdAt) >= todayStart).length,
    contacted: contactedIds.size,
    contactRate: leads.length ? (contactedIds.size / leads.length) * 100 : 0,
    appointments: reachedCount(d, leads, "appointment"),
    visits: reachedCount(d, leads, "visited"),
    treatments,
    conversionRate: leads.length ? (treatments / leads.length) * 100 : 0,
    spend,
    costPerLead: leads.filter((l) => l.source === "meta").length
      ? spend / leads.filter((l) => l.source === "meta").length
      : 0,
    costPerTreatment: treatments ? spend / treatments : 0,
    prevMonthLeads,
    prevMonthTreatments,
  };
}

/**
 * Numbers for a date window, counted the way a clinic actually talks about
 * them: enquiries *received* in the window, and appointments and treatments
 * that *happened* in the window — not the eventual fate of that month's
 * enquiries, which for IVF would take months to settle.
 */
export interface WindowMetrics {
  newLeads: number;
  reached: number;
  reachedRate: number;
  booked: number;
  visited: number;
  treatments: number;
}

export function windowMetrics(d: Data, leads: Lead[], from: number, to: number): WindowMetrics {
  const ids = new Set(leads.map((l) => l.id));
  const inWin = (t: string) => {
    const v = +new Date(t);
    return v >= from && v < to;
  };

  const cohort = leads.filter((l) => inWin(l.createdAt));
  const cohortIds = new Set(cohort.map((l) => l.id));
  const reached = new Set(
    d.activities
      .filter((a) => a.kind === "call" && a.outcome === "connected" && cohortIds.has(a.leadId))
      .map((a) => a.leadId)
  ).size;

  const events = d.activities.filter((a) => ids.has(a.leadId) && inWin(a.at));

  return {
    newLeads: cohort.length,
    reached,
    reachedRate: cohort.length ? (reached / cohort.length) * 100 : 0,
    booked: events.filter((a) => a.kind === "appointment").length,
    visited: events.filter((a) => a.kind === "stage_change" && a.toStage === "visited").length,
    treatments: events.filter((a) => a.kind === "stage_change" && a.toStage === "treatment").length,
  };
}

/** Ad spend attributed to the slice of leads in view. */
function totalSpend(d: Data, leads: Lead[]) {
  const metaLeads = leads.filter((l) => l.source === "meta");
  const adIds = new Set(metaLeads.map((l) => l.adId));
  return d.ads.filter((a) => adIds.has(a.id)).reduce((s, a) => s + a.spend, 0);
}

// --- monthly series for the bar chart -------------------------------------

export function monthlySeries(d: Data, leads: Lead[], months = 6) {
  const out: { month: string; leads: number; treatments: number; key: string }[] = [];
  const base = new Date(d.now);
  base.setDate(1);
  base.setHours(0, 0, 0, 0);

  for (let i = months - 1; i >= 0; i--) {
    const start = new Date(base);
    start.setMonth(start.getMonth() - i);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 1);
    const inRange = (t: string) => {
      const v = +new Date(t);
      return v >= +start && v < +end;
    };
    out.push({
      key: `${start.getFullYear()}-${start.getMonth()}`,
      month: start.toLocaleDateString("en-IN", { month: "short" }),
      leads: leads.filter((l) => inRange(l.createdAt)).length,
      treatments: leads.filter((l) => l.stage === "treatment" && inRange(l.stageChangedAt)).length,
    });
  }
  return out;
}

export function dailySeries(d: Data, leads: Lead[], days = 14) {
  const out: { day: string; leads: number; calls: number }[] = [];
  const todayStart = new Date(d.now).setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const start = todayStart - i * DAY;
    const end = start + DAY;
    out.push({
      day: new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      leads: leads.filter((l) => {
        const t = +new Date(l.createdAt);
        return t >= start && t < end;
      }).length,
      calls: d.activities.filter((a) => {
        const t = +new Date(a.at);
        return a.kind === "call" && t >= start && t < end;
      }).length,
    });
  }
  return out;
}

// --- by source -------------------------------------------------------------

export function bySource(d: Data, leads: Lead[]) {
  const sources: Source[] = ["meta", "whatsapp", "website", "phone", "walkin"];
  return sources
    .map((s) => {
      const ls = leads.filter((l) => l.source === s);
      return {
        source: s,
        leads: ls.length,
        treatments: reachedCount(d, ls, "treatment"),
        appointments: reachedCount(d, ls, "appointment"),
        rate: ls.length ? (reachedCount(d, ls, "treatment") / ls.length) * 100 : 0,
      };
    })
    .filter((r) => r.leads > 0)
    .sort((a, b) => b.leads - a.leads);
}

// --- campaigns -------------------------------------------------------------

export interface CampaignRow {
  id: string;
  name: string;
  platform: string;
  status: string;
  spend: number;
  leads: number;
  contacted: number;
  contactRate: number;
  appointments: number;
  visits: number;
  treatments: number;
  costPerLead: number;
  costPerTreatment: number;
  conversionRate: number;
}

function rollup(d: Data, leads: Lead[], spend: number, meta: { id: string; name: string; platform?: string; status?: string }): CampaignRow {
  const ids = new Set(leads.map((l) => l.id));
  const connected = new Set(
    d.activities.filter((a) => a.kind === "call" && a.outcome === "connected" && ids.has(a.leadId)).map((a) => a.leadId)
  );
  const treatments = reachedCount(d, leads, "treatment");
  return {
    id: meta.id,
    name: meta.name,
    platform: meta.platform ?? "",
    status: meta.status ?? "",
    spend,
    leads: leads.length,
    contacted: connected.size,
    contactRate: leads.length ? (connected.size / leads.length) * 100 : 0,
    appointments: reachedCount(d, leads, "appointment"),
    visits: reachedCount(d, leads, "visited"),
    treatments,
    costPerLead: leads.length ? spend / leads.length : 0,
    costPerTreatment: treatments ? spend / treatments : 0,
    conversionRate: leads.length ? (treatments / leads.length) * 100 : 0,
  };
}

export function campaignRows(d: Data, leads: Lead[]): CampaignRow[] {
  return d.campaigns
    .map((c) => {
      const setIds = d.adSets.filter((s) => s.campaignId === c.id).map((s) => s.id);
      const adIds = d.ads.filter((a) => setIds.includes(a.adSetId)).map((a) => a.id);
      const spend = d.ads.filter((a) => adIds.includes(a.id)).reduce((s, a) => s + a.spend, 0);
      const ls = leads.filter((l) => l.campaignId === c.id);
      return rollup(d, ls, spend, { id: c.id, name: c.name, platform: c.platform, status: c.status });
    })
    .sort((a, b) => b.leads - a.leads);
}

export function adSetRows(d: Data, leads: Lead[], campaignId: string): CampaignRow[] {
  return d.adSets
    .filter((s) => s.campaignId === campaignId)
    .map((s) => {
      const adIds = d.ads.filter((a) => a.adSetId === s.id).map((a) => a.id);
      const spend = d.ads.filter((a) => adIds.includes(a.id)).reduce((x, a) => x + a.spend, 0);
      const ls = leads.filter((l) => l.adSetId === s.id);
      return rollup(d, ls, spend, { id: s.id, name: s.name });
    })
    .sort((a, b) => b.leads - a.leads);
}

export function adRows(d: Data, leads: Lead[], adSetId: string): CampaignRow[] {
  return d.ads
    .filter((a) => a.adSetId === adSetId)
    .map((a) => rollup(d, leads.filter((l) => l.adId === a.id), a.spend, { id: a.id, name: a.name }))
    .sort((x, y) => y.leads - x.leads);
}

// --- team performance ------------------------------------------------------

export interface CallerRow {
  user: User;
  assigned: number;
  calls: number;
  connected: number;
  contactRate: number;
  appointments: number;
  treatments: number;
  avgCallSec: number;
  overdue: number;
}

export function callerRows(d: Data, leads: Lead[]): CallerRow[] {
  // Calls must be counted only against the enquiries in view, or a 30-day
  // window gets credited with every call the caller has ever made.
  const inScope = new Set(leads.map((l) => l.id));
  return d.users
    .filter((u) => u.role === "caller")
    .map((u) => {
      const mine = leads.filter((l) => l.callerId === u.id);
      const calls = d.activities.filter((a) => a.kind === "call" && a.userId === u.id && inScope.has(a.leadId));
      const connected = calls.filter((c) => c.outcome === "connected");
      const connectedLeads = new Set(connected.map((c) => c.leadId));
      const totalSec = calls.reduce((s, c) => s + (c.durationSec ?? 0), 0);
      return {
        user: u,
        assigned: mine.length,
        calls: calls.length,
        connected: connected.length,
        contactRate: mine.length ? (connectedLeads.size / mine.length) * 100 : 0,
        appointments: reachedCount(d, mine, "appointment"),
        treatments: reachedCount(d, mine, "treatment"),
        avgCallSec: calls.length ? Math.round(totalSec / calls.length) : 0,
        overdue: mine.filter((l) => l.nextFollowUpAt && +new Date(l.nextFollowUpAt) < d.now && !["treatment", "lost", "visited"].includes(l.stage)).length,
      };
    })
    .sort((a, b) => b.treatments - a.treatments || b.contactRate - a.contactRate);
}

export interface CounsellorRow {
  user: User;
  sessions: number;
  bookings: number;
  treatments: number;
  bookingRate: number;
}

export function counsellorRows(d: Data, leads: Lead[], counselling: { leadId: string; counsellorId: string; outcome: string }[]): CounsellorRow[] {
  return d.users
    .filter((u) => u.role === "counsellor")
    .map((u) => {
      const scope = new Set(leads.map((l) => l.id));
      const recs = counselling.filter((c) => c.counsellorId === u.id && scope.has(c.leadId));
      const ids = new Set(recs.map((r) => r.leadId));
      const mine = leads.filter((l) => ids.has(l.id));
      const bookings = reachedCount(d, mine, "appointment");
      return {
        user: u,
        sessions: recs.length,
        bookings,
        treatments: reachedCount(d, mine, "treatment"),
        bookingRate: recs.length ? (bookings / recs.length) * 100 : 0,
      };
    })
    .sort((a, b) => b.treatments - a.treatments);
}

// --- drop-off and lost reasons --------------------------------------------

export function funnelRows(d: Data, leads: Lead[]) {
  const labels: Record<Stage, string> = {
    new: "Enquiries received",
    followup: "Reached by a caller",
    counselling: "Pre-counselling done",
    appointment: "Appointment booked",
    visited: "Came to the clinic",
    treatment: "Treatment started",
    lost: "",
  };
  const rows = STAGE_ORDER.map((s) => ({
    stage: s,
    label: labels[s],
    count: reachedCount(d, leads, s),
  }));
  return rows.map((r, i) => ({
    ...r,
    pctOfTop: rows[0].count ? (r.count / rows[0].count) * 100 : 0,
    dropped: i === 0 ? 0 : rows[i - 1].count - r.count,
    dropPct: i === 0 || !rows[i - 1].count ? 0 : ((rows[i - 1].count - r.count) / rows[i - 1].count) * 100,
  }));
}

export function lostReasonRows(leads: Lead[]) {
  const lost = leads.filter((l) => l.stage === "lost");
  const map = new Map<string, number>();
  lost.forEach((l) => {
    const key = l.lostReason ?? "unreachable";
    map.set(key, (map.get(key) ?? 0) + 1);
  });
  return Array.from(map.entries())
    .map(([k, n]) => ({
      key: k,
      label: LOST_REASONS.find((r) => r.value === k)?.label ?? k,
      count: n,
      pct: lost.length ? (n / lost.length) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

// --- work queues -----------------------------------------------------------

export interface AttentionItem {
  lead: Lead;
  reason: string;
  severity: "high" | "medium";
  minutes: number;
}

/** The "what needs me right now" list — the thing a caller opens on. */
export function needsAttention(d: Data, leads: Lead[]): AttentionItem[] {
  const out: AttentionItem[] = [];
  for (const l of leads) {
    if (["treatment", "lost", "visited"].includes(l.stage)) continue;
    const ageMin = (d.now - +new Date(l.createdAt)) / 60000;
    const hasCall = d.activities.some((a) => a.leadId === l.id && a.kind === "call");

    if (l.stage === "new" && !hasCall && ageMin > 120) {
      out.push({ lead: l, reason: "New enquiry, nobody has called yet", severity: ageMin > 480 ? "high" : "medium", minutes: ageMin });
    } else if (l.nextFollowUpAt && +new Date(l.nextFollowUpAt) < d.now) {
      const late = (d.now - +new Date(l.nextFollowUpAt)) / 60000;
      out.push({ lead: l, reason: "Follow-up call is overdue", severity: late > 1440 ? "high" : "medium", minutes: late });
    }
  }
  return out.sort((a, b) => (a.severity === b.severity ? b.minutes - a.minutes : a.severity === "high" ? -1 : 1));
}

export function dueToday(d: Data, leads: Lead[]) {
  const start = new Date(d.now).setHours(0, 0, 0, 0);
  const end = start + DAY;
  return leads
    .filter((l) => l.nextFollowUpAt && +new Date(l.nextFollowUpAt) >= start && +new Date(l.nextFollowUpAt) < end)
    .sort((a, b) => +new Date(a.nextFollowUpAt!) - +new Date(b.nextFollowUpAt!));
}

export function appointmentsOn(d: Data, dayStart: number, leads?: Lead[]) {
  const ids = leads ? new Set(leads.map((l) => l.id)) : null;
  return d.appointments
    .filter((a) => {
      const t = +new Date(a.at);
      return t >= dayStart && t < dayStart + DAY && (!ids || ids.has(a.leadId));
    })
    .sort((a, b) => +new Date(a.at) - +new Date(b.at));
}

export function upcomingAppointments(d: Data, leads: Lead[], limit = 6) {
  const ids = new Set(leads.map((l) => l.id));
  return d.appointments
    .filter((a) => ids.has(a.leadId) && +new Date(a.at) >= d.now && !["cancelled"].includes(a.status))
    .sort((a, b) => +new Date(a.at) - +new Date(b.at))
    .slice(0, limit);
}

// --- WhatsApp --------------------------------------------------------------

export interface Thread {
  leadId: string;
  lead: Lead;
  last: WaMessage;
  count: number;
  unread: boolean;
  botHandled: boolean;
}

export function threads(d: Data, leads: Lead[], botPaused: string[]): Thread[] {
  const ids = new Set(leads.map((l) => l.id));
  const byLead = new Map<string, WaMessage[]>();
  d.messages.forEach((m) => {
    if (!ids.has(m.leadId)) return;
    const arr = byLead.get(m.leadId) ?? [];
    arr.push(m);
    byLead.set(m.leadId, arr);
  });

  return Array.from(byLead.entries())
    .map(([leadId, msgs]) => {
      msgs.sort((a, b) => +new Date(a.at) - +new Date(b.at));
      const last = msgs[msgs.length - 1];
      return {
        leadId,
        lead: d.leads.find((l) => l.id === leadId)!,
        last,
        count: msgs.length,
        unread: last.direction === "in",
        botHandled: !botPaused.includes(leadId) && !msgs.some((m) => m.author === "staff"),
      };
    })
    .filter((t) => t.lead)
    .sort((a, b) => +new Date(b.last.at) - +new Date(a.last.at));
}

// --- patients --------------------------------------------------------------

/** A "patient" is a lead that got as far as booking an appointment. */
export function patients(d: Data, leads: Lead[]) {
  return leads
    .filter((l) => !!l.mrd)
    .sort((a, b) => +new Date(b.stageChangedAt) - +new Date(a.stageChangedAt));
}
