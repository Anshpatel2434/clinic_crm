"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { Language, Source, SOURCE_LABEL } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/base";
import { ChoiceGroup, Field, Input, Select } from "@/components/ui/form";

const CITIES = ["Ahmedabad", "Gandhinagar", "Surat", "Vadodara", "Rajkot", "Mehsana", "Anand", "Nadiad", "Bhavnagar", "Other"];

export function NewEnquiryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, dispatch } = useStore();
  const [name, setName] = useState("");
  const [partner, setPartner] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Ahmedabad");
  const [language, setLanguage] = useState<Language>("Gujarati");
  const [source, setSource] = useState<Source>("phone");
  const [note, setNote] = useState("");

  const valid = name.trim().length > 1 && phone.replace(/\D/g, "").length >= 10;

  function reset() {
    setName("");
    setPartner("");
    setPhone("");
    setCity("Ahmedabad");
    setLanguage("Gujarati");
    setSource("phone");
    setNote("");
  }

  function save() {
    dispatch({
      type: "addLead",
      input: { name: name.trim(), phone: phone.trim(), partnerName: partner.trim() || undefined, city, language, source, note: note.trim() || undefined },
    });
    reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add an enquiry"
      hint="For someone who walked in or rang the clinic. Everything from Facebook, the website and WhatsApp arrives on its own."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!valid} onClick={save}>
            Add enquiry
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient's name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hetal Patel" autoFocus />
          </Field>
          <Field label="Mobile number" required hint="Used to spot an enquiry we already have.">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98250 12345" inputMode="tel" />
          </Field>
          <Field label="Partner's name">
            <Input value={partner} onChange={(e) => setPartner(e.target.value)} placeholder="Optional" />
          </Field>
          <Field label="City">
            <Select value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: c }))} />
          </Field>
        </div>

        <Field label="How did they contact us?">
          <ChoiceGroup<Source>
            value={source}
            onChange={setSource}
            columns={3}
            options={(["phone", "walkin", "website", "whatsapp", "meta"] as Source[]).map((k) => ({ value: k, label: SOURCE_LABEL[k] }))}
          />
        </Field>

        <Field label="Language they are comfortable in" hint="The caller who speaks this language gets priority.">
          <ChoiceGroup<Language>
            value={language}
            onChange={setLanguage}
            columns={3}
            options={[
              { value: "Gujarati", label: "Gujarati" },
              { value: "Hindi", label: "Hindi" },
              { value: "English", label: "English" },
            ]}
          />
        </Field>

        <Field label="Anything they said" hint="Optional — what they asked about, or anything useful for the caller.">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Asked about IVF cost, wants a Saturday slot" />
        </Field>

        <div className="flex items-start gap-2.5 rounded-xl bg-brand-50/70 p-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <p className="text-[12.5px] leading-relaxed text-brand-900">
            This enquiry will be given to the caller with the lightest load, and a follow-up reminder will be set for two hours from now.
            If the number already exists, it is merged into that person&apos;s record instead of making a duplicate.
          </p>
        </div>
      </div>
    </Modal>
  );
}
