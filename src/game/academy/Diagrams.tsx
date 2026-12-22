/**
 * The Academy's diagrams. Each is drawn on a pixel grid (SVG, crisp edges, the game's pixel fonts) from the
 * functions in physics.ts, so the picture is the calculation. Interactive ones change only the inputs; the curve
 * always comes from the same maths the unit tests check.
 */
import { useMemo, useState, type ReactNode } from "react";
import { BEAVRS } from "../outage/beavrs";
import { OPENMC } from "./openmcResults";
import { pebbleOneM, quarterFold, thermalPeak } from "./openmcDiagrams";
import {
  BANK_TOTAL_STEPS,
  BETA_U235,
  FISSION_ENERGY,
  FRESH_LATTICE,
  HOUR,
  DAY,
  PWR4,
  POISON,
  STEPS_OUT,
  STARTUP_RHO_ALL_IN,
  axialShape,
  bankPositions,
  criticalDemand,
  startupRho,
  decayHeatFraction,
  deltaT,
  differentialWorth,
  dopplerWidth,
  effectiveCapture,
  integralWorthInserted,
  kEff,
  kInf,
  kOfRho,
  lifeCycle,
  monteCarloK,
  multiplication,
  nonLeakage,
  promptJump,
  resonance,
  stablePeriod,
  startupRate,
  xenonAfterTrip,
} from "./physics";

/* ----------------------------------------------------------------- kit */

const C = {
  bg: "#16110d",
  panel: "#221c16",
  grid: "#2e261e",
  axis: "#8a7864",
  text: "#b5a48c",
  hi: "#f3e6d0",
  copper: "#e8a860",
  copperD: "#c4783a",
  sky: "#8cd2fa",
  steel: "#5a7a84",
  leaf: "#8cb094",
  gold: "#e8c450",
  bad: "#d0705c",
  fuel: "#c9a227",
};
const W = 200;
const H = 120;
type Pt = [number, number];

/** A filled 1-px trace between points, column by column, so every curve is real pixels. */
function pixD(pts: Pt[]) {
  let d = "";
  for (let i = 0; i < pts.length; i++) {
    const x = Math.round(pts[i][0]);
    const y = Math.round(pts[i][1]);
    if (i === 0) {
      d += `M${x} ${y}h1v1h-1z`;
      continue;
    }
    const px = Math.round(pts[i - 1][0]);
    const py = Math.round(pts[i - 1][1]);
    const steps = Math.max(Math.abs(x - px), 1);
    for (let s = 1; s <= steps; s++) {
      const cx = Math.round(px + ((x - px) * s) / steps);
      const y0 = Math.round(py + ((y - py) * (s - 1)) / steps);
      const y1 = Math.round(py + ((y - py) * s) / steps);
      d += `M${cx} ${Math.min(y0, y1)}h1v${Math.abs(y1 - y0) + 1}h-1z`;
    }
  }
  return d;
}
function Trace({ pts, color, dashed = false }: { pts: Pt[]; color: string; dashed?: boolean }) {
  const p = dashed ? pts.filter((_, i) => Math.floor(i / 3) % 2 === 0 || i === pts.length - 1) : pts;
  if (dashed) {
    return <path d={p.map(([x, y]) => `M${Math.round(x)} ${Math.round(y)}h1v1h-1z`).join("")} fill={color} />;
  }
  return <path d={pixD(p)} fill={color} />;
}
/** A label. At 8 units it draws at 13 px or more wherever a diagram fits, which is the smallest a word may be; a line
 *  holds about 38 letters. Longer sentences go in the frame's caption, which is ordinary text. */
function T({ x, y, children, color = C.text, anchor = "start", size = 8 }: { x: number; y: number; children: ReactNode; color?: string; anchor?: "start" | "middle" | "end"; size?: number }) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} textAnchor={anchor} style={{ fontFamily: "var(--font-body)" }}>
      {children}
    </text>
  );
}
function Frame({ label, children, h = H, testId, caption }: { label: string; children: ReactNode; h?: number; testId?: string; caption?: ReactNode }) {
  return (
    <>
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={label} className="mx-auto block w-full" shapeRendering="crispEdges" style={{ background: C.bg, maxWidth: 640 }} data-testid={testId}>
        {children}
      </svg>
      {caption && <p className="mt-1 text-[12px] leading-snug text-[#b5a48c]">{caption}</p>}
    </>
  );
}
const lin = (v: number, a: number, b: number, p0: number, p1: number) => p0 + ((v - a) / (b - a)) * (p1 - p0);
const logs = (v: number, a: number, b: number, p0: number, p1: number) => lin(Math.log10(v), Math.log10(a), Math.log10(b), p0, p1);

/** A plot box with labelled axes. Returns the inner box for mapping. */
function Box({ x0 = 24, y0 = 10, x1 = 192, y1 = 96, xl, yl, xt = [], yt = [] }: { x0?: number; y0?: number; x1?: number; y1?: number; xl: string; yl: string; xt?: { at: number; s: string }[]; yt?: { at: number; s: string }[] }) {
  return (
    <g>
      {yt.map((t) => (
        <g key={`y${t.s}`}>
          <rect x={x0 + 1} y={Math.round(t.at)} width={x1 - x0 - 1} height={1} fill={C.grid} />
          <T x={x0 - 2} y={Math.round(t.at) + 3} anchor="end">
            {t.s}
          </T>
        </g>
      ))}
      {xt.map((t) => (
        <g key={`x${t.s}`}>
          <rect x={Math.round(t.at)} y={y0} width={1} height={y1 - y0} fill={C.grid} />
          <T x={Math.round(t.at)} y={y1 + 9} anchor="middle">
            {t.s}
          </T>
        </g>
      ))}
      <rect x={x0} y={y0} width={1} height={y1 - y0 + 1} fill={C.axis} />
      <rect x={x0} y={y1} width={x1 - x0 + 1} height={1} fill={C.axis} />
      <T x={(x0 + x1) / 2} y={y1 + 19} anchor="middle" color={C.hi}>
        {xl}
      </T>
      <T x={x0 + 3} y={y0 - 3} color={C.hi}>
        {yl}
      </T>
    </g>
  );
}
function Dot({ x, y, color = C.hi }: { x: number; y: number; color?: string }) {
  return <rect x={Math.round(x) - 1} y={Math.round(y) - 1} width={3} height={3} fill={color} />;
}
function VLine({ x, y0, y1, color }: { x: number; y0: number; y1: number; color: string }) {
  return <rect x={Math.round(x)} y={Math.round(Math.min(y0, y1))} width={1} height={Math.round(Math.abs(y1 - y0)) + 1} fill={color} />;
}
function HLine({ y, x0, x1, color }: { y: number; x0: number; x1: number; color: string }) {
  return <rect x={Math.round(x0)} y={Math.round(y)} width={Math.round(x1 - x0) + 1} height={1} fill={color} />;
}

export function Slider({ label, min, max, step, value, onChange, fmt, testId }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; fmt: (v: number) => string; testId: string }) {
  return (
    <label className="mt-2 block font-mono text-[11px] text-[#b5a48c]">
      <span>{label}: </span>
      <b className="text-[#f3e6d0]" data-testid={`${testId}-value`}>
        {fmt(value)}
      </b>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 block w-full accent-[#e8a860]" data-testid={testId} aria-label={label} />
    </label>
  );
}
export function Readouts({ items }: { items: [string, string][] }) {
  return (
    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px]">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-2 border-b border-[#2e261e] pb-0.5">
          <dt className="text-[#8a7864]">{k}</dt>
          <dd className="text-[#f3e6d0]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Toggle({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: ReactNode; testId: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} data-testid={testId} className={"mr-1 mt-2 px-2 py-1 font-mono text-[10px] tracking-widest " + (on ? "instrument text-fg" : "border border-border text-subtle")}>
      {children}
    </button>
  );
}
const fmt0 = (v: number) => Math.round(v).toLocaleString("en-US");
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;

/* ------------------------------------------------------------- fission */

export function FissionEnergyDiagram() {
  const total = FISSION_ENERGY.reduce((s, x) => s + x.mev, 0);
  const x0 = 6;
  const span = 188;
  let x = x0;
  const colors = [C.copper, C.gold, C.sky, C.steel, C.leaf, "#5e8a66", C.axis];
  return (
    <Frame label="Where the 200 MeV of one fission goes" testId="diagram-fission" h={142} caption="13 MeV (6.5%) comes later. That is decay heat.">
      <T x={6} y={10} color={C.hi}>
        One U-235 fission ≈ 200 MeV of heat
      </T>
      {FISSION_ENERGY.map((e, i) => {
        const w = (e.mev / total) * span;
        const r = <rect key={e.part} x={Math.round(x)} y={20} width={Math.max(1, Math.round(x + w) - Math.round(x))} height={22} fill={colors[i]} />;
        x += w;
        return r;
      })}
      <VLine x={x0 + ((167 + 5 + 5 + 10) / total) * span} y0={16} y1={46} color={C.hi} />
      <T x={x0} y={54}>
        at once: 187 MeV
      </T>
      <T x={194} y={54} anchor="end">
        later, by decay
      </T>
      {FISSION_ENERGY.map((e, i) => (
        <g key={e.part}>
          <rect x={6} y={64 + i * 11} width={6} height={6} fill={colors[i]} />
          <T x={16} y={70 + i * 11}>
            {`${e.part} ${e.mev}${e.heat ? "" : " · escapes"}`}
          </T>
        </g>
      ))}
    </Frame>
  );
}

/* ---------------------------------------------------------- life cycle */

export function LifeCycleDiagram() {
  const [boron, setBoron] = useState(false);
  const [hot, setHot] = useState(false);
  // DOE: a hotter moderator raises f slightly, lowers p, and lowers both non-leakage probabilities.
  const s = { ...FRESH_LATTICE, f: (boron ? 0.88 : FRESH_LATTICE.f) + (hot ? 0.003 : 0), p: hot ? 0.735 : FRESH_LATTICE.p, pfnl: hot ? 0.97 : FRESH_LATTICE.pfnl, ptnl: hot ? 0.992 : FRESH_LATTICE.ptnl };
  const stages = lifeCycle(s);
  const max = 1400;
  const bw = 22;
  return (
    <div>
      <Frame label="A thousand neutrons through one generation" testId="diagram-lifecycle" h={100} caption="born: 1,000 fast neutrons · ε fast fission · fast: some leak out while fast · p escapes the resonances · slow: some leak out while slow · f absorbed in fuel · η new neutrons">
        <Box x0={24} y0={9} x1={194} y1={84} xl="" yl="neutrons" yt={[0, 500, 1000].map((v) => ({ at: lin(v, 0, max, 84, 8), s: String(v) }))} />
        {stages.map((st, i) => {
          const x = 26 + i * 24;
          const top = lin(st.n, 0, max, 84, 8);
          const last = i === stages.length - 1;
          return (
            <g key={st.label}>
              <rect x={x} y={Math.round(top)} width={bw - 4} height={84 - Math.round(top)} fill={last ? (st.n >= 1000 ? C.leaf : C.bad) : i === 0 ? C.hi : C.copperD} />
              <T x={x + 9} y={Math.round(top) - 2} anchor="middle" color={C.hi}>
                {Math.round(st.n)}
              </T>
              <T x={x + 9} y={94} anchor="middle">
                {["born", "ε", "fast", "p", "slow", "f", "η"][i]}
              </T>
            </g>
          );
        })}
        <HLine y={lin(1000, 0, max, 84, 8)} x0={23} x1={193} color={C.gold} />
        <T x={194} y={6} anchor="end" color={C.gold}>
          line: 1000 = critical
        </T>
      </Frame>
      <Toggle on={boron} onClick={() => setBoron(!boron)} testId="lifecycle-boron">
        Add BOC boron
      </Toggle>
      <Toggle on={hot} onClick={() => setHot(!hot)} testId="lifecycle-hot">
        Hotter moderator
      </Toggle>
      <Readouts
        items={[
          ["k∞ = ε p f η", kInf(s).toFixed(3)],
          ["k_eff (× P_NL)", kEff(s).toFixed(3)],
          ["f (fuel share)", s.f.toFixed(2)],
          ["p (escape)", s.p.toFixed(3)],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------- leakage */

export function LeakageDiagram() {
  const [r, setR] = useState(170);
  const pts: Pt[] = [];
  for (let x = 10; x <= 200; x += 2) if (nonLeakage(x) >= 0.4) pts.push([lin(x, 10, 200, 24, 192), lin(nonLeakage(x), 0.4, 1, 96, 10)]);
  const pnl = nonLeakage(r);
  return (
    <div>
      <Frame label="Non-leakage probability against core size" testId="diagram-leakage" caption="A bare cylinder, 2.15 times as tall as its radius.">
        <Box xl="core radius, cm" yl="P_NL" xt={[30, 100, 170].map((v) => ({ at: lin(v, 10, 200, 24, 192), s: String(v) }))} yt={[0.4, 0.6, 0.8, 1].map((v) => ({ at: lin(v, 0.4, 1, 96, 10), s: v.toFixed(1) }))} />
        <Trace pts={pts} color={C.copper} />
        <VLine x={lin(r, 10, 200, 24, 192)} y0={10} y1={96} color={C.steel} />
        <Dot x={lin(r, 10, 200, 24, 192)} y={lin(pnl, 0.4, 1, 96, 10)} />
        <T x={lin(170, 10, 200, 24, 192)} y={36} anchor="end" color={C.text}>
          large PWR
        </T>
      </Frame>
      <Slider label="Core radius" min={20} max={200} step={5} value={r} onChange={setR} fmt={(v) => `${v} cm`} testId="leakage-radius" />
      <Readouts
        items={[
          ["P_NL ≈ 1/(1+M²B²)", pnl.toFixed(3)],
          ["neutrons lost", pct(1 - pnl)],
        ]}
      />
    </div>
  );
}

/* ---------------------------------------------------- startup and 1/M */

export function StartupDiagram() {
  const crit = useMemo(criticalDemand, []);
  const pauses = useMemo(() => {
    const out: number[] = [];
    for (let d = 0; d < crit - 4; d += 60) out.push(d);
    return out;
  }, [crit]);
  const [n, setN] = useState(1);
  const cr0 = 10;
  const counts = (d: number) => cr0 * (multiplication(kOfRho(startupRho(d) / 1e5)) / multiplication(kOfRho(STARTUP_RHO_ALL_IN / 1e5)));
  const shown = pauses.slice(0, n + 1);
  const pts: Pt[] = shown.map((d) => [lin(d, 0, BANK_TOTAL_STEPS, 24, 192), lin(cr0 / counts(d), 0, 1, 96, 10)]);
  const last = shown[shown.length - 1];
  const prev = shown[shown.length - 2] ?? last;
  const y1 = cr0 / counts(last);
  const y0 = cr0 / counts(prev);
  const predicted = last === prev ? NaN : last + (y1 * (last - prev)) / (y0 - y1);
  const rho = startupRho(last);
  const pos = bankPositions(last);
  return (
    <div>
      <Frame label="Inverse count rate ratio while pulling rods" testId="diagram-startup">
        <Box xl="bank demand, steps (A→D)" yl="1/M = CR₀/CR" xt={[0, 200, 400, 600].map((v) => ({ at: lin(v, 0, BANK_TOTAL_STEPS, 24, 192), s: String(v) }))} yt={[0, 0.5, 1].map((v) => ({ at: lin(v, 0, 1, 96, 10), s: v.toFixed(1) }))} />
        <VLine x={lin(crit, 0, BANK_TOTAL_STEPS, 24, 192)} y0={12} y1={96} color={C.grid} />
        {Number.isFinite(predicted) && (
          <>
            <Trace dashed pts={[...Array(30)].map((_, i) => [lin(last + ((predicted - last) * i) / 29, 0, BANK_TOTAL_STEPS, 24, 192), lin(y1 * (1 - i / 29), 0, 1, 96, 10)] as Pt)} color={C.gold} />
            <Dot x={lin(predicted, 0, BANK_TOTAL_STEPS, 24, 192)} y={96} color={C.gold} />
          </>
        )}
        <Trace pts={pts} color={C.copper} />
        {pts.map(([x, y], i) => (
          <Dot key={i} x={x} y={y} />
        ))}
        <T x={190} y={20} anchor="end" color={C.gold}>
          {Number.isFinite(predicted) ? `line says critical near ${Math.round(predicted)}` : "pull, wait, count"}
        </T>
      </Frame>
      <Slider label="Pauses so far" min={1} max={pauses.length - 1} step={1} value={Math.min(n, pauses.length - 1)} onChange={setN} fmt={(v) => `${v + 1} counts taken`} testId="startup-step" />
      <Readouts
        items={[
          ["ρ now", `${fmt0(rho)} pcm`],
          ["count rate", `${counts(last).toFixed(0)} cps`],
          ["banks A B C D", pos.map((p) => Math.round(p)).join(" ")],
          ["truly critical at", `${Math.round(crit)}`],
        ]}
      />
    </div>
  );
}

/* --------------------------------------------------------- period ($) */

export function PeriodDiagram() {
  const [pcm, setPcm] = useState(100);
  const [eoc, setEoc] = useState(false);
  const scale = eoc ? 0.0050 / BETA_U235 : 1;
  const beta = BETA_U235 * scale;
  const rhoMax = 0.009;
  const pts: Pt[] = [];
  for (let r = 0.00005; r <= rhoMax; r += 0.00005) {
    const t = stablePeriod(r, scale);
    pts.push([lin(r * 1e5, 0, rhoMax * 1e5, 24, 192), logs(Math.min(Math.max(t, 0.001), 1000), 0.001, 1000, 96, 10)]);
  }
  const rho = pcm / 1e5;
  const tau = stablePeriod(rho, scale);
  const xB = lin(beta * 1e5, 0, rhoMax * 1e5, 24, 192);
  return (
    <div>
      <Frame label="Stable period against reactivity, six delayed groups" testId="diagram-period">
        <Box xl="reactivity added (pcm)" yl="period (s, log)" xt={[0, 300, 600, 900].map((v) => ({ at: lin(v, 0, 900, 24, 192), s: String(v) }))} yt={[0.001, 0.1, 10, 1000].map((v) => ({ at: logs(v, 0.001, 1000, 96, 10), s: v >= 1 ? String(v) : v === 0.1 ? "0.1" : ".001" }))} />
        <VLine x={xB} y0={10} y1={96} color={C.bad} />
        <T x={xB + 2} y={18} color={C.bad}>
          $1 = β
        </T>
        <Trace pts={pts} color={C.copper} />
        <Dot x={lin(pcm, 0, 900, 24, 192)} y={logs(Math.min(Math.max(tau, 0.001), 1000), 0.001, 1000, 96, 10)} />
        <T x={30} y={90} color={C.text}>
          delayed set the pace
        </T>
        <T x={192} y={32} anchor="end" color={C.text}>
          prompt: τ ≈ Λ/(ρ−β)
        </T>
      </Frame>
      <Slider label="Reactivity step" min={10} max={900} step={10} value={pcm} onChange={setPcm} fmt={(v) => `+${v} pcm = ${((v / 1e5 / beta) * 100).toFixed(0)}¢`} testId="period-rho" />
      <Toggle on={!eoc} onClick={() => setEoc(false)} testId="period-boc">
        BOC β 0.0065
      </Toggle>
      <Toggle on={eoc} onClick={() => setEoc(true)} testId="period-eoc">
        EOC β 0.0050
      </Toggle>
      <Readouts
        items={[
          ["stable period", tau >= 1 ? `${tau.toFixed(1)} s` : `${(tau * 1000).toFixed(1)} ms`],
          ["startup rate", `${startupRate(tau).toFixed(2)} DPM`],
          ["prompt jump", rho < beta ? `×${promptJump(rho, beta).toFixed(2)}` : "none: prompt critical"],
          ["power after 10 s", tau > 0.5 ? `×${Math.exp(10 / tau).toPrecision(3)}` : "off the scale"],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------ rods */

export function RodWorthDiagram() {
  const [steps, setSteps] = useState(114);
  const bank = 1000;
  const sPts: Pt[] = [];
  const bPts: Pt[] = [];
  const dMax = differentialWorth(STEPS_OUT / 2, bank);
  for (let s = 0; s <= STEPS_OUT; s += 3) {
    sPts.push([lin(s, 0, STEPS_OUT, 70, 192), lin(integralWorthInserted(s, bank), 0, bank, 54, 10)]);
    bPts.push([lin(s, 0, STEPS_OUT, 70, 192), lin(differentialWorth(s, bank), 0, dMax * 1.1, 104, 64)]);
  }
  const inserted = (STEPS_OUT - steps) / STEPS_OUT;
  return (
    <div>
      <Frame label="Rod position, integral and differential worth" testId="diagram-rods" caption="Left: the core, with the rod coming in from the top. Integral worth is the pcm still inserted.">
        {/* core column, rod from the top */}
        <rect x={12} y={12} width={30} height={92} fill={C.panel} />
        <rect x={14} y={14} width={26} height={88} fill={C.fuel} opacity={0.35} />
        <rect x={24} y={14} width={6} height={Math.round(88 * inserted)} fill={C.axis} />
        <rect x={22} y={6} width={10} height={8} fill={C.axis} />
        <T x={27} y={114} anchor="middle">
          bottom
        </T>
        <T x={46} y={18}>
          top
        </T>
        <rect x={70} y={10} width={1} height={45} fill={C.axis} />
        <rect x={70} y={54} width={123} height={1} fill={C.axis} />
        <T x={72} y={8} color={C.hi}>
          integral worth (S curve)
        </T>
        <Trace pts={sPts} color={C.copper} />
        <Dot x={lin(steps, 0, STEPS_OUT, 70, 192)} y={lin(integralWorthInserted(steps, bank), 0, bank, 54, 10)} />
        <rect x={70} y={64} width={1} height={41} fill={C.axis} />
        <rect x={70} y={104} width={123} height={1} fill={C.axis} />
        <T x={72} y={62} color={C.hi}>
          pcm per step (the bell)
        </T>
        <Trace pts={bPts} color={C.sky} />
        <Dot x={lin(steps, 0, STEPS_OUT, 70, 192)} y={lin(differentialWorth(steps, bank), 0, dMax * 1.1, 104, 64)} />
        <T x={70} y={114}>
          0 = all in
        </T>
        <T x={194} y={114} anchor="end">
          228 = all out
        </T>
      </Frame>
      <Slider label="Steps withdrawn" min={0} max={STEPS_OUT} step={2} value={steps} onChange={setSteps} fmt={(v) => `${v}`} testId="rods-steps" />
      <Readouts
        items={[
          ["still inserted", `${fmt0(integralWorthInserted(steps, bank))} of ${bank} pcm`],
          ["one more step out", `+${differentialWorth(steps, bank).toFixed(2)} pcm`],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------ boron */

export function BoronDiagram() {
  const [need, setNeed] = useState(200);
  const worth = 8;
  const c1 = BEAVRS.letdown.cycle1;
  const c2 = BEAVRS.letdown.cycle2;
  const pt = ([d, ppm]: [number, number]): Pt => [lin(d, 0, 340, 24, 192), lin(ppm, 0, 1000, 96, 10)];
  return (
    <div>
      <Frame label="Measured critical boron letdown, BEAVRS cycles 1 and 2" testId="diagram-boron">
        <Box xl="effective full-power days" yl="critical boron, ppm (HFP)" xt={[0, 100, 200, 300].map((v) => ({ at: lin(v, 0, 340, 24, 192), s: String(v) }))} yt={[0, 500, 1000].map((v) => ({ at: lin(v, 0, 1000, 96, 10), s: String(v) }))} />
        <Trace pts={c1.map(pt)} color={C.copper} />
        <Trace pts={c2.map(pt)} color={C.sky} />
        {c1.map((p, i) => (
          <Dot key={`a${i}`} x={pt(p)[0]} y={pt(p)[1]} color={C.copper} />
        ))}
        {c2.map((p, i) => (
          <Dot key={`b${i}`} x={pt(p)[0]} y={pt(p)[1]} color={C.sky} />
        ))}
        <T x={120} y={30} color={C.sky}>
          cycle 2
        </T>
        <T x={120} y={60} color={C.copper}>
          cycle 1
        </T>
      </Frame>
      <Slider label="Reactivity you need" min={20} max={600} step={10} value={need} onChange={setNeed} fmt={(v) => `+${v} pcm`} testId="boron-need" />
      <Readouts
        items={[
          ["boron worth (typical)", `−${worth} pcm/ppm`],
          ["dilute by", `${(need / worth).toFixed(0)} ppm`],
        ]}
      />
    </div>
  );
}

/* ----------------------------------------------------------- Doppler */

export function DopplerDiagram() {
  const [temp, setTemp] = useState(900);
  const cold = useMemo(() => resonance(293), []);
  const hot = useMemo(() => resonance(temp), [temp]);
  const peak = Math.max(...cold.sigma);
  const map = (r: { e: number[]; sigma: number[] }): Pt[] => r.e.map((e, i) => [lin(e, 6.17, 7.17, 24, 192), lin(Math.min(r.sigma[i], peak), 0, peak * 1.05, 96, 10)]);
  const gain = effectiveCapture(temp) / effectiveCapture(293) - 1;
  return (
    <div>
      <Frame label="A U-238 capture resonance broadening with fuel temperature" testId="diagram-doppler" caption="Both curves have the same area. Heat makes the peak lower and the wings wider.">
        <Box xl="neutron energy (eV)" yl="capture cross section" xt={[6.4, 6.67, 6.9].map((v) => ({ at: lin(v, 6.17, 7.17, 24, 192), s: String(v) }))} />
        <Trace pts={map(cold)} color={C.steel} dashed />
        <Trace pts={map(hot)} color={C.copper} />
        <T x={190} y={20} anchor="end" color={C.steel}>
          cold 293 K
        </T>
        <T x={190} y={31} anchor="end" color={C.copper}>
          {`fuel ${temp} K`}
        </T>
      </Frame>
      <Slider label="Fuel temperature" min={300} max={1500} step={50} value={temp} onChange={setTemp} fmt={(v) => `${v} K (${v - 273} °C)`} testId="doppler-temp" />
      <Readouts
        items={[
          ["Doppler width", `${(dopplerWidth(6.67, temp) * 1000).toFixed(0)} meV`],
          ["self-shielded capture", `${gain >= 0 ? "+" : ""}${pct(gain)}`],
        ]}
      />
    </div>
  );
}

/* ---------------------------------------------------------- xenon */

export function XenonDiagram() {
  const hist = useMemo(() => xenonAfterTrip(80), []);
  const [hour, setHour] = useState(6);
  const [margin, setMargin] = useState(4500);
  const max = 7000;
  const peak = hist.reduce((m, x) => (-x.xePcm > -m.xePcm ? x : m), hist[0]);
  const at = hist[Math.min(hist.length - 1, Math.round((hour * HOUR) / 600))];
  const xePts: Pt[] = hist.map((x) => [lin(x.t / HOUR, 0, 80, 24, 192), lin(-x.xePcm, 0, max, 96, 10)]);
  const smPts: Pt[] = hist.map((x) => [lin(x.t / HOUR, 0, 80, 24, 192), lin(-x.smPcm, 0, max, 96, 10)]);
  const pit = hist.filter((x) => -x.xePcm > margin);
  const pitFrom = pit[0]?.t;
  const pitTo = pit[pit.length - 1]?.t;
  return (
    <div>
      <Frame label="Xenon and samarium worth after a trip from full power" testId="diagram-xenon">
        <Box xl="hours after the trip" yl="poison worth (pcm)" xt={[0, 10, 24, 48, 72].map((v) => ({ at: lin(v, 0, 80, 24, 192), s: String(v) }))} yt={[0, 2000, 4000, 6000].map((v) => ({ at: lin(v, 0, max, 96, 10), s: String(v) }))} />
        {pitFrom !== undefined && pitTo !== undefined && <rect x={Math.round(lin(pitFrom / HOUR, 0, 80, 24, 192))} y={11} width={Math.max(1, Math.round(lin(pitTo / HOUR, 0, 80, 24, 192) - lin(pitFrom / HOUR, 0, 80, 24, 192)))} height={85} fill={C.bad} opacity={0.18} />}
        <HLine y={lin(margin, 0, max, 96, 10)} x0={25} x1={192} color={C.gold} />
        <T x={190} y={lin(margin, 0, max, 96, 10) - 2} anchor="end" color={C.gold}>
          your margin
        </T>
        <Trace pts={smPts} color={C.leaf} />
        <Trace pts={xePts} color={C.copper} />
        <VLine x={lin(hour, 0, 80, 24, 192)} y0={10} y1={96} color={C.steel} />
        <Dot x={lin(hour, 0, 80, 24, 192)} y={lin(-at.xePcm, 0, max, 96, 10)} />
        <T x={lin(peak.t / HOUR, 0, 80, 24, 192) + 3} y={lin(-peak.xePcm, 0, max, 96, 10) + 2} color={C.copper}>
          {`peak ${(peak.t / HOUR).toFixed(1)} h`}
        </T>
        <T x={150} y={lin(-hist[hist.length - 1].smPcm, 0, max, 96, 10) - 3} color={C.leaf}>
          samarium
        </T>
      </Frame>
      <Slider label="Time after the trip" min={0} max={80} step={1} value={hour} onChange={setHour} fmt={(v) => `${v} h`} testId="xenon-hour" />
      <Slider label="Reactivity you can spare to restart" min={2000} max={7000} step={100} value={margin} onChange={setMargin} fmt={(v) => `${fmt0(v)} pcm`} testId="xenon-margin" />
      <Readouts
        items={[
          ["xenon now", `${fmt0(-at.xePcm)} pcm`],
          ["samarium now", `${fmt0(-at.smPcm)} pcm`],
          ["can restart?", -at.xePcm > margin ? "no: in the pit" : "yes"],
          ["pit", pitFrom !== undefined ? `${(pitFrom / HOUR).toFixed(0)}–${((pitTo ?? 0) / HOUR).toFixed(0)} h` : "none"],
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------- heat */

export function HeatDiagram() {
  const [power, setPower] = useState(100);
  const [flow, setFlow] = useState(100);
  const mw = (PWR4.powerMWt * power) / 100;
  const kg = (PWR4.flowKgS * flow) / 100;
  const dT = deltaT(mw, kg);
  const tHot = PWR4.tColdC + dT;
  const fill = Math.max(0, Math.min(1, (tHot - 280) / 80));
  return (
    <div>
      <Frame label="Energy balance across the core" testId="diagram-heat">
        <T x={6} y={10} color={C.hi}>
          Q = ṁ · c_p · ΔT
        </T>
        <rect x={80} y={22} width={40} height={70} fill={C.panel} />
        <rect x={84} y={26} width={32} height={62} fill={C.fuel} opacity={0.25 + 0.5 * (power / 120)} />
        <T x={100} y={60} anchor="middle" color={C.hi}>
          core
        </T>
        <rect x={20} y={86} width={60} height={4} fill={C.sky} />
        <rect x={120} y={26} width={60} height={4} fill={fill > 0.6 ? C.bad : C.copper} />
        <T x={20} y={100}>{`cold leg ${PWR4.tColdC} °C`}</T>
        <T x={180} y={20} anchor="end" color={C.copper}>
          {`hot leg ${tHot.toFixed(1)} °C`}
        </T>
        <T x={6} y={115}>{`${fmt0(mw)} MW · ${fmt0(kg)} kg/s`}</T>
      </Frame>
      <Slider label="Power" min={10} max={110} step={5} value={power} onChange={setPower} fmt={(v) => `${v}%`} testId="heat-power" />
      <Slider label="Coolant flow" min={50} max={110} step={5} value={flow} onChange={setFlow} fmt={(v) => `${v}%`} testId="heat-flow" />
      <Readouts
        items={[
          ["ΔT across the vessel", `${dT.toFixed(1)} °C`],
          ["T_hot (T_cold held)", `${tHot.toFixed(1)} °C`],
          ["pressure", `${PWR4.pressureMPa} MPa`],
          ["heat capacity c_p", `${PWR4.cpKJ} kJ/kg·K`],
          ["avg linear heat", `${((PWR4.linearHeatKWm * power) / 100).toFixed(1)} kW/m`],
        ]}
      />
    </div>
  );
}

/* -------------------------------------------------------- decay heat */

export function DecayHeatDiagram() {
  const marks = [
    { t: 60, s: "1 min", a: "1 min" },
    { t: HOUR, s: "1 hour", a: "1 h" },
    { t: DAY, s: "1 day", a: "1 d" },
    { t: 7 * DAY, s: "1 week", a: "1wk" },
    { t: 30 * DAY, s: "1 month", a: "1mo" },
  ];
  const [i, setI] = useState(1);
  const t = marks[i].t;
  const pts: Pt[] = [];
  for (let e = 1; e <= 6.5; e += 0.05) {
    const s = 10 ** e;
    pts.push([logs(s, 10, 10 ** 6.5, 24, 192), logs(decayHeatFraction(s) * 100, 0.05, 10, 96, 10)]);
  }
  const f = decayHeatFraction(t);
  return (
    <div>
      <Frame label="Decay heat after shutdown, Way–Wigner" testId="diagram-decay" caption="Rods stop fission. They do not stop decay.">
        <Box xl="time after shutdown (log)" yl="% of full power (log)" xt={marks.map((m) => ({ at: logs(m.t, 10, 10 ** 6.5, 24, 192), s: m.a }))} yt={[0.1, 1, 10].map((v) => ({ at: logs(v, 0.05, 10, 96, 10), s: `${v}` }))} />
        <Trace pts={pts} color={C.copper} />
        <Dot x={logs(t, 10, 10 ** 6.5, 24, 192)} y={logs(f * 100, 0.05, 10, 96, 10)} />
      </Frame>
      <Slider label="After shutdown" min={0} max={marks.length - 1} step={1} value={i} onChange={setI} fmt={(v) => marks[v].s} testId="decay-time" />
      <Readouts
        items={[
          ["decay heat", pct(f, 2)],
          [`of ${fmt0(PWR4.powerMWt)} MWt`, `${(f * PWR4.powerMWt).toFixed(1)} MW`],
        ]}
      />
    </div>
  );
}

/* ---------------------------------------------------------- limits */

export function AxialShapeDiagram() {
  const [depth, setDepth] = useState(0);
  const base = useMemo(() => axialShape(0), []);
  const r = useMemo(() => axialShape(depth / 100), [depth]);
  const n = r.shape.length;
  const map = (shape: number[]): Pt[] => shape.map((v, i) => [lin(v, 0, 2.2, 40, 192), lin((i + 0.5) / n, 0, 1, 100, 10)]);
  return (
    <div>
      <Frame label="Axial power shape with a bank inserted from the top" testId="diagram-axial">
        <rect x={40} y={10} width={1} height={91} fill={C.axis} />
        <rect x={40} y={100} width={153} height={1} fill={C.axis} />
        <VLine x={lin(1, 0, 2.2, 40, 192)} y0={10} y1={100} color={C.grid} />
        <T x={lin(1, 0, 2.2, 40, 192)} y={109} anchor="middle">
          average
        </T>
        <T x={4} y={8}>
          top
        </T>
        <T x={4} y={110}>
          bottom
        </T>
        {depth > 0 && <rect x={12} y={10} width={6} height={Math.round(90 * (depth / 100))} fill={C.axis} />}
        <Trace pts={map(base.shape)} color={C.steel} dashed />
        <Trace pts={map(r.shape)} color={C.copper} />
        <T x={192} y={118} anchor="end" color={C.hi}>
          relative power
        </T>
      </Frame>
      <Slider label="Bank inserted from the top" min={0} max={60} step={5} value={depth} onChange={setDepth} fmt={(v) => `${v}% of the height`} testId="axial-depth" />
      <Readouts
        items={[
          ["axial peak F_Z", r.fz.toFixed(2)],
          ["axial offset", `${(r.ao * 100).toFixed(1)}%`],
        ]}
      />
    </div>
  );
}

/* ---------------------------------------------------------- barriers */

const BARRIER_SETS: Record<string, { name: string; ring: string; credited: boolean }[]> = {
  pwr: [
    { name: "UO₂ pellet (IAEA counts it)", ring: C.fuel, credited: false },
    { name: "Zircaloy cladding (1st)", ring: C.steel, credited: true },
    { name: "RCS pressure boundary (2nd)", ring: C.copperD, credited: true },
    { name: "Containment (3rd)", ring: C.axis, credited: true },
  ],
  pebble: [
    { name: "kernel", ring: C.fuel, credited: false },
    { name: "PyC + SiC coatings (primary)", ring: C.steel, credited: true },
    { name: "helium boundary, vessel", ring: C.copperD, credited: true },
    { name: "reactor building", ring: C.axis, credited: true },
  ],
  msr: [
    { name: "fuel salt holds many fission products", ring: C.fuel, credited: true },
    { name: "primary boundary + cover gas", ring: C.copperD, credited: true },
    { name: "reactor cell", ring: C.steel, credited: true },
    { name: "facility containment", ring: C.axis, credited: true },
  ],
};

export function BarriersDiagram({ kind }: { kind: "pwr" | "bwr" | "pebble" | "msr" }) {
  const [k, setK] = useState<"pwr" | "pebble" | "msr">(kind === "bwr" ? "pwr" : kind);
  const set = BARRIER_SETS[k];
  return (
    <div>
      <Frame label="Barriers between the fuel and the public" testId="diagram-barriers">
        {[...set].reverse().map((b, i) => {
          const r = 54 - i * 12;
          return <rect key={b.name} x={100 - r} y={60 - r} width={2 * r} height={2 * r} fill={i % 2 ? C.panel : C.bg} stroke={b.ring} strokeWidth={2} strokeDasharray={b.credited ? undefined : "3 2"} />;
        })}
      </Frame>
      <ul className="mt-2 space-y-1 text-[12px] text-fg" data-testid="barriers-key">
        {set.map((b) => (
          <li key={b.name} className="flex items-center gap-2">
            <span aria-hidden className="shrink-0" style={{ width: 12, height: 12, background: b.ring }} />
            {b.name}
          </li>
        ))}
      </ul>
      {k !== "pebble" && (
        <p className="mt-1 text-[12px] text-[#b5a48c]">{k === "msr" ? "Off-gas traps hold xenon and krypton. The graphite moderates; it is not a barrier." : "The NRC counts three. The IAEA adds the pellet."}</p>
      )}
      {(["pwr", "pebble", "msr"] as const).map((id) => (
        <Toggle key={id} on={k === id} onClick={() => setK(id)} testId={`barriers-${id}`}>
          {id === "pwr" ? "PWR / BWR" : id === "pebble" ? "Pebble (TRISO)" : "Molten salt"}
        </Toggle>
      ))}
    </div>
  );
}

/* --------------------------------------------------------- Monte Carlo */

export function MonteCarloDiagram() {
  const mc = useMemo(() => monteCarloK(400), []);
  const [n, setN] = useState(50);
  const shown = mc.run.slice(1, n);
  const yr = (v: number) => Math.max(10, Math.min(95, lin(v, mc.exact - 0.12, mc.exact + 0.12, 96, 10)));
  const xr = (i: number) => logs(i, 2, 400, 24, 192);
  const mean: Pt[] = shown.map((r) => [xr(r.n), yr(r.mean)]);
  const up: Pt[] = shown.map((r) => [xr(r.n), yr(r.mean + 2 * r.se)]);
  const dn: Pt[] = shown.map((r) => [xr(r.n), yr(r.mean - 2 * r.se)]);
  const last = mc.run[n - 1];
  return (
    <div>
      <Frame label="Running estimate of k with its 2σ band, analog Monte Carlo" testId="diagram-mc">
        <Box xl="active batches (log)" yl="k estimate" xt={[2, 10, 50, 200].map((v) => ({ at: xr(v), s: String(v) }))} yt={[mc.exact - 0.1, mc.exact, mc.exact + 0.1].map((v) => ({ at: yr(v), s: v.toFixed(2) }))} />
        <HLine y={yr(mc.exact)} x0={25} x1={192} color={C.leaf} />
        <Trace pts={up} color={C.steel} />
        <Trace pts={dn} color={C.steel} />
        <Trace pts={mean} color={C.copper} />
        <T x={190} y={yr(mc.exact) - 2} anchor="end" color={C.leaf}>
          exact k∞ = νΣ_f/Σ_a
        </T>
      </Frame>
      <Slider label="Batches run" min={5} max={400} step={5} value={n} onChange={setN} fmt={(v) => `${v} × 200 histories`} testId="mc-batches" />
      <Readouts
        items={[
          ["k estimate", last.mean.toFixed(4)],
          ["standard error σ", last.se.toFixed(4)],
          ["exact", mc.exact.toFixed(4)],
          ["4× batches →", "σ halves"],
        ]}
      />
    </div>
  );
}

/* ---------------------------------------------------------- OpenMC: shared */
const OMC_PLANTS = ["pwr", "bwr", "msr", "pebble"] as const;
type OmcPlant = (typeof OMC_PLANTS)[number];
const OMC_NAME: Record<OmcPlant, string> = { pwr: "PWR", bwr: "BWR", msr: "MSR", pebble: "PEBBLE" };
const OMC_COLOR: Record<OmcPlant, string> = { pwr: C.copper, bwr: C.sky, msr: C.leaf, pebble: C.gold };

/** One sequential ramp from the palette, dark panel → copper → cream, for power maps. */
const RAMP = [C.grid, C.copperD, C.copper, C.hi];
function rampColor(t: number) {
  const x = Math.max(0, Math.min(1, t)) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const f = x - i;
  const a = RAMP[i].slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  const b = RAMP[i + 1].slice(1).match(/../g)!.map((h) => parseInt(h, 16));
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
}

function PlantChips({ value, onPick, testId, swatch = false }: { value: OmcPlant; onPick: (p: OmcPlant) => void; testId: string; swatch?: boolean }) {
  return (
    <div>
      {OMC_PLANTS.map((p) => (
        <Toggle key={p} on={value === p} onClick={() => onPick(p)} testId={`${testId}-${p}`}>
          {swatch && <span aria-hidden className="mr-1 inline-block h-2 w-2 align-middle" style={{ background: OMC_COLOR[p] }} />}
          {OMC_NAME[p]}
        </Toggle>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------- OpenMC spectra */
export function SpectraDiagram() {
  const [front, setFront] = useState<OmcPlant>("pwr");
  const xr = (e: number) => logs(e, 1e-3, 2e7, 24, 192);
  const yr = (f: number) => lin(f, 0, 1.05, 96, 10);
  // the picked plant is drawn last so it sits on top; the others stay in their own colours, dimmed
  const order = [...OMC_PLANTS.filter((p) => p !== front), front];
  const [pe, pf] = thermalPeak(OPENMC.spectra[front]);
  return (
    <div>
      <Frame label="Fuel-region neutron spectra per unit lethargy, peak 1, for this game's four plants (OpenMC)" testId="diagram-spectra" caption="Left band: neutrons that have slowed down. Right band: neutrons just born.">
        <rect x={xr(1e-3)} y={10} width={xr(1) - xr(1e-3)} height={86} fill={C.steel} opacity={0.15} />
        <rect x={xr(1e5)} y={10} width={xr(2e7) - xr(1e5)} height={86} fill={C.copper} opacity={0.12} />
        <Box
          xl="neutron energy (eV)"
          yl="flux per lethargy"
          xt={[
            [1e-3, "0.001"],
            [1, "1"],
            [1e3, "1k"],
            [1e6, "1M"],
          ].map(([v, s]) => ({ at: xr(v as number), s: s as string }))}
          yt={[0, 0.5, 1].map((v) => ({ at: yr(v), s: String(v) }))}
        />
        {order.map((p) => (
          <g key={p} opacity={p === front ? 1 : 0.4}>
            <Trace pts={OPENMC.spectra[p].filter(([e]) => e >= 1e-3).map(([e, f]) => [xr(e), yr(f)] as Pt)} color={OMC_COLOR[p]} />
          </g>
        ))}
        <T x={xr(pe)} y={yr(pf) - 3} anchor="middle" color={OMC_COLOR[front]}>
          {OMC_NAME[front]}
        </T>
      </Frame>
      <PlantChips value={front} onPick={setFront} testId="spectra-plant" swatch />
    </div>
  );
}

/* ---------------------------------------------------------- OpenMC radial power */
export function RadialPowerDiagram() {
  const [plant, setPlant] = useState<OmcPlant>("pwr");
  const { q, peak, peakAt } = quarterFold(OPENMC.radialPower[plant].grid);
  const n = q.length;
  const size = 96; // the quarter map fills a 96-px square whatever the mesh
  const cell = Math.floor(size / n);
  const x0 = 24;
  const y0 = 8;
  const top = 2; // ramp runs 0 → 2 × average
  const barX = x0 + n * cell + 16;
  return (
    <div>
      <Frame label="Quarter-core radial fission rate, average 1 over the fuel, for this game's plants (OpenMC)" testId="diagram-radial" caption="A quarter of the core, averaged over all four. The centre of the core is at the top left. The hottest spot is outlined.">
        {q.map((row, r) =>
          row.map((v, c) => (v > 0 ? <rect key={`${r}-${c}`} x={x0 + c * cell} y={y0 + r * cell} width={cell - 1} height={cell - 1} fill={rampColor(v / top)} /> : null)),
        )}
        <rect x={x0 + peakAt[1] * cell - 1} y={y0 + peakAt[0] * cell - 1} width={cell + 1} height={cell + 1} fill="none" stroke={C.hi} strokeWidth={1} />
        {Array.from({ length: 60 }, (_, i) => (
          <rect key={i} x={barX} y={y0 + 59 - i} width={6} height={1} fill={rampColor(i / 59)} />
        ))}
        <T x={barX + 9} y={y0 + 4}>{top}</T>
        <T x={barX + 9} y={y0 + 33}>1</T>
        <T x={barX + 9} y={y0 + 61}>0</T>
        <T x={barX} y={y0 + 74} color={C.hi}>hottest {peak.toFixed(2)}</T>
      </Frame>
      <PlantChips value={plant} onPick={setPlant} testId="radial-plant" />
    </div>
  );
}

/* ---------------------------------------------------------- OpenMC pebble 1/M */
export function PebbleCriticalDiagram() {
  const { oneM, hCrit } = pebbleOneM(OPENMC.pebble.kByHeightCm);
  const real = OPENMC.pebble.criticalHeightCm.v;
  const xr = (h: number) => lin(h, 40, 140, 24, 192);
  const yr = (m: number) => lin(m, 0, 0.25, 96, 10);
  const last = oneM[oneM.length - 1];
  const ext: Pt[] =
    hCrit === null ? [] : Array.from({ length: 31 }, (_, i) => {
      const h = last[0] + ((hCrit - last[0]) * i) / 30;
      return [xr(h), yr(last[1] * (1 - i / 30))] as Pt;
    });
  return (
    <div>
      <Frame label="1/M approach to critical by loading pebbles, this game's pebble bed (OpenMC)" testId="diagram-pebble1m" caption="Points past critical (k above 1) are left off.">
        <Box xl="bed height (cm)" yl="1 - k" xt={[60, 80, 100, 120].map((v) => ({ at: xr(v), s: String(v) }))} yt={[0, 0.1, 0.2].map((v) => ({ at: yr(v), s: v.toFixed(1) }))} />
        <Trace pts={oneM.map(([h, m]) => [xr(h), yr(m)] as Pt)} color={C.copper} />
        <Trace pts={ext} color={C.copper} dashed />
        {oneM.map(([h, m]) => (
          <Dot key={h} x={xr(h)} y={yr(m)} color={C.copper} />
        ))}
        {hCrit !== null && (
          <>
            <Dot x={xr(hCrit)} y={yr(0)} color={C.copper} />
            <T x={xr(hCrit) - 10} y={yr(0) - 3} anchor="end" color={C.copper}>
              line: {Math.round(hCrit)} cm
            </T>
          </>
        )}
        <VLine x={xr(real)} y0={yr(0)} y1={yr(0.12)} color={C.gold} />
        <T x={xr(real) + 3} y={yr(0.12) + 4} color={C.gold}>
          OpenMC {Math.round(real)} cm
        </T>
      </Frame>
    </div>
  );
}

export const DIAGRAMS = {
  fission: FissionEnergyDiagram,
  lifecycle: LifeCycleDiagram,
  leakage: LeakageDiagram,
  startup: StartupDiagram,
  period: PeriodDiagram,
  rods: RodWorthDiagram,
  boron: BoronDiagram,
  doppler: DopplerDiagram,
  xenon: XenonDiagram,
  heat: HeatDiagram,
  decay: DecayHeatDiagram,
  axial: AxialShapeDiagram,
  mc: MonteCarloDiagram,
  spectra: SpectraDiagram,
  radial: RadialPowerDiagram,
  pebble1m: PebbleCriticalDiagram,
} as const;
export type DiagramId = keyof typeof DIAGRAMS | "barriers" | "types";
