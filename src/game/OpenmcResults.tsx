/**
 * What the OpenMC runs say, for the Results app. Our number always stands beside what a real reactor measured, where one
 * was measured. Everything is read from files the scripts in tools/openmc write, so nothing here is typed in by hand.
 */
import { useState, type ReactNode } from "react";
import { SpectraDiagram } from "./academy/Diagrams";
import { CHECKED, WORTH, type Check, type Num } from "./academy/openmcChecked";
import { CASES, CURVES } from "./academy/openmcCurves";
import { verdict } from "./academy/openmcVerdict";
import { openmcCaveat, openmcLadder, type OmcPlant } from "./academy/openmcDiagrams";
import { OPENMC } from "./academy/openmcResults";
import type { Cite } from "./academy/refs";
import { ARC } from "./arcadePalette";
import { Cites } from "./browser/BrowserApp";
import { CORES, kWord } from "./core3dModel";
import { BurnResults } from "./reload/BurnResults";
import { QuarterMap, type Cell } from "./reload/CoreMap";
import { nameOf, twins } from "./reload/solver";
import { Bar, flatHex, HeatScale, LineChart, mapCells, Panel, PowerMap, Tabs, type Pt } from "./screens";

const RUN_CITE: Cite[] = [{ ref: "OPENMC_RUN", page: "all 60 cases in summary.csv" }];
const NAMES: Record<OmcPlant, string> = { pwr: "Pressurized water", bwr: "Boiling water", msr: "Molten salt", pebble: "Pebble bed" };
const PLANTS = ["pwr", "bwr", "msr", "pebble"] as const;
const FIRST = CHECKED.pwr.first ?? null;
/** The plant's own core has a map only once it has been run long enough. */
const FIRST_MAP = FIRST?.map && FIRST.height ? { map: FIRST.map, height: FIRST.height, k: FIRST.k } : null;

const signed = (v: number, d: number, plus: boolean) => `${v < 0 ? "−" : plus ? "+" : ""}${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const give = (x: Num, d: number, plus = false, sd = d) => `${signed(x.v, d, plus)}${x.s ? ` ± ${x.s.toLocaleString("en-US", { minimumFractionDigits: sd, maximumFractionDigits: sd })}` : ""}`;

/* ------------------------------------------------------------------ beside a real plant */

type Row = { id: string; name: string; unit: string; d: number; /** digits of the measured number */ rd?: number; plus?: boolean };
const ROWS: Record<OmcPlant, Row[]> = {
  pwr: [
    { id: "boron", name: "Boron that holds it steady", unit: "ppm, rods out, no power", d: 0 },
    { id: "bankD", name: "Rod bank D, all the way in", unit: "pcm taken away", d: 0 },
    { id: "hotter", name: "Everything 1 °C hotter", unit: "pcm, no power", d: 1, rd: 2, plus: true },
    { id: "days", name: "How long the first fuel lasts", unit: "days at full power", d: 0 },
  ],
  msr: [
    { id: "rods", name: "All three rods in", unit: "pcm taken away", d: 0 },
    { id: "salt", name: "The salt 1 °C hotter", unit: "pcm", d: 1, plus: true },
    { id: "hotter", name: "Salt and graphite 1 °C hotter", unit: "pcm", d: 1, plus: true },
  ],
  pebble: [{ id: "height", name: "Pebbles needed to go critical", unit: "cm deep", d: 1 }],
  bwr: [],
};

const SAYS: Record<OmcPlant, [string, string]> = {
  pwr: FIRST
    ? [
        "Our teaching core is simpler than the plant it's drawn from, and it shows. Give the same code the plant's own core and it lands close.",
        `Why ours is off: it has no absorber rods, so boron holds back all the extra fuel, and that much boron turns the water's push around. Four of bank D's five clusters also stand in other squares than the plant's. "Real core" is MIT's model of the plant, with all ${FIRST.rods.toLocaleString("en-US")} absorber rods.`,
      ]
    : ["Our teaching core is simpler than the plant it's drawn from, and it shows.", "It has no absorber rods, so boron holds back all the extra fuel, and that much boron turns the water's push around. Four of bank D's five clusters also stand in other squares than the plant's."],
  msr: ["The closest of the four. Oak Ridge ran the real one in 1965.", "Partly luck: our salt holds more uranium than theirs, at a lower enrichment."],
  pebble: ["Ours goes critical with a shorter pile than the real HTR-10 in Beijing.", "Ours has no impurities, no boron in the bricks and no holes for the helium, so fewer neutrons are lost."],
  bwr: ["No real plant to check this one against yet.", "Nothing measured that we can read matches this core. Trust which way things go, and by roughly how much. Don't trust the last digits."],
};

function Checked({ p }: { p: OmcPlant }) {
  const rows = ROWS[p].map((r) => ({ ...r, c: CHECKED[p].rows[r.id] as Check }));
  const layout = rows.some((r) => r.c.layout);
  const cites = rows.map((r) => r.c.cite).filter((c, i, all) => all.findIndex((q) => q.ref === c.ref && q.page === c.page) === i);
  const cell = (r: (typeof rows)[number], x: Num | null, label: string) => {
    if (!x) return <span className="text-subtle">not run</span>;
    const t = verdict(x, r.c.real);
    return (
      <span className="block min-w-0">
        <span className="sr-only">{label}: </span>
        <span className="ps-num block text-fg">{give(x, r.d, r.plus)}</span>
        <span className="block text-[13px] text-muted"><span aria-hidden style={{ color: t.color }}>{t.mark}</span> {t.word}</span>
      </span>
    );
  };
  return (
    <Panel title="How close to a real one?" testId="omc-checked">
      <p className="ps-p" data-testid="omc-verdict">{SAYS[p][0]}</p>
      {rows.length ? (
        <div className={"ck" + (layout ? " ck-3" : "")}>
          <div className="ck-row ck-head" aria-hidden>
            <span className="ck-name" />
            <span>Our core</span>
            {layout ? <span>Real core</span> : null}
            <span>Measured</span>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="ck-row" data-testid={`check-${r.id}`}>
              <span className="ck-name">{r.name} <span className="text-[13px] text-subtle">{r.unit}</span></span>
              {cell(r, r.c.ours, "Our core")}
              {layout ? cell(r, r.c.layout, "The real core in OpenMC") : null}
              <span className="ps-num text-fg"><span className="sr-only">Measured: </span>{give(r.c.real, r.rd ?? r.d, r.plus, 1)}</span>
            </div>
          ))}
        </div>
      ) : null}
      {FIRST && p === "pwr" ? (
        <p className="ps-note" data-testid="omc-first">Given the real core and its 975 ppm, OpenMC&apos;s k came out {FIRST.k.v.toFixed(4)} ± {(FIRST.k.s ?? 0).toFixed(4)}. The plant held exactly 1, and that gap is worth {Math.abs(Math.round((rows[0].c.layout?.v ?? 975) - rows[0].c.real.v))} ppm.{FIRST.rms ? ` Square by square, the power is ${FIRST.rms}% off what its detectors read, and those agree with each other to about 3.7%.` : ""}</p>
      ) : null}
      <p className="ps-note">{SAYS[p][1]}</p>
      {cites.length ? <div className="mt-1 text-[13px]"><Cites cites={cites} color={ARC.steelDim} /></div> : null}
    </Panel>
  );
}

/* ------------------------------------------------------------------ the power map */

const SPAN = 21.5;
/** The teaching core's power by symmetry group, and which groups hold bank D. */
function quarter(si: number) {
  const power: Record<string, number> = {};
  const at = (x: number, y: number) => nameOf(Math.abs(Math.round(x / SPAN)), Math.abs(Math.round(y / SPAN)));
  const seen: Record<string, number[]> = {};
  for (const c of mapCells("pwr", si)) (seen[at(c.x, c.y)] ??= []).push(c.v);
  for (const [g, v] of Object.entries(seen)) power[g] = v.reduce((a, b) => a + b, 0) / v.length;
  return { power, rods: new Set((CORES.pwr.rods ?? []).map(([x, y]) => at(x, y))) };
}

function Where({ p }: { p: OmcPlant }) {
  const core = CORES[p];
  const [pick, setPick] = useState(p === "pebble" ? 2 : 0);
  const [line, setLine] = useState("");
  const real = p === "pwr" && FIRST_MAP !== null && pick === core.states.length;
  const s = core.states[Math.min(pick, core.states.length - 1)];
  const k = real && FIRST_MAP ? FIRST_MAP.k.v : s.k;
  const go = (i: number) => (setPick(i), setLine(""));
  const labels = core.states.map((q) => q.label).concat(p === "pwr" && FIRST_MAP ? ["The real core"] : []);
  const q = p === "pwr" ? quarter(Math.min(pick, core.states.length - 1)) : null;
  const power = real && FIRST_MAP ? Object.fromEntries(Object.entries(FIRST_MAP.map).map(([g, v]) => [g, v[0]])) : q?.power;
  const hot = power ? Object.entries(power).reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
  const cells: Record<string, Cell> = power ? Object.fromEntries(Object.entries(power).map(([g, v]) => [g, { text: v.toFixed(2), fill: flatHex(v), rod: !real && s.rod > 0 && q?.rods.has(g) }])) : {};
  const tell = (g: string) => {
    if (!power) return;
    const m = real && FIRST_MAP ? FIRST_MAP.map[g] : null;
    setLine(`${power[g].toFixed(2)}× average power, in ${twins(g) === 1 ? "the middle one" : `${twins(g)} matching spots`}.${m?.[1] && m[2] ? ` A detector there: OpenMC ${m[1].toFixed(2)}, the plant ${m[2].toFixed(2)}.` : ""}${cells[g].rod ? " Bank D is in this one." : ""}`);
  };
  return (
    <Panel title="Where the power is made" testId="omc-map">
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={p === "pebble" ? "Bed height and rods" : "Rods"}>
        {labels.map((t, i) => (
          <button key={t} type="button" className="ps-tab" aria-pressed={i === pick} data-testid={`omc-state-${i}`} onClick={() => go(i)}>{t}</button>
        ))}
      </div>
      <div className="ck-map mt-3">
        <div className="min-w-0">
          {power && hot ? <QuarterMap cells={cells} ringed={hot[0]} onPick={tell} label={(g) => `${power[g].toFixed(2)} times average power`} testId="omc-power-map" /> : <PowerMap kind={p} state={pick} onRead={setLine} testId="omc-power-map" />}
          <HeatScale flat />
        </div>
        <div className="min-w-0">
          <p className="m-0 text-[24px] leading-tight ps-num" data-testid="omc-k">k = {k.toFixed(4)}</p>
          <p className="ps-note" style={{ marginTop: 0 }}>{kWord(k)}</p>
          <p className="ps-p" aria-live="polite" data-testid="omc-reading">{line || (power ? "One quarter of the core, its middle at the top left. The other three match. The outlined square is the hottest. Tap one to read it." : "Point at the map, or tap it, to read a spot.")}</p>
          <p className="mt-3 text-[13px] text-subtle">Bottom to top</p>
          <Axial a={real && FIRST_MAP ? FIRST_MAP.height : s.a} h={s.h ?? core.h} layers={p === "pebble"} />
        </div>
      </div>
    </Panel>
  );
}

/** Power by height as a stack of bars, bottom at the bottom, in the same colours as the map. */
function Axial({ a, h, layers = false }: { a: readonly number[]; h: number; layers?: boolean }) {
  const max = Math.max(...a, 1);
  return (
    <div className="mt-1" role="img" aria-label={`Power by height. Highest ${Math.max(...a).toFixed(2)} times average.`}>
      <div className="flex flex-col-reverse gap-px" style={{ height: 130 }}>
        {a.map((v, i) => (
          <span key={i} className="block flex-1" style={{ width: `${Math.max(1, (v / max) * 100)}%`, background: flatHex(v) }} />
        ))}
      </div>
      <p className="ps-note">{Math.round(h)} cm tall. Longest bar: {Math.max(...a).toFixed(2)}× average.{layers ? " The bumps are layers of pebbles." : ""}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ one change at a time */

const pc = (x: number) => `${x}%`;
type Chart = { tab: string; pts: readonly Pt[]; x: string; y?: string; d?: number; xText?: (x: number) => string; says: string; real?: { x: number; v: number; text: string }[]; mark?: boolean };
const worth = (p: OmcPlant) => WORTH[p] as readonly Pt[];
const row = (p: OmcPlant, id: string) => CHECKED[p].rows[id];

const CHARTS: Record<OmcPlant, Chart[]> = {
  pwr: [
    { tab: "Boron", pts: CURVES.pwr.boron, x: "Boron in the water, ppm", says: `Boron eats neutrons. This core holds steady at ${row("pwr", "boron").ours.v.toLocaleString("en-US")} ppm with every rod out.`, mark: true },
    { tab: "Bank D", pts: worth("pwr"), x: "How far bank D is in", xText: pc, y: "pcm taken away", d: 0, says: `One bank of nine. The middle of its travel does the most, where the neutrons are. All nine together take away ${Math.round(OPENMC.pwr.allRodsInPcm.v).toLocaleString("en-US")} pcm.`, real: [{ x: 100, v: row("pwr", "bankD").real.v, text: `the plant, ${row("pwr", "bankD").real.v}` }] },
    { tab: "Richer fuel", pts: CURVES.pwr.enrich, x: "Uranium-235 in one assembly", xText: pc, says: "One assembly at a time, with no neutrons leaking out. The first core mixes 1.6, 2.4 and 3.1%.", mark: true },
  ],
  bwr: [
    { tab: "Blades", pts: worth("bwr"), x: "How far the blades are in", xText: pc, y: "pcm taken away", d: 0, says: "The first half does little and the last quarter does most of the work, since the power moves away from the blades as they rise." },
    { tab: "Steam", pts: CURVES.bwr.voids, x: "Steam in the water", xText: pc, says: "More steam, less water to slow the neutrons, lower k. A boiling core holds itself back this way.", mark: true },
  ],
  msr: [
    { tab: "Rods", pts: worth("msr"), x: "How far the three rods are in", xText: pc, y: "pcm taken away", d: 0, says: "With the rods out the core sits at 1.000, so any rod takes it below.", real: [{ x: 100, v: row("msr", "rods").real.v, text: `Oak Ridge, ${row("msr", "rods").real.v.toLocaleString("en-US")}` }] },
    { tab: "Uranium", pts: CURVES.msr.uf4, x: "Uranium fluoride in the salt", xText: pc, says: "Past about 2.5% more uranium stops helping. It already catches nearly every slow neutron that reaches it.", mark: true },
  ],
  pebble: [
    { tab: "Filling the bed", pts: CURVES.pebble.height, x: "Height of the pebbles, cm", says: `Too short and neutrons leak out faster than they are made. This bed goes critical at about ${Math.round(OPENMC.pebble.criticalHeightCm.v)} cm.`, mark: true },
    { tab: "Rods", pts: worth("pebble"), x: "How far the rods are in", xText: pc, y: "pcm taken away", d: 0, says: "The rods sit in the wall, not in the pebbles. All the way in, a full 175 cm bed is still a touch above 1." },
  ],
};

function Change({ p }: { p: OmcPlant }) {
  const [tab, setTab] = useState("0");
  const charts = CHARTS[p];
  const c = charts[Number(tab)];
  const d = c?.d ?? 3;
  return (
    <Panel title="Change one thing" testId="omc-change">
      <div className="mt-2">
        <Tabs value={tab} onPick={setTab} label="What to change" testId="omc-chart" options={[...charts.map((q, i) => [String(i), q.tab] as const), ["piece", "Piece to core"], ["speed", "Neutron speeds"]]} />
      </div>
      {c ? (
        <>
          <p className="ps-note">{c.says}</p>
          <div className="mt-2">
            <LineChart key={p + tab} pts={c.pts} xLabel={c.x} yLabel={c.y ?? "k"} xText={c.xText} digits={d} floor={d ? undefined : 0} mark={c.mark ? { v: 1, text: "holds steady" } : undefined} real={c.real} label={`${c.tab}. ${c.y ?? "k"}: ${c.pts.map((q) => `${q[1].toFixed(d)} at ${c.xText ? c.xText(q[0]) : q[0]}`).join(", ")}.${c.real ? ` Measured: ${c.real.map((q) => q.text).join(", ")}.` : ""}`} height={250} />
          </div>
          {c.pts.some((q) => (q[2] ?? 0) > 0) ? <p className="ps-note">{d ? "The counting error is smaller than the dots." : "Bars show the counting error, where it's big enough to see."}</p> : null}
        </>
      ) : tab === "piece" ? (
        <Ladder p={p} />
      ) : (
        <>
          <p className="ps-note">Speeds where the fuel is. In the graphite plants, salt and pebbles, most slow right down first, so the left hump is the tall one.</p>
          <div className="mt-2"><SpectraDiagram /></div>
        </>
      )}
    </Panel>
  );
}

function Ladder({ p }: { p: OmcPlant }) {
  const rows = openmcLadder(p);
  const top = 1.8;
  const at = (k: number) => Math.max(0, Math.min(1, (k - 0.8) / (top - 0.8)));
  return (
    <ul className="m-0 mt-3 grid list-none gap-3 p-0" data-testid="omc-ladder">
      {rows.map(([label, x]) => (
        <li key={label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-muted">{label}</span>
            <span className="ps-num">{(x.v + 1e-7).toFixed(4)}{x.s ? ` ± ${x.s.toFixed(4)}` : ""}</span>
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

/* ------------------------------------------------------------------ the rest of the numbers */

const gen = (x: Num) => (x.v >= 1000 ? `${(x.v / 1000).toFixed(3)} ms` : `${x.v.toFixed(1)} µs`);

type Fact = [name: string, value: string, unit: string, note: string];
function facts(p: OmcPlant): Fact[] {
  const kin = OPENMC[p].kinetics;
  const shared: Fact[] = [
    ["Delayed neutrons (β_eff)", give(kin.betaEff, 4), "", "The slow share that makes a reactor steerable."],
    ["One neutron generation (Λ)", gen(kin.genTimeUs), "", "How long from one fission to the next."],
  ];
  if (p === "pwr") {
    const q = OPENMC.pwr;
    return [
      ["Hotter fuel (Doppler)", give(q.dopplerPcmPerK, 2, true), "pcm per °C", "Minus means it pushes back."],
      ["Hotter water", give(q.mtcPcmPerK, 1, true), "pcm per °C", "Plus is the wrong way for a real core. It comes from the extra boron."],
      ["Boron", give(q.boronWorthPcmPerPpm, 1, true), "pcm per ppm", "What each part per million takes away."],
      ["All nine banks in", give(q.allRodsInPcm, 0), "pcm taken away", `They bring k down to ${CASES.allRodsIn.v.toFixed(3)}.`],
      ...shared,
    ];
  }
  if (p === "bwr") {
    const q = OPENMC.bwr;
    return [
      ["Steam, 0 to 40%", give(q.voidCoeff0to40PcmPerPct, 1, true), "pcm per %", "Each extra percent of steam takes this away."],
      ["Steam, 40 to 70%", give(q.voidCoeff40to70PcmPerPct, 1, true), "pcm per %", "It pushes back harder as the bundle dries."],
      ["Cooling down", give(q.coldMinusHotPcm, 0, true), "pcm", "Cold water slows neutrons better, so k rises as it cools."],
      ["Shutdown margin", `${q.shutdownMarginPctDkK.v.toFixed(2)}%`, "Δk/k", "Cold, with the strongest blade stuck out."],
      ...shared,
    ];
  }
  if (p === "msr") {
    const q = OPENMC.msr;
    return [
      ["Hotter salt", give(q.saltCoeffPcmPerK, 1, true), "pcm per °C", "Hot salt swells, and some of the fuel leaves the core."],
      ["Hotter graphite", give(q.graphiteCoeffPcmPerK, 1, true), "pcm per °C", "This helps too, only slower."],
      ["Salt and graphite at 927 °C", `k = ${CASES.hotSalt.v.toFixed(3)}`, "", "It shuts itself down when it overheats."],
      ...shared,
    ];
  }
  return [
    ["A full bed, 175 cm", `k = ${OPENMC.pebble.coreKeff175.v.toFixed(3)}`, "", "Room to spare for burnup and heat."],
    ["Rods all in, full bed", give(OPENMC.pebble.rodsWorthPcm, 0), "pcm taken away", "Ten rods in the graphite wall."],
    ...shared,
  ];
}

const FOUR = PLANTS.map((p) => {
  const si = p === "pebble" ? 5 : 0;
  const q = CORES[p].states[si];
  const peak = p === "pebble" ? Math.max(...(q.p ?? [])) : Math.max(...mapCells(p, si).map((c) => c.v));
  return { p, k: q.k.toFixed(3), beta: OPENMC[p].kinetics.betaEff.v.toFixed(4), gen: gen(OPENMC[p].kinetics.genTimeUs), peak: `${peak.toFixed(2)}×` };
});

function More({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <details className="ps-panel" data-testid={testId}>
      <summary className="ps-h cursor-pointer py-2">{title}</summary>
      {children}
    </details>
  );
}

export function OpenmcResults({ own }: { own: OmcPlant }) {
  const [p, setP] = useState<OmcPlant>(own);
  const [part, setPart] = useState<"fresh" | "burn">("fresh");
  const plants = <Tabs value={p} onPick={setP} label="Plant" testId="omc-plant" options={PLANTS.map((k) => [k, k === own ? `${NAMES[k]} (yours)` : NAMES[k]] as const)} />;
  // Only the PWR's fuel has been burned, so only it has a second page.
  const parts = p === "pwr" ? <div className="mt-2"><Tabs value={part} onPick={setPart} label="Fuel" testId="omc-part" options={[["fresh", "Fresh fuel"], ["burn", "Burn it and shuffle it"]]} /></div> : null;
  if (p === "pwr" && part === "burn")
    return (
      <div data-testid="results-openmc">
        <div className="mt-4">{plants}</div>
        {parts}
        <BurnResults />
      </div>
    );
  return (
    <div data-testid="results-openmc">
      <div className="mt-4">{plants}</div>
      {parts}
      <p className="ps-note">k says whether the chain reaction grows (above 1), holds (1) or dies out (below 1). A pcm is a hundred-thousandth of it.</p>
      <div className="ps-grid ps-two mt-3">
        <Checked p={p} />
        <Where key={p} p={p} />
        <Change key={`c-${p}`} p={p} />
        <Panel title="The numbers behind it" testId="omc-facts">
          {facts(p).map(([name, v, unit, note]) => (
            <div key={name} className="ck-fact">
              <span className="min-w-0"><span className="block">{name}</span><span className="block text-[13px] text-subtle">{note}</span></span>
              <span className="text-right"><span className="ps-num block text-fg">{v}</span>{unit ? <span className="block text-[13px] text-subtle">{unit}</span> : null}</span>
            </div>
          ))}
        </Panel>
      </div>

      <div className="ps-grid mt-4">
        <More title="All four, side by side" testId="omc-four">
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
        </More>
        <More title="How these were run" testId="omc-caveat">
          <p className="ps-p">
            {OPENMC.run.cases} cases on {OPENMC.run.date}, {OPENMC.run.hours} hours, with OpenMC and real nuclear data. {p === "bwr" ? `This core's k and power maps come from ${OPENMC.run.longer.runs} longer runs, finished ${OPENMC.run.longer.date}, ${OPENMC.run.longer.hours} hours. ` : ""}These are teaching models, not a real plant&apos;s numbers. {openmcCaveat(p)}
          </p>
          <p className="ps-note">The ± is the counting error: how far the number would wander if the same model were run again. It says nothing about how well the model matches a real plant. That&apos;s what the first box is for.</p>
          <div className="mt-1 text-[13px]"><Cites cites={RUN_CITE} color={ARC.steelDim} /></div>
        </More>
      </div>
    </div>
  );
}
