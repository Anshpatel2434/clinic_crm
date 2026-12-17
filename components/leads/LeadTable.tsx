"use client";

import clsx from "clsx";
import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { useMemo } from "react";
import { Lead } from "@/lib/types";
import { useStore } from "@/lib/store";
import { userById } from "@/lib/selectors";
import { ago, dueIn } from "@/lib/format";
import { Avatar, EmptyState } from "@/components/ui/base";
import { SourceBadge, StageBadge } from "@/components/ui/badges";
import { Inbox } from "lucide-react";

export function LeadTable({
  leads,
  compact,
  emptyTitle = "No enquiries here",
  emptyBody,
}: {
  leads: Lead[];
  compact?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  const { s } = useStore();

  // When we last tried them, and whether we ever actually got through.
  // "Never spoken" on its own reads as neglect, which is unfair to a caller
  // who has rung four times and had no answer.
  const touch = useMemo(() => {
    const m = new Map<string, { at: string; reached: boolean }>();
    for (const a of s.activities) {
      if (a.kind !== "call" && a.kind !== "whatsapp_out" && a.kind !== "whatsapp_in" && a.kind !== "counselling") continue;
      const prev = m.get(a.leadId);
      const reached = (prev?.reached ?? false) || a.outcome === "connected" || a.kind === "counselling";
      if (!prev || +new Date(a.at) > +new Date(prev.at)) m.set(a.leadId, { at: a.at, reached });
      else m.set(a.leadId, { ...prev, reached });
    }
    return m;
  }, [s.activities]);

  if (leads.length === 0) {
    return <EmptyState icon={Inbox} title={emptyTitle} body={emptyBody} />;
  }

  return (
    <div className="overflow-x-auto scroll-thin">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            <Th className="pl-5">Patient</Th>
            <Th>Came from</Th>
            <Th>Stage</Th>
            {!compact && <Th>Looked after by</Th>}
            <Th>Last contact</Th>
            {!compact && <Th>Next call</Th>}
            <Th className="pr-5 text-right">{""}</Th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => {
            const caller = userById(s, l.callerId);
            const overdue = l.nextFollowUpAt && +new Date(l.nextFollowUpAt) < s.now;
            return (
              <tr
                key={l.id}
                className={clsx(
                  "group border-b border-line/70 transition-colors last:border-0 hover:bg-slate-50/80",
                  l.isNew && "bg-brand-50/50"
                )}
              >
                <td className="py-3 pl-5 pr-4">
                  <Link href={`/enquiries/${l.id}`} className="flex items-center gap-3">
                    <Avatar initials={l.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-medium text-ink group-hover:text-brand-700">{l.name}</span>
                        {l.isNew && <span className="rounded-full bg-brand-500 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white">New</span>}
                      </span>
                      <span className="block truncate text-[11.5px] text-ink-faint">
                        {l.phone}
                        {l.mrd && <span className="ml-1.5 font-medium text-ink-muted">{l.mrd}</span>}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <SourceBadge source={l.source} />
                </td>
                <td className="px-4 py-3">
                  <StageBadge stage={l.stage} />
                </td>
                {!compact && (
                  <td className="px-4 py-3">
                    {caller ? (
                      <span className="flex items-center gap-2">
                        <Avatar initials={caller.initials} tone={caller.tone} size="xs" />
                        <span className="truncate text-[12.5px] text-ink-muted">{caller.name}</span>
                      </span>
                    ) : (
                      <span className="text-[12.5px] text-ink-faint">Not assigned yet</span>
                    )}
                  </td>
                )}
                <td className="px-4 py-3">
                  {(() => {
                    const t = touch.get(l.id);
                    if (!t) return <span className="text-[12.5px] text-ink-faint">Not tried yet</span>;
                    return (
                      <span className="block">
                        <span className="block whitespace-nowrap text-[12.5px] text-ink-muted">{ago(t.at, s.now)}</span>
                        {!t.reached && <span className="block text-[11px] text-ink-faint">Not reached yet</span>}
                      </span>
                    );
                  })()}
                </td>
                {!compact && (
                  <td className="px-4 py-3">
                    {l.nextFollowUpAt ? (
                      <span className={clsx("whitespace-nowrap text-[12.5px] font-medium", overdue ? "text-bad-700" : "text-ink-muted")}>
                        {dueIn(l.nextFollowUpAt, s.now)}
                      </span>
                    ) : (
                      <span className="text-[12.5px] text-ink-faint">—</span>
                    )}
                  </td>
                )}
                <td className="py-3 pl-4 pr-5 text-right">
                  <Link
                    href={`/enquiries/${l.id}`}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-ink-faint transition-colors group-hover:bg-brand-50 group-hover:text-brand-700"
                  >
                    Open <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={clsx("px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint", className)}>
      {children}
    </th>
  );
}

/** Compact card list used in side panels — same information, less room. */
export function LeadMiniList({ leads, note }: { leads: Lead[]; note?: (l: Lead) => React.ReactNode }) {
  const { s } = useStore();
  return (
    <ul className="divide-y divide-line/70">
      {leads.map((l) => (
        <li key={l.id}>
          <Link href={`/enquiries/${l.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
            <Avatar initials={l.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{l.name}</span>
              <span className="block truncate text-[11.5px] text-ink-faint">{note ? note(l) : l.phone}</span>
            </span>
            <Phone className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
