"use client";

import clsx from "clsx";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  UserX,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { appointmentsOn, visibleLeads } from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { dateFull, dayName, timeOf } from "@/lib/format";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { ApptStatusBadge, SourceBadge } from "@/components/ui/badges";

const DAY = 86_400_000;

export default function AppointmentsPage() {
  const { s, dispatch, toast } = useStore();
  const [offset, setOffset] = useState(0);

  const leads = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);
  const dayStart = useMemo(() => new Date(s.now).setHours(0, 0, 0, 0) + offset * DAY, [s.now, offset]);
  const appts = useMemo(() => appointmentsOn(s, dayStart, leads), [s, dayStart, leads]);

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const o = offset - 2 + i;
        const start = new Date(s.now).setHours(0, 0, 0, 0) + o * DAY;
        return { offset: o, start, count: appointmentsOn(s, start, leads).length };
      }),
    [offset, s, leads]
  );

  const stats = {
    booked: appts.length,
    came: appts.filter((a) => a.status === "visited").length,
    waiting: appts.filter((a) => ["booked", "confirmed"].includes(a.status)).length,
    missed: appts.filter((a) => a.status === "no_show").length,
  };

  const label = offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : offset === -1 ? "Yesterday" : dayName(dayStart);

  function mark(apptId: string, status: "visited" | "no_show" | "cancelled", name: string) {
    dispatch({ type: "apptStatus", apptId, status });
    toast({
      title: status === "visited" ? "Marked as arrived" : status === "no_show" ? "Marked as did not come" : "Appointment cancelled",
      body: status === "visited" ? `${name} has moved to "Clinic visit done".` : `${name}'s record has been updated.`,
      tone: status === "visited" ? "good" : "warn",
    });
  }

  return (
    <>
      <PageHeader
        title="Appointments"
        subtitle="The clinic list for each day. Mark people in as they arrive — the rest of the system updates itself."
        actions={
          <div className="flex items-center gap-1.5">
            <Button size="sm" icon={ChevronLeft} onClick={() => setOffset((o) => o - 1)} className="!px-2.5">
              <span className="sr-only">Previous day</span>
            </Button>
            <Button size="sm" onClick={() => setOffset(0)} variant={offset === 0 ? "primary" : "secondary"}>
              Today
            </Button>
            <Button size="sm" icon={ChevronRight} onClick={() => setOffset((o) => o + 1)} className="!px-2.5">
              <span className="sr-only">Next day</span>
            </Button>
          </div>
        }
      >
        <div className="flex gap-2 overflow-x-auto scroll-thin pb-1">
          {week.map((d) => {
            const on = d.offset === offset;
            const today = d.offset === 0;
            return (
              <button
                key={d.offset}
                onClick={() => setOffset(d.offset)}
                className={clsx(
                  "flex w-[92px] shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition-all",
                  on ? "border-brand-400 bg-brand-50 ring-2 ring-brand-500/15" : "border-line bg-white hover:border-slate-300"
                )}
              >
                <span className={clsx("text-[10.5px] font-semibold uppercase tracking-wide", on ? "text-brand-700" : today ? "text-brand-600" : "text-ink-faint")}>
                  {dayName(d.start).slice(0, 3)}
                </span>
                <span className={clsx("mt-0.5 text-[18px] font-semibold leading-none", on ? "text-brand-900" : "text-ink")}>
                  {new Date(d.start).getDate()}
                </span>
                <span className={clsx("mt-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold", d.count ? (on ? "bg-brand-500 text-white" : "bg-slate-100 text-ink-muted") : "text-ink-faint")}>
                  {d.count ? `${d.count} booked` : "free"}
                </span>
              </button>
            );
          })}
        </div>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Booked in" value={stats.booked} tone="neutral" />
        <Mini label="Still to arrive" value={stats.waiting} tone="brand" />
        <Mini label="Came in" value={stats.came} tone="good" />
        <Mini label="Did not come" value={stats.missed} tone="bad" />
      </div>

      <Card>
        <CardHead
          title={`${label} · ${dateFull(dayStart)}`}
          hint={appts.length ? `${appts.length} appointment${appts.length === 1 ? "" : "s"} on the list` : "Nothing booked for this day"}
          right={<Pill tone="neutral">Clinic hours 10:00 – 18:00</Pill>}
        />
        <div className="mt-3">
          {appts.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments on this day"
              body="Bookings made from an enquiry or by the front desk will appear here."
              action={<Button href="/enquiries" variant="primary">Go to enquiries</Button>}
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {appts.map((a) => {
                const lead = s.leads.find((l) => l.id === a.leadId)!;
                const past = +new Date(a.at) < s.now;
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                    <div className="flex w-[104px] shrink-0 flex-col">
                      {/* the time never wraps: "10:00 am" on two lines reads as two times */}
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-[14px] font-semibold text-ink">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                        {timeOf(a.at)}
                      </span>
                      <span className="mt-0.5 text-[11px] text-ink-faint">{past ? "Past" : "Upcoming"}</span>
                    </div>

                    <Link href={`/enquiries/${a.leadId}`} className="flex min-w-[220px] flex-1 items-center gap-3">
                      <Avatar initials={lead.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-ink hover:text-brand-700">{lead.name}</span>
                        <span className="block truncate text-[11.5px] text-ink-faint">
                          {lead.phone}
                          {lead.mrd && ` · ${lead.mrd}`}
                        </span>
                      </span>
                    </Link>

                    <div className="min-w-[170px]">
                      <p className="text-[12.5px] font-medium text-ink">{a.kind}</p>
                      <p className="text-[11.5px] text-ink-faint">{a.doctor}</p>
                    </div>

                    <div className="hidden xl:block">
                      <SourceBadge source={lead.source} />
                    </div>

                    <ApptStatusBadge status={a.status} />

                    {can(s.role, "do.markvisit") && ["booked", "confirmed"].includes(a.status) ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="success" icon={Check} onClick={() => mark(a.id, "visited", lead.name)}>
                          Came in
                        </Button>
                        <Button size="sm" variant="danger" icon={UserX} onClick={() => mark(a.id, "no_show", lead.name)}>
                          No show
                        </Button>
                        <Button size="sm" variant="ghost" icon={X} onClick={() => mark(a.id, "cancelled", lead.name)}>
                          <span className="sr-only">Cancel</span>
                        </Button>
                      </div>
                    ) : (
                      <span className="text-[11.5px] text-ink-faint">
                        {a.status === "visited" ? "Moved to clinic visit done" : a.status === "no_show" ? "Caller will follow up" : ""}
                      </span>
                    )}

                    {a.note && (
                      <p className="w-full rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-ink-muted">
                        <span className="font-semibold text-ink">Note:</span> {a.note}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <p className="mt-3 flex items-center gap-1.5 px-1 text-[12px] text-ink-faint">
        <MessageCircle className="h-3.5 w-3.5" />
        Everyone booked gets a WhatsApp confirmation when the appointment is made, and a reminder the day before.
      </p>
    </>
  );
}

function Mini({ label, value, tone }: { label: string; value: number; tone: "neutral" | "brand" | "good" | "bad" }) {
  const tones = {
    neutral: "bg-white text-ink",
    brand: "bg-white text-brand-700",
    good: "bg-white text-good-700",
    bad: "bg-white text-bad-700",
  };
  return (
    <div className={clsx("rounded-2xl border border-line/70 p-4 shadow-card", tones[tone])}>
      <p className="text-[12px] font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-[24px] font-semibold leading-none tracking-tight">{value}</p>
    </div>
  );
}
