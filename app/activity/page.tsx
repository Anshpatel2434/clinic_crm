"use client";

import { useMemo, useState } from "react";
import { Download, ScrollText, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { can } from "@/lib/rbac";
import { ago, dateTime } from "@/lib/format";
import { downloadCsv } from "@/lib/export";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { SearchInput, Select } from "@/components/ui/form";

export default function ActivityPage() {
  const { s, toast } = useStore();
  const [q, setQ] = useState("");
  const [who, setWho] = useState("");

  const rows = useMemo(() => {
    let out = s.audit;
    if (who) out = out.filter((a) => a.userId === who);
    const term = q.trim().toLowerCase();
    if (term) out = out.filter((a) => a.action.toLowerCase().includes(term) || a.target.toLowerCase().includes(term));
    return [...out].sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }, [s.audit, q, who]);

  function exportRows() {
    downloadCsv(
      "khushi-ivf-activity-log",
      rows.map((a) => ({
        When: dateTime(a.at),
        Who: s.users.find((u) => u.id === a.userId)?.name ?? a.userId,
        Action: a.action,
        Record: a.target,
      }))
    );
    toast({ title: "Exported to Excel", body: `${rows.length} log entries downloaded.`, tone: "good" });
  }

  return (
    <>
      <PageHeader
        title="Activity log"
        subtitle="Every action, with who did it and when. Nothing can be edited."
        actions={
          <>
            <SearchInput value={q} onChange={setQ} placeholder="Search actions" className="w-full sm:w-[220px]" />
            <Select
              value={who}
              onChange={setWho}
              placeholder="Anyone"
              className="min-w-0 flex-1 sm:w-[180px] sm:flex-none"
              options={s.users.map((u) => ({ value: u.id, label: u.name }))}
            />
            {can(s.role, "do.export") && <Button icon={Download} onClick={exportRows}>Export</Button>}
          </>
        }
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-good-500/20 bg-good-50 px-4 py-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-good-700" />
        <p className="text-caption leading-relaxed text-good-700">
          Required for medical records under India&apos;s data protection rules. The log records views, edits, exports and
          logins, and is kept for the retention period the clinic sets.
        </p>
      </div>

      <Card>
        <CardHead title="Recent activity" hint={`${rows.length} entr${rows.length === 1 ? "y" : "ies"}`} right={<Pill tone="neutral">Newest first</Pill>} />
        <div className="mt-3">
          {rows.length === 0 ? (
            <EmptyState icon={ScrollText} title="Nothing matches" body="Try clearing the search or picking a different person." />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((a) => {
                const u = s.users.find((x) => x.id === a.userId);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar initials={u?.initials ?? "??"} tone={u?.tone ?? "bg-ink-faint"} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-label text-ink">
                        <strong className="font-medium">{u?.name ?? "Unknown user"}</strong> · {a.action}
                      </span>
                      <span className="block truncate text-micro text-ink-faint">{a.target}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-micro text-ink-muted">{ago(a.at, s.now)}</span>
                      <span className="block text-[10.5px] text-ink-faint">{dateTime(a.at)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
