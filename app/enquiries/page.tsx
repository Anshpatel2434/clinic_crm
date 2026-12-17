"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Filter, Plus, Users2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { needsAttention, visibleLeads } from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { Source, SOURCE_LABEL, Stage, STAGE_LABEL, STAGE_ORDER } from "@/lib/types";
import { downloadCsv } from "@/lib/export";
import { PageHeader } from "@/components/ui/layout";
import { Button, Card, Pill } from "@/components/ui/base";
import { FilterBar, FilterChips, SearchInput, Select } from "@/components/ui/form";
import { LeadTable } from "@/components/leads/LeadTable";
import { NewEnquiryModal } from "@/components/leads/NewEnquiryModal";

type StageFilter = Stage | "all" | "attention" | "open";

export default function EnquiriesPage() {
  return (
    <Suspense fallback={<div className="h-40" />}>
      <Enquiries />
    </Suspense>
  );
}

function Enquiries() {
  const { s, toast } = useStore();
  const params = useSearchParams();

  const [stage, setStage] = useState<StageFilter>(params.get("filter") === "attention" ? "attention" : "open");
  const [source, setSource] = useState<string>("");
  const [owner, setOwner] = useState<string>("");
  const [q, setQ] = useState("");
  const [showNew, setShowNew] = useState(false);

  const all = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);
  const attentionIds = useMemo(() => new Set(needsAttention(s, all).map((a) => a.lead.id)), [s, all]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {
      all: all.length,
      open: all.filter((l) => !["treatment", "lost"].includes(l.stage)).length,
      attention: attentionIds.size,
    };
    STAGE_ORDER.forEach((st) => (c[st] = all.filter((l) => l.stage === st).length));
    c.lost = all.filter((l) => l.stage === "lost").length;
    return c;
  }, [all, attentionIds]);

  const rows = useMemo(() => {
    let out = all;
    if (stage === "attention") out = out.filter((l) => attentionIds.has(l.id));
    else if (stage === "open") out = out.filter((l) => !["treatment", "lost"].includes(l.stage));
    else if (stage !== "all") out = out.filter((l) => l.stage === stage);

    if (source) out = out.filter((l) => l.source === source);
    if (owner) out = out.filter((l) => l.callerId === owner);

    const term = q.trim().toLowerCase();
    if (term) {
      out = out.filter(
        (l) =>
          l.name.toLowerCase().includes(term) ||
          l.phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")) ||
          (l.mrd ?? "").toLowerCase().includes(term) ||
          l.city.toLowerCase().includes(term)
      );
    }
    return [...out].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [all, stage, source, owner, q, attentionIds]);

  function exportRows() {
    downloadCsv(
      "khushi-ivf-enquiries",
      rows.map((l) => ({
        Name: l.name,
        Phone: l.phone,
        MRD: l.mrd ?? "",
        City: l.city,
        Language: l.language,
        Source: SOURCE_LABEL[l.source],
        Stage: STAGE_LABEL[l.stage],
        "Enquiry date": new Date(l.createdAt).toLocaleDateString("en-IN"),
        "Looked after by": s.users.find((u) => u.id === l.callerId)?.name ?? "",
        "Last contact": l.lastContactAt ? new Date(l.lastContactAt).toLocaleDateString("en-IN") : "Never",
      }))
    );
    toast({ title: "Exported to Excel", body: `${rows.length} rows downloaded.`, tone: "good" });
  }

  const ownerOptions = s.users
    .filter((u) => u.role === "caller")
    .map((u) => ({ value: u.id, label: u.name }));

  return (
    <>
      <PageHeader
        title="Enquiries"
        subtitle={
          s.role === "caller"
            ? "Everyone assigned to you, from every channel, in one list."
            : "Everyone who has contacted the clinic, from every channel, in one list."
        }
        actions={
          <>
            {can(s.role, "do.export") && <Button icon={Download} onClick={exportRows}>Export</Button>}
            <Button icon={Plus} variant="primary" onClick={() => setShowNew(true)}>
              Add an enquiry
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <FilterChips<StageFilter>
            value={stage}
            onChange={setStage}
            options={[
              { value: "open", label: "Still open", count: counts.open },
              { value: "attention", label: "Needs attention", count: counts.attention },
              ...STAGE_ORDER.map((st) => ({ value: st as StageFilter, label: STAGE_LABEL[st], count: counts[st] })),
              { value: "lost" as StageFilter, label: "Not proceeding", count: counts.lost },
              { value: "all", label: "Everyone", count: counts.all },
            ]}
          />

          <FilterBar
            search={
              <SearchInput value={q} onChange={setQ} placeholder="Search name, phone, MRD or city" />
            }
          >
            <Select
              value={source}
              onChange={setSource}
              placeholder="Any channel"
              className="sm:w-[170px]"
              options={(Object.keys(SOURCE_LABEL) as Source[]).map((k) => ({ value: k, label: SOURCE_LABEL[k] }))}
            />
            {can(s.role, "view.enquiries.all") && (
              <Select value={owner} onChange={setOwner} placeholder="Anyone" className="sm:w-[190px]" options={ownerOptions} />
            )}
            {(source || owner || q) && (
              <Button
                size="sm"
                variant="ghost"
                className="col-span-2 sm:col-auto"
                onClick={() => {
                  setSource("");
                  setOwner("");
                  setQ("");
                }}
              >
                Clear filters
              </Button>
            )}
            <span className="ml-auto hidden items-center gap-2 lg:flex">
              <Filter className="h-3.5 w-3.5 text-ink-faint" />
              <Pill tone="neutral">
                {rows.length} of {all.length}
              </Pill>
            </span>
          </FilterBar>
        </div>
      </PageHeader>

      <Card>
        <LeadTable
          leads={rows}
          emptyTitle="Nothing matches those filters"
          emptyBody="Try clearing a filter, or widen the search."
        />
      </Card>

      {rows.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 px-1 text-caption text-ink-faint">
          <Users2 className="h-3.5 w-3.5" />
          Showing {rows.length} {rows.length === 1 ? "person" : "people"}. Click any row to open their full record.
        </p>
      )}

      <NewEnquiryModal open={showNew} onClose={() => setShowNew(false)} />
    </>
  );
}
