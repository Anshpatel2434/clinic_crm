"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { NAV } from "@/lib/nav";
import { can } from "@/lib/rbac";
import { useStore } from "@/lib/store";
import { needsAttention, threads, visibleLeads } from "@/lib/selectors";
import { ChevronDown, Stethoscope } from "lucide-react";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { s } = useStore();
  const path = usePathname();

  // Live counts in the nav, so the next thing to do is obvious before
  // anyone clicks anything.
  const counts = useMemo(() => {
    const leads = visibleLeads(s, s.role, s.currentUserId);
    return {
      "/enquiries": needsAttention(s, leads).length,
      "/whatsapp": threads(s, leads, s.botPaused).filter((t) => t.unread).length,
      "/appointments": s.appointments.filter((a) => {
        const d = new Date(a.at);
        const n = new Date(s.now);
        return d.toDateString() === n.toDateString() && ["booked", "confirmed"].includes(a.status);
      }).length,
    } as Record<string, number>;
  }, [s]);

  const groups = NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.need.some((p) => can(s.role, p))),
  })).filter((g) => g.items.length > 0);

  // "More" opens itself if you are already on one of its screens, so you are
  // never looking at a page whose own nav entry is hidden.
  const inSecondary = groups.some(
    (g) => g.secondary && g.items.some((i) => (i.href === "/" ? path === "/" : path.startsWith(i.href)))
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const showMore = moreOpen || inSecondary;

  return (
    <nav className="flex h-full w-[248px] shrink-0 flex-col border-r border-line bg-white">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5 px-5 py-5">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-brand">
          <Stethoscope className="h-4.5 w-4.5" strokeWidth={2.2} />
        </span>
        <span className="leading-tight">
          <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-ink">Khushi IVF</span>
          <span className="block text-[11px] text-ink-faint">Patient CRM</span>
        </span>
      </Link>

      <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.title} className="mb-5">
            {g.secondary ? (
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={showMore}
                className="mb-1.5 flex w-full items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-faint transition-colors hover:text-ink-muted focus-ring"
              >
                <span>{g.title}</span>
                <ChevronDown
                  className={clsx("h-3 w-3 transition-transform", showMore && "rotate-180")}
                  strokeWidth={2.5}
                />
              </button>
            ) : (
              <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-ink-faint">{g.title}</p>
            )}
            <ul className={clsx("space-y-0.5", g.secondary && !showMore && "hidden")}>
              {g.items.map((it) => {
                const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
                const Icon = it.icon;
                const badge = counts[it.href];
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      onClick={onNavigate}
                      title={it.blurb}
                      className={clsx(
                        "group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors focus-ring",
                        active ? "bg-brand-50 text-brand-700" : "text-ink-muted hover:bg-slate-50 hover:text-ink"
                      )}
                    >
                      <Icon className={clsx("h-4 w-4 shrink-0", active ? "text-brand-600" : "text-ink-faint group-hover:text-ink-muted")} strokeWidth={2} />
                      <span className="flex-1 truncate">{it.label}</span>
                      {badge > 0 && (
                        <span
                          className={clsx(
                            "min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10.5px] font-semibold leading-none",
                            active ? "bg-brand-500 text-white" : "bg-slate-100 text-ink-muted group-hover:bg-slate-200"
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line px-5 py-3.5">
        <p className="text-[10.5px] leading-relaxed text-ink-faint">
          Built by <span className="font-semibold text-ink-muted">Okra Tech Labs</span>
          <br />
          Demo data · nothing here is real
        </p>
      </div>
    </nav>
  );
}
