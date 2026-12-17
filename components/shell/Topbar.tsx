"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, LogOut, Menu, Radio, RotateCcw, Search, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_BLURB, ROLE_LABEL } from "@/lib/rbac";
import { visibleLeads } from "@/lib/selectors";
import { findItem } from "@/lib/nav";
import { Role } from "@/lib/types";
import { Avatar } from "@/components/ui/base";
import { StageBadge } from "@/components/ui/badges";

const ROLES: Role[] = ["admin", "manager", "caller", "counsellor", "frontdesk"];

/**
 * The bar across the top of the content area: search on the left, the
 * demo controls and the account on the right. Same height as the logo
 * block in the sidebar, so the two line up across the divider.
 */
export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { s, dispatch, me } = useStore();
  const path = usePathname();
  const router = useRouter();
  const item = findItem(path);

  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [openRole, setOpenRole] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(t)) setFocus(false);
      if (roleRef.current && !roleRef.current.contains(t)) setOpenRole(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocus(false);
        setOpenRole(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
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
    <header className="flex h-[72px] shrink-0 items-center gap-3 border-b border-line bg-sheet px-4 lg:px-6">
      <button
        onClick={onMenu}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-hover lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-[18px] w-[18px]" />
      </button>

      {/* --- search ----------------------------------------------------- */}
      <div ref={searchRef} className="relative w-full max-w-[380px]">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setFocus(true);
          }}
          onFocus={() => setFocus(true)}
          placeholder="Search a patient, phone number or MRD"
          className="h-11 w-full rounded-full border border-line bg-sunken pl-11 pr-11 text-label text-ink transition-colors placeholder:text-ink-faint focus:border-brand-300 focus:bg-sheet focus:outline-none focus:ring-4 focus:ring-brand-500/10"
        />
        {q ? (
          <button
            onClick={() => setQ("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink"
            aria-label="Clear"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-sheet px-1.5 py-0.5 text-[10px] font-semibold text-ink-faint sm:block">
            CTRL + F
          </span>
        )}

        {focus && q.trim().length >= 2 && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 animate-fade-up overflow-hidden rounded-2xl border border-line bg-sheet shadow-pop">
            {results.length === 0 ? (
              <p className="px-4 py-5 text-center text-caption text-ink-faint">Nobody found for “{q}”</p>
            ) : (
              <ul className="scroll-thin max-h-[340px] overflow-y-auto py-1.5">
                {results.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/enquiries/${l.id}`}
                      onClick={() => {
                        setFocus(false);
                        setQ("");
                      }}
                      className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-hover"
                    >
                      <Avatar initials={l.name.slice(0, 2).toUpperCase()} tone="bg-ink-faint" size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label text-ink">{l.name}</span>
                        <span className="block truncate text-caption text-ink-faint">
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

      {/* --- demo controls ---------------------------------------------- */}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          onClick={() => dispatch({ type: "toggleLive" })}
          title={s.liveFeed ? "New enquiries are arriving live. Click to pause." : "Live enquiries paused. Click to resume."}
          className={clsx(
            "hidden h-10 items-center gap-2 rounded-full border px-3.5 text-caption font-medium transition-colors md:inline-flex",
            s.liveFeed ? "border-good-500/25 bg-good-50 text-good-700" : "border-line-strong bg-sheet text-ink-faint"
          )}
        >
          <Radio className={clsx("h-3.5 w-3.5", s.liveFeed && "animate-pulse")} />
          {s.liveFeed ? "Live" : "Paused"}
        </button>

        <button
          onClick={() => dispatch({ type: "reset", now: Date.now() })}
          title="Put the demo data back to how it started"
          className="hidden h-10 w-10 items-center justify-center rounded-full border border-line-strong bg-sheet text-ink-muted transition-colors hover:bg-hover hover:text-ink sm:inline-flex"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        {/* --- account -------------------------------------------------- */}
        <div ref={roleRef} className="relative">
          <button
            onClick={() => setOpenRole((o) => !o)}
            className="flex h-12 items-center gap-2.5 rounded-full pl-1 pr-2 transition-colors hover:bg-hover"
          >
            <Avatar initials={me.initials} tone={me.tone} size="md" />
            <span className="hidden text-left leading-tight lg:block">
              <span className="block text-[10.5px] text-ink-faint">Welcome back,</span>
              <span className="block text-label font-semibold text-ink">{me.name}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
          </button>

          {openRole && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[300px] animate-fade-up overflow-hidden rounded-2xl border border-line bg-sheet shadow-pop">
              <div className="border-b border-line px-4 py-3">
                <p className="text-label font-semibold text-ink">View the system as</p>
                <p className="mt-0.5 text-caption leading-snug text-ink-faint">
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
                        className={clsx(
                          "flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors",
                          on ? "bg-brand-50/70" : "hover:bg-hover"
                        )}
                      >
                        <span
                          className={clsx(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                            on ? "border-brand-500 bg-brand-500" : "border-line-strong"
                          )}
                        >
                          {on && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
                        </span>
                        <span className="min-w-0">
                          <span className={clsx("block text-label font-medium", on ? "text-brand-700" : "text-ink")}>
                            {ROLE_LABEL[r]}
                          </span>
                          <span className="mt-0.5 block text-caption leading-snug text-ink-faint">{ROLE_BLURB[r]}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="border-t border-line p-1.5">
                <button
                  onClick={() => {
                    setOpenRole(false);
                    dispatch({ type: "signOut" });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-label font-medium text-ink-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
