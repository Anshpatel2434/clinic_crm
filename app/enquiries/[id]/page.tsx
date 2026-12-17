"use client";

import clsx from "clsx";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ClipboardList,
  Flag,
  History,
  MessageCircle,
  PhoneCall,
  Plus,
  UserCog,
} from "lucide-react";
import { useStore } from "@/lib/store";
import {
  activitiesFor,
  appointmentsFor,
  callsFor,
  leadById,
  messagesFor,
  userById,
} from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { LOST_REASONS, Stage, STAGE_HELP, STAGE_LABEL, STAGE_ORDER, SOURCE_LABEL } from "@/lib/types";
import { ago, dateFull, dateTime, dueIn, timeOf } from "@/lib/format";
import { Avatar, Button, Card, CardHead, EmptyState, Hint, Pill } from "@/components/ui/base";
import { Fact, SectionLabel, Tabs } from "@/components/ui/layout";
import { ApptStatusBadge, OutcomeBadge, SourceBadge, StageBadge, STAGE_DOT } from "@/components/ui/badges";
import { CallRecording } from "@/components/leads/CallRecording";
import { Timeline } from "@/components/leads/Timeline";
import { CallModal } from "@/components/leads/CallModal";
import { CounsellingPanel } from "@/components/leads/Counselling";
import { BookAppointmentModal } from "@/components/leads/BookAppointmentModal";
import { Thread } from "@/components/whatsapp/Thread";
import { Modal } from "@/components/ui/Modal";
import { ChoiceGroup, Field, Select, Textarea } from "@/components/ui/form";

type Tab = "overview" | "calls" | "counselling" | "appointments" | "messages";

export default function LeadPage() {
  const params = useParams<{ id: string }>();
  const { s, dispatch, toast } = useStore();
  const [tab, setTab] = useState<Tab>("overview");
  const [calling, setCalling] = useState(false);
  const [booking, setBooking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [noting, setNoting] = useState(false);

  const lead = leadById(s, params.id);

  const acts = useMemo(() => (lead ? activitiesFor(s, lead.id) : []), [s, lead]);
  const calls = useMemo(() => (lead ? callsFor(s, lead.id) : []), [s, lead]);
  const appts = useMemo(() => (lead ? appointmentsFor(s, lead.id) : []), [s, lead]);
  const msgs = useMemo(() => (lead ? messagesFor(s, lead.id) : []), [s, lead]);

  if (!lead) {
    return (
      <Card>
        <EmptyState
          icon={History}
          title="This enquiry no longer exists"
          body="It may have been reset with the demo data."
          action={<Button href="/enquiries" variant="primary">Back to enquiries</Button>}
        />
      </Card>
    );
  }

  const caller = userById(s, lead.callerId);
  const counsellor = userById(s, lead.counsellorId);
  const campaign = s.campaigns.find((c) => c.id === lead.campaignId);
  const ad = s.ads.find((a) => a.id === lead.adId);
  const nextAppt = appts.find((a) => +new Date(a.at) >= s.now && a.status !== "cancelled");
  const overdue = lead.nextFollowUpAt && +new Date(lead.nextFollowUpAt) < s.now;

  const nextStep = describeNextStep(lead.stage, !!nextAppt);

  return (
    <>
      <Link href="/enquiries" className="mb-4 inline-flex items-center gap-1.5 text-caption font-medium text-ink-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All enquiries
      </Link>

      {/* ---- identity ---------------------------------------------------- */}
      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
          <Avatar initials={lead.name.slice(0, 2).toUpperCase()} tone="bg-brand-500" size="lg" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-h2 font-semibold leading-tight tracking-[-0.02em] text-ink">{lead.name}</h1>
              {lead.mrd && <Pill tone="dark">{lead.mrd}</Pill>}
              {lead.isNew && <Pill tone="brand" dot>Just arrived</Pill>}
            </div>
            <p className="mt-1 text-label text-ink-muted">
              {lead.phone}
              <span className="mx-2 text-line">·</span>
              {lead.city}
              <span className="mx-2 text-line">·</span>
              Speaks {lead.language}
              {lead.partnerName && (
                <>
                  <span className="mx-2 text-line">·</span>
                  Partner: {lead.partnerName}
                </>
              )}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <StageBadge stage={lead.stage} />
              <SourceBadge source={lead.source} />
              <span className="text-caption text-ink-faint">Enquired {ago(lead.createdAt, s.now)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {can(s.role, "do.logcall") && (
              <Button variant="primary" icon={PhoneCall} onClick={() => setCalling(true)}>
                Call now
              </Button>
            )}
            <Button icon={MessageCircle} onClick={() => setTab("messages")}>
              WhatsApp
            </Button>
            {can(s.role, "do.bookappt") && (
              <Button icon={CalendarPlus} onClick={() => setBooking(true)}>
                Book appointment
              </Button>
            )}
            {can(s.role, "do.changestage") && (
              <Button icon={Flag} onClick={() => setMoving(true)}>
                Move stage
              </Button>
            )}
          </div>
        </div>

        {/* next step strip */}
        <div
          className={clsx(
            "flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t px-5 py-3",
            overdue ? "border-bad-500/20 bg-bad-50" : "border-line bg-sunken"
          )}
        >
          <span className={clsx("text-caption font-semibold uppercase tracking-wider", overdue ? "text-bad-700" : "text-ink-faint")}>
            What happens next
          </span>
          <span className={clsx("text-label", overdue ? "font-medium text-bad-700" : "text-ink-muted")}>{nextStep}</span>
          {lead.nextFollowUpAt && (
            <span className={clsx("ml-auto text-caption font-medium", overdue ? "text-bad-700" : "text-ink-muted")}>
              {dueIn(lead.nextFollowUpAt, s.now)}
            </span>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* ---- left: work area ------------------------------------------
            The rail used to stack four cards and ran to twice the height of
            the work area, leaving the page ending in half a screen of white.
            The two reference cards — who she is, where she came from — are
            read, not worked in, so they sit under the work area as a pair.
            That puts roughly the same amount on each side and the page ends
            where the content does. */}
        <div className="min-w-0 xl:col-span-8">
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            className="mb-3"
            tabs={[
              { value: "overview", label: "Overview", icon: History },
              { value: "calls", label: "Calls", icon: PhoneCall, count: calls.length },
              { value: "counselling", label: "Pre-counselling", icon: ClipboardList },
              { value: "appointments", label: "Appointments", icon: CalendarPlus, count: appts.length },
              { value: "messages", label: "Messages", icon: MessageCircle, count: msgs.length },
            ]}
          />

          {tab === "overview" && (
            <Card>
              <CardHead
                title="Everything that has happened"
                hint="Newest first. Nothing is lost between teams."
                right={
                  <Button size="sm" icon={Plus} onClick={() => setNoting(true)}>
                    Add a note
                  </Button>
                }
              />
              <div className="px-5 pb-5 pt-4">
                <Timeline items={acts} />
              </div>
            </Card>
          )}

          {tab === "calls" && (
            <div className="space-y-4">
              <Card>
                <CardHead
                  title="Call attempts"
                  hint={calls.length ? `${calls.length} attempt${calls.length === 1 ? "" : "s"} so far` : "Nobody has called this person yet"}
                  right={
                    can(s.role, "do.logcall") && (
                      <Button size="sm" variant="primary" icon={PhoneCall} onClick={() => setCalling(true)}>
                        Call now
                      </Button>
                    )
                  }
                />
                <div className="px-5 pb-5 pt-4">
                  {calls.length === 0 ? (
                    <EmptyState icon={PhoneCall} title="No calls yet" body="Press Call now to dial. The outcome is saved for you." />
                  ) : (
                    <ul className="space-y-3">
                      {calls.map((c) => {
                        const by = s.users.find((u) => u.id === c.userId);
                        return (
                          <li key={c.id} className="rounded-2xl border border-line p-3.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-label font-medium text-ink">{c.summary}</p>
                                <p className="mt-0.5 text-caption text-ink-faint">
                                  {by ? `${by.name} · ` : ""}
                                  {new Date(c.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                                </p>
                              </div>
                              {c.outcome && <OutcomeBadge outcome={c.outcome} />}
                            </div>
                            {c.detail && <p className="mt-2 text-caption leading-relaxed text-ink-muted">{c.detail}</p>}
                            <CallRecording call={c} />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </Card>
            </div>
          )}

          {tab === "counselling" && <CounsellingPanel lead={lead} />}

          {tab === "appointments" && (
            <Card>
              <CardHead
                title="Appointments"
                hint="Every visit booked, and whether they came."
                right={
                  can(s.role, "do.bookappt") && (
                    <Button size="sm" variant="primary" icon={CalendarPlus} onClick={() => setBooking(true)}>
                      Book one
                    </Button>
                  )
                }
              />
              <div className="px-5 pb-5 pt-4">
                {appts.length === 0 ? (
                  <EmptyState icon={CalendarPlus} title="Nothing booked yet" body="The patient gets a WhatsApp confirmation straight away." />
                ) : (
                  <ul className="divide-y divide-line">
                    {appts.map((a) => (
                      <li key={a.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <span className="w-[112px] shrink-0">
                          <span className="block text-label font-semibold text-ink">{dateFull(a.at)}</span>
                          <span className="block text-micro text-ink-faint">{timeOf(a.at)}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-label font-medium text-ink">{a.kind}</span>
                          <span className="block text-micro text-ink-faint">{a.doctor}{a.note ? ` · ${a.note}` : ""}</span>
                        </span>
                        <ApptStatusBadge status={a.status} />
                        {can(s.role, "do.markvisit") && ["booked", "confirmed"].includes(a.status) && (
                          <span className="flex gap-1.5">
                            <Button size="sm" variant="success" icon={Check} onClick={() => dispatch({ type: "apptStatus", apptId: a.id, status: "visited" })}>
                              Came in
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => dispatch({ type: "apptStatus", apptId: a.id, status: "no_show" })}>
                              No show
                            </Button>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          )}

          {tab === "messages" && (
            <Card className="overflow-hidden">
              <Thread lead={lead} />
            </Card>
          )}

          {/* The two cards that are only ever read, side by side. */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardHead title="Their details" />
                <div className="px-5 pb-5 pt-4">
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
                    <Fact label="Age" value={lead.age ? `${lead.age} years` : "—"} />
                    <Fact label="Partner's age" value={lead.partnerAge ? `${lead.partnerAge} years` : "—"} />
                    <Fact label="Date of birth" value={lead.dob ? new Date(lead.dob).toLocaleDateString("en-IN") : "—"} />
                    <Fact label="City" value={lead.city} />
                    <Fact label="Email" value={lead.email ?? "Not given"} className="col-span-2" />
                    <Fact label="WhatsApp consent" value={lead.consentWhatsapp ? "Given" : "Not given"} />
                    <Fact label="MRD number" value={lead.mrd ?? "Given at booking"} />
                  </dl>
                </div>
              </Card>
              <Card>
                <CardHead title="Where this enquiry came from" />
                <div className="space-y-3 px-5 pb-5 pt-4">
                  <div className="flex items-center gap-2">
                    <SourceBadge source={lead.source} />
                    <span className="text-caption text-ink-muted">{SOURCE_LABEL[lead.source]}</span>
                  </div>
                  {campaign ? (
                    <dl className="space-y-3">
                      <Fact label="Campaign" value={campaign.name} />
                      <Fact label="Ad" value={ad?.name ?? "—"} />
                      <Fact label="Platform" value={campaign.platform} />
                    </dl>
                  ) : (
                    <Hint>Not from a paid ad, so there is no campaign to trace back to.</Hint>
                  )}
                  <p className="text-micro leading-relaxed text-ink-faint">
                    Received {dateTime(lead.createdAt)}
                  </p>
                </div>
              </Card>
          </div>
        </div>

        {/* ---- right: at a glance ---------------------------------------- */}
        <div className="space-y-4 xl:col-span-4">
          <Card>
            <CardHead title="Where they are in the journey" />
            <div className="px-5 pb-5 pt-4">
              <JourneyRail lead={lead} />
            </div>
          </Card>

          <Card>
            <CardHead
              title="Who is looking after them"
              right={
                can(s.role, "do.assign") && (
                  <Button size="sm" variant="ghost" icon={UserCog} onClick={() => setAssigning(true)}>
                    Change
                  </Button>
                )
              }
            />
            <div className="space-y-3 px-5 pb-5 pt-4">
              <PersonRow label="Caller" user={caller} empty="Not assigned yet" />
              <PersonRow label="Counsellor" user={counsellor} empty="Not reached counselling yet" />
            </div>
          </Card>

        </div>
      </div>

      {/* ---- modals ------------------------------------------------------ */}
      <CallModal lead={lead} open={calling} onClose={() => setCalling(false)} />
      <BookAppointmentModal lead={lead} open={booking} onClose={() => setBooking(false)} />
      <MoveStageModal lead={lead} open={moving} onClose={() => setMoving(false)} />
      <AssignModal lead={lead} open={assigning} onClose={() => setAssigning(false)} />
      <NoteModal lead={lead} open={noting} onClose={() => setNoting(false)} />
    </>
  );
}

// ---------------------------------------------------------------------------

function JourneyRail({ lead }: { lead: ReturnType<typeof leadById> }) {
  const { s } = useStore();
  if (!lead) return null;
  const currentIdx = lead.stage === "lost" ? -1 : STAGE_ORDER.indexOf(lead.stage);

  const stamps = new Map<Stage, string>();
  s.activities
    .filter((a) => a.leadId === lead.id && a.kind === "stage_change" && a.toStage)
    .forEach((a) => {
      if (!stamps.has(a.toStage!)) stamps.set(a.toStage!, a.at);
    });
  stamps.set("new", lead.createdAt);

  return (
    <ol className="relative">
      {STAGE_ORDER.map((st, i) => {
        const done = currentIdx >= i;
        const current = currentIdx === i;
        const at = stamps.get(st);
        return (
          <li key={st} className="relative flex gap-3 pb-4 last:pb-0">
            {i < STAGE_ORDER.length - 1 && (
              <span className={clsx("absolute left-[11px] top-6 h-[calc(100%-1.25rem)] w-px", done && currentIdx > i ? "bg-brand-300" : "bg-line")} />
            )}
            <span
              className={clsx(
                "relative z-10 mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                current ? "border-brand-500 bg-brand-500 text-white" : done ? "border-brand-200 bg-brand-100 text-brand-700" : "border-line bg-white"
              )}
            >
              {done ? <Check className="h-3 w-3" strokeWidth={3} /> : <span className={clsx("h-1.5 w-1.5 rounded-full", STAGE_DOT[st])} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className={clsx("text-label font-medium leading-tight", current ? "text-brand-700" : done ? "text-ink" : "text-ink-faint")}>
                {STAGE_LABEL[st]}
              </p>
              <p className="mt-0.5 text-micro leading-snug text-ink-faint">
                {done && at ? dateTime(at) : STAGE_HELP[st]}
              </p>
            </div>
          </li>
        );
      })}
      {lead.stage === "lost" && (
        <li className="mt-1 rounded-xl bg-track px-3.5 py-3">
          <p className="text-label font-medium text-ink">Closed — not proceeding</p>
          <p className="mt-0.5 text-micro text-ink-faint">
            {LOST_REASONS.find((r) => r.value === lead.lostReason)?.label ?? lead.lostReason ?? "No reason recorded"}
          </p>
        </li>
      )}
    </ol>
  );
}

function PersonRow({ label, user, empty }: { label: string; user?: { name: string; initials: string; tone: string; title: string }; empty: string }) {
  return (
    <div className="flex items-center gap-3">
      {user ? (
        <>
          <Avatar initials={user.initials} tone={user.tone} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-label font-medium text-ink">{user.name}</span>
            <span className="block truncate text-micro text-ink-faint">{label} · {user.title}</span>
          </span>
        </>
      ) : (
        <>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-track text-ink-faint">—</span>
          <span className="min-w-0">
            <span className="block text-label text-ink-faint">{empty}</span>
            <span className="block text-micro text-ink-faint">{label}</span>
          </span>
        </>
      )}
    </div>
  );
}

function describeNextStep(stage: Stage, hasAppt: boolean) {
  switch (stage) {
    case "new": return "A caller needs to ring them and find out what they are looking for.";
    case "followup": return "Keep calling until you reach them, then hand over to a counsellor.";
    case "counselling": return "Counsellor takes them through the questions, then books an appointment.";
    case "appointment": return hasAppt ? "They are booked in. The front desk marks them in when they arrive." : "Book their clinic appointment.";
    case "visited": return "They have been seen. The doctor decides on a treatment plan.";
    case "treatment": return "Treatment has started. Nothing more is needed from the enquiry team.";
    case "lost": return "This enquiry is closed. It still counts in the reports.";
  }
}

// --- modals ----------------------------------------------------------------

function MoveStageModal({ lead, open, onClose }: { lead: NonNullable<ReturnType<typeof leadById>>; open: boolean; onClose: () => void }) {
  const { dispatch, toast } = useStore();
  const [stage, setStage] = useState<Stage | "">("");
  const [reason, setReason] = useState("");

  function save() {
    if (!stage) return;
    dispatch({ type: "changeStage", leadId: lead.id, toStage: stage, lostReason: stage === "lost" ? reason : undefined });
    toast({ title: "Stage updated", body: `${lead.name} is now at "${STAGE_LABEL[stage]}".`, tone: "good" });
    setStage("");
    setReason("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Move to another stage"
      hint="The time is recorded, so reports know how long each step took."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!stage || (stage === "lost" && !reason)} onClick={save}>
            Move
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Where should this enquiry go?">
          <ChoiceGroup<Stage>
            value={stage}
            onChange={setStage}
            columns={1}
            options={[...STAGE_ORDER, "lost" as Stage]
              .filter((st) => st !== lead.stage)
              .map((st) => ({ value: st, label: STAGE_LABEL[st], sub: STAGE_HELP[st] }))}
          />
        </Field>

        {stage === "lost" && (
          <Field label="Why are they not going ahead?" required hint="This feeds the 'reasons for lost enquiries' report.">
            <Select value={reason} onChange={setReason} placeholder="Choose a reason" options={LOST_REASONS} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

function AssignModal({ lead, open, onClose }: { lead: NonNullable<ReturnType<typeof leadById>>; open: boolean; onClose: () => void }) {
  const { s, dispatch, toast } = useStore();
  const [who, setWho] = useState(lead.callerId ?? "");
  const callers = s.users.filter((u) => u.role === "caller");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change who is looking after this enquiry"
      hint="The new caller sees it in their list straight away."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!who || who === lead.callerId}
            onClick={() => {
              dispatch({ type: "assign", leadId: lead.id, callerId: who });
              toast({ title: "Reassigned", body: `${lead.name} is now with ${s.users.find((u) => u.id === who)!.name}.`, tone: "good" });
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <ChoiceGroup
        value={who}
        onChange={setWho}
        columns={1}
        options={callers.map((c) => {
          const load = s.leads.filter((l) => l.callerId === c.id && !["treatment", "lost"].includes(l.stage)).length;
          return {
            value: c.id,
            label: c.name,
            sub: `${c.languages.join(", ")} · ${c.shift ?? ""} · ${load} open enquiries`,
          };
        })}
      />
    </Modal>
  );
}

function NoteModal({ lead, open, onClose }: { lead: NonNullable<ReturnType<typeof leadById>>; open: boolean; onClose: () => void }) {
  const { dispatch, toast } = useStore();
  const [text, setText] = useState("");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a note"
      hint="Anything the team should know."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!text.trim()}
            onClick={() => {
              dispatch({ type: "note", leadId: lead.id, text: text.trim() });
              toast({ title: "Note added", tone: "good" });
              setText("");
              onClose();
            }}
          >
            Add note
          </Button>
        </>
      }
    >
      <Field label="Note">
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Husband works abroad, only available on video calls after 8pm." autoFocus />
      </Field>
    </Modal>
  );
}
