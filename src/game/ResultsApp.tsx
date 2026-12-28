/**
 * Results: how Unit 1 is doing, and what the four OpenMC models say. The OpenMC side reads openmcResults.ts and
 * openmcCurves.ts, both generated from reference/openmc, so nothing here is typed in by hand.
 */
import { useState, type ReactNode } from "react";
import { ARC } from "./arcadePalette";
import type { Cite } from "./academy/refs";
import { CASES, CURVES } from "./academy/openmcCurves";
import { openmcCaveat, openmcLadder, type OmcPlant } from "./academy/openmcDiagrams";
import { OPENMC } from "./academy/openmcResults";
import { SpectraDiagram } from "./academy/Diagrams";
import { Cites } from "./browser/BrowserApp";
import { CORES, kWord } from "./core3dModel";
import { DEFAULT_PLANT, plantTitle, type PlantDesign } from "./plant";
import { coreHealth, fuelUseLine, inBandFraction, lookLine, partPercent } from "./reactorReadout";
import { runOf } from "./neutrons/model";
import { Bar, Figure, HeatScale, hex, LineChart, mapCells, PowerMap, Tabs, type Pt } from "./screens";
import { BurnResults } from "./reload/BurnResults";
import { SafetyPage } from "./safety/SafetyPage";
import type { GameState } from "./sim";

const RUN_CITE: Cite[] = [{ ref: "OPENMC_RUN", page: "all 60 cases in summary.csv" }];
const NAMES: Record<OmcPlant, string> = { pwr: "Pressurized water", bwr: "Boiling water", msr: "Molten salt", pebble: "Pebble bed" };

export function healthOf(s: GameState, plant: PlantDesign) {
  return coreHealth({ inBandFrac: inBandFraction(s.run.history), incidentOpen: s.incidentOpen, residue: s.residue, k: runOf(plant).k });
}

export function ResultsApp({ s }: { s: GameState }) {
  const plant = s.plant ?? DEFAULT_PLANT;
  const [tab, setTab] = useState<"unit" | "openmc" | "safety">("unit");
  return (
    <div className="plant-screen ps-cq p-4" data-testid="app-results">
      <div className="mx-auto w-full max-w-[88rem]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="ps-title">{plantTitle(plant)}</p>
          <Tabs value={tab} onPick={setTab} label="Results" testId="results-tab" options={[["unit", "Your unit"], ["openmc", "OpenMC runs"], ["safety", "Safety analysis"]]} />
        </div>
        {tab === "unit" ? <UnitResults s={s} plant={plant} onOpenmc={() => setTab("openmc")} /> : tab === "openmc" ? <OpenmcResults own={plant.type} /> : <div className="mt-4"><SafetyPage plant={plant} /></div>}
      </div>
    </div>
  );
}

function Panel({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <section className="ps-panel" data-testid={testId}>
      <h3 className="ps-h">{title}</h3>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ the unit */

const tone = (v: number) => (v >= 0.8 ? ARC.green : v >= 0.5 ? ARC.purple : ARC.red);

function UnitResults({ s, plant, onOpenmc }: { s: GameState; plant: PlantDesign; onOpenmc: () => void }) {
  const health = healthOf(s, plant);
  const rows = (s.results.daily as { day: number; coreHealth: number; incidentCount: number }[]) ?? [];
  const last = s.run.history.slice(-60);
  const [spot, setSpot] = useState("Point at the map to read a spot.");
  return (
    <div className="ps-grid ps-two mt-4">
      <Panel title="Core health">
        <div className="mt-2 flex items-center gap-4">
          <span className="text-[40px] leading-none ps-num" data-testid="results-score">{health.score}</span>
          <div className="min-w-0 flex-1"><Bar value={health.score / 100} color={tone(health.score / 100)} height={16} /></div>
        </div>
        <table className="ps-table mt-3" data-testid="results-parts">
          <tbody>
            {health.parts.map((p) => (
              <tr key={p.id}>
                <td>{p.label}</td>
                <td className="ps-num text-subtle">{Math.round(p.weight * 100)}% of it</td>
                <td className="ps-num" style={{ textAlign: "right" }}>{partPercent(p.value)}</td>
                <td style={{ width: "34%", paddingRight: 0 }}><div className="pt-1"><Bar value={p.value} color={tone(p.value)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        <h4 className="mt-3 text-[13px] text-subtle">What to look at</h4>
        <p className="ps-p" style={{ marginTop: 2 }} data-testid="results-look">{lookLine(s.setup.stance, health.parts)}</p>
      </Panel>
      <Panel title="Day by day">
        {rows.length ? (
          <LineChart testId="results-trend" height={180} pts={rows.map((r) => [r.day, r.coreHealth] as Pt)} digits={0} xLabel="Day" yLabel="Core health" label="Core health by day. The table repeats the numbers." />
        ) : (
          <p className="ps-note">Close a day and it lands here.</p>
        )}
        <table className="ps-table mt-2" data-testid="results-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Health</th>
              <th>Incidents</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={3}>No day closed yet.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.day}>
                  <td>{r.day}</td>
                  <td>{r.coreHealth}</td>
                  <td>{r.incidentCount}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>
      <Panel title="Your core, from OpenMC" testId="results-own">
        <div className="ps-grid ps-two mt-2">
          <div className="min-w-0">
            <PowerMap kind={plant.type} state={plant.type === "pebble" ? 5 : 0} onRead={setSpot} testId="results-map" max={360} />
            <HeatScale />
          </div>
          <div className="min-w-0">
            {openmcLadder(plant.type).map(([label, x]) => (
              <p key={label} className="flex flex-wrap justify-between gap-x-3 border-b border-surface-hot py-1">
                <span className="text-muted">{label}</span>
                <span className="ps-num text-good">{x.v.toFixed(3)}</span>
              </p>
            ))}
            <p className="ps-note" aria-live="polite">{spot}</p>
            <button type="button" className="btn-ghost mt-3" data-testid="results-to-openmc" onClick={onOpenmc}>
              All the OpenMC results
            </button>
          </div>
        </div>
      </Panel>
      <div className="ps-grid">
      <Panel title="Fuel used" testId="results-fuel">
        <p className="ps-p">{fuelUseLine(plant).text}</p>
        {fuelUseLine(plant).cites.length ? <div className="mt-1 text-[13px]"><Cites cites={fuelUseLine(plant).cites} color={ARC.steelDim} /></div> : null}
      </Panel>
      <Panel title="Core ΔT, this shift">
        {last.length > 1 ? (
          <Strip pts={last.map((h) => h.dT)} />
        ) : (
          <p className="ps-note">Run Reactor Control and the last minute of it shows here.</p>
        )}
      </Panel>
      </div>
    </div>
  );
}

/** The last minute of the run: a plain trace with its lowest and highest reading written out. */
function Strip({ pts }: { pts: number[] }) {
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  return (
    <div className="mt-2">
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" className="block h-20 w-full" style={{ background: ARC.ground }} role="img" aria-label={`Core temperature rise from ${lo.toFixed(1)} to ${hi.toFixed(1)} degrees.`}>
        <polyline fill="none" stroke={ARC.pipe} strokeWidth={2} vectorEffect="non-scaling-stroke" points={pts.map((v, i) => `${(i / (pts.length - 1)) * 300},${55 - ((v - lo) / Math.max(hi - lo, 0.5)) * 50}`).join(" ")} />
      </svg>
      <p className="ps-note">Lowest {lo.toFixed(1)} °C, highest {hi.toFixed(1)} °C, now {pts[pts.length - 1].toFixed(1)} °C.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the OpenMC runs */

const sig = (s: number | null | undefined, d: number) => (s ? ` ± ${s.toFixed(d)}` : "");
const pc = (x: number) => `${x}%`;
type Chart = { title: string; pts: readonly Pt[]; x: string; xText?: (x: number) => string; says: string };

const CHARTS: Record<OmcPlant, Chart[]> = {
  pwr: [
    { title: "Boron in the water", pts: CURVES.pwr.boron, x: "Boron in the water, parts per million", says: "Boron eats neutrons. This core balances at about 1,483 ppm with every rod out." },
    { title: "Bank D going in", pts: CURVES.pwr.bankD, x: "How far bank D is in", xText: pc, says: `One bank barely moves a core this big. All nine together bring k down to ${CASES.allRodsIn.v.toFixed(3)}.` },
    { title: "Richer fuel", pts: CURVES.pwr.enrich, x: "Uranium-235 in one assembly", xText: pc, says: "One assembly at a time, with no neutrons leaking out. The first core mixes 1.6, 2.4 and 3.1%." },
  ],
  bwr: [
    { title: "Blades going in", pts: CURVES.bwr.blades, x: "How far the blades are in", xText: pc, says: "The first half does little and the last quarter does most of the work, since the power moves away from the blades as they rise." },
    { title: "Steam in the bundle", pts: CURVES.bwr.voids, x: "Share of the water that is steam", xText: pc, says: "More steam, less water to slow the neutrons, lower k. A boiling core holds itself back this way." },
  ],
  msr: [
    { title: "Rods going in", pts: CURVES.msr.rods, x: "How far the three rods are in", xText: pc, says: "The core sits at 1.000 with the rods out, so any rod takes it below." },
    { title: "Uranium in the salt", pts: CURVES.msr.uf4, x: "Uranium fluoride in the salt", xText: pc, says: "Past about 2.5% more uranium stops helping. It already catches nearly every slow neutron that reaches it." },
  ],
  pebble: [
    { title: "Filling the bed", pts: CURVES.pebble.height, x: "Height of the pebbles, cm", says: "Too short and neutrons leak out faster than they are made. This bed goes critical at about 97 cm." },
    { title: "Rods going in", pts: CURVES.pebble.rods, x: "How far the rods are in, 175 cm bed", xText: pc, says: "The rods sit in the wall, not in the pebbles. All the way in, a full bed is still a touch above 1." },
  ],
};

function facts(p: OmcPlant): [string, string, string][] {
  const kin = OPENMC[p].kinetics;
  const shared: [string, string, string][] = [
    ["Delayed neutrons (β_eff)", `${kin.betaEff.v.toFixed(4)}${sig(kin.betaEff.s, 4)}`, "The slow share that makes a reactor steerable."],
    ["One neutron generation (Λ)", gen(kin.genTimeUs.v), "How long from one fission to the next."],
  ];
  if (p === "pwr") {
    const q = OPENMC.pwr;
    return [
      ["Hotter fuel (Doppler)", `${q.dopplerPcmPerK.v.toFixed(2)} pcm per °C`, "Minus means it pushes back."],
      ["Hotter water", `+${q.mtcPcmPerK.v.toFixed(1)} pcm per °C`, "Slightly plus here: this model carries extra boron in place of burnable rods."],
      ["Boron", `${q.boronWorthPcmPerPpm.v.toFixed(1)} pcm per ppm`, "What each part per million takes away."],
      ["All rods in", `${Math.round(q.allRodsInPcm.v).toLocaleString("en-US")} pcm`, "The shutdown the nine banks can give."],
      ...shared,
    ];
  }
  if (p === "bwr") {
    const q = OPENMC.bwr;
    return [
      ["Steam, 0 to 40%", `${q.voidCoeff0to40PcmPerPct.v.toFixed(1)} pcm per %`, "Each extra percent of steam takes this away."],
      ["Steam, 40 to 70%", `${q.voidCoeff40to70PcmPerPct.v.toFixed(1)} pcm per %`, "It pushes back harder as the bundle dries."],
      ["Cooling down", `+${Math.round(q.coldMinusHotPcm.v).toLocaleString("en-US")} pcm`, "Cold water slows neutrons better, so k rises as it cools."],
      ["Shutdown margin", `${q.shutdownMarginPctDkK.v.toFixed(2)}% Δk/k`, "Cold, with the strongest blade stuck out."],
      ...shared,
    ];
  }
  if (p === "msr") {
    const q = OPENMC.msr;
    return [
      ["Hotter salt", `${q.saltCoeffPcmPerK.v.toFixed(1)} pcm per °C`, "Hot salt swells, and some of the fuel leaves the core."],
      ["Hotter graphite", `${q.graphiteCoeffPcmPerK.v.toFixed(1)} pcm per °C`, "This helps too, only slower."],
      ["Salt and graphite at 927 °C", `k = ${CASES.hotSalt.v.toFixed(3)}`, "It shuts itself down when it overheats."],
      ...shared,
    ];
  }
  return [
    ["Critical height", `${Math.round(OPENMC.pebble.criticalHeightCm.v)} cm`, "Where k crosses 1."],
    ["A full bed, 175 cm", `k = ${OPENMC.pebble.coreKeff175.v.toFixed(3)}`, "Room to spare for burnup and heat."],
    ...shared,
  ];
}

const gen = (us: number) => (us >= 1000 ? `${(us / 1000).toFixed(2)} ms` : `${us.toFixed(1)} µs`);
const FOUR = (["pwr", "bwr", "msr", "pebble"] as const).map((p) => {
  const si = p === "pebble" ? 5 : 0;
  const q = CORES[p].states[si];
  const peak = p === "pebble" ? Math.max(...(q.p ?? [])) : Math.max(...mapCells(p, si).map((c) => c.v));
  return { p, k: q.k.toFixed(3), beta: OPENMC[p].kinetics.betaEff.v.toFixed(4), gen: gen(OPENMC[p].kinetics.genTimeUs.v), peak: `${peak.toFixed(2)}×` };
});

function OpenmcResults({ own }: { own: OmcPlant }) {
  const [p, setP] = useState<OmcPlant>(own);
  const [si, setSi] = useState(p === "pebble" ? 2 : 0);
  const [line, setLine] = useState("");
  const core = CORES[p];
  const s = core.states[si] ?? core.states[0];
  const pick = (k: OmcPlant) => {
    setP(k);
    setSi(k === "pebble" ? 2 : 0);
    setLine("");
  };
  const H = s.h ?? core.h;
  return (
    <div data-testid="results-openmc">
      <div className="mt-4">
        <Tabs value={p} onPick={pick} label="Plant" testId="omc-plant" options={(["pwr", "bwr", "msr", "pebble"] as const).map((k) => [k, k === own ? `${NAMES[k]} (yours)` : NAMES[k]] as const)} />
      </div>
      <p className="ps-note">
        {OPENMC.run.cases} cases on {OPENMC.run.date}, {OPENMC.run.hours} hours, with OpenMC and real nuclear data. {p === "bwr" ? `This core's k and power maps come from ${OPENMC.run.longer.runs} longer runs, finished ${OPENMC.run.longer.date}, ${OPENMC.run.longer.hours} hours. ` : ""}k says whether the chain reaction grows (above 1), holds (1) or dies out (below 1).
      </p>

      <div className="ps-grid ps-main mt-3">
        <Panel title="Where the power is made" testId="omc-map">
          <div className="ps-grid ps-two mt-2">
            <div className="min-w-0">
              <PowerMap kind={p} state={si} onRead={setLine} testId="omc-power-map" />
              <HeatScale />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap gap-1" role="group" aria-label={p === "pebble" ? "Bed height and rods" : "Rods"}>
                {core.states.map((q, i) => (
                  <button key={q.label} type="button" className="ps-tab" aria-pressed={i === si} data-testid={`omc-state-${i}`} onClick={() => (setSi(i), setLine(""))}>
                    {q.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[24px] leading-tight ps-num" data-testid="omc-k">k = {s.k.toFixed(4)}</p>
              <p className="ps-note" style={{ marginTop: 0 }}>{kWord(s.k)}</p>
              <p className="ps-p" aria-live="polite" data-testid="omc-reading">{line || "Point at the map to read a spot."}</p>
              <p className="ps-h mt-4">Bottom to top</p>
              <Axial a={s.a} h={H} layers={p === "pebble"} />
            </div>
          </div>
        </Panel>
        <div className="ps-grid">
          <Panel title="From one piece to the whole core" testId="omc-ladder">
            <Ladder p={p} />
          </Panel>
          <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(11rem, 1fr))" }} data-testid="omc-facts">
            {facts(p).map(([k, v, note]) => (
              <Figure key={k} k={k} v={v} note={note} />
            ))}
          </div>
        </div>
      </div>

      <div className={"ps-grid ps-two mt-4" + (CHARTS[p].length === 3 ? " ps-three" : "")}>
        {CHARTS[p].map((c) => (
          <Panel key={c.title} title={c.title}>
            <p className="ps-note">{c.says}</p>
            <div className="mt-2">
              <LineChart pts={c.pts} xLabel={c.x} yLabel="k" xText={c.xText} mark={{ v: 1, text: "holds steady" }} label={`${c.title}: k is ${c.pts.map((q) => `${q[1].toFixed(3)} at ${c.xText ? c.xText(q[0]) : q[0]}`).join(", ")}.`} height={230} />
            </div>
          </Panel>
        ))}
      </div>

      {p === "pwr" ? <BurnResults /> : null}

      <div className="ps-grid ps-two mt-4">
        <Panel title="All four, side by side" testId="omc-four">
          <div className="overflow-x-auto">
          <table className="ps-table mt-2">
            <thead>
              <tr>
                <th>Plant</th>
                <th>Core k</th>
                <th>β_eff</th>
                <th>Λ</th>
                <th>Hottest spot</th>
              </tr>
            </thead>
            <tbody>
              {FOUR.map((r) => (
                <tr key={r.p}>
                  <td className={r.p === p ? "text-good" : undefined}>{NAMES[r.p]}</td>
                  <td className="ps-num">{r.k}</td>
                  <td className="ps-num">{r.beta}</td>
                  <td className="ps-num">{r.gen}</td>
                  <td className="ps-num">{r.peak}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="ps-note">With the rods out. The pebble bed is 175 cm deep. Hottest spot is how many times the average power the hottest piece makes, seen from above.</p>
          <p className="ps-note">A generation takes about a hundred times longer in the pebble bed than in the boiling water core: the graphite lets each neutron wander before it is caught.</p>
        </Panel>
        <Panel title="How fast the neutrons move">
          <p className="ps-note">Speeds where the fuel is. In the graphite plants, salt and pebbles, most slow right down first, so the left hump is the tall one.</p>
          <div className="mt-2"><SpectraDiagram /></div>
        </Panel>
      </div>

      <div className="ps-panel mt-4" data-testid="omc-caveat">
        <p className="m-0">These are teaching models, not a real plant's numbers. {openmcCaveat(p)}</p>
        <div className="mt-1 text-[13px]"><Cites cites={RUN_CITE} color={ARC.steelDim} /></div>
      </div>
    </div>
  );
}

function Ladder({ p }: { p: OmcPlant }) {
  const rows = openmcLadder(p);
  const top = 1.8;
  const at = (k: number) => Math.max(0, Math.min(1, (k - 0.8) / (top - 0.8)));
  return (
    <ul className="m-0 mt-2 grid list-none gap-3 p-0">
      {rows.map(([label, x]) => (
        <li key={label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-muted">{label}</span>
            <span className="ps-num">{(x.v + 1e-7).toFixed(4)}{sig(x.s, 4)}</span>
          </div>
          <div className="relative">
            <Bar value={at(x.v)} height={12} />
            <span aria-hidden className="absolute -top-1 bottom-[-4px] w-[2px]" style={{ left: `${at(1) * 100}%`, background: ARC.light }} />
          </div>
        </li>
      ))}
      <li className="ps-note" style={{ margin: 0 }}>The light line is k = 1. An endless field of fuel leaks nothing. A real core does, so its k is lower.</li>
    </ul>
  );
}

/** Power by height as a stack of bars, bottom at the bottom, in the same colours as the map. */
function Axial({ a, h, layers = false }: { a: number[]; h: number; layers?: boolean }) {
  const max = Math.max(...a, 1);
  return (
    <div className="mt-1" role="img" aria-label={`Power by height. Highest ${Math.max(...a).toFixed(2)} times average.`}>
      <div className="flex flex-col-reverse gap-px" style={{ height: 180 }}>
        {a.map((v, i) => (
          <span key={i} className="block flex-1" style={{ width: `${Math.max(1, (v / max) * 100)}%`, background: hex(v) }} />
        ))}
      </div>
      <p className="ps-note">{Math.round(h)} cm tall. Longest bar: {Math.max(...a).toFixed(2)}× average.{layers ? " The bumps are layers of pebbles." : ""}</p>
    </div>
  );
}
