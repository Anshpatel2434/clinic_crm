"use client";

import clsx from "clsx";
import Link from "next/link";
import { useMemo, useState } from "react";
import { GripVertical, Info, MoveRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { visibleLeads } from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { Lead, LOST_REASONS, Stage, STAGE_HELP, STAGE_LABEL, STAGE_ORDER } from "@/lib/types";
import { ago } from "@/lib/format";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Pill } from "@/components/ui/base";
import { SourceBadge, STAGE_BAR } from "@/components/ui/badges";
import { Modal } from "@/components/ui/Modal";
import { Field, Select, SearchInput } from "@/components/ui/form";

const COLUMNS: Stage[] = [...STAGE_ORDER, "lost"];

export default function PipelinePage() {
  const { s, dispatch, toast } = useStore();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [q, setQ] = useState("");
  const [lostFor, setLostFor] = useState<Lead | null>(null);
  const [lostReason, setLostReason] = useState("");

  const leads = useMemo(() => {
    const all = visibleLeads(s, s.role, s.currentUserId);
    const term = q.trim().toLowerCase();
    return term ? all.filter((l) => l.name.toLowerCase().includes(term) || l.phone.includes(term)) : all;
  }, [s, q]);

  const byStage = useMemo(() => {
    const m = new Map<Stage, Lead[]>();
    COLUMNS.forEach((st) => m.set(st, []));
    leads.forEach((l) => m.get(l.stage)?.push(l));
    m.forEach((arr) => arr.sort((a, b) => +new Date(b.stageChangedAt) - +new Date(a.stageChangedAt)));
    return m;
  }, [leads]);

  const editable = can(s.role, "do.changestage");

  function drop(stage: Stage) {
    const id = dragging;
    setDragging(null);
    setOver(null);
    if (!id) return;
    const lead = s.leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;

    if (stage === "lost") {
      setLostFor(lead);
      return;
    }
    dispatch({ type: "changeStage", leadId: id, toStage: stage });
    toast({ title: "Moved", body: `${lead.name} → ${STAGE_LABEL[stage]}`, tone: "good", href: `/enquiries/${id}` });
  }

  return (
    <>
      <PageHeader
        title="Pipeline"
        subtitle="Every open enquiry, in the order it moves. Drag a card to move someone forward."
        actions={<SearchInput value={q} onChange={setQ} placeholder="Find someone" className="w-[240px]" />}
      />

      {!editable && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-brand-50/70 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <p className="text-[12.5px] leading-relaxed text-brand-900">
            Your role can see the pipeline but not move cards. Switch to Manager at the top right to try it.
          </p>
        </div>
      )}

      <div className="-mx-4 overflow-x-auto scroll-thin px-4 pb-3 lg:-mx-7 lg:px-7">
        <div className="flex min-w-max gap-3.5">
          {COLUMNS.map((stage) => {
            const items = byStage.get(stage) ?? [];
            const isOver = over === stage && dragging !== null;
            return (
              <section
                key={stage}
                onDragOver={(e) => {
                  if (!editable) return;
                  e.preventDefault();
                  setOver(stage);
                }}
                onDragLeave={() => setOver((o) => (o === stage ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (editable) drop(stage);
                }}
                className={clsx(
                  "flex w-[272px] shrink-0 flex-col rounded-2xl border bg-white/70 transition-colors",
                  isOver ? "border-brand-400 bg-brand-50/70 ring-2 ring-brand-500/15" : "border-line/70"
                )}
              >
                <header className="rounded-t-2xl border-b border-line/70 bg-white px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className={clsx("h-2 w-2 rounded-full", STAGE_BAR[stage])} />
                      <h2 className="text-[13px] font-semibold text-ink">{STAGE_LABEL[stage]}</h2>
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{items.length}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-ink-faint">{STAGE_HELP[stage]}</p>
                </header>

                <div className="scroll-thin max-h-[calc(100vh-305px)] min-h-[120px] flex-1 space-y-2 overflow-y-auto p-2.5">
                  {items.length === 0 ? (
                    <p className="px-2 py-6 text-center text-[12px] text-ink-faint">
                      {isOver ? "Drop here" : "Nobody at this stage"}
                    </p>
                  ) : (
                    items.map((l) => (
                      <article
                        key={l.id}
                        draggable={editable}
                        onDragStart={() => setDragging(l.id)}
                        onDragEnd={() => {
                          setDragging(null);
                          setOver(null);
                        }}
                        className={clsx(
                          "group rounded-xl border border-line bg-white p-3 shadow-sm transition-all",
                          editable && "cursor-grab active:cursor-grabbing hover:border-slate-300 hover:shadow-card",
                          dragging === l.id && "opacity-40",
                          l.isNew && "ring-2 ring-brand-300"
                        )}
                      >
                        <div className="flex items-start gap-2">
                          {editable && <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-400" />}
                          <div className="min-w-0 flex-1">
                            <Link href={`/enquiries/${l.id}`} className="block truncate text-[13px] font-medium text-ink hover:text-brand-700">
                              {l.name}
                            </Link>
                            <p className="mt-0.5 truncate text-[11px] text-ink-faint">{l.phone}</p>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <SourceBadge source={l.source} />
                          {l.callerId && (
                            <Avatar
                              initials={s.users.find((u) => u.id === l.callerId)?.initials ?? "?"}
                              tone={s.users.find((u) => u.id === l.callerId)?.tone}
                              size="xs"
                              name={s.users.find((u) => u.id === l.callerId)?.name}
                            />
                          )}
                        </div>

                        <p className="mt-2 border-t border-line/70 pt-2 text-[11px] text-ink-faint">
                          {stage === "lost" && l.lostReason
                            ? LOST_REASONS.find((r) => r.value === l.lostReason)?.label ?? l.lostReason
                            : `Here since ${ago(l.stageChangedAt, s.now).toLowerCase()}`}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <p className="mt-2 flex items-center gap-1.5 px-1 text-[12px] text-ink-faint">
        <MoveRight className="h-3.5 w-3.5" />
        Every move is time-stamped, so the reports know exactly how long each step takes.
      </p>

      <Modal
        open={!!lostFor}
        onClose={() => {
          setLostFor(null);
          setLostReason("");
        }}
        title="Why are they not going ahead?"
        hint="Recording the reason is what makes the 'lost enquiries' report useful."
        width="sm"
        footer={
          <>
            <Button
              onClick={() => {
                setLostFor(null);
                setLostReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!lostReason}
              onClick={() => {
                if (!lostFor) return;
                dispatch({ type: "changeStage", leadId: lostFor.id, toStage: "lost", lostReason });
                toast({ title: "Enquiry closed", body: `${lostFor.name} marked as not proceeding.`, tone: "warn" });
                setLostFor(null);
                setLostReason("");
              }}
            >
              Close enquiry
            </Button>
          </>
        }
      >
        <Field label="Reason" required>
          <Select value={lostReason} onChange={setLostReason} placeholder="Choose a reason" options={LOST_REASONS} />
        </Field>
        {lostFor && (
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-ink-faint">
            <Pill tone="neutral">{lostFor.name}</Pill> will still appear in reports and can be reopened at any time.
          </p>
        )}
      </Modal>
    </>
  );
}
