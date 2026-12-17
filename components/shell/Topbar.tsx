"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Menu,
  Radio,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_BLURB, ROLE_LABEL } from "@/lib/rbac";
import { Role } from "@/lib/types";
import { visibleLeads } from "@/lib/selectors";
import { findItem } from "@/lib/nav";
import { Avatar, Pill } from "@/components/ui/base";
import { SourceBadge, StageBadge } from "@/components/ui/badges";

const ROLES: Role[] = ["admin", "manager", "caller", "counsellor", "frontdesk"];

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { s, dispatch, me } = useStore();
  const path = usePathname();
  const router = useRouter();
  const item = findItem(path);

  const [q, setQ] = useState("");
  const [openSearch, setOpenSearch] = useState(false);
  const [openRole, setOpenRole] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setOpenSearch(false);
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) setOpenRole(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const leads = visibleLeads(s, s.role, s.currentUserId);
    return leads
      .filter(
        (l) =>
          l.name.toLowerCase().includes(term) ||
          l.phone.replace(/\s/g, "").includes(term.replace(/\s/g, "")) ||
          (l.mrd ?? "").toLowerCase().includes(term) ||
          (l.partnerName ?? "").toLowerCase().includes(term)
      )
      .slice(0, 7);
  }, [q, s]);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md lg:px-7">
      <button onClick={onMenu} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-white lg:hidden" aria-label="Open menu">
        <Menu className="h-4.5 w-4.5" />
      </button>

      <div className="hidden min-w-0 lg:block">
        <p className="truncate text-[13px] font-semibold text-ink">{item?.label ?? "Khushi IVF"}</p>
        <p className="truncate text-[11.5px] text-ink-faint">{item?.blurb ?? ""}</p>
      </div>

      {/* search ------------------------------------------------------- */}
      <div ref={searchRef} className="relative ml-auto w-full max-w-[300px]">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpenSearch(true);
          }}
          onFocus={() => setOpenSearch(true)}
          placeholder="Search a patient or phone number"
          className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-9 text-[13px] text-ink placeholder:text-ink-faint/90 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink" aria-label="Clear">
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {openSearch && q.trim().length >= 2 && (
          <div className="absolute left-0 right-0 top-12 overflow-hidden rounded-2xl border border-line bg-white shadow-pop animate-fade-up">
            {results.length === 0 ? (
              <p className="px-4 py-5 text-center text-[13px] text-ink-faint">Nobody found for “{q}”</p>
            ) : (
              <ul className="max-h-[340px] overflow-y-auto scroll-thin py-1.5">
                {results.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/enquiries/${l.id}`}
                      onClick={() => {
                        setOpenSearch(false);
                        setQ("");
                      }}
                      className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50"
                    >
                      <Avatar initials={l.name.slice(0, 2).toUpperCase()} tone="bg-slate-300" size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">{l.name}</span>
                        <span className="block truncate text-[11.5px] text-ink-faint">
                          {l.phone} {l.mrd && `· ${l.mrd}`}
                        </span>
                      </span>
                      <StageBadge stage={l.stage} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* live feed ---------------------------------------------------- */}
      <button
        onClick={() => dispatch({ type: "toggleLive" })}
        title={s.liveFeed ? "New enquiries are arriving live. Click to pause." : "Live enquiries paused. Click to resume."}
        className={clsx(
          "hidden h-10 items-center gap-2 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors sm:inline-flex",
          s.liveFeed ? "border-good-500/25 bg-good-50 text-good-700" : "border-line bg-white text-ink-faint"
        )}
      >
        <Radio className={clsx("h-3.5 w-3.5", s.liveFeed && "animate-pulse")} />
        {s.liveFeed ? "Live" : "Paused"}
      </button>

      <button
        onClick={() => dispatch({ type: "reset", now: Date.now() })}
        title="Put the demo data back to how it started"
        className="hidden h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-faint transition-colors hover:text-ink sm:inline-flex"
      >
        <RotateCcw className="h-4 w-4" />
      </button>

      {/* role switcher ------------------------------------------------ */}
      <div ref={roleRef} className="relative">
        <button
          onClick={() => setOpenRole((o) => !o)}
          className="flex h-10 items-center gap-2 rounded-full border border-line bg-white pl-1.5 pr-3 transition-colors hover:bg-slate-50"
        >
          <Avatar initials={me.initials} tone={me.tone} size="sm" />
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[12.5px] font-semibold text-ink">{me.name}</span>
            <span className="block text-[10.5px] text-ink-faint">{ROLE_LABEL[s.role]}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-ink-faint" />
        </button>

        {openRole && (
          <div className="absolute right-0 top-12 w-[300px] overflow-hidden rounded-2xl border border-line bg-white shadow-pop animate-fade-up">
            <div className="border-b border-line px-4 py-3">
              <p className="text-[12.5px] font-semibold text-ink">View the system as</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-ink-faint">
                Each role sees a different amount. This is how access control works in the real system.
              </p>
            </div>
            <ul className="py-1.5">
              {ROLES.map((r) => {
                const on = s.role === r;
                return (
                  <li key={r}>
                    <button
                      onClick={() => {
                        dispatch({ type: "setRole", role: r });
                        setOpenRole(false);
                        router.push("/");
                      }}
                      className={clsx("flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors", on ? "bg-brand-50/60" : "hover:bg-slate-50")}
                    >
                      <span className={clsx("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", on ? "border-brand-500 bg-brand-500" : "border-slate-300")}>
                        {on && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
                      </span>
                      <span className="min-w-0">
                        <span className={clsx("block text-[13px] font-medium", on ? "text-brand-900" : "text-ink")}>{ROLE_LABEL[r]}</span>
                        <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-faint">{ROLE_BLURB[r]}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-line bg-slate-50/70 px-4 py-2.5">
              <Pill tone="neutral">Demo only — no password needed</Pill>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
