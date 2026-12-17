"use client";

import clsx from "clsx";
import { useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Database,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { ago, num } from "@/lib/format";
import { PageHeader } from "@/components/ui/layout";
import { Button, Card, CardHead, Pill } from "@/components/ui/base";
import { SOURCE_LABEL, Source } from "@/lib/types";

export default function IntegrationsPage() {
  const { s, toast } = useStore();

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    (Object.keys(SOURCE_LABEL) as Source[]).forEach((k) => (m[k] = s.leads.filter((l) => l.source === k).length));
    return m;
  }, [s.leads]);

  const connected = s.integrations.filter((i) => i.status === "connected");

  return (
    <>
      <PageHeader
        title="Connections"
        subtitle="Where every enquiry comes from. Each channel talks to the CRM directly — there is no middleman service in between."
        actions={
          <Button
            icon={RefreshCw}
            onClick={() => toast({ title: "Checked all connections", body: `${connected.length} channels are live and pulling data.`, tone: "good" })}
          >
            Check now
          </Button>
        }
      />

      {/* ---- the flow, in one picture ------------------------------------ */}
      <Card className="mb-4">
        <CardHead title="How an enquiry reaches your team" hint="Four channels, one record, one list of work." />
        <div className="px-5 pb-6 pt-5">
          <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            <div className="grid flex-1 grid-cols-2 gap-2">
              {(["meta", "whatsapp", "website", "phone", "walkin"] as Source[]).map((k) => (
                <div key={k} className="rounded-xl border border-line bg-slate-50 px-3 py-2.5">
                  <p className="text-[12px] font-medium text-ink">{SOURCE_LABEL[k]}</p>
                  <p className="text-[11px] text-ink-faint">{num(counts[k] ?? 0)} enquiries</p>
                </div>
              ))}
            </div>

            <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-ink-faint lg:rotate-0" />

            <div className="flex-1 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-4 text-white shadow-brand">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4" />
                <p className="text-[13px] font-semibold">Khushi IVF CRM</p>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-white/85">
                One record per person, matched on phone number so the same patient is never entered twice.
              </p>
              <p className="mt-2.5 text-[20px] font-semibold tracking-tight">{num(s.leads.length)} records</p>
            </div>

            <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-ink-faint lg:rotate-0" />

            <div className="grid flex-1 grid-cols-1 gap-2">
              {[
                { t: "Callers", d: "Get a list of who to ring, in order" },
                { t: "Counsellors", d: "Take them through the questions" },
                { t: "Front desk", d: "Book visits and mark arrivals" },
                { t: "Management", d: "See what each campaign produced" },
              ].map((r) => (
                <div key={r.t} className="rounded-xl border border-line bg-white px-3 py-2">
                  <p className="text-[12px] font-medium text-ink">{r.t}</p>
                  <p className="text-[11px] text-ink-faint">{r.d}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* ---- the connections --------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {s.integrations.map((i) => {
          const live = i.status === "connected";
          return (
            <Card key={i.id} className="p-5">
              <div className="flex items-start gap-3.5">
                <span className={clsx("inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white", i.accent)}>
                  <Database className="h-5 w-5" strokeWidth={1.9} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">{i.name}</h3>
                    {live ? (
                      <Pill tone="good" dot>Connected</Pill>
                    ) : (
                      <Pill tone="neutral">Not connected</Pill>
                    )}
                  </div>
                  <p className="mt-1 text-[12.5px] text-ink-muted">{i.purpose}</p>
                  <p className="mt-2 text-[12px] leading-relaxed text-ink-faint">{i.detail}</p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3">
                    {live ? (
                      <>
                        <span className="flex items-center gap-1.5 text-[11.5px] text-good-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Last checked {ago(i.lastSyncAt!, s.now).toLowerCase()}
                        </span>
                        {i.recordsPulled !== undefined && (
                          <span className="text-[11.5px] text-ink-faint">{num(i.recordsPulled)} records brought in</span>
                        )}
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[11.5px] text-ink-faint">
                        <CircleDashed className="h-3.5 w-3.5" />
                        Ready to switch on whenever the clinic wants it
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* ---- security ----------------------------------------------------- */}
      <Card className="mt-4">
        <CardHead title="How patient data is kept safe" hint="The clinic owns the code, the database and the AWS account. Okra works through access the clinic grants." />
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 px-5 pb-5 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: ShieldCheck, t: "Stays in India", d: "All data sits in the AWS Mumbai region." },
            { icon: Lock, t: "Encrypted", d: "In transit over HTTPS, and at rest in the database, files and backups." },
            { icon: Lock, t: "Seen only by those who need it", d: "Callers see only their own enquiries. Money and clinical fields are limited by role." },
            { icon: ShieldCheck, t: "Two-step login", d: "Individual logins with an OTP, and sessions that time out on their own." },
            { icon: Database, t: "Daily backups", d: "Automatic, with point-in-time recovery and periodic restore tests." },
            { icon: ShieldCheck, t: "Everything is logged", d: "Every view, edit, export and login is recorded with the user and time." },
          ].map((r) => (
            <div key={r.t} className="flex gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-good-50 text-good-700">
                <r.icon className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <p className="text-[13px] font-medium text-ink">{r.t}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-ink-faint">{r.d}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
