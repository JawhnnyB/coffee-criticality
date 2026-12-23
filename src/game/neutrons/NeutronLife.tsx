"use client";

/**
 * One screen for a core: hold it, see where its neutrons go, see why its size matters, and follow real ones.
 * A sample for the owner (22 December 2026). It is not wired into the reactor builder yet: docs/decisions-pending.md.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ARC } from "../arcadePalette";
import { LineChart, Tabs, useWidth } from "../screens";
import { LIFE } from "./life";
import { criticalSetting, hillFits, hillOf, KNOB, lanes, SIX, summary, verdict, type Hill, type Kind, type Lane, type LaneId, type Life } from "./model";

const PLANTS: readonly (readonly [Kind, string])[] = [["pebble", "Pebble bed"], ["pwr", "PWR"], ["bwr", "BWR"], ["msr", "Molten salt"]];

/** What catches the slow neutrons that miss the fuel, by plant. */
const WASTE: Record<Kind, string> = { pwr: "Caught by water, boron or metal", bwr: "Caught by water, metal or a blade", msr: "Caught by graphite, salt or metal", pebble: "Caught by the graphite" };
const EDGE: Record<Kind, string> = { pwr: "into the water and steel around the core", bwr: "into the water around the core", msr: "through the thin wall of a small core", pebble: "into the graphite around the bed" };

const BACK: Record<Kind, string> = {
  pwr: "They left fast, slowed down in the water outside, and drifted back.",
  bwr: "They left fast, slowed down in the water outside, and drifted back.",
  msr: "They left fast, slowed down outside, and drifted back.",
  pebble: "They left fast, slowed down in the graphite around the bed, and drifted back. That is what a reflector is for.",
};

const LANE: Record<LaneId, (k: Kind) => [string, string]> = {
  edgeFast: (k) => ["Out the edge, still fast", `They fly out ${EDGE[k]} before anything slows them. Some slow down out there and drift back in, further down this list.`],
  u238: () => ["Caught by U-238 on the way down", "While it slows, a neutron passes speeds where U-238 grabs it. Hotter fuel grabs more."],
  splitFast: () => ["Split an atom early", "A few neutrons split fuel before they have slowed all the way."],
  otherFast: () => ["Caught by something else, still fast", "Mostly U-235 that kept the neutron and did not split."],
  edgeSlow: (k) => ["Out the edge, slow", `Slow neutrons drift. Near the edge, some drift out ${EDGE[k]}.`],
  backSlow: (k) => ["Came back in, slow", BACK[k]],
  wasteSlow: (k) => [WASTE[k], "Slow at last, and caught by the wrong thing."],
  dudSlow: () => ["Caught by fuel, no split", "The fuel caught it and kept it."],
  splitSlow: () => ["Split an atom", "This is the one that runs the plant."],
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
        <LineChart pts={knob.pts} xLabel={`${knob.name}, ${knob.unit}`} yLabel="k" mark={{ v: 1, text: "k = 1 holds" }} values={false} digits={3} height={190} label={`k against ${knob.name}`} testId="hold-chart" />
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

const INK: Record<Lane["kind"], string> = { edge: ARC.outline, lost: ARC.graphite, split: "#7dffa0", back: "#a98bff" };
const BEAM = { fast: ARC.steelDim, slow: "#a98bff" } as const;

function Trunk({ kind, life }: { kind: Kind; life: Life }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const [open, setOpen] = useState<LaneId | null>(null);
  const all = lanes(life);
  const sum = summary(life);
  const beam = Math.min(w * 0.36, 240); // the width of 1,000 neutrons
  const per = beam / sum.total;
  const left = beam + 26;
  let still = sum.total;
  return (
    <div ref={box} data-testid="trunk">
      {w > 0 ? (
        <>
          <p className="mt-3 text-fg">1,000 born, all fast</p>
          <div className="relative" style={{ height: 14 }}>
            <span className="absolute left-0 top-0 h-full" style={{ width: beam, background: BEAM.fast }} />
          </div>
          {all.map((l) => {
            const before = still;
            still -= l.n;
            const size = Math.abs(l.n);
            const thick = Math.max(2, size * per);
            const inner = Math.max(0, Math.min(still, before) * per); // where the branch meets the beam
            const [name, why] = LANE[l.id](kind);
            const color = BEAM[l.speed];
            return (
              <button key={l.id} type="button" className="relative flex w-full flex-col justify-start text-left" style={{ minHeight: Math.max(46, thick + 14) }} aria-expanded={open === l.id} data-testid={`lane-${l.id}`} onClick={() => setOpen(open === l.id ? null : l.id)}>
                {still * per > 0.5 ? <span aria-hidden className="absolute bottom-0 left-0 top-0" style={{ width: still * per, background: color }} /> : null}
                <span aria-hidden className="absolute top-0" style={{ left: inner, width: left - inner - 8, height: thick, background: INK[l.kind] }} />
                <span className="block" style={{ paddingLeft: left }}>
                  <span className="flex items-baseline gap-2">
                    <span className={"ps-num " + (l.kind === "split" ? "text-good" : "text-fg")} style={{ fontSize: 18, lineHeight: 1.1 }}>{l.kind === "back" ? "+" : ""}{size < 10 ? size.toFixed(1) : Math.round(size)}</span>
                    <span className="min-w-0 text-[13px] leading-snug text-muted">{name}</span>
                  </span>
                  {open === l.id ? <span className="block pb-2 text-[13px] leading-snug text-fg">{why} <span className="text-subtle">± {l.s < 1 ? l.s.toFixed(1) : Math.round(l.s)}</span></span> : null}
                </span>
                <span className="sr-only">{Math.round(before)} left before this</span>
              </button>
            );
          })}
          <div className="mt-2 border-t border-border pt-3">
            <p className="text-good" data-testid="trunk-made">
              {Math.round(sum.split)} atoms split × {sum.perSplit.toFixed(2)} new neutrons each = {Math.round(sum.made).toLocaleString("en-US")}
            </p>
            <p className="ps-note">
              In all, the edge took {Math.round(sum.edge)} of every 1,000. Tap a line to see why it goes there.
              {sum.total - 1000 > 1 ? ` The lines add to ${Math.round(sum.total).toLocaleString("en-US")}, because a few fast hits knock a neutron loose.` : ""}
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** One column per counted run, so what the fuel decides and what the size decides stand apart. */
function SixTable({ kind, runs }: { kind: Kind; runs: [string, Life][] }) {
  const life = runs[0][1];
  const f3 = (l: Life, key: string) => l.factors[key][0].toFixed(3);
  return (
    <details className="mt-3" data-testid="six">
      <summary className="cursor-pointer text-fg">The same thing as six factors</summary>
      {runs.length > 1 ? <p className="ps-p">Same fuel, two sizes. Four of the factors barely move, because the fuel sets them. Only the two about staying in change.</p> : null}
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

/** What the finished runs already say about plants whose neutron count has not been run yet. */
const WAITING: Partial<Record<Kind, string>> = {
  pwr: "Your finished runs already give the total: 36 of every 1,000 neutrons leave through the edge (3.55% ± 0.04%). Where the other 964 go needs one more run.",
  bwr: "Your finished runs say this core loses very little through the edge, about 1% (13 of every 1,000). Where the rest go needs one more run.",
  msr: "This core is small, so it loses a lot. Its k falls from 1.465 with no edge to 1.000 with one. Where each neutron goes needs one more run.",
};

const setText = (kind: Kind, x: string) => (kind === "pebble" ? `${x} cm bed` : `${x} ${KNOB[kind].unit}`);

function Follow({ kind, runs, pick, onPick }: { kind: Kind; runs: [string, Life][]; pick: number; onPick: (i: number) => void }) {
  if (!runs.length)
    return (
      <Section title="Follow a thousand neutrons" testId="follow">
        <p className="ps-p">{WAITING[kind]}</p>
        <p className="ps-note">This core runs hot, and the hot nuclear data is on your PC. Nothing is drawn here until that run is in.</p>
      </Section>
    );
  const [x, life] = runs[pick];
  return (
    <Section title="Follow a thousand neutrons" testId="follow">
      <p className="ps-p text-muted">The beam is as wide as the neutrons still flying. Grey is fast. Purple is slow. Green split an atom.</p>
      {runs.length > 1 ? (
        <div className="mt-2">
          <Tabs value={x} options={runs.map(([v]) => [v, setText(kind, v)] as const)} onPick={(v) => onPick(runs.findIndex(([h]) => h === v))} label="Which run" testId="life" />
        </div>
      ) : (
        <p className="ps-note">Counted with {setText(kind, x)}{kind === "pebble" ? "" : ` (${KNOB[kind].name.toLowerCase()})`}.</p>
      )}
      <Trunk kind={kind} life={life} />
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

function HillChart({ kind }: { kind: Kind }) {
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
  const text = { fontFamily: "var(--font-body)", fontSize: 13 } as const;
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
  pwr: "The blue block is the fuel.",
  bwr: "The blue block is the fuel.",
};

function PathPart({ life, kind, x }: { life: Life; kind: Kind; x: string }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(0);
  const p = life.paths[n % life.paths.length];
  const R = life.dims.R ?? 170;
  const wall = kind === "pebble" ? 190 : R * 1.3;
  const [zLo, zHi] = kind === "pebble" ? [-100, 300] : [-0.1 * life.dims.H, 1.1 * life.dims.H];
  const size = Math.min(w, 420);
  const px = size / (2 * wall);
  const tall = (zHi - zLo) * px;
  useEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(size * dpr);
    c.height = Math.round(tall * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const X = (x: number) => (x + wall) * px;
    const Y = (z: number) => (zHi - z) * px;
    g.fillStyle = ARC.graphiteDeep;
    g.fillRect(0, 0, size, tall);
    if (kind === "pebble") {
      g.fillStyle = ARC.ground;
      g.fillRect(X(-R), Y(200), 2 * R * px, 200 * px);
    }
    g.fillStyle = "#2f3a55";
    g.fillRect(X(-R), Y(life.dims.H), 2 * R * px, life.dims.H * px);
    g.lineWidth = 1.5;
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
  });
  const end = p.end === "left" ? "It left through the outside of the graphite" : `It was caught by ${p.end}`;
  return (
    <Section title="Real ones" testId="paths">
      <p className="ps-p text-muted">One neutron from the {kind === "pebble" ? `${x} cm bed` : "run"}, seen from the side. These are the first twenty recorded, not picked. {AROUND[kind]}</p>
      <div ref={box} className="mt-2">
        <canvas ref={canvas} data-testid="path-canvas" style={{ width: size, height: tall }} role="img" aria-label="The path of one neutron" className="mx-auto block" />
      </div>
      <p className="ps-p" aria-live="polite" data-testid="path-line">
        Neutron {(n % life.paths.length) + 1} of {life.paths.length}: born at the white square, bumped {p.hits.toLocaleString("en-US")} times in {p.us < 1000 ? `${Math.round(p.us)} millionths` : `${(p.us / 1000).toFixed(1)} thousandths`} of a second. {end}, at the green square.
      </p>
      <button type="button" className="btn-primary mt-3" data-testid="path-next" onClick={() => setN(n + 1)}>
        Next neutron
      </button>
      <p className="ps-note">White is fast, grey is slowing down, purple is slow.{p.thinned ? " This one is so long that some of its bumps are left out of the drawing." : ""}</p>
    </Section>
  );
}

/* ------------------------------------------------------------------ the screen */

export function NeutronLife({ start = "pebble" }: { start?: Kind }) {
  const [kind, setKind] = useState<Kind>(start);
  const [at, setAt] = useState<Record<Kind, number>>({ pwr: 2, bwr: 0, msr: 0, pebble: 2 });
  const [pick, setPick] = useState(0);
  const runs = Object.entries(LIFE[kind] ?? {});
  const run = runs[Math.min(pick, runs.length - 1)];
  // Moving the slider to a setting that has been counted shows that count. The tabs still choose freely.
  const move = (i: number) => {
    setAt({ ...at, [kind]: i });
    const same = runs.findIndex(([x]) => Number(x) === KNOB[kind].pts[i][0]);
    if (same >= 0) setPick(same);
  };
  return (
    <div className="plant-screen ps-cq w-full" data-testid="neutron-life">
      <div className="mx-auto w-full max-w-[72rem] p-4">
        <Tabs value={kind} options={PLANTS} onPick={(k) => { setKind(k); setPick(0); }} label="Plant" testId="plant" />
        <div className="ps-grid ps-two nl-cols">
          <div className="nl-col min-w-0">
            <HoldIt kind={kind} at={at[kind]} onAt={move} />
            <HillPart kind={kind} />
          </div>
          <div className="nl-col min-w-0">
            <Follow kind={kind} runs={runs} pick={Math.min(pick, runs.length - 1)} onPick={setPick} />
            {run?.[1].paths.length ? <PathPart key={kind + run[0]} kind={kind} life={run[1]} x={run[0]} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
