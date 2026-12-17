"use client";

import clsx from "clsx";
import {
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  FileText,
  Flag,
  MessageCircle,
  PhoneCall,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Activity, ActivityKind } from "@/lib/types";
import { useStore } from "@/lib/store";
import { ago, dateTime, duration } from "@/lib/format";
import { userById } from "@/lib/selectors";
import { Avatar, EmptyState } from "@/components/ui/base";
import { OutcomeBadge } from "@/components/ui/badges";

const ICON: Record<ActivityKind, typeof PhoneCall> = {
  lead_created: Sparkles,
  assigned: UserPlus,
  call: PhoneCall,
  whatsapp_in: MessageCircle,
  whatsapp_out: MessageCircle,
  counselling: ClipboardList,
  appointment: CalendarClock,
  appointment_status: CalendarCheck,
  stage_change: Flag,
  note: FileText,
  consent: FileText,
};

// Blue for everything the clinic did, WhatsApp green only where the message
// genuinely came from WhatsApp, and the product's green for a stage move.
// The icon already says which kind of event this is; the chip does not need
// to say it a second time in a different hue.
const TONE: Partial<Record<ActivityKind, string>> = {
  lead_created: "bg-brand-50 text-brand-600",
  call: "bg-brand-50 text-brand-700",
  whatsapp_in: "bg-[#25D366]/15 text-[#0b7a3d]",
  whatsapp_out: "bg-[#25D366]/15 text-[#0b7a3d]",
  counselling: "bg-brand-50 text-brand-700",
  appointment: "bg-brand-100 text-brand-800",
  appointment_status: "bg-brand-100 text-brand-900",
  stage_change: "bg-good-50 text-good-700",
};

/**
 * One merged history for a patient — calls, messages, counselling, bookings
 * and stage moves in the order they happened. This is the "nothing gets lost
 * between teams" promise, made visible.
 */
export function Timeline({ items, dense }: { items: Activity[]; dense?: boolean }) {
  const { s } = useStore();

  if (items.length === 0) {
    return <EmptyState icon={FileText} title="Nothing has happened yet" body="Calls and messages will appear here." />;
  }

  return (
    <ol className="relative">
      {items.map((a, i) => {
        const Icon = ICON[a.kind] ?? FileText;
        const who = userById(s, a.userId);
        const last = i === items.length - 1;
        return (
          <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span className="absolute left-[15px] top-9 h-[calc(100%-1.75rem)] w-px bg-line" />}
            <span className={clsx("relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full", TONE[a.kind] ?? "bg-track text-ink-muted")}>
              <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="text-label font-medium leading-snug text-ink">{a.summary}</p>
                <time className="shrink-0 text-micro text-ink-faint" title={dateTime(a.at)}>
                  {ago(a.at, s.now)}
                </time>
              </div>

              {a.detail && !dense && (
                <p className="mt-1 rounded-lg bg-sunken px-3 py-2 text-caption leading-relaxed text-ink-muted">{a.detail}</p>
              )}

              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {a.outcome && <OutcomeBadge outcome={a.outcome} />}
                {a.durationSec !== undefined && a.durationSec > 0 && (
                  <span className="text-micro text-ink-faint">Call lasted {duration(a.durationSec)}</span>
                )}
                {who && (
                  <span className="inline-flex items-center gap-1.5 text-micro text-ink-faint">
                    <Avatar initials={who.initials} tone={who.tone} size="xs" />
                    {who.name}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
