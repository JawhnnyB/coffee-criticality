/**
 * Core Map: a practice board for moving fuel (shuffleModel.ts, the same rule as Friday's shuffle), beside the plant's
 * real core from above as OpenMC worked it out. The board and the count live on results, so closing keeps them.
 */
import { useState } from "react";
import { ARC } from "./arcadePalette";
import type { Cite } from "./academy/refs";
import { Cites } from "./browser/BrowserApp";
import { CORES } from "./core3dModel";
import { readCoreMap, rememberCoreMap } from "./coreMapMemory";
import { strongestOn } from "./palette";
import { DEFAULT_PLANT, plantTitle } from "./plant";
import { Bar, HeatScale, flatHex, PowerMap } from "./screens";
import { FQ_MAX, fluxOf, isRim, MIN_SWAPS, passes, RIM_MAX, startMap, type Burn, type Flux } from "./shuffleModel";
import type { GameState, ResultsSave } from "./sim";

const AGE = ["Fresh", "Once", "Twice"] as const;
const AGE_INK = [ARC.steel, ARC.steelDim, ARC.graphite] as const;
const RUN_CITE: Cite[] = [{ ref: "OPENMC_RUN", page: "all 60 cases in summary.csv" }];
/** Two places, except that a peak just under the limit never prints as the limit. */
const two = (n: number) => (n < FQ_MAX && n.toFixed(2) === FQ_MAX.toFixed(2) ? (FQ_MAX - 0.01).toFixed(2) : n.toFixed(2));

export function CoreMapApp({ s, onResults }: { s: GameState; onResults: (patch: Partial<ResultsSave>) => void }) {
  const plant = s.plant ?? DEFAULT_PLANT;
  const [grid, setGrid] = useState<Burn[]>(() => readCoreMap(s.results.coreMap).grid);
  const [swaps, setSwaps] = useState(() => readCoreMap(s.results.coreMap).swaps);
  const [pick, setPick] = useState<number | null>(null);
  const [by, setBy] = useState<"power" | "age">("power");
  const [was, setWas] = useState<Flux | null>(null);
  const [si, setSi] = useState(plant.type === "pebble" ? 5 : 0);
  const [spot, setSpot] = useState("Point at the map to read a spot.");
  const flux = fluxOf(grid, plant.enrich);
  const ok = passes(flux, swaps);
  const water = plant.type === "pwr" || plant.type === "bwr";
  const core = CORES[plant.type];

  const choose = (i: number) => {
    if (pick === null) return setPick(i);
    if (pick === i) return setPick(null);
    const next = grid.slice();
    [next[pick], next[i]] = [next[i], next[pick]];
    const n = swaps + 1;
    setWas(flux);
    setGrid(next);
    setSwaps(n);
    setPick(null);
    s.results.coreMap = rememberCoreMap(next, n);
    const f = fluxOf(next, plant.enrich);
    if (passes(f, n) && (s.results.shuffleBest === null || f.fq < s.results.shuffleBest)) onResults({ shuffleBest: f.fq });
  };
  const again = () => {
    const g = startMap();
    setGrid(g);
    setSwaps(0);
    setPick(null);
    setWas(null);
    s.results.coreMap = rememberCoreMap(g, 0);
  };
  const tests: [string, string, string, boolean, number][] = [
    ["Peak (Fq)", two(flux.fq), `under ${FQ_MAX.toFixed(2)}`, flux.fq < FQ_MAX, (flux.fq - 1) / 0.8],
    ["Power made on the rim", `${Math.round(flux.rim * 100)}%`, `${RIM_MAX * 100}% or less`, flux.rim <= RIM_MAX, flux.rim / 0.7],
    ["Swaps", String(swaps), `at least ${MIN_SWAPS}`, swaps >= MIN_SWAPS, swaps / 6],
  ];
  const marks = [(FQ_MAX - 1) / 0.8, RIM_MAX / 0.7, MIN_SWAPS / 6];

  return (
    <div className="plant-screen ps-cq p-4" data-testid="app-coremap">
      <div className="mx-auto w-full max-w-[88rem]">
        <p className="ps-title">{plantTitle(plant)}</p>
        <div className="ps-grid ps-two mt-3">
          <section className="ps-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="ps-h">Shuffle board</h3>
              <div className="flex gap-1" role="group" aria-label="Color the board by">
                {(["power", "age"] as const).map((k) => (
                  <button key={k} type="button" className="ps-tab" aria-pressed={by === k} data-testid={`map-by-${k}`} onClick={() => setBy(k)}>
                    {k === "power" ? "Power" : "Fuel age"}
                  </button>
                ))}
              </div>
            </div>
            <p className="ps-note">
              {water ? "Flatten the power without pushing it out to the rim, where neutrons leak away." : "Your fuel moves by itself, so there is nothing to swap in your plant. This board is from a water plant, for practice."} Pick two
              squares to swap them.
            </p>
            <div className="ps-grid ps-board mt-3">
              <div className="grid w-full max-w-[560px] gap-1 self-start" style={{ gridTemplateColumns: "repeat(6, minmax(0, 1fr))" }} data-testid="core-grid">
                {grid.map((cell, i) => {
                  const share = flux.power[i] / flux.avg;
                  const fill = by === "power" ? flatHex(share) : AGE_INK[cell];
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => choose(i)}
                      aria-pressed={pick === i}
                      aria-label={`Row ${Math.floor(i / 6) + 1}, column ${(i % 6) + 1}. ${AGE[cell]}${cell ? " burned" : ""} fuel, ${share.toFixed(2)} times average power${isRim(i) ? ", on the rim" : ""}.`}
                      className="flex aspect-square min-w-0 cursor-pointer flex-col items-center justify-center p-0 leading-none"
                      style={{ background: fill, color: strongestOn(fill), border: "2px solid " + (pick === i ? ARC.steel : fill), outline: pick === i ? `2px solid ${ARC.purple}` : "none", outlineOffset: 1 }}
                    >
                      <span className="text-[13px]">{AGE[cell]}</span>
                      <span className="mt-1 text-[13px] ps-num">{share.toFixed(2)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="min-w-0">
                <ul className="m-0 grid list-none gap-3 p-0" data-testid="map-tests">
                  {tests.map(([k, v, want, good, bar], i) => (
                    <li key={k}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-muted">{k}</span>
                        <span className={"text-[20px] ps-num " + (good ? "text-good" : "text-fg")}>{v}</span>
                      </div>
                      <div className="relative">
                        <Bar value={bar} color={good ? ARC.green : ARC.pipeHot} />
                        <span aria-hidden className="absolute -top-1 bottom-[-4px] w-[2px]" style={{ left: `${Math.min(1, marks[i]) * 100}%`, background: ARC.light }} />
                      </div>
                      <p className="m-0 mt-1 text-[13px] text-subtle">Needs {want}. {good ? "Good." : "Not yet."}</p>
                    </li>
                  ))}
                </ul>
                <p className={"mt-3 " + (ok ? "text-good" : "text-fg")} data-testid="map-verdict" aria-live="polite">
                  Fq {two(flux.fq)}. Swaps {swaps}. {ok ? "Pass." : "Not a pass yet."}
                </p>
                <p className="ps-note" data-testid="map-last">
                  {pick !== null
                    ? `Row ${Math.floor(pick / 6) + 1}, column ${(pick % 6) + 1} is lifted. Pick where it goes.`
                    : was
                      ? `That swap took the peak from ${two(was.fq)} to ${two(flux.fq)}, and the rim from ${Math.round(was.rim * 100)}% to ${Math.round(flux.rim * 100)}%.`
                      : "Fresh fuel makes the most power. Twice-burned fuel makes the least."}
                </p>
                {s.results.shuffleBest !== null ? <p className="ps-note" data-testid="map-best">Best peak that passed: {two(s.results.shuffleBest)}. Friday's shuffle is still its own job.</p> : null}
                <button type="button" className="btn-ghost mt-3" data-testid="map-again" onClick={again}>
                  Start over
                </button>
              </div>
            </div>
          </section>

          <section className="ps-panel" data-testid="map-openmc">
            <h3 className="ps-h">The whole core, from OpenMC</h3>
            <p className="ps-note">
              {plant.type === "pwr"
                ? "193 assemblies from above. The richest fuel sits round the edge, and less rich fuel is scattered inside, to keep the middle from peaking."
                : plant.type === "bwr"
                  ? "740 bundles from above, all alike, so the power piles up in the middle. A real core mixes fresh and burned bundles to flatten this."
                  : plant.type === "msr"
                    ? "574 graphite columns with fuel salt between them. The dips near the middle are where the three rods go."
                    : "The bed from above, in rings. The dots round it are the control rods, in the wall."}
            </p>
            <div className="ps-grid ps-board mt-3">
              <div className="min-w-0">
                <PowerMap kind={plant.type} state={si} onRead={setSpot} testId="map-power" max={560} />
                <HeatScale flat />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap gap-1" role="group" aria-label={plant.type === "pebble" ? "Bed height and rods" : "Rods"}>
                  {core.states.map((q, i) => (
                    <button key={q.label} type="button" className="ps-tab" aria-pressed={i === si} data-testid={`map-state-${i}`} onClick={() => setSi(i)}>
                      {q.label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-[20px] ps-num">k = {core.states[si].k.toFixed(4)}</p>
                <p className="ps-p" aria-live="polite" data-testid="map-reading">{spot}</p>
                <div className="mt-2 text-[13px]"><Cites cites={RUN_CITE} color={ARC.steelDim} /></div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
