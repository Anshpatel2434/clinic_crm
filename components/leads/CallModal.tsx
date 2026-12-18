"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { PhoneCall, PhoneOff, Mic, Waves } from "lucide-react";
import { useStore } from "@/lib/store";
import { CallOutcome, CALL_OUTCOME_LABEL, Lead } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button, Pill } from "@/components/ui/base";
import { ChoiceGroup, Field, Textarea } from "@/components/ui/form";
import { duration } from "@/lib/format";

type Phase = "dialling" | "live" | "wrapup";

const FOLLOW_UP_CHOICES = [
  { value: "2h", label: "In 2 hours", hours: 2 },
  { value: "tomorrow", label: "Tomorrow morning", hours: 20 },
  { value: "3d", label: "In 3 days", hours: 72 },
  { value: "1w", label: "Next week", hours: 168 },
  { value: "none", label: "No follow-up needed", hours: 0 },
];

/**
 * Click-to-call, as it works with the clinic's Jio SIP line: the call is
 * placed from the lead screen, timed, and the outcome is written straight
 * onto the record. The caller never has to remember to log anything.
 */
export function CallModal({ lead, open, onClose }: { lead: Lead; open: boolean; onClose: () => void }) {
  const { s, dispatch, toast } = useStore();
  const [phase, setPhase] = useState<Phase>("dialling");
  const [secs, setSecs] = useState(0);
  const [outcome, setOutcome] = useState<CallOutcome | "">("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("tomorrow");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) return;
    setPhase("dialling");
    setSecs(0);
    setOutcome("");
    setNotes("");
    setFollowUp("tomorrow");
    const t = setTimeout(() => setPhase("live"), 1900);
    return () => clearTimeout(t);
  }, [open, lead.id]);

  useEffect(() => {
    if (phase !== "live") {
      if (timer.current) clearInterval(timer.current);
      return;
    }
    timer.current = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [phase]);

  function save() {
    if (!outcome) return;
    const choice = FOLLOW_UP_CHOICES.find((c) => c.value === followUp)!;
    dispatch({
      type: "logCall",
      leadId: lead.id,
      outcome,
      notes,
      durationSec: secs,
      nextFollowUpAt: choice.hours > 0 ? new Date(s.now + choice.hours * 3600_000).toISOString() : undefined,
    });
    toast({
      title: "Call saved",
      body: `${CALL_OUTCOME_LABEL[outcome]} · ${choice.hours > 0 ? `next call ${choice.label.toLowerCase()}` : "no follow-up set"}`,
      tone: "good",
    });
    onClose();
  }

  const script = buildScript(lead);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={phase === "wrapup" ? "How did the call go?" : `Calling ${lead.name}`}
      hint={phase === "wrapup" ? "This goes straight onto the patient's record." : lead.phone}
      width="lg"
      footer={
        phase === "wrapup" ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!outcome} onClick={save}>
              Save to record
            </Button>
          </>
        ) : (
          <Button variant="danger" icon={PhoneOff} onClick={() => setPhase("wrapup")}>
            End call
          </Button>
        )
      }
    >
      {phase !== "wrapup" ? (
        <div className="space-y-5">
          <div className="flex flex-col items-center rounded-2xl bg-sunken py-8">
            <span className={clsx("relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-brand-500 text-white", phase === "dialling" && "ring-4 ring-brand-500/20 animate-pulse")}>
              <PhoneCall className="h-7 w-7" strokeWidth={2} />
            </span>
            <p className="mt-4 text-h3 font-semibold text-ink">{lead.name}</p>
            <p className="text-label text-ink-faint">{lead.phone}</p>
            <p className="mt-3 text-label font-medium text-brand-600">
              {phase === "dialling" ? "Dialling through Jio SIP…" : `Connected · ${duration(secs)}`}
            </p>
            {phase === "live" && (
              <div className="mt-3 flex items-center gap-2">
                <Pill tone="bad" dot>Recording</Pill>
                <Pill tone="neutral">
                  <Mic className="mr-1 h-3 w-3" /> Line 2
                </Pill>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-line p-4">
            <div className="mb-2.5 flex items-center gap-2">
              <Waves className="h-3.5 w-3.5 text-brand-600" />
              <h4 className="text-caption font-semibold uppercase tracking-wider text-ink-faint">What to say</h4>
              <Pill tone="brand">{lead.language}</Pill>
            </div>
            <ol className="space-y-2">
              {script.map((line, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-track text-[10.5px] font-semibold text-ink-muted">{i + 1}</span>
                  <p className="text-label leading-relaxed text-ink-muted">{line}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl bg-sunken px-4 py-3">
            <span className="text-label text-ink-muted">Call length</span>
            <span className="text-[14px] font-semibold text-ink">{duration(secs)}</span>
          </div>

          <Field label="What happened on the call?" required>
            <ChoiceGroup<CallOutcome>
              value={outcome}
              onChange={setOutcome}
              options={(Object.keys(CALL_OUTCOME_LABEL) as CallOutcome[]).map((k) => ({ value: k, label: CALL_OUTCOME_LABEL[k] }))}
            />
          </Field>

          <Field label="Notes" hint="Anything the next person needs to know. Keep it short.">
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Wants to come with her husband on a Saturday. Asked about cost." />
          </Field>

          <Field label="When should we call again?">
            <ChoiceGroup
              value={followUp}
              onChange={setFollowUp}
              columns={3}
              options={FOLLOW_UP_CHOICES.map((c) => ({ value: c.value, label: c.label }))}
            />
          </Field>

          {outcome === "not_interested" && (
            <p className="rounded-xl bg-warn-50 px-3.5 py-3 text-caption leading-relaxed text-warn-700">
              Saving this will close the enquiry and move it to <strong>Not proceeding</strong>. It stays on the record and still counts in the reports.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

function buildScript(lead: Lead): string[] {
  const first = lead.name.split(" ")[0];
  const base = [
    `Greet them by name — "Namaste, am I speaking with ${first}?" — and say you are calling from Khushhi IVF.`,
    lead.source === "meta"
      ? "Mention they filled in a form on Facebook or Instagram asking about fertility treatment."
      : lead.source === "website"
      ? "Mention they filled in the enquiry form on the website."
      : "Thank them for contacting the clinic.",
    "Ask how long they have been trying, and whether they have had any treatment or tests before.",
    "Explain the first consultation: a full discussion with the doctor, ₹1,000, about 30 minutes.",
    "Offer two specific slots rather than asking when they are free.",
  ];
  if (lead.stage === "followup") {
    base.splice(2, 0, "Refer back to the last conversation before asking anything new.");
  }
  base.push("Confirm their WhatsApp number so the details and reminders can be sent.");
  return base;
}
