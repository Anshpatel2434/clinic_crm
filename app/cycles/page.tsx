"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, FlaskConical, Hospital, Snowflake } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  activeCycles,
  cycleDay,
  cyclesNeedingAttention,
  embryosInStorage,
  outcomesOverall,
} from "@/lib/selectors";
import { can } from "@/lib/rbac";
import { dateOf } from "@/lib/format";
import {
  CYCLE_OUTCOME_LABEL,
  CYCLE_STEP_HELP,
  CYCLE_STEP_LABEL,
  Cycle,
  CycleOutcome,
} from "@/lib/types";
import { PageHeader, Grid } from "@/components/ui/layout";
import { Avatar, Button, Card, CardHead, EmptyState, Pill } from "@/components/ui/base";
import { StatTile } from "@/components/ui/StatTile";
import { CycleOutcomeBadge, CycleTypeBadge } from "@/components/ui/badges";
import { CycleTrack, LabChain } from "@/components/cycles/CycleTrack";
import { Modal } from "@/components/ui/Modal";
import { Field, Select } from "@/components/ui/form";

export default function CyclesPage() {
  const { s, dispatch, toast } = useStore();
  const [resultFor, setResultFor] = useState<Cycle | null>(null);

  const running = useMemo(() => activeCycles(s), [s]);
  const attention = useMemo(() => cyclesNeedingAttention(s), [s]);
  const overall = useMemo(() => outcomesOverall(s), [s]);
  const frozen = useMemo(() => embryosInStorage(s), [s]);
  const mayEdit = can(s.role, "do.cycle");

  const attentionIds = new Set(attention.map((a) => a.cycle.id));

  return (
    <>
      <PageHeader
        title="Treatment cycles"
        subtitle="Every cycle running right now, and where each one has got to."
      />

      <Grid className="mb-5 grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Cycles running"
          value={running.length}
          icon={FlaskConical}
          featured
          compareLabel="Need a look:"
          compare={String(attention.length)}
        />
        <StatTile
          label="In the two-week wait"
          value={running.filter((r) => r.cycle.step === "beta").length}
          icon={Hospital}
          compareLabel="On scans:"
          compare={String(running.filter((r) => r.cycle.step === "monitoring").length)}
        />
        <StatTile
          label="Embryos in storage"
          value={frozen}
          icon={Snowflake}
          compareLabel="Across:"
          compare={`${s.cycles.filter((c) => (c.embryosFrozen ?? 0) > 0).length} cycles`}
        />
        <StatTile
          label="Babies born"
          value={overall.births}
          icon={Hospital}
          compareLabel="From:"
          compare={`${overall.matured} old enough`}
        />
      </Grid>

      {attention.length > 0 && (
        <Card className="mb-5">
          <CardHead
            title="Waiting on someone"
            hint="A result nobody has entered, or a scan that is overdue."
          />
          <ul className="mt-3 divide-y divide-line">
            {attention.map(({ cycle, lead, why }) => (
              <li key={cycle.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-warn-500" />
                <Link
                  href={`/enquiries/${lead.id}`}
                  className="text-label font-medium text-ink hover:text-brand-700"
                >
                  {lead.name}
                </Link>
                <CycleTypeBadge type={cycle.type} />
                <span className="text-caption text-ink-muted">{why}</span>
                <span className="ml-auto text-caption text-ink-faint">
                  Day {cycleDay(cycle, s.now)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHead
          title="Cycles in progress"
          hint="Counted in days from the first injection."
        />
        {running.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="No cycle is running"
            body="Cycles appear here once treatment starts."
          />
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {running.map(({ cycle, lead, day }) => (
              <li key={cycle.id} className="py-4">
                <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
                  <Link href={`/enquiries/${lead.id}`} className="flex min-w-[210px] flex-1 items-center gap-3">
                    <Avatar initials={lead.name.slice(0, 2).toUpperCase()} tone="bg-brand-600" size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-body font-medium text-ink hover:text-brand-700">
                        {lead.name}
                      </span>
                      <span className="block truncate text-micro text-ink-faint">
                        {cycle.ageAtStart} years · attempt {cycle.number} · {cycle.doctor}
                      </span>
                    </span>
                  </Link>

                  <div className="flex shrink-0 items-center gap-2">
                    <CycleTypeBadge type={cycle.type} />
                    <Pill tone={attentionIds.has(cycle.id) ? "warn" : "brand"}>Day {day}</Pill>
                  </div>

                  <div className="min-w-[230px] flex-[2]">
                    <CycleTrack step={cycle.step} />
                  </div>

                  {mayEdit && (
                    <div className="flex shrink-0 gap-1.5">
                      {cycle.step !== "beta" ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            dispatch({ type: "advanceCycle", cycleId: cycle.id });
                            toast({
                              title: "Cycle moved on",
                              body: `${lead.name} is now past ${CYCLE_STEP_LABEL[cycle.step].toLowerCase()}.`,
                              tone: "brand",
                            });
                          }}
                        >
                          Next step
                        </Button>
                      ) : (
                        <Button size="sm" variant="primary" onClick={() => setResultFor(cycle)}>
                          Record result
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <p className="mt-2.5 text-caption text-ink-faint">{CYCLE_STEP_HELP[cycle.step]}</p>
                <LabChain cycle={cycle} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {resultFor && (
        <ResultModal
          cycle={resultFor}
          name={s.leads.find((l) => l.id === resultFor.leadId)?.name ?? ""}
          onClose={() => setResultFor(null)}
          onSave={(outcome, betaValue) => {
            dispatch({ type: "cycleResult", cycleId: resultFor.id, outcome, betaValue });
            toast({
              title: "Result recorded",
              body: CYCLE_OUTCOME_LABEL[outcome],
              tone: outcome === "live_birth" || outcome === "clinical_pregnancy" ? "good" : "warn",
            });
            setResultFor(null);
          }}
        />
      )}
    </>
  );
}

/**
 * Recording a result is the one irreversible-feeling moment in the product —
 * it is the number the clinic will be judged on — so it asks for the blood
 * test reading alongside the outcome rather than taking the word for it.
 */
function ResultModal({
  cycle,
  name,
  onClose,
  onSave,
}: {
  cycle: Cycle;
  name: string;
  onClose: () => void;
  onSave: (outcome: CycleOutcome, betaValue?: number) => void;
}) {
  const [outcome, setOutcome] = useState<CycleOutcome>("clinical_pregnancy");
  const [beta, setBeta] = useState("");

  const options: CycleOutcome[] = [
    "clinical_pregnancy",
    "live_birth",
    "not_pregnant",
    "biochemical",
    "miscarriage",
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title={`Result for ${name}`}
      hint={`Attempt ${cycle.number} · ${cycle.type} · started ${dateOf(cycle.startedAt)}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => onSave(outcome, beta.trim() === "" ? undefined : Number(beta))}
          >
            Save result
          </Button>
        </>
      }
    >
      <Field label="What happened" hint="Only a birth counts towards the success rate.">
        <Select
          value={outcome}
          onChange={(v) => setOutcome(v as CycleOutcome)}
          options={options.map((o) => ({ value: o, label: CYCLE_OUTCOME_LABEL[o] }))}
        />
      </Field>
      <Field label="Blood test reading" hint="Optional — the beta hCG number.">
        <input
          className="input"
          inputMode="numeric"
          value={beta}
          onChange={(e) => setBeta(e.target.value.replace(/[^\d]/g, ""))}
          placeholder="e.g. 340"
        />
      </Field>
    </Modal>
  );
}
