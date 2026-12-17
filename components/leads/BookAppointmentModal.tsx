"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Appointment, Lead } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button, Pill } from "@/components/ui/base";
import { ChoiceGroup, Field, Textarea } from "@/components/ui/form";
import { dateOf, dayName, timeOf } from "@/lib/format";

const KINDS: Appointment["kind"][] = ["First consultation", "Follow-up consultation", "Scan", "Report review"];
const DOCTORS = ["Dr. Khushi Shah", "Dr. Ananya Rao", "Dr. Nikhil Varma"];
const SLOTS = ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"];

export function BookAppointmentModal({ lead, open, onClose }: { lead: Lead; open: boolean; onClose: () => void }) {
  const { s, dispatch, toast } = useStore();
  const [dayOffset, setDayOffset] = useState(1);
  const [slot, setSlot] = useState("11:00");
  const [kind, setKind] = useState<Appointment["kind"]>("First consultation");
  const [doctor, setDoctor] = useState(DOCTORS[0]);
  const [note, setNote] = useState("");

  // Next 10 days, skipping Sunday — the clinic is closed.
  const days = useMemo(() => {
    const out: { offset: number; date: Date }[] = [];
    let o = 0;
    while (out.length < 10) {
      const d = new Date(s.now);
      d.setDate(d.getDate() + o);
      if (d.getDay() !== 0) out.push({ offset: o, date: d });
      o++;
    }
    return out;
  }, [s.now]);

  const chosen = useMemo(() => {
    const d = new Date(s.now);
    d.setDate(d.getDate() + dayOffset);
    const [h, m] = slot.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    return d;
  }, [s.now, dayOffset, slot]);

  // Slots already taken that day, across the whole clinic.
  const taken = useMemo(() => {
    const start = new Date(chosen).setHours(0, 0, 0, 0);
    return new Set(
      s.appointments
        .filter((a) => {
          const t = +new Date(a.at);
          return t >= start && t < start + 86400000 && a.doctor === doctor && a.status !== "cancelled";
        })
        .map((a) => {
          const d = new Date(a.at);
          return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
        })
    );
  }, [s.appointments, chosen, doctor]);

  function book() {
    dispatch({ type: "bookAppointment", leadId: lead.id, at: chosen.toISOString(), kind, doctor, note: note || undefined });
    toast({
      title: "Appointment booked",
      body: lead.consentWhatsapp
        ? `${lead.name} has been sent a WhatsApp confirmation.`
        : `${lead.name} is booked. No WhatsApp consent on file, so no message was sent.`,
      tone: "good",
      href: `/appointments`,
    });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book an appointment"
      hint={`For ${lead.name} · ${lead.phone}`}
      width="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={taken.has(slot)} onClick={book}>
            Book and send confirmation
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <Field label="Which day?">
          <div className="flex gap-2 overflow-x-auto scroll-thin pb-1">
            {days.map((d) => {
              const on = d.offset === dayOffset;
              return (
                <button
                  key={d.offset}
                  onClick={() => setDayOffset(d.offset)}
                  className={clsx(
                    "flex w-[72px] shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 transition-all",
                    on ? "border-brand-400 bg-brand-50 ring-2 ring-brand-500/15" : "border-line bg-white hover:border-slate-300"
                  )}
                >
                  <span className={clsx("text-[10.5px] font-medium uppercase", on ? "text-brand-700" : "text-ink-faint")}>
                    {d.offset === 0 ? "Today" : d.offset === 1 ? "Tomorrow" : dayName(d.date).slice(0, 3)}
                  </span>
                  <span className={clsx("mt-0.5 text-[15px] font-semibold", on ? "text-brand-900" : "text-ink")}>{d.date.getDate()}</span>
                  <span className={clsx("text-[10.5px]", on ? "text-brand-700" : "text-ink-faint")}>
                    {d.date.toLocaleDateString("en-IN", { month: "short" })}
                  </span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Which doctor?">
          <ChoiceGroup value={doctor} onChange={setDoctor} columns={3} options={DOCTORS.map((d) => ({ value: d, label: d }))} />
        </Field>

        <Field label="What time?" hint="Slots already booked with this doctor are greyed out.">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {SLOTS.map((t) => {
              const busy = taken.has(t);
              const on = slot === t;
              return (
                <button
                  key={t}
                  disabled={busy}
                  onClick={() => setSlot(t)}
                  className={clsx(
                    "rounded-xl border py-2 text-[12.5px] font-medium transition-all",
                    busy
                      ? "cursor-not-allowed border-line bg-slate-50 text-ink-faint/60 line-through"
                      : on
                      ? "border-brand-400 bg-brand-50 text-brand-900 ring-2 ring-brand-500/15"
                      : "border-line bg-white text-ink hover:border-slate-300"
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="What is the appointment for?">
          <ChoiceGroup value={kind} onChange={(v) => setKind(v as Appointment["kind"])} columns={2} options={KINDS.map((k) => ({ value: k, label: k }))} />
        </Field>

        <Field label="Note for the front desk">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Bringing reports from Apollo. Husband coming too." />
        </Field>

        {lead.consentWhatsapp && (
          <div className="rounded-2xl border border-[#25D366]/30 bg-[#25D366]/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#0b7a3d]" />
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#0b7a3d]">WhatsApp they will receive</span>
              <Pill tone="good">Sent automatically</Pill>
            </div>
            <p className="rounded-xl bg-white px-3.5 py-3 text-[13px] leading-relaxed text-ink-muted">
              Your appointment at Khushi IVF is confirmed for{" "}
              <strong className="text-ink">
                {dateOf(chosen)}, {timeOf(chosen)}
              </strong>{" "}
              with {doctor}. Address: 5th Floor, Soham Pristine, Opp. Sindhu Bhavan Road, Thaltej, Ahmedabad. Reply 1 to confirm, 2 to reschedule.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
