"use client";

import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, FileText, Send, User2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Lead } from "@/lib/types";
import { messagesFor } from "@/lib/selectors";
import { dateOf, timeOf } from "@/lib/format";
import { Button, EmptyState, Pill } from "@/components/ui/base";
import { Toggle } from "@/components/ui/form";
import { MessageCircle } from "lucide-react";

export const TEMPLATES = [
  { name: "Clinic details", text: "Khushhi IVF is on the 5th Floor, Soham Pristine, Opp. Sindhu Bhavan Road, Thaltej, Ahmedabad 380054. Parking is available in the basement." },
  { name: "Consultation cost", text: "Our first consultation is ₹1,000 and takes about 30 minutes with the doctor. Please bring any previous reports with you." },
  { name: "Appointment reminder", text: "This is a reminder of your appointment at Khushhi IVF tomorrow. Please arrive 10 minutes early. Reply 2 if you need to reschedule." },
  { name: "Ask to call back", text: "Hello, we tried calling you today but could not reach you. When would be a good time for us to call?" },
  { name: "Treatment options", text: "Depending on your reports, the doctor may suggest IUI, IVF or ICSI. The consultation will make clear which is right for you." },
];

export function Thread({ lead, compact }: { lead: Lead; compact?: boolean }) {
  const { s, dispatch, toast } = useStore();
  const [draft, setDraft] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const msgs = useMemo(() => messagesFor(s, lead.id), [s, lead.id]);
  // The bot steps back for good once a person has replied in this chat.
  const botOn = !s.botPaused.includes(lead.id) && !msgs.some((m) => m.author === "staff");

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, lead.id]);

  function send(text: string, templateName?: string) {
    const t = text.trim();
    if (!t) return;
    dispatch({ type: "sendWa", leadId: lead.id, text: t, templateName });
    setDraft("");
    setShowTemplates(false);
    toast({ title: "Message sent", body: `The bot has stepped back — you are now handling ${lead.name}.`, tone: "good" });
  }

  // group by day so a long thread stays readable
  const grouped = useMemo(() => {
    const out: { day: string; items: typeof msgs }[] = [];
    msgs.forEach((m) => {
      const day = dateOf(m.at);
      const last = out[out.length - 1];
      if (last && last.day === day) last.items.push(m);
      else out.push({ day, items: [m] });
    });
    return out;
  }, [msgs]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {!compact && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="flex items-center gap-2">
            <span className={clsx("inline-flex h-7 w-7 items-center justify-center rounded-full", botOn ? "bg-brand-50 text-brand-600" : "bg-track text-ink-faint")}>
              {botOn ? <Bot className="h-3.5 w-3.5" /> : <User2 className="h-3.5 w-3.5" />}
            </span>
            <div>
              <p className="text-caption font-semibold text-ink">{botOn ? "Bot is answering" : "You have taken over"}</p>
              {/* The quotation sells a bot that answers at any hour in three
                  languages. If the screen never says so, the claim is
                  invisible — so the language it is replying in is named here,
                  on the chat where it is actually doing it. */}
              <p className="text-micro text-ink-faint">
                {botOn
                  ? `Replying in ${lead.language}, day or night · Gujarati, Hindi and English`
                  : "The bot will stay quiet on this chat"}
              </p>
            </div>
          </div>
          <div className="w-[190px]">
            <Toggle checked={!botOn} onChange={() => dispatch({ type: "toggleBot", leadId: lead.id })} label={botOn ? "Take over" : "Give back to bot"} />
          </div>
        </div>
      )}

      <div className={clsx("scroll-thin min-h-0 flex-1 overflow-y-auto bg-[#F6F6F2] px-4 py-4 grid-faint", compact && "max-h-[360px]")}>
        {msgs.length === 0 ? (
          <EmptyState icon={MessageCircle} title="No messages yet" body="Messages to the clinic will show up here." />
        ) : (
          <>
            {grouped.map((g) => (
              <div key={g.day}>
                <div className="my-3 flex justify-center">
                  <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10.5px] font-medium text-ink-faint shadow-sm">{g.day}</span>
                </div>
                {g.items.map((m) => {
                  const out = m.direction === "out";
                  const author = m.author === "bot" ? `Bot · ${lead.language}` : m.author === "staff" ? s.users.find((u) => u.id === m.userId)?.name ?? "Clinic" : lead.name;
                  return (
                    <div key={m.id} className={clsx("mb-2 flex", out ? "justify-end" : "justify-start")}>
                      <div
                        className={clsx(
                          "max-w-[78%] rounded-2xl px-3.5 py-2.5 shadow-sm",
                          out ? "rounded-br-md bg-[#DCF8C6]" : "rounded-bl-md bg-white"
                        )}
                      >
                        {out && (
                          <p className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#0b7a3d]">
                            {m.author === "bot" ? <Bot className="h-3 w-3" /> : <User2 className="h-3 w-3" />}
                            {author}
                            {m.templateName && <span className="rounded bg-white/70 px-1.5 py-px font-medium text-ink-faint">template</span>}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap text-label leading-relaxed text-ink">{m.text}</p>
                        <p className={clsx("mt-1 text-right text-[10px]", out ? "text-[#4a6b3f]" : "text-ink-faint")}>{timeOf(m.at)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div ref={endRef} />
          </>
        )}
      </div>

      <div className="border-t border-line bg-white p-3">
        {showTemplates && (
          <div className="mb-2 space-y-1.5 rounded-xl border border-line bg-sunken p-2">
            <p className="px-1.5 pb-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-ink-faint">Saved replies</p>
            {TEMPLATES.map((t) => (
              <button
                key={t.name}
                onClick={() => setDraft(t.text)}
                className="block w-full rounded-lg bg-white px-3 py-2 text-left text-caption text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-900"
              >
                <span className="block font-semibold text-ink">{t.name}</span>
                <span className="line-clamp-1 block text-micro text-ink-faint">{t.text}</span>
              </button>
            ))}
          </div>
        )}

        {!lead.consentWhatsapp ? (
          <div className="rounded-xl bg-warn-50 px-3.5 py-2.5 text-caption text-warn-700">
            This patient has not agreed to WhatsApp messages, so nothing can be sent to them here.
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <button
              onClick={() => setShowTemplates((x) => !x)}
              title="Saved replies"
              className={clsx(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors",
                showTemplates ? "border-brand-300 bg-brand-50 text-brand-600" : "border-line bg-white text-ink-faint hover:text-ink"
              )}
            >
              <FileText className="h-4 w-4" />
            </button>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              rows={1}
              placeholder="Write a message…"
              className="max-h-28 min-h-[40px] flex-1 resize-none rounded-2xl border border-line px-4 py-2.5 text-label leading-relaxed text-ink placeholder:text-ink-faint focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <Button variant="primary" icon={Send} onClick={() => send(draft)} disabled={!draft.trim()} className="h-10 w-10 !px-0">
              <span className="sr-only">Send</span>
            </Button>
          </div>
        )}
        <p className="mt-1.5 px-1 text-[10.5px] text-ink-faint">
          Sent from the clinic&apos;s own number +91 79 4800 1200 · replies come straight back here
        </p>
      </div>
    </div>
  );
}
