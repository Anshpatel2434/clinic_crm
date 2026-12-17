"use client";

import clsx from "clsx";
import { Fragment, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Facebook,
  HeartPulse,
  Instagram,
  Megaphone,
  Users,
  Wallet,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { adRows, adSetRows, campaignRows, CampaignRow, headline, visibleLeads } from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { inr, num, pct } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { PageHeader } from "@/components/ui/layout";
import { Button, Card, CardHead, Pill } from "@/components/ui/base";
import { StatTile } from "@/components/ui/StatTile";
import { LeadTable } from "@/components/leads/LeadTable";
import { Modal } from "@/components/ui/Modal";

export default function CampaignsPage() {
  const { s, toast } = useStore();
  const [open, setOpen] = useState<string[]>([]);
  const [openSet, setOpenSet] = useState<string[]>([]);
  const [drill, setDrill] = useState<CampaignRow | null>(null);

  const leads = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);
  const rows = useMemo(() => campaignRows(s, leads), [s, leads]);
  const h = useMemo(() => headline(s, leads), [s, leads]);
  const metaLeads = leads.filter((l) => l.source === "meta");

  const toggle = (id: string, arr: string[], set: (v: string[]) => void) =>
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const drillLeads = useMemo(() => {
    if (!drill) return [];
    return leads.filter((l) => l.campaignId === drill.id || l.adSetId === drill.id || l.adId === drill.id);
  }, [drill, leads]);

  function exportRows() {
    downloadCsv(
      "khushi-ivf-campaign-results",
      rows.map((r) => ({
        Campaign: r.name,
        Platform: r.platform,
        Status: r.status,
        "Ad spend": Math.round(r.spend),
        Enquiries: r.leads,
        "Spoken to": r.contacted,
        "Appointments booked": r.appointments,
        "Came to clinic": r.visits,
        "Started treatment": r.treatments,
        "Cost per enquiry": Math.round(r.costPerLead),
        "Cost per treatment": r.treatments ? Math.round(r.costPerTreatment) : "",
      }))
    );
    toast({ title: "Exported to Excel", body: `${rows.length} campaigns downloaded.`, tone: "good" });
  }

  const best = [...rows].filter((r) => r.treatments > 0).sort((a, b) => a.costPerTreatment - b.costPerTreatment)[0];

  return (
    <>
      <PageHeader
        title="Campaign results"
        subtitle="What each Facebook and Instagram campaign actually produced — not clicks, but patients."
        actions={can(s.role, "do.export") && <Button icon={Download} onClick={exportRows}>Export</Button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile featured label="Spent on ads" value={inr(h.spend, { compact: true })} icon={Wallet} note="Across all Meta campaigns" />
        <StatTile label="Enquiries from ads" value={num(metaLeads.length)} icon={Users} note={`${pct((metaLeads.length / Math.max(1, leads.length)) * 100)} of all enquiries`} />
        <StatTile label="Cost per enquiry" value={inr(h.costPerLead)} icon={Megaphone} note="Ad spend ÷ enquiries received" />
        <StatTile label="Cost per treatment" value={inr(h.costPerTreatment, { compact: true })} icon={HeartPulse} note="What it costs to win one patient" />
      </div>

      {best && (
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-good-500/20 bg-good-50 px-4 py-3">
          <Pill tone="good" dot>Best value</Pill>
          <p className="text-[13px] text-good-700">
            <strong>{best.name}</strong> brings a patient for {inr(best.costPerTreatment)} — {best.treatments} treatments from {best.leads} enquiries.
          </p>
        </div>
      )}

      <Card className="mt-4">
        <CardHead
          title="Every campaign, ad set and ad"
          hint="Click a row to open it up. Click the enquiry count to see the actual people it brought in."
        />
        <div className="mt-3 overflow-x-auto scroll-thin">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <Th className="pl-5">Campaign</Th>
                {can(s.role, "see.spend") && <Th className="text-right">Spent</Th>}
                <Th className="text-right">Enquiries</Th>
                <Th className="text-right">Spoken to</Th>
                <Th className="text-right">Appointments</Th>
                <Th className="text-right">Came in</Th>
                <Th className="text-right">Treatments</Th>
                {can(s.role, "see.spend") && <Th className="text-right">Per enquiry</Th>}
                {can(s.role, "see.spend") && <Th className="pr-5 text-right">Per treatment</Th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const isOpen = open.includes(c.id);
                const sets = isOpen ? adSetRows(s, leads, c.id) : [];
                return (
                  <Fragment key={c.id}>
                    <tr className="border-b border-line/70 bg-white transition-colors hover:bg-slate-50/80">
                      <Td className="pl-5">
                        <button onClick={() => toggle(c.id, open, setOpen)} className="flex items-center gap-2 text-left">
                          {isOpen ? <ChevronDown className="h-4 w-4 text-ink-faint" /> : <ChevronRight className="h-4 w-4 text-ink-faint" />}
                          <span className={clsx("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white", c.platform === "Instagram" ? "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF]" : "bg-[#1877F2]")}>
                            {c.platform === "Instagram" ? <Instagram className="h-3.5 w-3.5" /> : <Facebook className="h-3.5 w-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-medium text-ink">{c.name}</span>
                            <span className="block text-[11px] text-ink-faint">
                              {c.platform} · {c.status}
                            </span>
                          </span>
                        </button>
                      </Td>
                      {can(s.role, "see.spend") && <Td className="text-right font-medium">{inr(c.spend, { compact: true })}</Td>}
                      <Td className="text-right">
                        <button onClick={() => setDrill(c)} className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">
                          {c.leads}
                        </button>
                      </Td>
                      <Td className="text-right">
                        {c.contacted} <span className="text-ink-faint">({pct(c.contactRate)})</span>
                      </Td>
                      <Td className="text-right">{c.appointments}</Td>
                      <Td className="text-right">{c.visits}</Td>
                      <Td className="text-right">
                        <span className="font-semibold text-ink">{c.treatments}</span>
                        <span className="ml-1 text-ink-faint">({pct(c.conversionRate, 1)})</span>
                      </Td>
                      {can(s.role, "see.spend") && <Td className="text-right">{c.leads ? inr(c.costPerLead) : "—"}</Td>}
                      {can(s.role, "see.spend") && (
                        <Td className="pr-5 text-right">
                          {c.treatments ? <span className="font-semibold text-ink">{inr(c.costPerTreatment)}</span> : <span className="text-ink-faint">No treatment yet</span>}
                        </Td>
                      )}
                    </tr>

                    {isOpen &&
                      sets.map((as) => {
                        const setOpenNow = openSet.includes(as.id);
                        const ads = setOpenNow ? adRows(s, leads, as.id) : [];
                        return (
                          <Fragment key={as.id}>
                            <tr className="border-b border-line/70 bg-slate-50/60">
                              <Td className="pl-[52px]">
                                <button onClick={() => toggle(as.id, openSet, setOpenSet)} className="flex items-center gap-2 text-left">
                                  {setOpenNow ? <ChevronDown className="h-3.5 w-3.5 text-ink-faint" /> : <ChevronRight className="h-3.5 w-3.5 text-ink-faint" />}
                                  <span className="text-[12.5px] text-ink-muted">{as.name}</span>
                                </button>
                              </Td>
                              {can(s.role, "see.spend") && <Td className="text-right text-ink-muted">{inr(as.spend, { compact: true })}</Td>}
                              <Td className="text-right">
                                <button onClick={() => setDrill(as)} className="text-brand-600 hover:underline">
                                  {as.leads}
                                </button>
                              </Td>
                              <Td className="text-right text-ink-muted">{as.contacted}</Td>
                              <Td className="text-right text-ink-muted">{as.appointments}</Td>
                              <Td className="text-right text-ink-muted">{as.visits}</Td>
                              <Td className="text-right text-ink-muted">{as.treatments}</Td>
                              {can(s.role, "see.spend") && <Td className="text-right text-ink-muted">{as.leads ? inr(as.costPerLead) : "—"}</Td>}
                              {can(s.role, "see.spend") && <Td className="pr-5 text-right text-ink-muted">{as.treatments ? inr(as.costPerTreatment) : "—"}</Td>}
                            </tr>

                            {setOpenNow &&
                              ads.map((ad) => (
                                <tr key={ad.id} className="border-b border-line/70 bg-slate-50/30">
                                  <Td className="pl-[84px]">
                                    <span className="text-[12px] text-ink-faint">{ad.name}</span>
                                  </Td>
                                  {can(s.role, "see.spend") && <Td className="text-right text-[12px] text-ink-faint">{inr(ad.spend, { compact: true })}</Td>}
                                  <Td className="text-right text-[12px]">
                                    <button onClick={() => setDrill(ad)} className="text-brand-600 hover:underline">
                                      {ad.leads}
                                    </button>
                                  </Td>
                                  <Td className="text-right text-[12px] text-ink-faint">{ad.contacted}</Td>
                                  <Td className="text-right text-[12px] text-ink-faint">{ad.appointments}</Td>
                                  <Td className="text-right text-[12px] text-ink-faint">{ad.visits}</Td>
                                  <Td className="text-right text-[12px] text-ink-faint">{ad.treatments}</Td>
                                  {can(s.role, "see.spend") && <Td className="text-right text-[12px] text-ink-faint">{ad.leads ? inr(ad.costPerLead) : "—"}</Td>}
                                  {can(s.role, "see.spend") && <Td className="pr-5 text-right text-[12px] text-ink-faint">{ad.treatments ? inr(ad.costPerTreatment) : "—"}</Td>}
                                </tr>
                              ))}
                          </Fragment>
                        );
                      })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={!!drill}
        onClose={() => setDrill(null)}
        title={drill?.name ?? ""}
        hint={`The ${drill?.leads ?? 0} people this brought in, and where each of them got to.`}
        width="xl"
      >
        <LeadTable leads={drillLeads} emptyTitle="No enquiries from this yet" />
      </Modal>
    </>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={clsx("px-3 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint", className)}>{children}</th>;
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={clsx("px-3 py-3 text-[13px] text-ink", className)}>{children}</td>;
}
