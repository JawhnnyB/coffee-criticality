"use client";

import { useEffect, useRef, useState } from "react";
import { Annunciators, ClockBar, Hold, Panel, Read, Section, StripChart, usePlantLoop, type ChartPanel, type ChartSample } from "./LiveParts";
import { fmtPcm, fmtSur, type Speed } from "./plantModel/board";
import { COOL_CELLS, MSR, RADIATOR, RODS, TRIP, msrAct, msrReadings, msrRodBlock, stepMsr, type MsrAction, type MsrInputs, type MsrState } from "./plantModel/msr";
import { MAP_T, MSR_SCENARIOS, fToC, fmtMW, lossAtFlow, loopCells, msrAnnunciators, msrSample, msrStatusLine, type MsrScenario } from "./plantModel/msrBoard";

const PANELS: ChartPanel[] = [
  { kind: "log" },
  {
    kind: "lines",
    unit: "°F",
    minSpan: 40,
    series: [
      { key: "tOut", color: "#d9a441" },
      { key: "tIn", color: "#6b8f71" },
      { key: "radOut", color: "rgba(120,160,200,0.9)", dash: [4, 3] },
    ],
    marks: [
      { v: TRIP.outletF, label: "scram 1300" },
      { v: RADIATOR.loadScramF, label: "load scram 900" },
    ],
  },
];

const IDLE: MsrInputs = { reg: 0, shim: 0, doors: 0 };

/** The molten salt reactor's board: the same clock and chart as the others, its own loop map and controls. */
export function MsrBoard({ colorSafe }: { colorSafe: boolean }) {
  const [scenario, setScenario] = useState<MsrScenario>("zero");
  const plantRef = useRef<MsrState>(MSR_SCENARIOS[0].make());
  const baseRef = useRef({ rho: msrReadings(plantRef.current).rho, loss: lossAtFlow(plantRef.current.flow) });
  const inputsRef = useRef<MsrInputs>({ ...IDLE });
  const [speed, setSpeedState] = useState<Speed>(1);
  const speedRef = useRef<number>(1);
  const samplesRef = useRef<ChartSample[]>([]);
  const [held, setHeld] = useState<MsrInputs>({ ...IDLE });
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const lastScramRef = useRef<number | null>(null);

  const setInputs = (next: MsrInputs) => {
    inputsRef.current = next;
    setHeld(next);
  };

  usePlantLoop<MsrState>({
    plantRef,
    speedRef,
    samplesRef,
    step: (s, dt) => stepMsr(s, inputsRef.current, dt),
    sample: (s) => msrSample(s) as ChartSample,
    onFrame: (s) => {
      if (s.scram && lastScramRef.current !== s.scram.t) {
        lastScramRef.current = s.scram.t;
        setInputs({ ...IDLE });
        setMsg(`Rod scram: ${s.scram.cause}, at ${fmtMW(MSR.ratedMW * s.scram.n)}.`);
      }
      // an inhibit drops the withdraw signal: clear it, then press again
      const i = inputsRef.current;
      if ((i.reg === 1 && msrRodBlock(s, "reg")) || (i.shim === 1 && msrRodBlock(s, "shim"))) setInputs({ ...i, reg: i.reg === 1 ? 0 : i.reg, shim: i.shim === 1 ? 0 : i.shim });
    },
    redraw: () => setTick((t) => (t + 1) % 1e6),
  });

  const s = plantRef.current;
  const r = msrReadings(s);
  const loss = lossAtFlow(s.flow);
  const ann = msrAnnunciators(s);
  const regBlock = msrRodBlock(s, "reg");
  const shimBlock = msrRodBlock(s, "shim");
  const scen = MSR_SCENARIOS.find((x) => x.id === scenario)!;

  const load = (id: MsrScenario) => {
    plantRef.current = MSR_SCENARIOS.find((x) => x.id === id)!.make();
    baseRef.current = { rho: msrReadings(plantRef.current).rho, loss: lossAtFlow(plantRef.current.flow) };
    setInputs({ ...IDLE });
    samplesRef.current = [];
    lastScramRef.current = null;
    setScenario(id);
    setMsg(null);
  };
  const setSpeed = (v: Speed) => {
    speedRef.current = v;
    setSpeedState(v);
  };
  const doAct = (a: MsrAction) => {
    setMsg(msrAct(plantRef.current, a));
    setTick((t) => t + 1);
  };
  const lever = (k: keyof MsrInputs, dir: -1 | 0 | 1) => setInputs({ ...inputsRef.current, [k]: dir });
  const base = baseRef.current;
  const coreNow = r.rho.total - loss;

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Scenario">
        {MSR_SCENARIOS.map((x) => (
          <button key={x.id} type="button" data-testid={`lp-scenario-${x.id}`} aria-pressed={scenario === x.id} className="btn-ghost" onClick={() => load(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-snug text-good/75" data-testid="lp-goal">
        {scen.goal}
      </p>

      <ClockBar t={s.t} speed={speed} setSpeed={setSpeed} />
      <Annunciators items={ann} colorSafe={colorSafe} />

      <p
        className="sr-only"
        data-testid="lp-status"
        data-t={s.t.toFixed(1)}
        data-n={s.n.toExponential(4)}
        data-mw={r.powerMW.toPrecision(5)}
        data-sur={r.sur.toFixed(3)}
        data-out={r.tOut.toFixed(2)}
        data-in={r.tIn.toFixed(2)}
        data-fuelnuc={r.fuelNuc.toFixed(2)}
        data-grnuc={r.graphiteNuc.toFixed(2)}
        data-flow={r.flowPct.toFixed(2)}
        data-coolflow={r.coolFlowPct.toFixed(1)}
        data-doors={r.doorsPct.toFixed(1)}
        data-air={r.airPct.toFixed(1)}
        data-blowers={s.blowers}
        data-qrad={r.qRad.toFixed(3)}
        data-radout={r.radOut.toFixed(1)}
        data-reg={s.rods[0].toFixed(2)}
        data-shim={s.rods[1].toFixed(2)}
        data-mode={s.mode}
        data-tset={s.tSet.toFixed(1)}
        data-loss={loss.toFixed(1)}
        data-xenon={r.xenonPcm.toFixed(1)}
        data-rho={coreNow.toFixed(2)}
        data-scram={s.scram?.cause ?? ""}
        data-load={s.loadScram?.cause ?? ""}
        data-drain={s.drain ? (s.drained > 0 ? "draining" : "thawing") : ""}
        data-drained={r.drainedPct.toFixed(1)}
      >
        {msrStatusLine(s)}
      </p>
      {msg ? (
        <p className={"mt-2 text-xs " + (s.scram ? "text-bad" : "text-warn")} role="status" data-testid="lp-msg">
          {msg}
        </p>
      ) : null}

      <StripChart
        tall
        samples={samplesRef.current}
        panels={PANELS}
        legend={
          <>
            <span className="text-accent">━ power (log)</span> · <span className="text-warn">━ core outlet</span> · <span className="text-good">━ core inlet</span> · <span className="text-fg/70">╍ radiator salt out</span>
          </>
        }
      />
      <LoopMap s={s} />

      <Section title="Nuclear">
        <Read k="Power" v={fmtMW(r.powerMW)} sub={`decay ${fmtMW(r.decayMW)}`} id="lp-power" warn={r.powerMW > 8.625} />
        <Read k="Period" v={fmtSur(r.sur)} sub={Number.isFinite(r.period) ? `${Math.round(r.period)} s` : "∞"} id="lp-sur" />
        <Read k="Delayed lost" v={`${Math.round(loss)} pcm`} sub={`born in core ${(100 - (loss / 666) * 100).toFixed(0)} % of β`} id="lp-loss" />
        <Read k="Xenon" v={`${fmtPcm(r.xenonPcm)} pcm`} sub="stripped in the pump bowl" id="lp-xenon" />
      </Section>
      <Section title="Fuel salt">
        <Read k="Core outlet" v={`${r.tOut.toFixed(0)} °F`} sub={`${fToC(r.tOut).toFixed(0)} °C`} id="lp-out" warn={r.tOut > TRIP.outletAlarmF} />
        <Read k="Core inlet" v={`${r.tIn.toFixed(0)} °F`} sub={`${fToC(r.tIn).toFixed(0)} °C`} id="lp-in" />
        <Read k="Salt, nuclear" v={`${r.fuelNuc.toFixed(0)} °F`} sub="what the neutrons feel" id="lp-fuelnuc" />
        <Read k="Graphite" v={`${r.graphiteNuc.toFixed(0)} °F`} sub="catches up in minutes" id="lp-graphite" />
        <Read k="Fuel flow" v={`${r.flowPct.toFixed(0)} %`} sub={s.fuelPump ? "pump running" : r.flowPct > 0.5 ? "natural circulation" : "pump off"} id="lp-flow" />
        <Read k="Drain" v={s.drain ? (s.drained > 0 ? `${r.drainedPct.toFixed(0)} % out` : "thawing") : "plug frozen"} sub={s.drain ? `since ${Math.round(s.t - s.drain.t)} s` : "FV-103"} id="lp-drainstate" warn={!!s.drain} />
      </Section>
      <Section title="Coolant and radiator">
        <Read k="Coolant hot" v={`${r.coolHot.toFixed(0)} °F`} sub="leaving the exchanger" id="lp-coolhot" />
        <Read k="Radiator out" v={`${r.radOut.toFixed(0)} °F`} sub="freezes at 850" id="lp-radout" warn={r.radOut < RADIATOR.loadScramF + 50} />
        <Read k="Radiator" v={`${r.qRad.toFixed(2)} MW`} sub={`air ${r.airPct.toFixed(0)} %`} id="lp-qrad" />
        <Read k="Coolant flow" v={`${r.coolFlowPct.toFixed(0)} %`} sub={s.coolPump ? "pump running" : "pump off"} id="lp-coolflow" />
      </Section>

      <div className="mt-3 border border-good/30 px-3 py-2 text-xs">
        <p className="tracking-widest">REACTIVITY SINCE {scen.label.toUpperCase()}</p>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3" data-testid="lp-rho">
          {[
            { k: "Rods", v: r.rho.rods - base.rho.rods },
            { k: "Salt temperature", v: r.rho.fuel - base.rho.fuel },
            { k: "Graphite", v: r.rho.graphite - base.rho.graphite },
            { k: "Salt flow", v: base.loss - loss },
            { k: "Xenon", v: r.rho.xenon - base.rho.xenon },
            { k: "Drain", v: r.rho.drain - base.rho.drain },
          ].map((row) => (
            <div key={row.k} className="flex justify-between gap-1">
              <span className="text-good/70">{row.k}</span>
              <span className="tabular text-fg">{fmtPcm(row.v)}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-good/70">
          Core now <span className="tabular text-fg" data-testid="lp-rho-total">{fmtPcm(coreNow)} pcm</span>
          {Math.abs(coreNow) < 2 ? " · critical" : coreNow < 0 ? " · subcritical" : " · supercritical"} (counting the delayed neutrons the flow carries off)
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Panel title="Mode and servo">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Mode">
            {(["start", "run"] as const).map((m) => (
              <button key={m} type="button" data-testid={`lp-mode-${m}`} aria-pressed={s.mode === m} className="btn-ghost text-xs" disabled={!!s.scram} onClick={() => doAct({ kind: "mode", to: m })}>
                {m === "start" ? "Start" : "Run"}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" data-testid="lp-set-down" className="btn-ghost flex-1 px-1 text-xs" onClick={() => doAct({ kind: "setpoint", tF: s.tSetTarget - 5 })}>
              Set −5
            </button>
            <span className="tabular w-24 text-center text-xs text-fg" data-testid="lp-set">
              {Math.round(s.tSet)} °F{Math.abs(s.tSetTarget - s.tSet) > 0.5 ? ` → ${Math.round(s.tSetTarget)}` : ""}
            </span>
            <button type="button" data-testid="lp-set-up" className="btn-ghost flex-1 px-1 text-xs" onClick={() => doAct({ kind: "setpoint", tF: s.tSetTarget + 5 })}>
              Set +5
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Run: the servo holds the core outlet with the regulating rod, above 1 MW. The setpoint moves 5 °F a minute.</p>
        </Panel>

        <Panel title="Control rods">
          <p className="text-xs text-good/80" data-testid="lp-rods">
            Regulating {s.rods[0].toFixed(1)} in · shims {s.rods[1].toFixed(1)} in (of {RODS.stroke})
          </p>
          <p className="mt-1 text-[11px] text-good/60">Regulating rod{s.mode === "run" ? " (servo)" : ""}</p>
          <div className="mt-1 flex gap-2">
            <Hold testId="lp-reg-in" label="Reg IN" active={held.reg === -1} disabled={s.mode === "run" || !!s.scram} onHold={(on) => lever("reg", on ? -1 : 0)} />
            <Hold testId="lp-reg-out" label="Reg OUT" active={held.reg === 1} disabled={s.mode === "run" || !!s.scram} onHold={(on) => lever("reg", on ? 1 : 0)} />
          </div>
          <p className="mt-2 text-[11px] text-good/60">Shim rods, together</p>
          <div className="mt-1 flex gap-2">
            <Hold testId="lp-shim-in" label="Shims IN" active={held.shim === -1} disabled={!!s.scram} onHold={(on) => lever("shim", on ? -1 : 0)} />
            <Hold testId="lp-shim-out" label="Shims OUT" active={held.shim === 1} disabled={!!s.scram} onHold={(on) => lever("shim", on ? 1 : 0)} />
          </div>
          <p className="mt-1 text-[11px] text-good/60" data-testid="lp-rodblock">
            {regBlock && /period/.test(regBlock) ? `Withdraw inhibit: ${regBlock}. Clear it, then press again.` : shimBlock && /period/.test(shimBlock) ? `Withdraw inhibit: ${shimBlock}.` : "Hold to drive, half an inch a second."}
          </p>
        </Panel>

        <Panel title="Radiator">
          <p className="text-xs text-good/80">
            Doors {r.doorsPct.toFixed(0)} % · {s.blowers === 0 ? "no blowers" : `${s.blowers} blower${s.blowers > 1 ? "s" : ""}`} · {r.qRad.toFixed(2)} MW
          </p>
          <div className="mt-2 flex gap-2">
            <Hold testId="lp-doors-down" label="Doors lower" active={held.doors === -1} disabled={!!s.loadScram} onHold={(on) => lever("doors", on ? -1 : 0)} />
            <Hold testId="lp-doors-up" label="Doors raise" active={held.doors === 1} disabled={!!s.loadScram} onHold={(on) => lever("doors", on ? 1 : 0)} />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Blowers">
            {[0, 1, 2].map((b) => (
              <button key={b} type="button" data-testid={`lp-blowers-${b}`} aria-pressed={s.blowers === b} className="btn-ghost px-0 text-xs" onClick={() => doAct({ kind: "blowers", count: b })}>
                {b === 0 ? "No blower" : `${b} blower${b > 1 ? "s" : ""}`}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-load-scram" className="btn-ghost px-1 text-xs" disabled={!!s.loadScram} onClick={() => doAct({ kind: "loadScram" })}>
              Load scram
            </button>
            <button type="button" data-testid="lp-reset-load" className="btn-ghost px-1 text-xs" disabled={!s.loadScram} onClick={() => doAct({ kind: "resetLoad" })}>
              Reset load scram
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">The doors drop shut if coolant flow is lost or the radiator salt falls under 900 °F; it freezes at 850.</p>
        </Panel>

        <Panel title="Pumps and drain">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-fuel-pump" className="btn-ghost px-1 text-xs" onClick={() => doAct({ kind: "fuelPump", on: !s.fuelPump })}>
              {s.fuelPump ? "Stop fuel pump" : "Start fuel pump"}
            </button>
            <button type="button" data-testid="lp-cool-pump" className="btn-ghost px-1 text-xs" onClick={() => doAct({ kind: "coolPump", on: !s.coolPump })}>
              {s.coolPump ? "Stop coolant pump" : "Start coolant pump"}
            </button>
            <button type="button" data-testid="lp-drain" className="btn-ghost col-span-2 px-1 text-xs" disabled={!!s.drain} onClick={() => doAct({ kind: "drain" })}>
              Drain the fuel to the tanks
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Draining drops the rods and stops the pump; the freeze valve takes about 5 minutes to thaw.</p>
        </Panel>

        <Panel title="Protection">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-scram" className="rounded border-2 border-bad bg-bad/20 px-2 py-2 text-sm font-bold text-fg" onClick={() => doAct({ kind: "scram" })}>
              SCRAM
            </button>
            <button type="button" data-testid="lp-reset" className="btn-ghost text-xs" disabled={!s.scram || !!s.drain} onClick={() => doAct({ kind: "reset" })}>
              Reset scram
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Rods scram above 15 MW, at a period under 1 s, or with the outlet above 1300 °F, which also drains.</p>
        </Panel>
      </div>

      <details className="mt-4 text-[11px] leading-snug text-good/70" data-testid="lp-about">
        <summary className="cursor-pointer text-good/80">What this model is, and what it leaves out</summary>
        <p className="mt-1">
          ORNL&apos;s Molten-Salt Reactor Experiment on its uranium-235 fuel: six-group kinetics with the precursors carried round the loop, the
          fuel and graphite temperature coefficients, the loop by volume from the benchmark&apos;s table, the measured heat exchanger and radiator,
          three rods and the temperature servo, xenon with stripping, decay heat spread round the loop, natural circulation, the load scram and
          the drain. It leaves out the flux shape changing, the cover gas and bubbles, fission products plating out, and anything that happens
          to the fuel in the drain tanks. Teaching model, not a procedure.
        </p>
      </details>
    </>
  );
}

/** Colour for a salt temperature on the map: blue near freezing, amber at the outlet, red toward the scram. */
function tempColor(tF: number) {
  const x = Math.max(0, Math.min(1, (tF - MAP_T.lo) / (MAP_T.hi - MAP_T.lo)));
  const stops = [
    [61, 107, 143],
    [107, 143, 113],
    [217, 164, 65],
    [192, 80, 77],
  ];
  const p = x * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  const f = p - i;
  const c = stops[i].map((a, j) => Math.round(a + (stops[i + 1][j] - a) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const PART_LABEL: Record<string, string> = { "lower head": "head", core: "core", "upper head": "head", "to pump": "", "pump bowl": "pump", "to exchanger": "", exchanger: "exch.", "to vessel": "", downcomer: "down" };

/** The fuel loop laid out flat, cell by cell: temperature as colour, and where delayed neutrons are being born. */
function LoopMap({ s }: { s: MsrState }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const cells = loopCells(s);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const left = 8;
    const right = w - 8;
    const span = right - left;
    const barTop = 46;
    const barH = 18;
    // delayed-neutron births, as a histogram above the bar
    let x = left;
    g.font = "10px ui-monospace, monospace";
    for (const cell of cells) {
      const cw = cell.share * span;
      const bh = cell.born * 28;
      g.fillStyle = cell.counts ? "rgba(232,226,210,0.85)" : "rgba(232,226,210,0.3)";
      g.fillRect(x + 0.5, barTop - 2 - bh, Math.max(1, cw - 1), bh);
      g.fillStyle = tempColor(cell.tF);
      g.fillRect(x, barTop, cw + 0.5, barH);
      x += cw;
    }
    // bracket the vessel: where a delayed neutron still counts
    const firstOut = cells.findIndex((c2) => !c2.counts);
    const vEnd = left + cells.slice(0, firstOut).reduce((a, c2) => a + c2.share, 0) * span;
    const dStart = left + cells.slice(0, cells.findIndex((c2) => c2.part === "downcomer")).reduce((a, c2) => a + c2.share, 0) * span;
    g.strokeStyle = "rgba(107,143,113,0.9)";
    g.beginPath();
    g.moveTo(left, barTop + barH + 4);
    g.lineTo(vEnd, barTop + barH + 4);
    g.moveTo(dStart, barTop + barH + 4);
    g.lineTo(right, barTop + barH + 4);
    g.stroke();
    // labels under each part
    g.fillStyle = "rgba(232,226,210,0.75)";
    g.textAlign = "center";
    let px = left;
    let lastPart = "";
    let partStart = left;
    const drawLabel = (part: string, a: number, b: number) => {
      const lab = PART_LABEL[part] ?? "";
      if (lab && b - a > 18) g.fillText(lab, (a + b) / 2, barTop + barH + 15);
    };
    for (const cell of cells) {
      if (cell.part !== lastPart) {
        if (lastPart) drawLabel(lastPart, partStart, px);
        lastPart = cell.part;
        partStart = px;
      }
      px += cell.share * span;
    }
    drawLabel(lastPart, partStart, px);
    g.textAlign = "left";
    g.fillStyle = "rgba(232,226,210,0.8)";
    g.fillText("delayed neutrons born ▲   salt temperature ■   in the vessel ━", left, 12);
    // coolant loop, thinner, below
    const cTop = barTop + barH + 26;
    const total = COOL_CELLS.reduce((a, c2) => a + c2.tau, 0);
    let cx = left;
    COOL_CELLS.forEach((cell, k) => {
      const cw = (cell.tau / total) * span;
      g.fillStyle = tempColor(s.tc[k]);
      g.fillRect(cx, cTop, cw + 0.5, 8);
      cx += cw;
    });
    g.fillStyle = "rgba(232,226,210,0.6)";
    g.fillText("coolant: exchanger → radiator → pump", left, cTop + 20);
  });
  const hottest = Math.max(...cells.map((c2) => c2.tF));
  const coldest = Math.min(...cells.map((c2) => c2.tF));
  return (
    <div className="mt-3 border border-good/30 px-2 py-2">
      <p className="text-[11px] tracking-widest text-good/80">FUEL LOOP, 25 s ROUND AT FULL FLOW</p>
      <canvas ref={ref} data-testid="lp-map" className="mt-1 block h-28 w-full" aria-label={`Fuel loop map: salt from ${Math.round(coldest)} to ${Math.round(hottest)} °F; delayed neutrons born mostly in the core and heads`} />
      <p className="mt-1 text-[11px] text-good/60">Colour runs from the coolant&apos;s 850 °F freezing point (blue) to the 1300 °F scram (red).</p>
    </div>
  );
}
