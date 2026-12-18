"use client";

import { useMemo } from "react";
import { Baby, FlaskConical, Info, Snowflake } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  cycleFunnel,
  embryosInStorage,
  labAverages,
  outcomesByAge,
  outcomesByDoctor,
  outcomesByType,
  outcomesOverall,
} from "@/lib/selectors";
import { pct } from "@/lib/format";
import { CYCLE_TYPE_HELP, CycleType } from "@/lib/types";
import { PageHeader, Grid } from "@/components/ui/layout";
import { Card, CardHead, MeterRow } from "@/components/ui/base";
import { StatTile } from "@/components/ui/StatTile";
import { FunnelBars } from "@/components/charts";

export default function OutcomesPage() {
  const { s } = useStore();

  const overall = useMemo(() => outcomesOverall(s), [s]);
  const byAge = useMemo(() => outcomesByAge(s), [s]);
  const byType = useMemo(() => outcomesByType(s), [s]);
  const byDoctor = useMemo(() => outcomesByDoctor(s), [s]);
  const funnel = useMemo(() => cycleFunnel(s), [s]);
  const lab = useMemo(() => labAverages(s), [s]);
  const frozen = useMemo(() => embryosInStorage(s), [s]);

  return (
    <>
      <PageHeader
        title="Outcomes"
        subtitle="What the cycles actually produced, and for whom."
      />

      <Grid className="mb-5 grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Babies born"
          value={overall.births}
          icon={Baby}
          featured
          compareLabel="Of:"
          compare={`${overall.matured} cycles`}
        />
        <StatTile
          label="Birth rate"
          value={pct(overall.birthRate, 1)}
          icon={Baby}
          compareLabel="Pregnancy rate:"
          compare={pct(overall.pregnancyRate, 1)}
        />
        <StatTile
          label="Pregnancy per transfer"
          value={pct(overall.pregnancyPerTransfer, 1)}
          icon={FlaskConical}
          compareLabel="Transfers:"
          compare={String(overall.transfers)}
        />
        <StatTile
          label="Embryos in storage"
          value={frozen}
          icon={Snowflake}
          compareLabel="Average per cycle:"
          compare={lab.frozen.toFixed(1)}
        />
      </Grid>

      {/* How the headline number is arrived at. A success rate with no method
          behind it is a marketing claim; this is the method, on the page. */}
      <Card className="mb-5 border-brand-100 bg-brand-50/60">
        <div className="flex gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <div>
            <p className="text-label font-semibold text-ink">How these are counted</p>
            <p className="mt-1 max-w-[70ch] text-caption leading-relaxed text-ink-muted">
              A birth rate counts babies against every cycle started, including the ones
              that never reached transfer. Cycles begun in the last ten months are left
              out of it — they could not have produced a baby yet, and counting them
              would drag the number down for no reason. Pregnancy per transfer is the
              kinder measure and the one most clinics advertise; both are here.
            </p>
          </div>
        </div>
      </Card>

      <Grid className="mb-5 grid-cols-1 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHead title="By age at the start of the cycle" hint="Births per cycle started." />
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {byAge.map((r) => (
              <MeterRow
                key={r.key}
                label={r.label}
                value={r.birthRate * 2}
                figure={r.matured ? pct(r.birthRate, 1) : "—"}
                note={r.matured ? `${r.births} of ${r.matured}` : "too recent to say"}
              />
            ))}
          </div>
          <p className="mt-4 text-caption text-ink-faint">
            Success falls away with age. One clinic-wide percentage hides exactly the
            thing a patient needs to know about herself.
          </p>
        </Card>

        <Card className="xl:col-span-6">
          <CardHead
            title="How far cycles get"
            hint="IVF and ICSI, old enough to have finished."
          />
          <div className="mt-3">
            <FunnelBars
              rows={funnel.map((f) => ({
                label: f.label,
                count: f.count,
                pctOfTop: f.pctOfTop,
                dropped: f.dropped,
                dropPct: f.dropPct,
              }))}
            />
          </div>
          <p className="mt-4 text-caption text-ink-faint">
            FET puts back an embryo frozen in an earlier cycle and IUI collects no
            eggs, so neither has a collection step to drop out of and neither is
            counted here. Nor are cycles begun in the last ten months, which could
            not have reached the last step yet.
          </p>
        </Card>
      </Grid>

      <Grid className="mb-5 grid-cols-1 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHead title="By treatment" hint="They are not comparable — each suits a different patient." />
          <div className="mt-2 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  <th className="th pl-1">Treatment</th>
                  <th className="th text-right">Started</th>
                  <th className="th text-right">Transfers</th>
                  <th className="th text-right">Pregnancies</th>
                  <th className="th text-right">Births</th>
                  <th className="th pr-1 text-right">Birth rate</th>
                </tr>
              </thead>
              <tbody>
                {byType.map((r) => (
                  <tr key={r.key} className="border-b border-line last:border-0">
                    <td className="td pl-1">
                      <span className="block font-medium text-ink">{r.label}</span>
                      <span className="block text-micro text-ink-faint">
                        {CYCLE_TYPE_HELP[r.key as CycleType]}
                      </span>
                    </td>
                    <td className="td text-right">{r.started}</td>
                    <td className="td text-right">{r.transfers}</td>
                    <td className="td text-right">{r.pregnancies}</td>
                    <td className="td text-right font-semibold">{r.births}</td>
                    <td className="td pr-1 text-right">
                      {r.matured ? pct(r.birthRate, 1) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHead title="By doctor" hint="Case mix differs — read it with that in mind." />
          <ul className="mt-4 space-y-5">
            {byDoctor.map((r) => (
              <li key={r.key}>
                <MeterRow
                  label={r.label}
                  value={r.birthRate * 2}
                  figure={r.matured ? pct(r.birthRate, 1) : "—"}
                  note={`${r.started} cycles · ${r.pregnancies} pregnancies · ${r.births} born`}
                />
              </li>
            ))}
          </ul>
        </Card>
      </Grid>

      <Card>
        <CardHead
          title="What the lab produced"
          hint={`Averaged across ${lab.cycles} cycles that reached egg collection.`}
        />
        <div className="mt-3 flex flex-wrap items-stretch gap-x-8 gap-y-4">
          {[
            ["Eggs collected", lab.eggs],
            ["Mature", lab.mature],
            ["Fertilised", lab.fertilised],
            ["Reached blastocyst", lab.blastocysts],
            ["Frozen", lab.frozen],
          ].map(([label, v]) => (
            <div key={label as string}>
              <p className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink">
                {(v as number).toFixed(1)}
              </p>
              <p className="mt-1.5 text-caption text-ink-faint">{label as string}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
