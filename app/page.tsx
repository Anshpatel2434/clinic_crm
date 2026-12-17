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
  bySource,
  callerRows,
  counsellorRows,
  dailySeries,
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
import { Button, Card, CardHead, EmptyState, Pill, Meter } from "@/components/ui/base";
import { StatTile } from "@/components/ui/StatTile";
import { ArcGauge, DailyLine, MonthlyBars } from "@/components/charts";
import { ApptStatusBadge } from "@/components/ui/badges";
import clsx from "clsx";

export default function DashboardPage() {
  const { s, me, toast } = useStore();
  const [range, setRange] = useState<"month" | "all">("month");
  // The quotation promises daily AND monthly numbers on this screen.
  const [grain, setGrain] = useState<"day" | "month">("month");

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
  const daily = useMemo(() => dailySeries(s, leads, 14), [s, leads]);
  const sources = useMemo(() => bySource(s, leads), [s, leads]);
  const callers = useMemo(() => callerRows(s, leads), [s, leads]);
  const counsellors = useMemo(() => counsellorRows(s, leads, s.counselling), [s, leads]);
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
        subtitle={dateFull(s.now)}
        actions={
          <>
            <div className="inline-flex rounded-full border border-line bg-white p-0.5">
              {(["month", "all"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={clsx(
                    "rounded-full px-3.5 py-1.5 text-caption font-medium transition-colors",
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
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {/* Four tiles of the same shape: label, number, change, one short
            line of context. Every sub-line is kept to a single line — one
            that wraps makes the whole row taller and the set look ragged. */}
        <StatTile
          featured
          label={mine ? "Enquiries given to you" : range === "month" ? "Enquiries this month" : "Enquiries all time"}
          value={num(w.newLeads)}
          icon={Inbox}
          delta={wPrev ? delta(w.newLeads, wPrev.newLeads) : undefined}
          compareLabel={wPrev ? "Last month:" : undefined}
          compare={wPrev ? num(wPrev.newLeads) : undefined}
          note={wPrev ? undefined : "Every channel, since day one"}
          href="/enquiries"
        />
        <StatTile
          label="Reached on the phone"
          value={num(w.reached)}
          icon={PhoneCall}
          delta={wPrev ? delta(w.reached, wPrev.reached) : undefined}
          compareLabel="Spoken to:"
          compare={pct(w.reachedRate)}
        />
        <StatTile
          label="Appointments booked"
          value={num(w.booked)}
          icon={CalendarCheck}
          delta={wPrev ? delta(w.booked, wPrev.booked) : undefined}
          compareLabel="Came in:"
          compare={num(w.visited)}
          href="/appointments"
        />
        <StatTile
          label="Treatments started"
          value={num(w.treatments)}
          icon={HeartPulse}
          delta={wPrev ? delta(w.treatments, wPrev.treatments) : undefined}
          compareLabel="Conversion:"
          compare={pct(h.conversionRate, 1)}
        />
      </div>

      {/* ---- chart + gauge ---------------------------------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead
            title={grain === "month" ? "Enquiries and treatments" : "Enquiries and calls"}
            hint={
              grain === "month"
                ? "Blue is the share that reached treatment."
                : "Against the calls the team made."
            }
            right={
              <div className="pill-group">
                {(["day", "month"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGrain(g)}
                    className={clsx(
                      "rounded-full px-3 py-1.5 text-caption font-medium transition-colors",
                      grain === g ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {g === "day" ? "Daily" : "Monthly"}
                  </button>
                ))}
              </div>
            }
          />
          <div className="px-3 pb-4 pt-3">
            {grain === "month" ? <MonthlyBars data={series} /> : <DailyLine data={daily} />}
          </div>
        </Card>

        <Card>
          <CardHead title="How many we actually reach" />
          <div className="px-5 pb-5 pt-6">
            <ArcGauge value={h.contactRate} caption="spoken to at least once" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat label="Still to call" value={num(h.total - h.contacted)} />
              <MiniStat label="Needs attention" value={num(attention.length)} tone={attention.length > 0 ? "warn" : "neutral"} />
            </div>
          </div>
        </Card>
      </div>

      {/* ---- who and where the enquiries came from ---------------------
           The quotation puts sources, callers and counsellors on this
           screen. The deep versions live on Reports; these three are the
           at-a-glance cut, each ranked with a bar so the leader is
           obvious without reading a single number. -------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHead title="Where enquiries came from" />
          <div className="px-5 pb-5 pt-1">
            <RankList
              rows={sources.map((r) => ({
                key: r.source,
                name: SOURCE_LABEL[r.source],
                value: r.leads,
                sub: `${num(r.treatments)} in treatment`,
              }))}
              empty="No enquiries yet"
            />
          </div>
        </Card>

        <Card>
          <CardHead title="Callers" hint="Spoken to, and what came of it." />
          <div className="px-5 pb-5 pt-1">
            <RankList
              rows={callers.map((r) => ({
                key: r.user.id,
                name: r.user.name,
                value: r.connected,
                sub: `${num(r.appointments)} booked · ${num(r.treatments)} treating`,
              }))}
              empty="No callers on the team"
            />
          </div>
        </Card>

        <Card>
          <CardHead title="Counsellors" hint="Sessions, and the bookings they led to." />
          <div className="px-5 pb-5 pt-1">
            <RankList
              rows={counsellors.map((r) => ({
                key: r.user.id,
                name: r.user.name,
                value: r.sessions,
                sub: `${num(r.bookings)} booked · ${pct(r.bookingRate)}`,
              }))}
              empty="No counsellors on the team"
            />
          </div>
        </Card>
      </div>

      {/* ---- work queue + clinic list ----------------------------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHead
            title={mine ? "Your list for today" : "Needs attention today"}
            hint="Never called, or the follow-up is overdue."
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
              <ul className="divide-y divide-line">
                {attention.slice(0, 6).map((a) => (
                  <li key={a.lead.id}>
                    <Link href={`/enquiries/${a.lead.id}`} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-hover">
                      <span
                        className={clsx(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          a.severity === "high" ? "bg-bad-50 text-bad-700" : "bg-warn-50 text-warn-700"
                        )}
                      >
                        <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-medium text-ink group-hover:text-brand-700">{a.lead.name}</span>
                        <span className="block truncate text-caption text-ink-faint">
                          {a.reason} · {a.lead.phone}
                        </span>
                      </span>
                      <span className={clsx("shrink-0 text-caption font-semibold", a.severity === "high" ? "text-bad-700" : "text-warn-700")}>
                        {a.minutes > 1440 ? `${Math.round(a.minutes / 1440)}d late` : a.minutes > 60 ? `${Math.round(a.minutes / 60)}h late` : `${Math.round(a.minutes)}m late`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {attention.length > 6 && (
              <div className="border-t border-line px-5 py-3">
                <Link href="/enquiries?filter=attention" className="inline-flex items-center gap-1 text-caption font-semibold text-brand-600 hover:text-brand-700">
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
              <ul className="divide-y divide-line">
                {todayAppts.slice(0, 5).map((a) => {
                  const lead = s.leads.find((l) => l.id === a.leadId)!;
                  return (
                    <li key={a.id}>
                      <Link href={`/enquiries/${a.leadId}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-hover">
                        <span className="w-[68px] shrink-0 whitespace-nowrap text-caption font-semibold text-ink">{timeOf(a.at)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-label font-medium text-ink">{lead.name}</span>
                          <span className="block truncate text-micro text-ink-faint">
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

/** The pair of small stat cards under the gauge, as in the reference. */
function MiniStat({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "warn" }) {
  return (
    <div
      className={clsx(
        "rounded-xl border p-3.5",
        tone === "warn" ? "border-warn-500/20 bg-warn-50" : "border-line bg-sunken"
      )}
    >
      <p className={clsx("text-caption font-medium", tone === "warn" ? "text-warn-700" : "text-ink-faint")}>{label}</p>
      <p className={clsx("mt-1 text-metricSm", tone === "warn" ? "text-warn-700" : "text-ink")}>{value}</p>
    </div>
  );
}

/**
 * A short ranked list: name, a bar for its share of the leader, and the
 * number. The bar is what makes the ordering readable at a glance — three
 * of these side by side would otherwise be a wall of digits.
 */
function RankList({
  rows,
  empty,
}: {
  rows: { key: string; name: string; value: number; sub: string }[];
  empty: string;
}) {
  // Sort here, not at the call site: the selectors rank by their own idea of
  // best (treatments, say) while this list draws `value`, and a short bar
  // above a long one is the kind of thing that quietly destroys trust in
  // every other number on the page.
  const ranked = [...rows].sort((a, b) => b.value - a.value);
  const top = Math.max(1, ...ranked.map((r) => r.value));
  if (ranked.length === 0) {
    return <p className="py-6 text-center text-caption text-ink-faint">{empty}</p>;
  }
  return (
    <ul className="space-y-3.5">
      {ranked.slice(0, 5).map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-label font-medium text-ink">{r.name}</span>
            <span className="shrink-0 text-label font-semibold tabular-nums text-ink">{num(r.value)}</span>
          </div>
          <Meter value={Math.max(3, (r.value / top) * 100)} thickness="sm" className="mt-1.5" />
          <p className="mt-1.5 truncate text-caption text-ink-faint">{r.sub}</p>
        </li>
      ))}
    </ul>
  );
}
