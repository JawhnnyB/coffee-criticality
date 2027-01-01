/**
 * The four cores OpenMC burned, from start-up until the boron ran out: the first core, then three ways to load the second.
 * Every number is a finished run (burnData.ts). Part of the Results app.
 */
import { useState } from "react";
import { ARC } from "../arcadePalette";
import { HeatScale, LineChart, Tabs, useWidth, type Pt } from "../screens";
import { BEAVRS } from "../outage/beavrs";
import { BURN } from "./burnData";
import { WholeCore } from "./CoreMap";

type Id = keyof typeof BURN.runs;
const NAME: Record<Id, string> = { core1: "First core", core2_low: "Worn fuel outside", core2_outer: "New fuel outside", core2_middle: "New fuel in the middle" };
const IDS = Object.keys(NAME) as Id[];
const SAYS: Record<Id, string> = {
  core1: "Three strengths of fresh fuel. The strongest stand round the edge.",
  core2_low: "72 new assemblies, spread through the inside, with tired fuel at the edge. It keeps its neutrons in, so it runs longest.",
  core2_outer: "The same 72, all round the outside. Their neutrons leak away, and it runs out two months sooner.",
  core2_middle: "The same 72, bunched in the middle. One spot makes over three times the average. No plant would run it.",
};

/** Boron against days for all four, with the chosen one lit. */
function Boron({ id, day }: { id: Id; day: number }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const H = 230, L = 48, R = 14, T = 24, B = 40;
  const X = (d: number) => L + (d / 380) * (w - L - R);
  const Y = (b: number) => T + (1 - b / 2600) * (H - T - B);
  const text = { fontFamily: "var(--font-body)", fontSize: 14 } as const;
  const pts = (k: Id) => BURN.runs[k].steps.slice(1).map((s) => ({ d: s.days, b: s.boron })).filter((q) => q.b > 0).concat([{ d: BURN.runs[k].days, b: 0 }]);
  const line = (k: Id) => pts(k).map((q) => `${X(q.d).toFixed(1)},${Y(q.b).toFixed(1)}`).join(" ");
  const at = BURN.runs[id].steps.find((s) => s.days === day);
  return (
    <div ref={box} className="mt-2 w-full min-w-0">
      {w > 0 ? (
        <svg width={w} height={H} role="img" className="block" data-testid="burn-boron" aria-label={`Boron needed to hold each core, against days. ${IDS.map((k) => `${NAME[k]} ran ${Math.round(BURN.runs[k].days)} days`).join(", ")}.`}>
          <text x={0} y={13} fill={ARC.steelDim} style={text}>Boron, ppm</text>
          {[0, 500, 1000, 1500, 2000, 2500].map((b) => (
            <g key={b}>
              <line x1={L} x2={w - R} y1={Y(b)} y2={Y(b)} stroke={ARC.graphiteDeep} />
              <text x={L - 6} y={Y(b) + 4} textAnchor="end" fill={ARC.steelDim} style={text}>{b}</text>
            </g>
          ))}
          {[0, 100, 200, 300].map((d) => (
            <text key={d} x={X(d)} y={H - 22} textAnchor="middle" fill={ARC.steelDim} style={text}>{d}</text>
          ))}
          <text x={w - R} y={H - 5} textAnchor="end" fill={ARC.steelDim} style={text}>days at full power</text>
          {IDS.filter((k) => k !== id).map((k) => (
            <polyline key={k} fill="none" stroke={ARC.graphite} strokeWidth={2} points={line(k)} />
          ))}
          <polyline fill="none" stroke="#6a8bff" strokeWidth={3} points={line(id)} />
          {id === "core1" ? BEAVRS.letdown.cycle1.map(([d, b]) => <path key={d} d={`M${X(d)} ${Y(b) - 4}l4 7h-8z`} fill={ARC.light} />) : null}
          {at && at.boron > 0 && day > 0 ? <circle cx={X(day)} cy={Y(at.boron)} r={6} fill="#6a8bff" stroke={ARC.ground} strokeWidth={2} /> : null}
        </svg>
      ) : null}
    </div>
  );
}

export function BurnResults() {
  const [id, setId] = useState<Id>("core1");
  const [i, setI] = useState(1);
  const run = BURN.runs[id];
  const steps = run.steps.slice(1).filter((s) => s.boron > 0);
  const s = steps[Math.min(i - 1, steps.length - 1)];
  const power = Object.fromEntries(BURN.groups.map((g, n) => [g, s.power[n]]));
  const pu = s.who.Pu239 + s.who.Pu240 + s.who.Pu241;
  const share: [string, number][] = [["Uranium-235", s.who.U235], ["Plutonium, bred in the fuel", pu], ["Uranium-238, split by fast neutrons", s.who.U238]];
  const tired: Pt[] = BURN.tables["3.5"].B.map((b, n) => [b, BURN.tables["3.5"].k[n][0], BURN.tables["3.5"].k[n][1]] as Pt).slice(1);
  return (
    <section className="ps-panel mt-4" data-testid="burn-results">
      <h3 className="ps-h">Burn it, shuffle it, burn it again</h3>
      <p className="ps-note">Four whole cores, burned step by step in OpenMC until the boron ran out. The second core starts from the first one&apos;s own fuel, a month later.</p>
      <div className="mt-3">
        <Tabs value={id} onPick={(k) => (setId(k), setI(1))} label="Core" testId="burn" options={IDS.map((k) => [k, NAME[k]] as const)} />
      </div>
      <p className="ps-p" data-testid="burn-says">
        {SAYS[id]} <span className="text-fg">It ran {Math.round(run.days)} days.</span>
      </p>
      <div className="ps-grid ps-three mt-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-4">
            <WholeCore power={power} size={184} />
            <div className="min-w-0 flex-1 basis-32">
              <div className="text-[13px] text-muted">Hottest assembly</div>
              <div className="ps-num text-fg" style={{ fontSize: 24 }} data-testid="burn-hot">{s.hottest.toFixed(2)}×</div>
              <div className="mt-2 text-[13px] text-muted">Boron, ppm</div>
              <div className="ps-num text-fg" style={{ fontSize: 24 }}>{s.boron.toLocaleString("en-US")}</div>
            </div>
          </div>
          <HeatScale flat />
          <label className="mt-3 block text-muted">
            Day <span className="text-fg">{Math.round(s.days)}</span>
            <input type="range" min={1} max={steps.length} step={1} value={Math.min(i, steps.length)} onChange={(e) => setI(Number(e.target.value))} className="mt-1 block w-full" data-testid="burn-day" aria-valuetext={`Day ${Math.round(s.days)}`} />
          </label>
        </div>
        <div className="min-w-0">
          <Boron id={id} day={s.days} />
          <p className="ps-note">Blue is the core you picked. When it reaches zero, the fuel can&apos;t hold the core any more.{id === "core1" ? " The triangles are a real plant's first load (BEAVRS, Table 25, p. 73). It starts lower because absorber rods shared the work." : ""}</p>
        </div>
        <div className="min-w-0" data-testid="burn-who">
          <p className="ps-p" style={{ marginTop: 0 }}>What is splitting on day {Math.round(s.days)}</p>
          {share.map(([name, v]) => (
            <div key={name} className="mt-2">
              <div className="flex justify-between gap-2 text-[13px]">
                <span className="text-muted">{name}</span>
                <span className="ps-num text-fg">{(100 * v).toFixed(0)}%</span>
              </div>
              <div className="mt-1 h-3" style={{ background: ARC.graphiteDeep }}>
                <div className="h-3" style={{ width: `${100 * v}%`, background: "#6a8bff" }} />
              </div>
            </div>
          ))}
          <p className="ps-note mt-2">Share of the power. Uranium-238 that catches a neutron turns into plutonium, and the plutonium splits too.</p>
        </div>
      </div>
      <p className="ps-p mt-4">How one assembly tires</p>
      <LineChart pts={tired} xLabel="burned, MWd/kg" yLabel="k, 3.5% fuel" mark={{ v: 1, text: "k = 1" }} values={false} digits={3} height={200} label="k of one 3.5% assembly with mirrors around it, against how much it has burned" testId="burn-tired" />
      <p className="ps-note">One assembly with mirrors round it, 600 ppm of boron. It drops fast in the first days as xenon builds, then a little with every day it works. Teaching model: no burnable rods, so the boron is higher than a real plant&apos;s, and nothing leaks out of the top or bottom.</p>
    </section>
  );
}
