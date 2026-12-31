"use client";

/**
 * One screen for a core: hold it, see where its neutrons go, see why its size matters, and follow real ones.
 * The reactor builder's core page. The Academy borrows its charts. Every number is a finished OpenMC run.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { OPENMC } from "../academy/openmcResults";
import { ARC } from "../arcadePalette";
import type { DesignScale } from "../plant";
import { LineChart, Tabs, useWidth } from "../screens";
import { useScale3D } from "../useScale3D";
import { LIFE } from "./life";
import { criticalSetting, fates, hillFits, hillOf, KNOB, SIX, summary, verdict, type FateId, type Hill, type Kind, type Life, type Path } from "./model";

const PLANTS: readonly (readonly [Kind, string])[] = [["pebble", "Pebble bed"], ["pwr", "PWR"], ["bwr", "BWR"], ["msr", "Molten salt"]];

const EDGE: Record<Kind, string> = { pwr: "into the water and steel around the core", bwr: "into the water around the core", msr: "through the thin wall of a small core", pebble: "into the graphite around the bed" };
/** What catches the neutrons that the fuel misses, by plant. */
const OTHER: Record<Kind, string> = { pwr: "Caught by water, boron or metal", bwr: "Caught by water, metal or a blade", msr: "Caught by graphite, salt or metal", pebble: "Caught by the graphite" };

const FATE: Record<FateId, (k: Kind) => [string, string]> = {
  split: () => ["Split an atom", "These run the plant, and each one frees two or three new neutrons."],
  edge: (k) => ["Left through the edge", `They flew out ${EDGE[k]} and did not come back.`],
  fuel: () => ["Caught by fuel, no split", "The fuel took the neutron and kept it. Hot U-238 is the biggest taker while neutrons slow down."],
  other: (k) => [OTHER[k], "Caught by something that cannot split."],
};

const TONE = { good: "text-good", warn: "text-warn", bad: "text-bad" } as const;
function Section({ title, children, testId }: { title: string; children: ReactNode; testId: string }) {
  return (
    <section className="ps-panel mt-4" data-testid={testId}>
      <h3 className="ps-h">{title}</h3>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ 1. hold it */

/** k against the plant's own control, with the level that holds. */
export function HoldChart({ kind, testId = "hold-chart" }: { kind: Kind; testId?: string }) {
  const knob = KNOB[kind];
  return <LineChart pts={knob.pts} xLabel={`${knob.name}, ${knob.unit}`} yLabel="k" mark={{ v: 1, text: "k = 1 holds" }} values={false} digits={3} height={190} label={`k against ${knob.name}`} testId={testId} />;
}

function HoldIt({ kind, at, onAt }: { kind: Kind; at: number; onAt: (i: number) => void }) {
  const knob = KNOB[kind];
  const [x, k, s] = knob.pts[at];
  const v = verdict(k);
  const crit = criticalSetting(knob.pts);
  return (
    <Section title="Make it hold" testId="hold">
      <p className="ps-p text-muted">A core that holds makes one new neutron for every old one. That is k = 1. Each stop on the slider is a finished OpenMC run of the whole core.</p>
      <label className="mt-3 block text-muted">
        {knob.name}: <span className="text-fg">{x} {knob.unit}</span>
        <input type="range" min={0} max={knob.pts.length - 1} step={1} value={at} onChange={(e) => onAt(Number(e.target.value))} className="mt-1 block w-full" data-testid="knob" aria-valuetext={`${x} ${knob.unit}`} />
      </label>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3" data-testid="hold-k">
        <span className="ps-num text-fg" style={{ fontSize: 28 }}>k = {k.toFixed(3)}</span>
        <span className={TONE[v.tone]}>{v.word}</span>
      </p>
      <p className="ps-p">{v.line} {at === 0 ? knob.less : knob.more}</p>
      <div className="mt-3">
        <HoldChart kind={kind} />
      </div>
      {crit ? (
        <p className="ps-note" data-testid="hold-crit">
          {crit.exact ? `It holds at ${crit.at} ${knob.unit}: that run is within its own error of k = 1.` : `It holds at ${crit.rough ? "roughly" : "about"} ${Math.round(crit.at).toLocaleString("en-US")} ${knob.unit}, read off a straight line between the runs at ${crit.between[0]} and ${crit.between[1]}.`}
        </p>
      ) : null}
      <p className="ps-note">Run {knob.deck(x)}, ± {s.toFixed(4)}.</p>
    </Section>
  );
}

/* ------------------------------------------------------------------ 2. follow 1,000 neutrons */

/** One colour for each run, in this order, wherever it appears. Checked for colour blindness and contrast on the panel. */
const RUN = ["#3f6dff", "#c58a2e"] as const;

/** Where 1,000 neutrons end up: one bar for each run under each fate, on one scale that starts at zero. */
export function FateChart({ kind, runs }: { kind: Kind; runs: [string, Life][] }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const [open, setOpen] = useState<FateId | null>(null);
  const all = runs.map(([x, l]) => ({ x, fates: fates(l) }));
  const max = Math.ceil(Math.max(...all.flatMap((r) => r.fates.map((f) => f.n))) / 100) * 100;
  // The names go beside the bars only if the longest of them fits there. If not, each goes over its own bars.
  const longest = Math.ceil(Math.max(...all[0].fates.map((f) => FATE[f.id](kind)[0].length)) * 8.6) + 8;
  const wide = w >= longest + 330;
  const names = wide ? longest : 0;
  const R = 34; // room for the number at the end of the longest bar
  const X = (n: number) => names + (Math.max(0, n) / max) * (w - names - R);
  const bar = 16, gap = 2, title = wide ? 0 : 20, pad = 14;
  const row = title + runs.length * (bar + gap) + pad;
  const H = 4 * row + 22;
  const ticks = Array.from({ length: max / 100 + 1 }, (_, i) => i * 100).filter((t) => max <= 300 || t % 200 === 0 || max === 500);
  const text = { fontFamily: "var(--font-body)", fontSize: 14 } as const;
  return (
    <div ref={box} className="mt-3" data-testid="fates">
      {runs.length > 1 ? (
        <p className="flex flex-wrap gap-x-4 text-[13px] text-fg" data-testid="fates-key">
          {runs.map(([x], i) => (
            <span key={x} className="inline-flex items-center gap-2">
              <span aria-hidden style={{ width: 12, height: 12, background: RUN[i] }} />
              {setText(kind, x)}
            </span>
          ))}
        </p>
      ) : null}
      {w > 0 ? (
        <svg width={w} height={H} className="mt-2 block" role="group" aria-label="Where 1,000 neutrons end up">
          {ticks.map((t) => (
            <g key={t} aria-hidden>
              <line x1={X(t)} x2={X(t)} y1={0} y2={H - 20} stroke={t ? ARC.graphiteDeep : ARC.graphite} />
              <text x={X(t)} y={H - 5} textAnchor={t ? "middle" : "start"} fill={ARC.steelDim} style={text}>{t}</text>
            </g>
          ))}
          {all[0].fates.map((f, i) => {
            const [name] = FATE[f.id](kind);
            const y = i * row;
            const mid = wide ? y + (runs.length * (bar + gap)) / 2 + 4 : y + 14;
            const pick = () => setOpen(open === f.id ? null : f.id);
            return (
              <g key={f.id} role="button" tabIndex={0} aria-expanded={open === f.id} data-testid={`fate-${f.id}`} style={{ cursor: "pointer" }} onClick={pick} onKeyDown={(e) => (e.key === "Enter" || e.key === " " ? (e.preventDefault(), pick()) : null)}
                aria-label={`${name}: ${all.map((r) => `${Math.round(r.fates[i].n)}${runs.length > 1 ? ` in the ${setText(kind, r.x)}` : ""}`).join(", ")}`}>
                <rect x={0} y={y} width={w} height={row} fill={open === f.id ? ARC.grid : "transparent"} />
                <text x={0} y={mid} fill={ARC.steel} style={text}>{name}</text>
                {all.map((r, j) => {
                  const top = y + title + j * (bar + gap) + (wide ? 2 : 2);
                  return (
                    <g key={r.x}>
                      <rect x={X(0)} y={top} width={Math.max(1.5, X(r.fates[i].n) - X(0))} height={bar} fill={RUN[j]} />
                      <text x={X(r.fates[i].n) + 6} y={top + 12.5} fill={ARC.steel} style={text}>{Math.round(r.fates[i].n)}</text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      ) : null}
      <p className="ps-note" aria-live="polite" data-testid="fate-why" style={{ minHeight: "3.2em" }}>
        {open
          ? `${FATE[open](kind)[1]} Good to ± ${Math.max(1, Math.round(Math.max(...all.map((r) => r.fates.find((f) => f.id === open)!.s))))}.`
          : `Out of every 1,000 born.${runs.length > 1 ? " Each color adds up to 1,000." : ""} Tap a bar to see why.`}
      </p>
    </div>
  );
}

/** What changes between a plant's two counted runs, in the factors' own terms. Checked against the numbers in scripts/neutron-life.test.mjs. */
const COMPARE: Partial<Record<Kind, string>> = {
  pebble: "Same fuel, two sizes. Four of the factors barely move, because the fuel sets them. Only the two about staying in change.",
  pwr: "Same core, more boron. f drops the most: boron catches slow neutrons before the fuel can.",
  bwr: "Same core, blades in from below. That pushes the power up into the steam, and steam is thin. Fewer neutrons slow down safely, so p drops the most, and more atoms split early, so ε rises.",
};

/** The chart in words: how the splits become the next thousand, and what the reflector gave back. */
function FateWords({ kind, runs }: { kind: Kind; runs: [string, Life][] }) {
  const [x, l] = runs[0];
  const s = summary(l);
  return (
    <>
      <p className="ps-p" data-testid="fate-made">
        {runs.length > 1 ? `${WITH[kind](x)}, ` : ""}{Math.round(s.split)} splits free {s.perSplit.toFixed(2)} new neutrons each. That makes {Math.round(s.made).toLocaleString("en-US")} for the next round, so k = {(s.made / 1000).toFixed(3)}.
      </p>
      {s.back > 1 ? (
        <p className="ps-p text-muted">
          {Math.round(s.outFast)} fly out while fast. Around the core some slow down and drift home, so the edge keeps {Math.round(s.edge)}. That is what a reflector is for.
        </p>
      ) : null}
      {l.bornInCore < 0.995 ? (
        <p className="ps-p text-muted">
          The fuel here is a liquid, so some of it is always outside the graphite. {Math.round(100 * (1 - l.bornInCore))} of every 100 new neutrons are born out there. This chart follows the ones born inside.
        </p>
      ) : null}
    </>
  );
}

/** One column per counted run, so what the fuel decides and what the size decides stand apart. */
function SixTable({ kind, runs }: { kind: Kind; runs: [string, Life][] }) {
  const life = runs[0][1];
  const f3 = (l: Life, key: string) => l.factors[key][0].toFixed(3);
  return (
    <details className="mt-3" data-testid="six">
      <summary className="cursor-pointer text-fg">The same thing as six factors</summary>
      {runs.length > 1 ? <p className="ps-p">{COMPARE[kind]}</p> : null}
      <table className="ps-table mt-2">
        {runs.length > 1 ? (
          <thead>
            <tr>
              <th aria-label="Symbol" />
              <th aria-label="Meaning" />
              {runs.map(([x]) => (
                <th key={x} className="ps-num text-right">{x} {KNOB[kind].unit}</th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {SIX.map((f) => (
            <tr key={f.key}>
              <td className="ps-num text-fg">{f.sym}</td>
              <td className="text-[13px] text-muted">{f.name}</td>
              {runs.map(([x, l]) => (
                <td key={x} className={"ps-num text-right " + (f.key.startsWith("P") ? "text-good" : "text-fg")}>{f3(l, f.key)}</td>
              ))}
            </tr>
          ))}
          <tr>
            <td className="ps-num text-fg">k</td>
            <td className="text-[13px] text-muted">All six multiplied{life.factors.extra[0] > 1.0005 ? ", with the few knocked loose" : ""}</td>
            {runs.map(([x, l]) => (
              <td key={x} className="ps-num text-right text-fg">{f3(l, "product")}</td>
            ))}
          </tr>
          <tr>
            <td className="ps-num text-fg">k</td>
            <td className="text-[13px] text-muted">Counted by OpenMC on its own</td>
            {runs.map(([x, l]) => (
              <td key={x} className="ps-num text-right text-fg">{l.k[0].toFixed(3)}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="ps-note">Each k is good to ± {Math.max(...runs.map(([, l]) => l.k[1])).toFixed(3)}. Fast means above 0.625 eV.{life.library.endsWith("VIII.0") ? "" : ` These counts used ${life.library} data. The slider's runs used ENDF/B-VIII.0, so the last decimals differ.`}</p>
    </details>
  );
}

/** The same setting at the start of a sentence. */
const WITH: Record<Kind, (x: string) => string> = { pwr: (x) => `At ${x} ppm`, bwr: (x) => (x === "0" ? "With the blades out" : `With the blades ${x}% in`), msr: (x) => (x === "0" ? "With the rods out" : `With the rods ${x}% in`), pebble: (x) => `In the ${x} cm bed` };
const setText = (kind: Kind, x: string) => (kind === "pebble" ? `${x} cm bed` : `${x} ${KNOB[kind].unit}`);

function Follow({ kind, runs }: { kind: Kind; runs: [string, Life][] }) {
  if (!runs.length) return null;
  return (
    <Section title="Where 1000 neutrons go" testId="follow">
      <FateChart kind={kind} runs={runs} />
      <FateWords kind={kind} runs={runs} />
      <SixTable kind={kind} runs={runs} />
    </Section>
  );
}

/* ------------------------------------------------------------------ 3. the hill */

const HILL_TEXT: Record<Kind, string> = {
  msr: "Neutrons crowd the middle and thin out at the ends, because the ends leak. This core is under half the height of the PWR, so its hill has to be steeper, and steeper leaks more.",
  pwr: "Neutrons crowd the middle and thin out at the ends, because the ends leak. This core is big, so its hill is wide and gentle, and little leaks.",
  bwr: "Steam fills the top of this core. Steam slows fewer neutrons, so the power slides to the bottom.",
  pebble: "A small core, but wrapped in graphite. The graphite sends slow neutrons back, so the power is still high right at the edges. That is why a short bed can still hold.",
};

/** Every core is drawn to the same scale, so a small core looks small and its hill looks steep. */
const SPAN: readonly [number, number] = [-40, 406];

/** What the textbook predicts for a core this tall with nothing around it: zero at both ends of the fuel. */
const bare = (h: Hill): Hill => ({ ...h, B: Math.PI / h.H, peakAt: h.H / 2, amp: 1 });

export function HillChart({ kind }: { kind: Kind }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const h = useMemo(() => hillOf(kind), [kind]);
  const big = useMemo(() => hillOf("pwr"), []);
  const fits = hillFits(h);
  const height = 200, L = 4, R = 4, T = 14, B = 26;
  const top = Math.max(1, ...h.p) * 1.06;
  const X = (z: number) => L + ((z - SPAN[0]) / (SPAN[1] - SPAN[0])) * (w - L - R);
  const Y = (p: number) => T + (1 - p / top) * (height - T - B);
  const curve = (q: typeof h) => {
    const pts: string[] = [];
    for (let z = SPAN[0]; z <= SPAN[1]; z += 2) {
      const p = q.amp * Math.cos(q.B * (z - q.peakAt));
      if (p >= 0 && p <= top && Math.abs(z - q.peakAt) < Math.PI / 2 / q.B) pts.push(`${X(z).toFixed(1)},${Y(p).toFixed(1)}`);
    }
    return pts.join(" ");
  };
  const text = { fontFamily: "var(--font-body)", fontSize: 14 } as const;
  const small = h.H < 300;
  return (
    <div ref={box} className="mt-2">
      {w > 0 ? (
        <svg width={w} height={height} role="img" aria-label="Power by height" data-testid="hill" className="block">
          <rect x={X(0)} y={T} width={X(h.H) - X(0)} height={height - T - B} fill={ARC.grid} />
          {small ? <polyline fill="none" stroke={ARC.graphite} strokeWidth={2} points={curve(big)} /> : null}
          {small ? <text x={X(330)} y={Y(0.62)} fill={ARC.steelDim} style={text}>PWR</text> : null}
          <line x1={L} x2={w - R} y1={Y(0)} y2={Y(0)} stroke={ARC.graphite} />
          <polyline fill="none" stroke={fits ? "#a98bff" : ARC.outline} strokeWidth={2} strokeDasharray={fits ? undefined : "5 5"} points={curve(fits ? h : bare(h))} />
          {h.z.map((z, i) => (
            <rect key={z} x={X(z) - 2.5} y={Y(h.p[i]) - 2.5} width={5} height={5} fill={ARC.steel} />
          ))}
          <text x={X(0)} y={height - B + 18} fill={ARC.steelDim} style={text}>bottom</text>
          <text x={X(h.H)} y={height - B + 18} textAnchor={small ? "start" : "end"} fill={ARC.steelDim} style={text}>top, {Math.round(h.H)} cm</text>
        </svg>
      ) : null}
      <p className="ps-note">Squares are OpenMC.{fits ? " The purple line is the textbook curve." : ""}</p>
    </div>
  );
}

function HillPart({ kind }: { kind: Kind }) {
  const h = useMemo(() => hillOf(kind), [kind]);
  const reach = Math.PI / h.B;
  return (
    <Section title="Why size matters" testId="size">
      <p className="ps-p">A piece of fuel with mirrors around it loses nothing. A real core has an edge, so its k is lower.</p>
      <Pieces kind={kind} />
      <p className="ps-p">{HILL_TEXT[kind]}</p>
      <HillChart kind={kind} />
      {hillFits(h) ? (
        <p className="ps-note" data-testid="hill-note">
          How sharply the hill bends is called buckling. The curve fits this core to {(h.rms * 100).toFixed(1)}%. It reaches zero {Math.round((reach - h.H) / 2)} cm past each end of the fuel, because what surrounds the core sends some neutrons back.
        </p>
      ) : (
        <p className="ps-note" data-testid="hill-note">The dashed line is what the textbook predicts for a core this tall with nothing around it. This core does not follow it, so it gets no buckling number.</p>
      )}
    </Section>
  );
}

/* ------------------------------------------------------------------ 4. real ones */

const PACE: Record<string, string> = { f: ARC.steel, m: ARC.outline, s: "#a98bff" };

const AROUND: Record<Kind, string> = {
  pebble: "The blue block is the pebble bed. Graphite is all around it, and the black gap above is helium.",
  msr: "The blue block is the graphite and salt.",
  pwr: "The small picture is the whole core. The big one is zoomed in, and each strip is one assembly, 21.5 cm wide.",
  bwr: "The small picture is the whole core. The big one is zoomed in, and each strip is one bundle, 15.2 cm wide.",
};

/** What the drawing shows, in cm: the core and what is round it, or a window close in where neutrons hardly travel. */
type View = { x0: number; x1: number; z0: number; z1: number };
function viewOf(kind: Kind, life: Life, p: Path): { whole: View; near: View | null } {
  const { half, H } = life.dims;
  const wall = kind === "pebble" ? 190 : half * 1.3;
  const whole = kind === "pebble" ? { x0: -wall, x1: wall, z0: -100, z1: 300 } : { x0: -wall, x1: wall, z0: -0.1 * H, z1: 1.1 * H };
  if (!life.dims.pitch) return { whole, near: null };
  const xs = p.xz.map((q) => q[0]), zs = p.xz.map((q) => q[1]);
  const mid = (a: number[]) => (Math.min(...a) + Math.max(...a)) / 2;
  const r = Math.max(35, 0.6 * (Math.max(...xs) - Math.min(...xs)), 0.6 * (Math.max(...zs) - Math.min(...zs)));
  return { whole, near: { x0: mid(xs) - r, x1: mid(xs) + r, z0: mid(zs) - r, z1: mid(zs) + r } };
}

/** How long it lived, in words that fit the number. */
function lived(p: Path): string {
  const time = p.us < 1 ? "under a millionth of a second" : p.us < 1000 ? `${Math.round(p.us)} millionths of a second` : `${(p.us / 1000).toFixed(1)} thousandths of a second`;
  if (p.hits === 0) return `never bumped into anything, gone in ${time}`;
  return `bumped ${p.hits === 1 ? "once" : `${p.hits.toLocaleString("en-US")} times`} in ${time}`;
}

function PathPart({ life, kind, x, picker }: { life: Life; kind: Kind; x: string; picker?: ReactNode }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(0);
  const p = life.paths[n % life.paths.length];
  const { whole, near } = viewOf(kind, life, p);
  const v = near ?? whole;
  const size = Math.min(w, 420);
  const px = size / (v.x1 - v.x0);
  const tall = (v.z1 - v.z0) * px;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(size * dpr);
    c.height = Math.round(tall * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { half: R, H, pitch } = life.dims;
    const X = (a: number) => (a - v.x0) * px;
    const Y = (z: number) => (v.z1 - z) * px;
    g.fillStyle = ARC.graphiteDeep;
    g.fillRect(0, 0, size, tall);
    if (kind === "pebble") {
      g.fillStyle = ARC.ground;
      g.fillRect(X(-R), Y(200), 2 * R * px, 200 * px);
    }
    g.fillStyle = "#2f3a55";
    g.fillRect(X(-R), Y(H), 2 * R * px, H * px);
    if (near && pitch) {
      // The gaps between assemblies: the scale of the picture.
      g.strokeStyle = "#51608a";
      g.lineWidth = 1;
      for (let a = -R; a <= R + 0.1; a += pitch) {
        if (a < v.x0 || a > v.x1) continue;
        g.beginPath();
        g.moveTo(X(a), Math.max(0, Y(H)));
        g.lineTo(X(a), Math.min(tall, Y(0)));
        g.stroke();
      }
    }
    g.lineWidth = near ? 2 : 1.5;
    for (let i = 1; i < p.xz.length; i += 1) {
      g.strokeStyle = PACE[p.speed[i - 1]];
      g.beginPath();
      g.moveTo(X(p.xz[i - 1][0]), Y(p.xz[i - 1][1]));
      g.lineTo(X(p.xz[i][0]), Y(p.xz[i][1]));
      g.stroke();
    }
    const dot = (q: readonly number[], fill: string, r: number) => {
      g.fillStyle = ARC.ground;
      g.fillRect(X(q[0]) - r - 1.5, Y(q[1]) - r - 1.5, 2 * r + 3, 2 * r + 3);
      g.fillStyle = fill;
      g.fillRect(X(q[0]) - r, Y(q[1]) - r, 2 * r, 2 * r);
    };
    dot(p.xz[0], ARC.steel, 4);
    dot(p.xz[p.xz.length - 1], "#7dffa0", 4);
    if (near) {
      // The whole core, small, with the zoomed part marked.
      const k = 84 / (whole.z1 - whole.z0);
      const iw = (whole.x1 - whole.x0) * k;
      const ox = size - iw - 8;
      g.fillStyle = ARC.ground;
      g.fillRect(ox - 2, 6, iw + 4, 88);
      g.fillStyle = ARC.graphiteDeep;
      g.fillRect(ox, 8, iw, 84);
      g.fillStyle = "#2f3a55";
      g.fillRect(ox + (-R - whole.x0) * k, 8 + (whole.z1 - H) * k, 2 * R * k, H * k);
      g.strokeStyle = ARC.steel;
      g.lineWidth = 1.5;
      g.strokeRect(ox + (near.x0 - whole.x0) * k, 8 + (whole.z1 - near.z1) * k, (near.x1 - near.x0) * k, (near.z1 - near.z0) * k);
    }
  });
  const end = p.end === "left" ? `It left through the outside of the ${kind === "pebble" ? "graphite" : "vessel"}` : `It was caught by ${p.end}`;
  return (
    <Section title="Real ones" testId="paths">
      <p className="ps-p text-muted">One neutron from {kind === "pebble" ? `the ${x} cm bed` : "this core"}, seen from the side. These are the first twenty recorded, not picked. {AROUND[kind]}</p>
      {picker}
      <div ref={box} className="mt-2">
        <canvas ref={canvas} data-testid="path-canvas" style={{ width: size, height: tall }} role="img" aria-label="The path of one neutron" className="mx-auto block" />
      </div>
      <p className="ps-p" aria-live="polite" data-testid="path-line">
        Neutron {(n % life.paths.length) + 1} of {life.paths.length}: born at the white square, {lived(p)}. {end}, at the green square.
      </p>
      <button type="button" className="btn-primary mt-3" data-testid="path-next" onClick={() => setN(n + 1)}>
        Next neutron
      </button>
      <p className="ps-note">White is fast, gray is slowing down, purple is slow.{p.thinned ? " This one is so long that some of its bumps are left out of the drawing." : ""}</p>
    </Section>
  );
}

/* ------------------------------------------------------------------ piece by piece */

const PIECES: Record<Kind, readonly (readonly [DesignScale, string])[]> = {
  pwr: [["rod", "One rod"], ["assembly", "One assembly"], ["core", "Whole core"]],
  bwr: [["rod", "One rod"], ["assembly", "One bundle"], ["core", "Whole core"]],
  msr: [["rod", "One channel"], ["core", "Whole core"]],
  pebble: [["rod", "One pebble"], ["core", "Whole core"]],
};
/** k of each piece with mirrors around it, and of the core with a real edge. A piece nobody has run says so. */
const PIECE_K: Record<Kind, Partial<Record<DesignScale, number>>> = {
  pwr: { rod: OPENMC.pwr.pinKinf.v, assembly: OPENMC.pwr.assemblyKinf31.v, core: OPENMC.pwr.coreKeff.v },
  bwr: { assembly: OPENMC.bwr.assemblyKinfHot40.v, core: OPENMC.bwr.coreKeff.v },
  msr: { rod: OPENMC.msr.cellKinf.v, core: OPENMC.msr.coreKeff.v },
  pebble: { rod: OPENMC.pebble.cellKinf.v, core: OPENMC.pebble.coreKeff175.v },
};
const PIECE_NOTE: Record<Kind, string> = {
  pwr: "Fuel at 3.1%, 975 ppm of boron, rods out. The rod and the assembly have mirrors around them.",
  bwr: "Blades out. The bundle has mirrors around it and is 40% steam. One rod alone has not been run.",
  msr: "The channel has mirrors around it. The core has its rods out.",
  pebble: "The pebble has mirrors around it. The core is a 175 cm bed with its rods out.",
};

/** The same fuel at growing sizes. k falls as soon as there is an edge to leave by. */
export function Pieces({ kind }: { kind: Kind }) {
  const [on, setOn] = useState<DesignScale>("core");
  const { ready, picture } = useScale3D(kind, on);
  return (
    <div data-testid="pieces">
      <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${PIECES[kind].length}, minmax(0, 1fr))` }}>
        {PIECES[kind].map(([id, name]) => (
          <button key={id} type="button" aria-pressed={on === id} onClick={() => setOn(id)} className={"min-w-0 border p-2 text-left " + (on === id ? "border-accent" : "border-border")} data-testid={`piece-${id}`}>
            <canvas ref={picture(id)} data-testid={`scale3d-${id}`} aria-hidden="true" className={ready ? "block h-[130px] w-full" : "hidden"} />
            <span className="mt-1 block text-[13px] leading-snug text-muted">{name}</span>
            <span className="ps-num block text-fg" data-testid={`k-${id}`}>{PIECE_K[kind][id] ? `k ${PIECE_K[kind][id]!.toFixed(3)}` : "not run"}</span>
          </button>
        ))}
      </div>
      <p className="ps-note">{PIECE_NOTE[kind]}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the screen */

/** The four parts for one plant. `at` is which finished run its control sits on. */
export function CoreScreen({ kind, at, onAt }: { kind: Kind; at: number; onAt: (i: number) => void }) {
  const [pick, setPick] = useState(0);
  const runs = Object.entries(LIFE[kind] ?? {});
  const run = runs[Math.min(pick, runs.length - 1)];
  // Moving the slider to a setting that has been counted shows that count. The tabs still choose freely.
  const move = (i: number) => {
    onAt(i);
    const same = runs.findIndex(([x]) => Number(x) === KNOB[kind].pts[i][0]);
    if (same >= 0) setPick(same);
  };
  return (
    <div className="ps-grid ps-two nl-cols" data-testid="core-screen">
      <div className="nl-col min-w-0">
        <HoldIt kind={kind} at={at} onAt={move} />
        {runs.length ? <HillPart kind={kind} /> : null}
      </div>
      <div className="nl-col min-w-0">
        <Follow kind={kind} runs={runs} />
        {runs.length ? null : <HillPart kind={kind} />}
        {run?.[1].paths.length ? (
          <PathPart
            key={kind + run[0]}
            kind={kind}
            life={run[1]}
            x={run[0]}
            picker={runs.length > 1 ? <div className="mt-2"><Tabs value={run[0]} options={runs.map(([v]) => [v, setText(kind, v)] as const)} onPick={(v) => setPick(runs.findIndex(([h]) => h === v))} label="Which run" testId="life" /></div> : null}
          />
        ) : null}
      </div>
    </div>
  );
}

/** All four plants behind tabs: the sample page, and the Academy's open desk. */
export function NeutronLife({ start = "pebble" }: { start?: Kind }) {
  const [kind, setKind] = useState<Kind>(start);
  const [at, setAt] = useState<Record<Kind, number>>({ pwr: 2, bwr: 0, msr: 0, pebble: 2 });
  return (
    <div className="plant-screen ps-cq w-full" data-testid="neutron-life">
      <div className="mx-auto w-full max-w-[72rem] p-4">
        <Tabs value={kind} options={PLANTS} onPick={setKind} label="Plant" testId="plant" />
        <CoreScreen key={kind} kind={kind} at={at[kind]} onAt={(i) => setAt({ ...at, [kind]: i })} />
      </div>
    </div>
  );
}
