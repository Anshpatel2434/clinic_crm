"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { ChevronLeft, Stethoscope } from "lucide-react";
import { NAV } from "@/lib/nav";
import { can } from "@/lib/rbac";
import { useStore } from "@/lib/store";
import { needsAttention, threads, visibleLeads } from "@/lib/selectors";

/**
 * The sidebar from the references: logo, one list of screens, a quiet
 * "MORE" section under a hairline, and the demo note at the foot.
 *
 * The active row is a soft blue tint with a blue icon and blue label —
 * no bar, no shadow, no gradient. Counts ride on the right of the row so
 * the next thing to do is visible before anyone clicks anything.
 */
export function Sidebar({
  collapsed,
  onToggle,
  onNavigate,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}) {
  const { s } = useStore();
  const path = usePathname();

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

  return (
    <nav
      className={clsx(
        "flex h-full shrink-0 flex-col border-r border-line bg-sheet transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-[240px]"
      )}
    >
      {/* --- logo ------------------------------------------------------ */}
      <div className={clsx("flex h-[72px] items-center gap-2.5 px-5", collapsed && "justify-center px-0")}>
        <Link href="/" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
            <Stethoscope className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-h3 text-ink">Khushi IVF</span>
              <span className="block text-[10.5px] text-ink-faint">Patient CRM</span>
            </span>
          )}
        </Link>
        {!collapsed && onToggle && (
          <button
            onClick={onToggle}
            aria-label="Collapse the sidebar"
            title="Collapse the sidebar"
            className="ml-auto hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-ink-faint transition-colors hover:bg-hover hover:text-ink lg:inline-flex"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* --- screens --------------------------------------------------- */}
      <div className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4">
        {groups.map((g, gi) => (
          <div key={g.title} className={clsx(gi > 0 && "mt-5 border-t border-line pt-5")}>
            {!collapsed && <p className="overline mb-2 px-2.5">{gi === 0 ? "Daily work" : "More"}</p>}
            <ul className="space-y-1">
              {g.items.map((it) => {
                const Icon = it.icon;
                const on = it.href === "/" ? path === "/" : path.startsWith(it.href);
                const badge = counts[it.href];
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      onClick={onNavigate}
                      title={collapsed ? it.label : it.blurb}
                      className={clsx(
                        "group flex items-center gap-3 rounded-xl text-label transition-colors duration-150 focus-ring",
                        collapsed ? "justify-center px-0 py-2.5" : "px-2.5 py-2.5",
                        on ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-muted hover:bg-hover hover:text-ink"
                      )}
                    >
                      <Icon
                        className={clsx("h-[18px] w-[18px] shrink-0", on ? "text-brand-500" : "text-ink-faint group-hover:text-ink-muted")}
                        strokeWidth={2}
                      />
                      {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
                      {!collapsed && badge > 0 && (
                        <span
                          className={clsx(
                            "min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10.5px] font-semibold leading-none",
                            on ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-600"
                          )}
                        >
                          {badge}
                        </span>
                      )}
                      {collapsed && badge > 0 && (
                        <span className="absolute ml-5 -mt-5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-sheet" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* --- demo note -------------------------------------------------- */}
      {!collapsed && (
        <div className="border-t border-line px-5 py-4">
          <p className="text-[10.5px] leading-relaxed text-ink-faint">
            Built by <span className="font-semibold text-ink-muted">Okra Tech Labs</span>
            <br />
            Demo data · nothing here is real
          </p>
        </div>
      )}
    </nav>
  );
}
