"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";
import { Download, Trophy } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  bySource,
  callerRows,
  counsellorRows,
  dailySeries,
  funnelRows,
  headline,
  lostReasonRows,
  visibleLeads,
} from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { SOURCE_LABEL } from "@/lib/types";
import { duration, num, pct } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, Meter, Pill } from "@/components/ui/base";
import { DailyLine, FunnelBars, RankedBars } from "@/components/charts";

type Period = "30" | "90" | "all";

export default function ReportsPage() {
  const { s, toast } = useStore();
  const [period, setPeriod] = useState<Period>("30");

  const all = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);

  const leads = useMemo(() => {
    if (period === "all") return all;
    const days = Number(period);
    const cut = s.now - days * 86400000;
    return all.filter((l) => +new Date(l.createdAt) >= cut);
  }, [all, period, s.now]);

  const h = useMemo(() => headline(s, leads), [s, leads]);
  const funnel = useMemo(() => funnelRows(s, leads), [s, leads]);
  const callers = useMemo(() => callerRows(s, leads), [s, leads]);
  const counsellors = useMemo(() => counsellorRows(s, leads, s.counselling), [s, leads]);
  const lost = useMemo(() => lostReasonRows(leads), [leads]);
  const sources = useMemo(() => bySource(s, leads), [s, leads]);
  const daily = useMemo(() => dailySeries(s, leads, 14), [s, leads]);

  const biggestDrop = [...funnel].slice(1).sort((a, b) => b.dropped - a.dropped)[0];

  function exportTeam() {
    downloadCsv(
      "khushi-ivf-team-report",
      callers.map((c) => ({
        Caller: c.user.name,
        "Enquiries assigned": c.assigned,
        "Calls made": c.calls,
        "Calls connected": c.connected,
        "Contact rate %": c.contactRate.toFixed(1),
        "Appointments booked": c.appointments,
        "Treatments started": c.treatments,
        "Average call length": duration(c.avgCallSec),
        "Overdue follow-ups": c.overdue,
      }))
    );
    toast({ title: "Exported to Excel", body: "Team performance downloaded.", tone: "good" });
  }

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Where enquiries drop off, who is converting them, and why the rest say no."
        actions={
          <>
            <div className="inline-flex rounded-full border border-line bg-white p-0.5">
              {(["30", "90", "all"] as Period[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={clsx("rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors", period === p ? "bg-ink text-white" : "text-ink-muted hover:text-ink")}
                >
                  {p === "all" ? "All time" : `Last ${p} days`}
                </button>
              ))}
            </div>
            {can(s.role, "do.export") && <Button icon={Download} onClick={exportTeam}>Export</Button>}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* funnel --------------------------------------------------- */}
        <Card className="xl:col-span-7">
          <CardHead
            title="Where enquiries drop off"
            hint="Out of every 100 people who enquire, how many reach each step."
            right={<Pill tone="neutral">{num(leads.length)} enquiries</Pill>}
          />
          <div className="px-5 pb-5 pt-5">
            <FunnelBars rows={funnel} />
            {biggestDrop && biggestDrop.dropped > 0 && (
              <p className="mt-5 rounded-xl bg-warn-50 px-4 py-3 text-[12.5px] leading-relaxed text-warn-700">
                The biggest loss is at <strong>{biggestDrop.label}</strong> — {biggestDrop.dropped} people stop here, which is{" "}
                {pct(biggestDrop.dropPct)} of everyone who made it to the step before.
              </p>
            )}
          </div>
        </Card>

        {/* lost reasons --------------------------------------------- */}
        <Card className="xl:col-span-5">
          <CardHead title="Why people say no" hint="Recorded by the caller or counsellor when an enquiry is closed." />
          <div className="px-5 pb-5 pt-5">
            {lost.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-ink-faint">Nothing has been marked as not proceeding yet.</p>
            ) : (
              <RankedBars rows={lost.map((r) => ({ label: r.label, value: r.count, sub: `${pct(r.pct)} of closed enquiries` }))} />
            )}
          </div>
        </Card>
      </div>

      {/* callers ------------------------------------------------------ */}
      <Card className="mt-4">
        <CardHead
          title="Callers"
          hint="Ranked by patients won. Contact rate is the share of their enquiries they have actually spoken to."
          right={
            callers[0] && (
              <Pill tone="good">
                <Trophy className="mr-1 h-3 w-3" /> {callers[0].user.name.split(" ")[0]} leads
              </Pill>
            )
          }
        />
        <div className="mt-3 overflow-x-auto scroll-thin">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <Th className="pl-5">Caller</Th>
                <Th className="text-right">Enquiries</Th>
                <Th className="text-right">Calls made</Th>
                <Th>Contact rate</Th>
                <Th className="text-right">Appointments</Th>
                <Th className="text-right">Treatments</Th>
                <Th className="text-right">Avg call</Th>
                <Th className="pr-5 text-right">Overdue</Th>
              </tr>
            </thead>
            <tbody>
              {callers.map((c, i) => (
                <tr key={c.user.id} className="border-b border-line/70 last:border-0 hover:bg-slate-50/80">
                  <Td className="pl-5">
                    <span className="flex items-center gap-3">
                      <span className="w-4 text-[12px] font-semibold text-ink-faint">{i + 1}</span>
                      <Avatar initials={c.user.initials} tone={c.user.tone} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-ink">{c.user.name}</span>
                        <span className="block truncate text-[11px] text-ink-faint">{c.user.shift}</span>
                      </span>
                    </span>
                  </Td>
                  <Td className="text-right">{c.assigned}</Td>
                  <Td className="text-right">{c.calls}</Td>
                  <Td>
                    <span className="flex items-center gap-2">
                      <Meter value={c.contactRate} tone={c.contactRate > 60 ? "good" : c.contactRate > 40 ? "brand" : "warn"} className="w-20" />
                      <span className="text-[12.5px] font-medium text-ink">{pct(c.contactRate)}</span>
                    </span>
                  </Td>
                  <Td className="text-right">{c.appointments}</Td>
                  <Td className="text-right font-semibold">{c.treatments}</Td>
                  <Td className="text-right text-ink-muted">{duration(c.avgCallSec)}</Td>
                  <Td className="pr-5 text-right">
                    {c.overdue > 0 ? <Pill tone="bad">{c.overdue} late</Pill> : <span className="text-[12px] text-ink-faint">None</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* counsellors ---------------------------------------------- */}
        <Card className="xl:col-span-5">
          <CardHead title="Counsellors" hint="How many pre-counselling sessions turn into a booked appointment." />
          <div className="mt-2">
            <ul className="divide-y divide-line/70">
              {counsellors.map((c) => (
                <li key={c.user.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar initials={c.user.initials} tone={c.user.tone} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">{c.user.name}</span>
                    <span className="block text-[11.5px] text-ink-faint">
                      {c.sessions} sessions · {c.bookings} booked · {c.treatments} started treatment
                    </span>
                  </span>
                  <span className="w-[86px] shrink-0 text-right">
                    <span className="block text-[14px] font-semibold text-ink">{pct(c.bookingRate)}</span>
                    <Meter value={c.bookingRate} tone="brand" className="mt-1" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        {/* sources --------------------------------------------------- */}
        <Card className="xl:col-span-7">
          <CardHead title="Which channels actually convert" hint="Enquiries are only useful if they end in treatment. This compares both." />
          <div className="mt-2 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <Th className="pl-5">Channel</Th>
                  <Th className="text-right">Enquiries</Th>
                  <Th className="text-right">Appointments</Th>
                  <Th className="text-right">Treatments</Th>
                  <Th className="pr-5">Conversion</Th>
                </tr>
              </thead>
              <tbody>
                {sources.map((r) => (
                  <tr key={r.source} className="border-b border-line/70 last:border-0">
                    <Td className="pl-5 font-medium">{SOURCE_LABEL[r.source]}</Td>
                    <Td className="text-right">{r.leads}</Td>
                    <Td className="text-right">{r.appointments}</Td>
                    <Td className="text-right font-semibold">{r.treatments}</Td>
                    <Td className="pr-5">
                      <span className="flex items-center gap-2">
                        <Meter value={r.rate * 4} tone={r.rate > 15 ? "good" : "brand"} className="w-16" />
                        <span className="text-[12.5px] font-medium text-ink">{pct(r.rate, 1)}</span>
                      </span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHead title="The last two weeks" hint="Enquiries received each day, against calls made by the team." />
        <div className="px-3 pb-4 pt-4">
          <DailyLine data={daily} />
        </div>
      </Card>
    </>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={clsx("px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint", className)}>{children}</th>;
}
function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={clsx("px-4 py-3 text-[13px] text-ink", className)}>{children}</td>;
}
