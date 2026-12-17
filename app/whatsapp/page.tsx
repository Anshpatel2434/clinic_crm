"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Bot, MessageCircle, User2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { threads, visibleLeads } from "@/lib/selectors";
import { ago } from "@/lib/format";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Card, EmptyState, Pill } from "@/components/ui/base";
import { FilterChips, SearchInput } from "@/components/ui/form";
import { StageBadge } from "@/components/ui/badges";
import { Thread } from "@/components/whatsapp/Thread";

type Filter = "all" | "needs_person" | "bot" | "unread";

export default function WhatsAppPage() {
  const { s } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const leads = useMemo(() => visibleLeads(s, s.role, s.currentUserId), [s]);
  const all = useMemo(() => threads(s, leads, s.botPaused), [s, leads]);

  const list = useMemo(() => {
    let out = all;
    if (filter === "bot") out = out.filter((t) => t.botHandled);
    if (filter === "needs_person") out = out.filter((t) => t.unread && t.botHandled);
    if (filter === "unread") out = out.filter((t) => t.unread);
    const term = q.trim().toLowerCase();
    if (term) out = out.filter((t) => t.lead.name.toLowerCase().includes(term) || t.lead.phone.includes(term));
    return out;
  }, [all, filter, q]);

  useEffect(() => {
    if (!selected && list.length > 0) setSelected(list[0].leadId);
  }, [list, selected]);

  const current = all.find((t) => t.leadId === selected);

  const counts = {
    all: all.length,
    unread: all.filter((t) => t.unread).length,
    bot: all.filter((t) => t.botHandled).length,
    needs_person: all.filter((t) => t.unread && t.botHandled).length,
  };

  return (
    <>
      <PageHeader
        title="WhatsApp"
        subtitle="One shared inbox on the clinic's own number. The bot answers first; take over whenever you want."
        actions={
          <div className="flex items-center gap-2">
            <Pill tone="good" dot>Connected · +91 79 4800 1200</Pill>
          </div>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex h-[calc(100vh-232px)] min-h-[520px]">
          {/* list ------------------------------------------------------- */}
          <div className={clsx("flex w-full flex-col border-r border-line md:w-[332px] md:shrink-0", selected && "hidden md:flex")}>
            <div className="space-y-2.5 border-b border-line px-4 py-3">
              <SearchInput value={q} onChange={setQ} placeholder="Search conversations" />
              <FilterChips<Filter>
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All", count: counts.all },
                  { value: "unread", label: "Waiting on us", count: counts.unread },
                  { value: "bot", label: "Bot", count: counts.bot },
                ]}
              />
            </div>

            <div className="scroll-thin flex-1 overflow-y-auto">
              {list.length === 0 ? (
                <EmptyState icon={MessageCircle} title="No conversations" body="Nothing matches that filter." />
              ) : (
                <ul className="divide-y divide-line/70">
                  {list.map((t) => {
                    const on = t.leadId === selected;
                    return (
                      <li key={t.leadId}>
                        <button
                          onClick={() => setSelected(t.leadId)}
                          className={clsx("flex w-full gap-3 px-4 py-3 text-left transition-colors", on ? "bg-brand-50/70" : "hover:bg-slate-50")}
                        >
                          <Avatar initials={t.lead.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className={clsx("truncate text-[13px] font-medium", on ? "text-brand-900" : "text-ink")}>{t.lead.name}</span>
                              <span className="shrink-0 text-[10.5px] text-ink-faint">{ago(t.last.at, s.now)}</span>
                            </span>
                            <span className="mt-0.5 flex items-center gap-1.5">
                              {t.last.direction === "out" && (
                                <span className="shrink-0 text-ink-faint">
                                  {t.last.author === "bot" ? <Bot className="h-3 w-3" /> : <User2 className="h-3 w-3" />}
                                </span>
                              )}
                              <span className="line-clamp-1 flex-1 text-[11.5px] text-ink-faint">{t.last.text}</span>
                            </span>
                            <span className="mt-1.5 flex items-center gap-1.5">
                              {t.unread && <Pill tone="good" dot>New</Pill>}
                              {t.botHandled && <Pill tone="brand">Bot is on it</Pill>}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* thread ----------------------------------------------------- */}
          <div className={clsx("flex min-w-0 flex-1 flex-col", !selected && "hidden md:flex")}>
            {!current ? (
              <EmptyState icon={MessageCircle} title="Pick a conversation" body="Choose someone on the left to read and reply to their messages." />
            ) : (
              <>
                <div className="flex items-center gap-3 border-b border-line px-5 py-3">
                  <button onClick={() => setSelected(null)} className="text-[12.5px] font-medium text-ink-muted md:hidden">
                    ← Back
                  </button>
                  <Avatar initials={current.lead.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">{current.lead.name}</p>
                    <p className="truncate text-[11.5px] text-ink-faint">
                      {current.lead.phone} · {current.lead.city} · speaks {current.lead.language}
                    </p>
                  </div>
                  <StageBadge stage={current.lead.stage} />
                  <Link
                    href={`/enquiries/${current.leadId}`}
                    className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-slate-50 hover:text-ink"
                  >
                    Full record <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="min-h-0 flex-1">
                  <Thread lead={current.lead} />
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
