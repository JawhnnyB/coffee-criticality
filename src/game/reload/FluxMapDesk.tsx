"use client";

/**
 * Flux map Friday at a PWR: no fuel moves. Detectors have been through the core, and you say where the power peaks before you
 * see it. The first core's map is OpenMC's own. Later ones are the player's core, burned by solver.ts. Teaching model, not a license.
 */
import { useEffect, useMemo, useState } from "react";
import { HeatScale, flatHex } from "../screens";
import { TeachMeta, TeachPriya } from "../TeachFrame";
import { QuarterMap, spotsOf, WholeCore, type Cell } from "./CoreMap";
import { GROUPS, measure, type Measured, type Reload } from "./outage";
import { nameOf, twins } from "./solver";

const HIDDEN = ["#f6efe2", "#8d8594", "#5b5560", "#443d49"];
/** The three fuels of the first core, weakest to strongest: quiet greys, so no colour gives the answer away. */
const FIRST: Record<string, string> = { "1.6": "#443d49", "2.4": "#5b5560", "3.1": "#8d8594" };
/** The four assemblies that share a side with this one, fewer at the edge. */
function beside(g: string): string[] {
  const [a, b] = g.split("-").map(Number);
  return [nameOf(Math.abs(a - 1), b), nameOf(a + 1, b), nameOf(a, Math.abs(b - 1)), nameOf(a, b + 1)].filter((n) => GROUPS.includes(n));
}
/** Two assemblies closer than this are a tie: the runs' own noise is about this big. */
const TIE = 0.03;

export function FluxMapDesk({ cycleNo, part, last, onSign, onAbort }: { cycleNo: number; part: number; last: Reload | null; onSign: (hot: number, days: number) => void; onAbort: () => void }) {
  const [m, setM] = useState<Measured | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setM(measure(cycleNo, part, last)), 60);
    return () => clearTimeout(t);
  }, [cycleNo, part, last]);
  return (
    <div className="plant-screen ps-cq absolute inset-0 z-30 flex flex-col" data-testid="flux-map">
      {m ? <Reading m={m} onSign={onSign} onAbort={onAbort} /> : <p className="ps-p p-6" role="status">The detectors are still coming out…</p>}
    </div>
  );
}

function Reading({ m, onSign, onAbort }: { m: Measured; onSign: (hot: number, days: number) => void; onAbort: () => void }) {
  const [reads, setReads] = useState<string[]>([]);
  const peak = useMemo(() => GROUPS.reduce((a, g) => (m.power[g] > m.power[a] ? g : a)), [m]);
  const top = m.power[peak];
  const near = (g: string) => m.power[g] >= top * (1 - TIE);
  const hit = reads.find(near) ?? null;
  const misses = reads.filter((g) => !near(g)).length;
  const shown = hit !== null || misses >= 3;
  const lastRead = reads[reads.length - 1];
  const firstCore = m.openmc;
  const cells: Record<string, Cell> = {};
  for (const g of GROUPS) {
    const [e, B] = m.loading.fuel[g];
    const t = m.loading.trips[g];
    if (shown || reads.includes(g)) cells[g] = { text: m.power[g].toFixed(2), fill: flatHex(Math.min(2, m.power[g])), trips: firstCore ? undefined : t };
    else if (firstCore) cells[g] = { text: `${e.toFixed(1)}`, fill: FIRST[e.toFixed(1)] };
    else cells[g] = { text: t === 0 ? "new" : String(Math.round(B)), fill: HIDDEN[Math.min(3, t)], trips: t };
  }
  const fuel = (g: string) => (firstCore ? `${m.loading.fuel[g][0].toFixed(1)}% fuel` : m.loading.trips[g] === 0 ? "New this cycle" : `Burned ${Math.round(m.loading.fuel[g][1])} MWd/kg`);
  const line = !shown
    ? lastRead
      ? `That one makes ${m.power[lastRead].toFixed(2)} times the average. There's a hotter one.`
      : "The detectors have been through. Before you see the map, tell me where it peaks. Don't guess. Look at who's standing next to whom."
    : hit
      ? hit === peak
        ? `That's it. ${top.toFixed(2)} times the average. Now tell me why it's there.`
        : `Close enough to shake on. The very top is ${top.toFixed(2)}. Now tell me why it's there.`
      : `It's this one, at ${top.toFixed(2)}. Look at what's around it. That's the whole trick.`;
  return (
    <>
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-6 pt-4">
        <div className="mx-auto w-full max-w-[72rem]">
          <TeachMeta>UNIT 1 · PRIYA · FLUX MAP</TeachMeta>
          <h2 className="ps-title mt-2">Find the peak</h2>
          <div className="mt-3">
            <TeachPriya line={line} size={64} />
          </div>
          <div className="ps-grid ps-board mt-4">
            <section className="ps-panel min-w-0">
              <div className="mx-auto w-full max-w-[26rem]">
                <QuarterMap
                  testId="flux-grid"
                  cells={cells}
                  ringed={shown ? peak : null}
                  onPick={(g) => (shown || reads.includes(g) ? null : setReads([...reads, g]))}
                  label={(g) => `${fuel(g)}. ${spotsOf(g)}.${shown || reads.includes(g) ? ` Power ${m.power[g].toFixed(2)} times the average.` : ""}`}
                />
              </div>
              {shown ? <HeatScale flat /> : null}
              <p className="ps-note mt-2">
                The top left corner is the middle of the core.{" "}
                {shown ? "The numbers are power, times the average." : firstCore ? "The numbers are uranium-235, in percent. More of it makes more power, and so do rich neighbors." : "The numbers are how much each one has burned, in MWd/kg. New fuel makes the most power, and so do fresh neighbors."}
              </p>
            </section>
            <section className="ps-panel min-w-0">
              <h3 className="ps-h">{shown ? "The map" : "What you know"}</h3>
              <p className="ps-p" data-testid="flux-facts">
                Day {Math.round(m.days)} at full power. {Math.max(0, Math.round(m.boron)).toLocaleString("en-US")} ppm of boron in the water.
              </p>
              {shown ? (
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <WholeCore power={m.power} on={peak} />
                  <p className="ps-p min-w-0 flex-1 basis-40" data-testid={hit ? "flux-found" : "flux-shown"}>
                    {fuel(peak)}, in {twins(peak)} matching spots. It makes {top.toFixed(2)} times the average. Next to it: {beside(peak).map((g) => fuel(g).replace(/^[A-Z]/, (c) => c.toLowerCase())).join(", ")}.
                  </p>
                </div>
              ) : (
                <p className="ps-p" data-testid="flux-count">{misses === 0 ? "Three misses, and the map opens anyway." : `${misses} of 3 misses.`}</p>
              )}
              <p className="ps-note mt-3">{m.openmc ? "This map is an OpenMC run of the first core." : "Worked out from our OpenMC burn runs, for the core you loaded."} Teaching model, not a license.</p>
            </section>
          </div>
        </div>
      </div>
      <div className="shrink-0 border-t border-border bg-bg-elevated px-4 py-2">
        <div className="mx-auto flex w-full max-w-[72rem] flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" data-testid="flux-sign" disabled={!shown} onClick={() => onSign(top, m.days)}>
            {shown ? "Sign the flux map" : "Find the peak"}
          </button>
          <button type="button" className="btn-ghost ml-auto" onClick={onAbort}>
            Step back
          </button>
        </div>
      </div>
    </>
  );
}
