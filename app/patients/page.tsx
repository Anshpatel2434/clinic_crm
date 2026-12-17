"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarCheck, Download, HeartPulse, IdCard, UserSquare2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { patients, visibleLeads } from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { downloadCsv } from "@/lib/export";
import { dateOf, num } from "@/lib/format";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { SearchInput } from "@/components/ui/form";
import { SourceBadge, StageBadge } from "@/components/ui/badges";
import { StatTile } from "@/components/ui/StatTile";

export default function PatientsPage() {
  const { s, toast } = useStore();
  const [q, setQ] = useState("");

  const leads = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);
  const all = useMemo(() => patients(s, leads), [s, leads]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return all;
    return all.filter(
      (l) =>
        l.name.toLowerCase().includes(term) ||
        (l.mrd ?? "").toLowerCase().includes(term) ||
        l.phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")) ||
        (l.partnerName ?? "").toLowerCase().includes(term)
    );
  }, [all, q]);

  const inTreatment = all.filter((l) => l.stage === "treatment").length;
  const visited = all.filter((l) => ["visited", "treatment"].includes(l.stage)).length;

  function exportRows() {
    downloadCsv(
      "khushi-ivf-patients",
      rows.map((l) => ({
        MRD: l.mrd ?? "",
        Name: l.name,
        "Date of birth": l.dob ? new Date(l.dob).toLocaleDateString("en-IN") : "",
        Age: l.age ?? "",
        Partner: l.partnerName ?? "",
        "Partner age": l.partnerAge ?? "",
        Phone: l.phone,
        City: l.city,
        Stage: l.stage,
      }))
    );
    toast({ title: "Exported to Excel", body: `${rows.length} patient records downloaded.`, tone: "good" });
  }

  return (
    <>
      <PageHeader
        title="Patient records"
        subtitle="Everyone who has an MRD number. One record per patient, holding every call, message and visit."
        actions={
          <>
            <SearchInput value={q} onChange={setQ} placeholder="Search name, MRD or phone" className="w-[260px]" />
            {can(s.role, "do.export") && <Button icon={Download} onClick={exportRows}>Export</Button>}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile featured label="Patients on file" value={num(all.length)} icon={IdCard} note="An MRD is given when the first appointment is booked" />
        <StatTile label="Have visited the clinic" value={num(visited)} icon={CalendarCheck} />
        <StatTile label="Currently in treatment" value={num(inTreatment)} icon={HeartPulse} />
      </div>

      <Card className="mt-4">
        <CardHead title="All patients" hint={`${rows.length} record${rows.length === 1 ? "" : "s"}`} />
        <div className="mt-3">
          {rows.length === 0 ? (
            <EmptyState icon={UserSquare2} title="No patient records" body="A record is created as soon as an enquiry books its first appointment." />
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line">
                    <th className="px-4 py-3 pl-5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">MRD</th>
                    <th className="px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Patient</th>
                    <th className="px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Partner</th>
                    <th className="px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Date of birth</th>
                    <th className="px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Came from</th>
                    <th className="px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Visits</th>
                    <th className="px-4 py-3 pr-5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((l) => {
                    const visits = s.appointments.filter((a) => a.leadId === l.id && a.status === "visited").length;
                    return (
                      <tr key={l.id} className="group border-b border-line/70 transition-colors last:border-0 hover:bg-slate-50/80">
                        <td className="py-3 pl-5 pr-4">
                          <Link href={`/enquiries/${l.id}`}>
                            <Pill tone="dark">{l.mrd}</Pill>
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/enquiries/${l.id}`} className="flex items-center gap-3">
                            <Avatar initials={l.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate text-[13.5px] font-medium text-ink group-hover:text-brand-700">{l.name}</span>
                              <span className="block truncate text-[11.5px] text-ink-faint">
                                {l.phone} · {l.age} yrs
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-ink-muted">
                          {l.partnerName ?? "—"}
                          {l.partnerAge && <span className="block text-[11px] text-ink-faint">{l.partnerAge} yrs</span>}
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-ink-muted">{l.dob ? dateOf(l.dob) + ", " + new Date(l.dob).getFullYear() : "—"}</td>
                        <td className="px-4 py-3">
                          <SourceBadge source={l.source} />
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-ink-muted">{visits}</td>
                        <td className="py-3 pl-4 pr-5">
                          <StageBadge stage={l.stage} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
