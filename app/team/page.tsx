"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";
import { Check, Minus, Plus, ShieldCheck, UserPlus } from "lucide-react";
import { useStore } from "@/lib/store";
import { ALL_PERMISSIONS, can, ROLE_BLURB, ROLE_LABEL } from "@/lib/rbac";
import { Role } from "@/lib/types";
import { callerRows } from "@/lib/selectors";
import { PageHeader } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, Pill } from "@/components/ui/base";

const ROLES: Role[] = ["admin", "manager", "caller", "counsellor", "frontdesk"];

export default function TeamPage() {
  const { s, dispatch, toast } = useStore();
  const [group, setGroup] = useState<string>("all");

  const load = useMemo(() => {
    const m = new Map<string, number>();
    callerRows(s, s.leads).forEach((c) => m.set(c.user.id, c.assigned));
    return m;
  }, [s]);

  const groups = Array.from(new Set(ALL_PERMISSIONS.map((p) => p.group)));
  const perms = group === "all" ? ALL_PERMISSIONS : ALL_PERMISSIONS.filter((p) => p.group === group);

  return (
    <>
      <PageHeader
        title="Team & access"
        subtitle="Who works in the system, and exactly what each kind of user is allowed to see and do."
        actions={
          <Button
            icon={UserPlus}
            variant="primary"
            onClick={() => toast({ title: "Adding users", body: "In the live system an admin invites staff by email. Turned off in this demo.", tone: "warn" })}
          >
            Add a user
          </Button>
        }
      />

      {/* ---- people ------------------------------------------------------ */}
      <Card>
        <CardHead title="People" hint={`${s.users.length} staff accounts. Adding staff costs nothing — there are no per-user licence fees.`} />
        <div className="mt-3 overflow-x-auto scroll-thin">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <Th className="pl-5">Name</Th>
                <Th>Role</Th>
                <Th>Languages</Th>
                <Th>Shift</Th>
                <Th className="text-right">Enquiries</Th>
                <Th className="pr-5">Status</Th>
              </tr>
            </thead>
            <tbody>
              {s.users.map((u) => (
                <tr key={u.id} className="border-b border-line/70 last:border-0 hover:bg-slate-50/80">
                  <Td className="pl-5">
                    <span className="flex items-center gap-3">
                      <Avatar initials={u.initials} tone={u.tone} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-ink">{u.name}</span>
                        <span className="block truncate text-[11.5px] text-ink-faint">{u.title}</span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <Pill tone={u.role === "admin" ? "dark" : u.role === "manager" ? "brand" : "neutral"}>{ROLE_LABEL[u.role]}</Pill>
                  </Td>
                  <Td className="text-ink-muted">{u.languages.join(", ")}</Td>
                  <Td className="text-ink-muted">{u.shift ?? "—"}</Td>
                  <Td className="text-right">{load.get(u.id) ?? "—"}</Td>
                  <Td className="pr-5">
                    <Pill tone="good" dot>Active</Pill>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ---- what each role can do --------------------------------------- */}
      <Card className="mt-4">
        <CardHead
          title="What each role can do"
          hint="This is live — switching your own role at the top right changes the screens you see."
          right={
            <div className="flex flex-wrap gap-1.5">
              {["all", ...groups].map((g) => (
                <button
                  key={g}
                  onClick={() => setGroup(g)}
                  className={clsx(
                    "rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                    group === g ? "border-transparent bg-ink text-white" : "border-line bg-white text-ink-muted hover:text-ink"
                  )}
                >
                  {g === "all" ? "Everything" : g}
                </button>
              ))}
            </div>
          }
        />

        <div className="mt-3 overflow-x-auto scroll-thin">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                <Th className="pl-5">Can they…</Th>
                {ROLES.map((r) => (
                  <th key={r} className="px-3 py-3 text-center">
                    <span className="block text-[11.5px] font-semibold text-ink">{ROLE_LABEL[r]}</span>
                    <span className="mx-auto mt-1 block max-w-[110px] text-[10px] font-normal leading-snug text-ink-faint">{ROLE_BLURB[r]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perms.map((p) => (
                <tr key={p.key} className="border-b border-line/70 last:border-0 hover:bg-slate-50/60">
                  <Td className="pl-5">
                    <span className="text-[13px] text-ink">{p.label}</span>
                    <span className="ml-2 text-[11px] text-ink-faint">{p.group}</span>
                  </Td>
                  {ROLES.map((r) => {
                    const ok = can(r, p.key);
                    return (
                      <td key={r} className="px-3 py-3 text-center">
                        <span
                          className={clsx(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full",
                            ok ? "bg-good-50 text-good-700" : "bg-slate-100 text-slate-300"
                          )}
                        >
                          {ok ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Minus className="h-3.5 w-3.5" strokeWidth={3} />}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="m-5 mt-4 flex items-start gap-2.5 rounded-xl bg-brand-50/70 p-4">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <p className="text-[12.5px] leading-relaxed text-brand-900">
            A caller can only ever open the enquiries assigned to them. Clinical notes and anything to do with money are
            limited to the roles that need them, and every view, edit and export is written to the activity log.
          </p>
        </div>
      </Card>
    </>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={clsx("px-4 py-3 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint", className)}>{children}</th>;
}
function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={clsx("px-4 py-3 text-[13px] text-ink", className)}>{children}</td>;
}
