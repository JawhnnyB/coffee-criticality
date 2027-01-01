"use client";

/**
 * Outage Friday at a PWR: load the real 193-assembly core and see how long it runs. Every number is worked out by solver.ts from
 * the owner's OpenMC burn runs, live, for whatever layout is on the screen. The three marked "OpenMC" are the runs themselves.
 * Teaching model, not a license.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ARC } from "../arcadePalette";
import { HeatScale, flatHex, Tabs, useWidth } from "../screens";
import { TeachMeta, TeachPriya } from "../TeachFrame";
import { BURN } from "./burnData";
import { QuarterMap, spotsOf, WholeCore, type Cell } from "./CoreMap";
import { early, GROUPS, heldTo, hint, holes, layoutKey, leftOver, LIMIT, MARGIN, RELOADED, sign, swap, type Loading, type Reload } from "./outage";
import { Core, cycle, runCycle, twins, type Moment, type Step } from "./solver";

type Look = Moment & { hot: number };
type Ran = { days: number; hot: number };

/** The three second cores OpenMC burned: days at full power, and the hottest assembly four days in. */
const OPENMC = ([["core2_low", "Worn fuel outside"], ["core2_outer", "New fuel outside"], ["core2_middle", "New fuel in the middle"]] as const).map(([c, name]) => ({ name, days: BURN.runs[c].days, hot: BURN.runs[c].steps[1].hottest }));

/** A layout left on the desk is still there if you come back to it. Not saved with the game. */
let desk: { key: string; now: Loading; moves: Loading[] } | null = null;

const fuelWords = (l: Loading, g: string) => {
  const [e, B] = l.fuel[g];
  return l.trips[g] === 0 ? `New ${e.toFixed(1)}% fuel` : `${e.toFixed(1)}% fuel, ${Math.round(B)} MWd/kg burned in ${l.trips[g]} ${l.trips[g] === 1 ? "cycle" : "cycles"}`;
};

export function ReloadDesk({ outage, last, still, onSign, onAbort }: {
  outage: number;
  last: Reload | null;
  /** Reduced motion: no animation while the core runs. */
  still: boolean;
  onSign: (r: Reload) => void;
  onAbort: () => void;
}) {
  const [start, setStart] = useState<{ holes: Loading; look: Look; ran: Ran } | null>(null);
  const core = useMemo(() => new Core(BURN), []);
  // The fuel the last core left, and what the lazy layout would do with it: a second or two, so the screen draws first.
  useEffect(() => {
    const t = setTimeout(() => {
      const h = holes(outage, leftOver(outage, last));
      const look = early(core, h);
      setStart({ holes: h, look, ran: { days: runCycle(BURN, h.fuel).days, hot: look.hot } });
    }, 60);
    return () => clearTimeout(t);
  }, [outage, last, core]);
  return (
    <div className="plant-screen ps-cq absolute inset-0 z-30 flex flex-col" data-testid="reload-desk">
      {start ? (
        <Desk outage={outage} core={core} start={start} still={still} onSign={onSign} onAbort={onAbort} />
      ) : (
        <div className="p-6">
          <TeachMeta>UNIT 1 · PRIYA · OUTAGE {outage}</TeachMeta>
          <p className="ps-p mt-3" role="status" data-testid="reload-wait">Lifting the fuel out…</p>
        </div>
      )}
    </div>
  );
}

function Desk({ outage, core, start, still, onSign, onAbort }: { outage: number; core: Core; start: { holes: Loading; look: Look; ran: Ran }; still: boolean; onSign: (r: Reload) => void; onAbort: () => void }) {
  const key = `${outage}:${start.look.boron.toFixed(3)}`;
  const kept = desk?.key === key ? desk : null;
  const [now, setNow] = useState<Loading>(kept?.now ?? start.holes);
  const [moves, setMoves] = useState<Loading[]>(kept?.moves ?? []);
  const [look, setLook] = useState<Look>(start.look);
  const [on, setOn] = useState<string | null>(null);
  const [view, setView] = useState<"power" | "fuel">("power");
  const [run, setRun] = useState<Step | null>(null);
  const [ran, setRan] = useState<Ran | null>(null);
  const [tries, setTries] = useState<Ran[]>([]);
  const [busy, setBusy] = useState<"" | "look" | "run" | "priya">("");
  const [tip, setTip] = useState<{ a: string; b: string } | null>(null);
  const live = useRef(true);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  useEffect(() => {
    desk = { key, now, moves };
  }, [key, now, moves]);

  // A new layout: work out its map. The old one stays up until the new one is ready.
  useEffect(() => {
    if (now === start.holes) {
      setLook(start.look);
      return;
    }
    setBusy("look");
    const t = setTimeout(() => {
      setLook((was) => early(core, now, was));
      setBusy((b) => (b === "look" ? "" : b));
    }, 20);
    return () => clearTimeout(t);
  }, [now, core, start]);

  const change = (next: Loading, remember: boolean) => {
    if (remember) setMoves((m) => [...m, now]);
    setNow(next);
    setOn(null);
    setRan(null);
    setRun(null);
    setTip(null);
  };
  const working = busy === "run" || busy === "priya";
  /** Two sets can trade if they are the same size and not both new: new fuel is all alike. */
  const canTrade = (a: string, b: string) => twins(a) === twins(b) && !(now.trips[a] === 0 && now.trips[b] === 0);
  const pick = (g: string) => {
    if (working) return;
    if (ran) {
      setRan(null);
      setRun(null);
    }
    if (on === null) setOn(twins(g) === 1 ? null : g);
    else if (on === g) setOn(null);
    else if (canTrade(on, g)) change(swap(now, on, g), true);
    else setOn(twins(g) === 1 ? on : g);
  };

  const go = () => {
    setBusy("run");
    setOn(null);
    setTip(null);
    setView("power");
    sheet.current?.scrollTo({ top: 0 });
    const it = cycle(BURN, now.fuel);
    const tick = () => {
      if (!live.current) return;
      const n = it.next();
      if (n.done) {
        const got = { days: n.value.days, hot: look.hot };
        setRan(got);
        setTries((t) => [...t, got].slice(-6));
        setBusy("");
        return;
      }
      setRun(n.value);
      setTimeout(tick, still ? 0 : 260);
    };
    setTimeout(tick, 30);
  };

  /** Priya looks at every trade, runs the best few to the end, and points at one (outage.ts hint). The screen stays alive. */
  const ask = () => {
    setBusy("priya");
    setOn(null);
    let it: ReturnType<typeof hint> | null = null;
    const tick = () => {
      if (!live.current) return;
      it ??= hint(core, now, look, ran ? ran.days : runCycle(BURN, now.fuel).days, start.ran.days + MARGIN, new Set([...moves, now].map(layoutKey)));
      const until = performance.now() + 40;
      let n = it.next();
      while (!n.done && performance.now() < until) n = it.next();
      if (!n.done) {
        setTimeout(tick, 0);
        return;
      }
      setTip(n.value ? { a: n.value[0], b: n.value[1] } : { a: "", b: "" });
      setBusy("");
    };
    setTimeout(tick, 30);
  };

  const power = run ? run.power : look.power;
  const cells: Record<string, Cell> = {};
  for (const g of GROUPS) {
    const fresh = now.trips[g] === 0;
    cells[g] =
      view === "power"
        ? { text: power[g].toFixed(2), fill: flatHex(Math.min(2, power[g])), trips: now.trips[g] }
        : { text: fresh ? "new" : String(Math.round(now.fuel[g][1])), fill: fresh ? "#f6efe2" : ["#8d8594", "#5b5560", "#443d49"][Math.min(2, now.trips[g] - 1)], trips: now.trips[g] };
  }
  const base = start.ran;
  const moved = now !== start.holes;
  const longer = ran ? ran.days >= base.days + MARGIN : false;
  const flat = ran ? ran.hot <= LIMIT : false;
  const good = longer && flat;
  /** Over the limit, and still a core somebody could run: at less than full power. */
  const held = ran && moved && !flat ? heldTo(ran.hot) : null;
  const line = busy === "run" ? "Here it goes. Watch the hot spots. They burn hardest, so they tire first."
    : ran
    ? !moved
      ? "That's the one we already know. Move something, then run it again."
      : good
        ? "Longer, and under my limit. I'll put my name next to yours."
        : held
          ? `${ran.hot.toFixed(2)} is over my limit. I can sign it, but then she runs at ${held}% until the next outage. Or we keep looking.`
          : !flat
            ? "I can't sign that at any power. One spot does all the work. Give the hottest one a tired neighbor."
            : "Nice and flat, but it runs out early. See what's sitting at the edge. Good fuel out there loses its neutrons."
    : tip
      ? tip.a
        ? `If it were mine? I'd trade the two I've marked. ${why(now, tip.a, tip.b)}`
        : "I tried every single trade. Nothing beats what you have. Run it."
      : outage === 1
        ? "The 72 weakest are out, and new fuel is standing in their holes. It would run like that. I think you can do better."
        : outage === 2
          ? "The 72 weakest are out again. Some of what's left is yours from last time. Fuel remembers how it was treated."
          : outage === 3
            ? "The last of the first core is out. From here on, every assembly in there is one you placed."
            : "72 out, 72 in. Everything in there is yours, and it remembers all of it. Same rules as ever. Show me what you'd trade.";
  const hotAt = GROUPS.reduce((a, g) => (power[g] > power[a] ? g : a));

  return (
    <>
      <div ref={sheet} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-6 pt-4">
        <div className="mx-auto w-full max-w-[72rem]">
          <TeachMeta>UNIT 1 · PRIYA · OUTAGE {outage}</TeachMeta>
          <h2 className="ps-title mt-2">Load the core</h2>
          <div className="mt-3">
            <TeachPriya line={line} size={64} />
          </div>
          <div className="ps-grid ps-board mt-4">
            <section className="ps-panel min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Tabs value={view} options={[["power", "Power"], ["fuel", "Fuel"]] as const} onPick={setView} label="What the squares show" testId="reload-view" />
                <span className="text-[13px] text-muted" role="status" data-testid="reload-clock">{run ? `Day ${Math.round(run.days)} at full power` : busy === "look" ? "Working it out…" : "Four days in"}</span>
              </div>
              <div className="mx-auto mt-3 w-full" style={{ maxWidth: "min(26rem, max(17rem, calc(100vh - 22rem)))" }}>
                <QuarterMap
                  testId="reload-map"
                  cells={cells}
                  on={on}
                  ringed={null}
                  ok={(g) => (tip?.a ? g === tip.a || g === tip.b : on ? g === on || canTrade(on, g) : true)}
                  onPick={pick}
                  label={(g) => `${fuelWords(now, g)}. ${spotsOf(g)}. Power ${power[g].toFixed(2)} times the average.`}
                />
              </div>
              <p className="ps-note mt-2" aria-live="polite" data-testid="reload-pick" style={{ minHeight: "2.8em" }}>
                {on ? `${fuelWords(now, on)}, in ${twins(on)} matching spots. Tap another lit square to trade places.` : view === "power" ? "Each number is power, times the average. A corner mark means new fuel. The top left corner is the middle of the core." : "Each number is how much the fuel has burned, in MWd/kg. The top left corner is the middle of the core."}
              </p>
              {view === "power" ? <HeatScale flat /> : null}
            </section>
            <div className="min-w-0">
              <section className="ps-panel">
                <div className="flex flex-wrap items-center gap-4">
                  <WholeCore power={power} on={on} />
                  <div className="min-w-0 flex-1 basis-40">
                    <Figure name="Hottest assembly" value={`${power[hotAt].toFixed(2)}×`} note="the average" testId="reload-hot" />
                    <Figure name="Boron to hold it" value={Math.max(0, Math.round(run ? run.boron : look.boron)).toLocaleString("en-US")} note={ran ? "ppm. None left, so the run is over" : run ? "ppm, and falling as the fuel burns" : "ppm. More at the start means more fuel to burn"} testId="reload-boron" />
                  </div>
                </div>
              </section>
              <section className="ps-panel mt-4">
                <h3 className="ps-h">{ran ? "How it ran" : "The one to beat"}</h3>
                <p className="ps-p" data-testid="reload-target">
                  New fuel dropped in the holes runs {Math.round(base.days)} days. Its hottest assembly starts at {base.hot.toFixed(2)}×.{" "}
                  Priya signs a core that runs longer than that, with nothing over {LIMIT.toFixed(2)}×.{" "}
                  {ran ? <span className="text-fg">Yours ran {Math.round(ran.days)} days, and started at {ran.hot.toFixed(2)}×.</span> : null}
                </p>
                <Compare yours={tries} base={base} runs={outage === 1} />
              </section>
            </div>
          </div>
          <p className="ps-note mt-4">
            {RELOADED} of 193 assemblies are new, 3.5% uranium-235. Worked out from our OpenMC burn runs by a small solver. On the four cores OpenMC burned, it came within about 2% on days, and about 0.1 on the peak at the start. A real plant&apos;s limit is stricter than {LIMIT.toFixed(2)}×. Its new fuel carries burnable absorbers that hold the hot spots down, and ours doesn&apos;t yet. Teaching model, not a license.
          </p>
        </div>
      </div>
      <div className="shrink-0 border-t border-border bg-bg-elevated px-4 py-2" data-testid="reload-foot">
        <div className="mx-auto flex w-full max-w-[72rem] flex-wrap items-center gap-2">
          {good && ran ? (
            <button type="button" className="btn-primary" data-testid="reload-sign" onClick={() => onSign(sign(outage, now, ran.days, ran.hot))}>
              Sign the core
            </button>
          ) : (
            <button type="button" className="btn-primary" data-testid="reload-run" disabled={busy !== ""} onClick={go}>
              {busy === "run" ? "Running…" : "Run it"}
            </button>
          )}
          {held && ran ? (
            <button type="button" className="btn-ghost" data-testid="reload-hold" disabled={busy !== ""} onClick={() => onSign(sign(outage, now, ran.days, ran.hot, held))}>
              Sign it at {held}% power
            </button>
          ) : null}
          <button type="button" className="btn-ghost" data-testid="reload-undo" disabled={working || !moves.length} onClick={() => { const back = moves[moves.length - 1]; setMoves(moves.slice(0, -1)); change(back, false); }}>
            Undo
          </button>
          <button type="button" className="btn-ghost" data-testid="reload-ask" disabled={busy !== ""} onClick={ask}>
            {busy === "priya" ? "She's looking…" : "Ask Priya"}
          </button>
          <button type="button" className="btn-ghost ml-auto" data-testid="reload-leave" onClick={onAbort}>
            Step back
          </button>
        </div>
      </div>
    </>
  );
}

/** Why a trade helps, from what the two sets are and where they stand. */
function why(l: Loading, a: string, b: string): string {
  const far = (g: string) => Math.hypot(...g.split("-").map(Number));
  const [inner, outer] = far(a) < far(b) ? [a, b] : [b, a];
  const fresher = (g: string) => (l.trips[g] === 0 ? 99 : l.fuel[g][0] * 10 - l.fuel[g][1]);
  return fresher(outer) > fresher(inner) ? "It brings the better fuel in from the edge, where neutrons get away." : "It puts something tired where the power is piling up.";
}

function Figure({ name, value, note, testId }: { name: string; value: string; note: string; testId: string }) {
  return (
    <div className="mb-2">
      <div className="text-[13px] text-muted">{name}</div>
      <div className="flex flex-wrap items-baseline gap-x-2" data-testid={testId}>
        <span className="ps-num text-fg" style={{ fontSize: 24 }}>{value}</span>
        <span className="text-[13px] text-muted">{note}</span>
      </div>
    </div>
  );
}

/** Days against the peak. Down and to the right is better. Your runs, the lazy layout, and OpenMC's three second cores. */
function Compare({ yours, base, runs }: { yours: Ran[]; base: Ran; runs: boolean }): ReactNode {
  const [box, w] = useWidth<HTMLDivElement>();
  const refs = runs ? OPENMC : [];
  const all = [...refs, base, ...yours];
  const x0 = Math.floor((Math.min(...all.map((p) => p.days)) - 8) / 20) * 20;
  const x1 = Math.ceil((Math.max(...all.map((p) => p.days)) + 8) / 20) * 20;
  // The scale fits the cores worth comparing. Anything hotter sits on the top edge with its number.
  const y0 = Math.min(1.5, Math.floor((Math.min(...all.map((p) => p.hot)) - 0.05) * 4) / 4);
  const y1 = Math.max(2.4, Math.ceil((base.hot + 0.3) * 5) / 5);
  const Hh = 230, L = 44, R = 14, T = 24, B = 40;
  const X = (d: number) => L + ((d - x0) / (x1 - x0)) * (w - L - R);
  const Y = (h: number) => T + ((y1 - Math.min(h, y1)) / (y1 - y0)) * (Hh - T - B);
  const text = { fontFamily: "var(--font-body)", fontSize: 14 } as const;
  const xt: number[] = [];
  for (let d = x0; d <= x1; d += Math.max(20, Math.ceil((x1 - x0) / 80) * 20)) xt.push(d);
  const yt: number[] = [];
  for (let h = Math.ceil(y0 * 4) / 4; h <= y1 + 1e-9; h += y1 - y0 > 1.6 ? 0.5 : 0.25) yt.push(h);
  // A name sits over or under its square, slid sideways if it would leave the chart. A letter is about 7.9 px wide.
  const tag = (d: number, t: string) => Math.max(L + t.length * 4, Math.min(w - 2 - t.length * 4, X(d)));
  const mine = yours[yours.length - 1];
  return (
    <div ref={box} className="mt-2 w-full min-w-0">
      {w > 0 ? (
        <svg width={w} height={Hh} role="img" data-testid="reload-chart" className="block" aria-label={`Days at full power against the hottest assembly. ${[...refs.map((p) => `OpenMC, ${p.name.toLowerCase()}`), "Holes filled"].join(", ")}${mine ? `, and yours at ${Math.round(mine.days)} days` : ""}.`}>
          <text x={0} y={13} fill={ARC.steelDim} style={text}>Hottest, × average</text>
          {yt.map((h) => (
            <g key={h}>
              <line x1={L} x2={w - R} y1={Y(h)} y2={Y(h)} stroke={ARC.graphiteDeep} />
              <text x={L - 6} y={Y(h) + 4} textAnchor="end" fill={ARC.steelDim} style={text}>{h.toFixed(2)}</text>
            </g>
          ))}
          {xt.map((d) => (
            <text key={d} x={X(d)} y={Hh - 22} textAnchor="middle" fill={ARC.steelDim} style={text}>{d}</text>
          ))}
          <text x={w - R} y={Hh - 5} textAnchor="end" fill={ARC.steelDim} style={text}>days at full power</text>
          <line x1={L} x2={w - R} y1={Y(LIMIT)} y2={Y(LIMIT)} stroke="#c06040" strokeWidth={2} strokeDasharray="6 4" />
          <text x={L + 6} y={Y(LIMIT) + 16} fill="#e08a68" style={text}>Priya&apos;s limit</text>
          {refs.map((p) => {
            const t = p.hot > y1 ? `${p.name}, ${p.hot.toFixed(2)} ↑` : p.name;
            return (
              <g key={p.name}>
                <rect x={X(p.days) - 5} y={Y(p.hot) - 5} width={10} height={10} fill="none" stroke={ARC.light} strokeWidth={2} />
                <text x={tag(p.days, t)} y={Y(p.hot) + (p.name.startsWith("New fuel out") ? -11 : 20)} textAnchor="middle" fill={ARC.light} style={text}>{t}</text>
              </g>
            );
          })}
          <g>
            <rect x={X(base.days) - 5} y={Y(base.hot) - 5} width={10} height={10} fill={ARC.steelDim} />
            <text x={tag(base.days, "Holes filled")} y={Y(base.hot) + 20} textAnchor="middle" fill={ARC.steelDim} style={text}>Holes filled</text>
          </g>
          {yours.map((p, i) => (
            <circle key={i} cx={X(p.days)} cy={Y(p.hot)} r={i === yours.length - 1 ? 7 : 4} fill="#6a8bff" opacity={i === yours.length - 1 ? 1 : 0.5} stroke={ARC.ground} strokeWidth={2} />
          ))}
        </svg>
      ) : null}
      <p className="ps-note" data-testid="reload-key">{runs ? "Open squares: OpenMC's own three cores. " : ""}{mine ? "Blue: yours. " : ""}Down and to the right is better.</p>
    </div>
  );
}
