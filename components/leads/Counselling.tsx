"use client";

import { useState } from "react";
import { ClipboardList, PencilLine } from "lucide-react";
import { useStore } from "@/lib/store";
import { CounsellingRecord, Lead } from "@/lib/types";
import { can } from "@/lib/rbac";
import { Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { ChoiceGroup, Field, Textarea } from "@/components/ui/form";
import { Fact } from "@/components/ui/layout";
import { dateTime } from "@/lib/format";
import { userById } from "@/lib/selectors";

const Q = {
  treatmentInterest: {
    label: "What treatment are they interested in?",
    options: ["IVF", "IUI", "ICSI", "Fertility check-up", "Not sure yet"],
  },
  tryingSince: {
    label: "How long have they been trying?",
    options: ["Under 1 year", "1–2 years", "2–4 years", "More than 4 years"],
  },
  priorTreatment: {
    label: "Any treatment before this?",
    options: ["None", "Medication only", "IUI elsewhere", "IVF elsewhere"],
  },
  budgetBand: {
    label: "What budget did they mention?",
    options: ["Under ₹1.5L", "₹1.5L – ₹3L", "₹3L – ₹5L", "Above ₹5L", "Not discussed"],
  },
  readiness: {
    label: "How soon do they want to start?",
    options: ["Ready to start", "Within 3 months", "Just exploring", "Waiting on partner"],
  },
} as const;

const OUTCOMES = ["Book appointment", "Needs more time", "Refer to doctor", "Not proceeding"] as const;

export function CounsellingPanel({ lead }: { lead: Lead }) {
  const { s, dispatch, toast, me } = useStore();
  const existing = s.counselling.find((c) => c.leadId === lead.id);
  const [editing, setEditing] = useState(false);

  if (existing && !editing) {
    const who = userById(s, existing.counsellorId);
    return (
      <Card>
        <CardHead
          title="Pre-counselling"
          hint={`Done by ${who?.name ?? "a counsellor"} on ${dateTime(existing.at)}`}
          right={
            can(s.role, "do.counsel") && (
              <Button size="sm" icon={PencilLine} onClick={() => setEditing(true)}>
                Record again
              </Button>
            )
          }
        />
        <div className="px-5 pb-5 pt-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
            <Fact label="Interested in" value={existing.treatmentInterest} />
            <Fact label="Trying since" value={existing.tryingSince} />
            <Fact label="Treatment before" value={existing.priorTreatment} />
            <Fact label="Budget" value={existing.budgetBand} />
            <Fact label="Readiness" value={existing.readiness} />
            <Fact label="Partner involved" value={existing.partnerInvolved ? "Yes" : "Not yet"} />
          </dl>

          <div className="mt-5">
            <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Counsellor&apos;s notes</p>
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-muted">{existing.notes || "No notes written."}</p>
          </div>

          <div className="mt-5 flex items-center gap-2">
            <span className="text-[12.5px] text-ink-faint">Outcome</span>
            <Pill tone={existing.outcome === "Book appointment" ? "good" : existing.outcome === "Not proceeding" ? "bad" : "warn"} dot>
              {existing.outcome}
            </Pill>
          </div>
        </div>
      </Card>
    );
  }

  if (!can(s.role, "do.counsel")) {
    return (
      <Card>
        <EmptyState
          icon={ClipboardList}
          title="Pre-counselling has not been done yet"
          body="A counsellor takes the patient through a short set of questions before an appointment is booked."
        />
      </Card>
    );
  }

  return <CounsellingForm lead={lead} initial={existing} onDone={() => setEditing(false)} />;
}

function CounsellingForm({ lead, initial, onDone }: { lead: Lead; initial?: CounsellingRecord; onDone: () => void }) {
  const { s, dispatch, toast, me } = useStore();
  const [v, setV] = useState({
    treatmentInterest: initial?.treatmentInterest ?? "",
    tryingSince: initial?.tryingSince ?? "",
    priorTreatment: initial?.priorTreatment ?? "",
    budgetBand: initial?.budgetBand ?? "",
    readiness: initial?.readiness ?? "",
    partnerInvolved: initial ? (initial.partnerInvolved ? "yes" : "no") : "",
    notes: initial?.notes ?? "",
    outcome: initial?.outcome ?? "",
  });

  const set = (k: keyof typeof v) => (val: string) => setV((x) => ({ ...x, [k]: val }));

  const answered = ["treatmentInterest", "tryingSince", "priorTreatment", "budgetBand", "readiness", "partnerInvolved", "outcome"].filter(
    (k) => (v as any)[k]
  ).length;
  const complete = answered === 7;

  function save() {
    dispatch({
      type: "saveCounselling",
      record: {
        leadId: lead.id,
        at: new Date(s.now).toISOString(),
        counsellorId: me.role === "counsellor" ? me.id : s.users.find((u) => u.role === "counsellor")!.id,
        treatmentInterest: v.treatmentInterest as CounsellingRecord["treatmentInterest"],
        tryingSince: v.tryingSince as CounsellingRecord["tryingSince"],
        priorTreatment: v.priorTreatment as CounsellingRecord["priorTreatment"],
        budgetBand: v.budgetBand as CounsellingRecord["budgetBand"],
        readiness: v.readiness as CounsellingRecord["readiness"],
        partnerInvolved: v.partnerInvolved === "yes",
        notes: v.notes,
        outcome: v.outcome as CounsellingRecord["outcome"],
      },
    });
    toast({ title: "Pre-counselling saved", body: `${lead.name}'s answers are now on the record.`, tone: "good" });
    onDone();
  }

  return (
    <Card>
      <CardHead
        title="Pre-counselling"
        hint="The same questions for every patient, so nothing is missed and the answers can be compared later."
        right={
          <Pill tone={complete ? "good" : "neutral"}>
            {answered} of 7 answered
          </Pill>
        }
      />
      <div className="space-y-6 px-5 pb-5 pt-5">
        {(Object.keys(Q) as (keyof typeof Q)[]).map((k) => (
          <Field key={k} label={Q[k].label} required>
            <ChoiceGroup
              value={(v as any)[k]}
              onChange={set(k)}
              columns={Q[k].options.length > 4 ? 3 : 2}
              options={Q[k].options.map((o) => ({ value: o, label: o }))}
            />
          </Field>
        ))}

        <Field label="Is the partner part of the conversation?" required>
          <ChoiceGroup
            value={v.partnerInvolved}
            onChange={set("partnerInvolved")}
            columns={2}
            options={[
              { value: "yes", label: "Yes", sub: "Both partners are talking to us" },
              { value: "no", label: "Not yet", sub: "Only the patient so far" },
            ]}
          />
        </Field>

        <Field label="Your notes" hint="What the patient is worried about, anything the doctor should know.">
          <Textarea rows={4} value={v.notes} onChange={(e) => setV((x) => ({ ...x, notes: e.target.value }))} placeholder="e.g. Two failed IUI cycles elsewhere. Anxious about injections. Husband supportive." />
        </Field>

        <Field label="What happens next?" required>
          <ChoiceGroup
            value={v.outcome}
            onChange={set("outcome")}
            columns={2}
            options={OUTCOMES.map((o) => ({
              value: o,
              label: o,
              sub:
                o === "Book appointment" ? "Ready to see the doctor"
                : o === "Needs more time" ? "Keep following up"
                : o === "Refer to doctor" ? "Needs a clinical opinion first"
                : "Closing this enquiry",
            }))}
          />
        </Field>

        <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
          {initial && <Button onClick={onDone}>Cancel</Button>}
          <Button variant="primary" disabled={!complete} onClick={save}>
            Save pre-counselling
          </Button>
        </div>
      </div>
    </Card>
  );
}
