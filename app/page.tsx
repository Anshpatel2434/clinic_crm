"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Download,
  HeartPulse,
  Inbox,
  PhoneCall,
  TriangleAlert,
} from "lucide-react";
import { useStore } from "@/lib/store";
import {
  appointmentsOn,
  headline,
  monthlySeries,
  needsAttention,
  visibleLeads,
  windowMetrics,
} from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { SOURCE_LABEL } from "@/lib/types";
import { dateFull, num, pct, timeOf } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { PageHeader } from "@/components/ui/layout";
import { Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { StatTile } from "@/components/ui/StatTile";
import { ArcGauge, MonthlyBars } from "@/components/charts";
import { ApptStatusBadge } from "@/components/ui/badges";
import clsx from "clsx";

export default function DashboardPage() {
  const { s, me, toast } = useStore();
  const [range, setRange] = useState<"month" | "all">("month");

  const leads = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);

  // "This month" counts what happened this month; "All time" counts everything.
  const { from, to, prevFrom, prevTo } = useMemo(() => {
    const start = new Date(s.now);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const prev = new Date(start);
    prev.setMonth(prev.getMonth() - 1);
    // Compare like with like: the same number of days into last month, so a
    // half-finished December is never measured against a whole November.
    const elapsed = s.now - +start;
    return range === "all"
      ? { from: 0, to: s.now + 1, prevFrom: 0, prevTo: 0 }
      : { from: +start, to: s.now + 1, prevFrom: +prev, prevTo: +prev + elapsed };
  }, [range, s.now]);

  const h = useMemo(() => headline(s, leads), [s, leads]);
  const w = useMemo(() => windowMetrics(s, leads, from, to), [s, leads, from, to]);
  const wPrev = useMemo(
    () => (range === "all" ? null : windowMetrics(s, leads, prevFrom, prevTo)),
    [s, leads, prevFrom, prevTo, range]
  );
  const series = useMemo(() => monthlySeries(s, leads, 5), [s, leads]);
  const attention = useMemo(() => needsAttention(s, leads), [s, leads]);
  const todayAppts = useMemo(
    () => appointmentsOn(s, new Date(s.now).setHours(0, 0, 0, 0), leads),
    [s, leads]
  );

  const mine = s.role === "caller";
  const hour = new Date(s.now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = me.name.replace(/^Dr\.?\s+/, "").split(" ")[0];

  const delta = (now: number, before: number) => (before ? ((now - before) / before) * 100 : 0);

  function exportAll() {
    downloadCsv(
      `khushi-ivf-enquiries-${new Date(s.now).toISOString().slice(0, 10)}`,
      leads.map((l) => ({
        Name: l.name,
        Phone: l.phone,
        MRD: l.mrd ?? "",
        Partner: l.partnerName ?? "",
        City: l.city,
        Language: l.language,
        Source: SOURCE_LABEL[l.source],
        Campaign: s.campaigns.find((c) => c.id === l.campaignId)?.name ?? "",
        Stage: l.stage,
        "Enquiry date": new Date(l.createdAt).toLocaleDateString("en-IN"),
        "Looked after by": s.users.find((u) => u.id === l.callerId)?.name ?? "",
      }))
    );
    toast({ title: "Exported to Excel", body: `${leads.length} enquiries downloaded as a CSV file.`, tone: "good" });
  }

  return (
    <>
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle={`${dateFull(s.now)} · here is where the clinic stands right now`}
        actions={
          <>
            <div className="inline-flex rounded-full border border-line bg-white p-0.5">
              {(["month", "all"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={clsx(
                    "rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                    range === r ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
                  )}
                >
                  {r === "month" ? "This month" : "All time"}
                </button>
              ))}
            </div>
            {can(s.role, "do.export") && (
              <Button icon={Download} onClick={exportAll}>
                Export
              </Button>
            )}
          </>
        }
      />

      {/* ---- headline numbers ------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          featured
          label={mine ? "Enquiries given to you" : range === "month" ? "Enquiries this month" : "Enquiries all time"}
          value={num(w.newLeads)}
          icon={Inbox}
          delta={wPrev ? delta(w.newLeads, wPrev.newLeads) : undefined}
          compareLabel={wPrev ? "Same days last month:" : undefined}
          compare={wPrev ? num(wPrev.newLeads) : undefined}
          note={wPrev ? undefined : "From every channel, since the clinic started using the CRM"}
          href="/enquiries"
        />
        <StatTile
          label="Reached on the phone"
          value={num(w.reached)}
          icon={PhoneCall}
          note={`${pct(w.reachedRate)} of those enquiries have been spoken to`}
        />
        <StatTile
          label="Appointments booked"
          value={num(w.booked)}
          icon={CalendarCheck}
          delta={wPrev ? delta(w.booked, wPrev.booked) : undefined}
          note={`${num(w.visited)} ${w.visited === 1 ? "person" : "people"} came to the clinic`}
          href="/appointments"
        />
        <StatTile
          label="Treatments started"
          value={num(w.treatments)}
          icon={HeartPulse}
          delta={wPrev ? delta(w.treatments, wPrev.treatments) : undefined}
          note={range === "all" ? `${pct(h.conversionRate, 1)} of all enquiries end in treatment` : `${pct(h.conversionRate, 1)} of enquiries end in treatment overall`}
        />
      </div>

      {/* ---- chart + gauge ---------------------------------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead
            title="Enquiries and treatments, month by month"
            hint="Light bars are enquiries received. Dark bars are the ones that started treatment."
          />
          <div className="px-3 pb-4 pt-3">
            <MonthlyBars data={series} />
          </div>
        </Card>

        <Card>
          <CardHead title="How many we actually reach" hint="Of everyone who enquired, the share a caller has spoken to." />
          <div className="px-5 pb-5 pt-6">
            <ArcGauge value={h.contactRate} caption="spoken to at least once" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat label="Still to call" value={num(h.total - h.contacted)} />
              <MiniStat label="Needs attention" value={num(attention.length)} tone={attention.length > 0 ? "warn" : "neutral"} />
            </div>
          </div>
        </Card>
      </div>

      {/* ---- work queue + clinic list ----------------------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHead
            title={mine ? "Your list for today" : "Needs attention today"}
            hint="Enquiries nobody has called yet, and follow-up calls that are past due."
            right={
              attention.length > 0 ? (
                <Pill tone="warn" dot>
                  {attention.length} waiting
                </Pill>
              ) : (
                <Pill tone="good" dot>
                  All clear
                </Pill>
              )
            }
          />
          <div className="mt-3">
            {attention.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="Nothing is overdue" body="Every enquiry has been called and every follow-up is still on time." />
            ) : (
              <ul className="divide-y divide-line/70">
                {attention.slice(0, 6).map((a) => (
                  <li key={a.lead.id}>
                    <Link href={`/enquiries/${a.lead.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                      <span
                        className={clsx(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          a.severity === "high" ? "bg-bad-50 text-bad-700" : "bg-warn-50 text-warn-700"
                        )}
                      >
                        <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-brand-700">{a.lead.name}</span>
                        <span className="block truncate text-[12px] text-ink-faint">
                          {a.reason} · {a.lead.phone}
                        </span>
                      </span>
                      <span className={clsx("shrink-0 text-[12px] font-semibold", a.severity === "high" ? "text-bad-700" : "text-warn-700")}>
                        {a.minutes > 1440 ? `${Math.round(a.minutes / 1440)}d late` : a.minutes > 60 ? `${Math.round(a.minutes / 60)}h late` : `${Math.round(a.minutes)}m late`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {attention.length > 6 && (
              <div className="border-t border-line px-5 py-3">
                <Link href="/enquiries?filter=attention" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand-600 hover:text-brand-700">
                  See all {attention.length} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHead
            title="Today at the clinic"
            hint={todayAppts.length ? `${todayAppts.length} appointment${todayAppts.length === 1 ? "" : "s"} booked for today` : "No appointments booked for today"}
            right={<Button size="sm" href="/appointments" iconRight={ArrowRight}>Open</Button>}
          />
          <div className="mt-3">
            {todayAppts.length === 0 ? (
              <EmptyState icon={CalendarDays} title="Nothing booked today" body="New bookings will appear here as soon as they are made." />
            ) : (
              <ul className="divide-y divide-line/70">
                {todayAppts.slice(0, 5).map((a) => {
                  const lead = s.leads.find((l) => l.id === a.leadId)!;
                  return (
                    <li key={a.id}>
                      <Link href={`/enquiries/${a.leadId}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                        <span className="w-[68px] shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-ink">{timeOf(a.at)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-ink">{lead.name}</span>
                          <span className="block truncate text-[11.5px] text-ink-faint">
                            {a.kind} · {a.doctor}
                          </span>
                        </span>
                        <ApptStatusBadge status={a.status} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>

    </>
  );
}

function MiniStat({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "warn" }) {
  return (
    <div className={clsx("rounded-xl p-3", tone === "warn" ? "bg-warn-50" : "bg-slate-50")}>
      <p className={clsx("text-[11.5px] font-medium", tone === "warn" ? "text-warn-700" : "text-ink-faint")}>{label}</p>
      <p className={clsx("mt-0.5 text-[19px] font-semibold tracking-tight", tone === "warn" ? "text-warn-700" : "text-ink")}>{value}</p>
    </div>
  );
}
