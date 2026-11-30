"use client";

import { useEffect, useRef, useState } from "react";
import { Annunciators, ClockBar, Hold, Panel, Read, Section, StripChart, usePlantLoop, type ChartPanel, type ChartSample } from "./LiveParts";
import { fmtPcm, fmtSur, type Speed } from "./plantModel/board";
import { fmtMW } from "./plantModel/msrBoard";
import { HTR, RODS, TRIP, htrAct, htrReadings, htrRodBlock, stepHtr, type HtrAction, type HtrInputs, type HtrState } from "./plantModel/pebble";
import { ALARM, HTR_SCENARIOS, MAP_T, coreCells, htrAnnunciators, htrSample, htrStatusLine, type HtrScenario } from "./plantModel/pebbleBoard";

const PANELS: ChartPanel[] = [
  { kind: "log" },
  {
    kind: "lines",
    unit: "°C",
    minSpan: 40,
    series: [
      { key: "tOut", color: "#d9a441" },
      { key: "tIn", color: "#6b8f71" },
    ],
    marks: [{ v: TRIP.outletC, label: "scram 750" }],
  },
  {
    kind: "lines",
    unit: "°C",
    minSpan: 40,
    series: [
      { key: "maxFuel", color: "#c0504d" },
      { key: "tMod", color: "rgba(232,226,210,0.85)" },
      { key: "tRefl", color: "rgba(120,160,200,0.9)", dash: [4, 3] },
    ],
    marks: [{ v: HTR.fuelLimitC, label: "fuel limit 1230" }],
  },
];

const IDLE: HtrInputs = { rods: 0, blower: 0 };

/** The pebble bed's board: the same clock and chart as the others, its own core map and controls. */
export function PebbleBoard({ colorSafe }: { colorSafe: boolean }) {
  const [scenario, setScenario] = useState<HtrScenario>("zero");
  const plantRef = useRef<HtrState>(HTR_SCENARIOS[0].make());
  const baseRef = useRef(htrReadings(plantRef.current).rho);
  const inputsRef = useRef<HtrInputs>({ ...IDLE });
  const [speed, setSpeedState] = useState<Speed>(1);
  const speedRef = useRef<number>(1);
  const samplesRef = useRef<ChartSample[]>([]);
  const [held, setHeld] = useState<HtrInputs>({ ...IDLE });
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const lastScramRef = useRef<number | null>(null);

  const setInputs = (next: HtrInputs) => {
    inputsRef.current = next;
    setHeld(next);
  };

  usePlantLoop<HtrState>({
    plantRef,
    speedRef,
    samplesRef,
    step: (s, dt) => stepHtr(s, inputsRef.current, dt),
    sample: (s) => htrSample(s) as ChartSample,
    onFrame: (s) => {
      if (s.scram && lastScramRef.current !== s.scram.t) {
        lastScramRef.current = s.scram.t;
        setInputs({ ...IDLE });
        setMsg(`Reactor scram: ${s.scram.cause}, at ${fmtMW(HTR.ratedMW * s.scram.n)}.`);
      }
      // the inhibit drops the withdraw signal: clear it, then press again
      if (inputsRef.current.rods === -1 && htrRodBlock(s)) setInputs({ ...inputsRef.current, rods: 0 });
    },
    redraw: () => setTick((t) => (t + 1) % 1e6),
  });

  const s = plantRef.current;
  const r = htrReadings(s);
  const ann = htrAnnunciators(s);
  const block = htrRodBlock(s);
  const scen = HTR_SCENARIOS.find((x) => x.id === scenario)!;

  const load = (id: HtrScenario) => {
    plantRef.current = HTR_SCENARIOS.find((x) => x.id === id)!.make();
    baseRef.current = htrReadings(plantRef.current).rho;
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
  const doAct = (a: HtrAction) => {
    setMsg(htrAct(plantRef.current, a));
    setTick((t) => t + 1);
  };
  const lever = (k: keyof HtrInputs, dir: -1 | 0 | 1) => setInputs({ ...inputsRef.current, [k]: dir });
  const base = baseRef.current;

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Scenario">
        {HTR_SCENARIOS.map((x) => (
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
        data-decay={r.decayMW.toPrecision(4)}
        data-sur={r.sur.toFixed(3)}
        data-out={r.tOut.toFixed(2)}
        data-in={r.tIn.toFixed(2)}
        data-maxfuel={r.maxFuel.toFixed(1)}
        data-mod={r.tModNuc.toFixed(2)}
        data-refl={r.tRefl.toFixed(2)}
        data-vessel={r.tVessel.toFixed(2)}
        data-flow={r.flowPct.toFixed(2)}
        data-blowerset={(100 * s.blowerSet).toFixed(1)}
        data-blower={s.blowerOn ? "on" : "tripped"}
        data-feed={s.feedOn ? "on" : "off"}
        data-bypass={s.bypass ? "on" : "off"}
        data-rods={s.rodIn.toFixed(2)}
        data-rccs={r.qRccsKW.toFixed(1)}
        data-xenon={r.xenonPcm.toFixed(1)}
        data-rho={r.rho.total.toFixed(2)}
        data-scram={s.scram?.cause ?? ""}
      >
        {htrStatusLine(s)}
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
            <span className="text-accent">━ power (log)</span> · <span className="text-warn">━ core outlet</span> · <span className="text-good">━ inlet</span> · <span className="text-bad">━ hottest fuel</span> · <span className="text-fg/80">━ pebbles</span> · <span className="text-fg/70">╍ reflector</span>
          </>
        }
      />
      <CoreMap s={s} />

      <Section title="Nuclear">
        <Read k="Power" v={fmtMW(r.powerMW)} sub={`decay ${fmtMW(r.decayMW)}`} id="lp-power" warn={r.powerMW > ALARM.powerFrac * HTR.ratedMW} />
        <Read k="Period" v={fmtSur(r.sur)} sub={Number.isFinite(r.period) ? `${Math.round(r.period)} s` : "∞"} id="lp-sur" />
        <Read k="Rod bank" v={`${r.rodInCm.toFixed(1)} cm in`} sub={`of ${RODS.stroke}, ten rods`} id="lp-rodpos" />
        <Read k="Xenon" v={`${fmtPcm(r.xenonPcm)} pcm`} id="lp-xenon" />
      </Section>
      <Section title="Helium">
        <Read k="Core outlet" v={`${r.tOut.toFixed(0)} °C`} sub="to the steam generator" id="lp-out" warn={r.tOut > ALARM.outletC} />
        <Read k="Core inlet" v={`${r.tIn.toFixed(0)} °C`} sub={s.feedOn ? "back from the steam gen." : "steam gen. dry"} id="lp-in" warn={r.tIn > ALARM.inletC} />
        <Read k="Flow" v={`${r.flowPct.toFixed(0)} %`} sub={`${r.heliumKgS.toFixed(2)} kg/s · ${s.blowerOn ? "blower on" : "coasting down"}`} id="lp-flow" />
        <Read k="Heat to helium" v={fmtMW(Math.max(0, r.qGas))} sub="at 3 MPa" id="lp-qgas" />
      </Section>
      <Section title="Graphite and fuel">
        <Read k="Hottest fuel" v={`${r.maxFuel.toFixed(0)} °C`} sub={`limit ${HTR.fuelLimitC}`} id="lp-maxfuel" warn={r.maxFuel > ALARM.fuelC} />
        <Read k="Pebbles" v={`${r.tModNuc.toFixed(0)} °C`} sub="graphite the neutrons feel" id="lp-mod" />
        <Read k="Reflector" v={`${r.tRefl.toFixed(0)} °C`} sub="gives reactivity back as it warms" id="lp-refl" />
        <Read k="Cavity panels" v={`${Math.round(r.qRccsKW)} kW`} sub={`vessel ${r.tVessel.toFixed(0)} °C`} id="lp-rccs" />
      </Section>

      <div className="mt-3 border border-good/30 px-3 py-2 text-xs">
        <p className="tracking-widest">REACTIVITY SINCE {scen.label.toUpperCase()}</p>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3" data-testid="lp-rho">
          {[
            { k: "Rods", v: r.rho.rods - base.rods },
            { k: "Fuel (Doppler)", v: r.rho.fuel - base.fuel },
            { k: "Pebble graphite", v: r.rho.moderator - base.moderator },
            { k: "Reflector", v: r.rho.reflector - base.reflector },
            { k: "Xenon", v: r.rho.xenon - base.xenon },
          ].map((row) => (
            <div key={row.k} className="flex justify-between gap-1">
              <span className="text-good/70">{row.k}</span>
              <span className="tabular text-fg">{fmtPcm(row.v)}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-good/70">
          Core now <span className="tabular text-fg" data-testid="lp-rho-total">{fmtPcm(r.rho.total)} pcm</span>
          {Math.abs(r.rho.total) < 2 ? " · critical" : r.rho.total < 0 ? " · subcritical" : " · supercritical"}
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Panel title="Control rods">
          <p className="text-xs text-good/80" data-testid="lp-rods">
            Bank {s.rodIn.toFixed(1)} cm in (of {RODS.stroke}), ten rods in the side reflector
          </p>
          <div className="mt-2 flex gap-2">
            <Hold testId="lp-rods-in" label="Rods IN" active={held.rods === 1} disabled={!!s.scram} onHold={(on) => lever("rods", on ? 1 : 0)} />
            <Hold testId="lp-rods-out" label="Rods OUT" active={held.rods === -1} disabled={!!s.scram} onHold={(on) => lever("rods", on ? -1 : 0)} />
          </div>
          <p className="mt-1 text-[11px] text-good/60" data-testid="lp-rodblock">
            {block && /period/.test(block) ? `Withdraw inhibit: ${block}. Clear it, then press again.` : "Hold to drive, 1 cm a second. Short taps near the middle of the stroke, where each centimetre is worth most."}
          </p>
        </Panel>

        <Panel title="Helium blower">
          <p className="text-xs text-good/80">
            Speed {Math.round(100 * s.blower)} %{s.blowerOn ? ` · set ${Math.round(100 * s.blowerSet)} %` : " · tripped"}
          </p>
          <div className="mt-2 flex gap-2">
            <Hold testId="lp-blower-down" label="Blower −" active={held.blower === -1} disabled={!s.blowerOn} onHold={(on) => lever("blower", on ? -1 : 0)} />
            <Hold testId="lp-blower-up" label="Blower +" active={held.blower === 1} disabled={!s.blowerOn} onHold={(on) => lever("blower", on ? 1 : 0)} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-blower-trip" className="btn-ghost px-1 text-xs" disabled={!s.blowerOn} onClick={() => doAct({ kind: "blowerTrip" })}>
              Trip blower
            </button>
            <button type="button" data-testid="lp-blower-start" className="btn-ghost px-1 text-xs" disabled={s.blowerOn} onClick={() => doAct({ kind: "blowerStart" })}>
              Start blower
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">The speed moves 2 % a second. A trip coasts down in about 10 s.</p>
        </Panel>

        <Panel title="Steam generator">
          <p className="text-xs text-good/80">
            {s.feedOn ? "Feedwater on: helium comes back at 250 °C" : "Feedwater off: the helium comes back hot"}
          </p>
          <div className="mt-2">
            <button type="button" data-testid="lp-feed" className="btn-ghost w-full px-1 text-xs" onClick={() => doAct({ kind: "feed", on: !s.feedOn })}>
              {s.feedOn ? "Stop feedwater" : "Restore feedwater"}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">4.0 MPa steam at 440 °C from feed at 104 °C.</p>
        </Panel>

        <Panel title="Protection">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-scram" className="rounded border-2 border-bad bg-bad/20 px-2 py-2 text-sm font-bold text-fg" onClick={() => doAct({ kind: "scram" })}>
              SCRAM
            </button>
            <button type="button" data-testid="lp-reset" className="btn-ghost text-xs" disabled={!s.scram} onClick={() => doAct({ kind: "reset" })}>
              Reset scram
            </button>
            <button type="button" data-testid="lp-bypass" aria-pressed={s.bypass} className={"col-span-2 px-1 text-xs " + (s.bypass ? "rounded border border-warn bg-warn/20 py-1 text-fg" : "btn-ghost")} onClick={() => doAct({ kind: "bypass", on: !s.bypass })}>
              {s.bypass ? "Test switch ON: trips bypassed" : "Test switch: bypass the trips"}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Scrams above 120 % power, an outlet over 750 °C, an inlet over 350 °C, or the blower lost at power. Withdrawal stops at a period under 30 s.</p>
        </Panel>
      </div>

      <details className="mt-4 text-[11px] leading-snug text-good/70" data-testid="lp-about">
        <summary className="cursor-pointer text-good/80">What this model is, and what it leaves out</summary>
        <p className="mt-1">
          China&apos;s HTR-10 at Tsinghua: six-group kinetics with the IAEA benchmark&apos;s delayed neutrons and generation time, its fuel,
          pebble and reflector temperature coefficients, the bed in five layers with the helium flowing down through them, heat across the bed
          by conduction and radiation, the reflector, vessel and cavity cooling panels, the ten-rod bank, the blower, the steam generator,
          xenon and decay heat. One number is fitted: how fast the core&apos;s heat soaks into the graphite wall, set so the blower trip at 3 MW
          comes back critical near the measured time. It leaves out the flux shape changing, the absorber balls, the pebbles&apos; burnup
          spread, air or water getting in, and the detectors&apos; view of a pulled rod. Teaching model, not a procedure.
        </p>
      </details>
    </>
  );
}

/** Colour for a temperature on the map: blue cold, green at the inlet, amber at the outlet, red at the fuel limit. */
function tempColor(tC: number) {
  const x = Math.max(0, Math.min(1, (tC - MAP_T.lo) / (MAP_T.hi - MAP_T.lo)));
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

/** The core in section: the bed's five layers of pebbles, the reflector wall with the rods in it, the vessel, the panels. */
function CoreMap({ s }: { s: HtrState }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const cells = coreCells(s);
  const r = htrReadings(s);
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
    g.font = "10px ui-monospace, monospace";
    const panelW = 8;
    const vx0 = 4;
    const vx1 = w - panelW - 10;
    const vy0 = 16;
    const vy1 = h - 16;
    // cavity panels, outside the vessel
    g.fillStyle = "rgba(120,160,200,0.85)";
    g.fillRect(w - panelW - 2, vy0, panelW, vy1 - vy0);
    // vessel wall
    g.strokeStyle = tempColor(cells.vessel);
    g.lineWidth = 3;
    g.strokeRect(vx0 + 1.5, vy0 + 1.5, vx1 - vx0 - 3, vy1 - vy0 - 3);
    // reflector
    const rx0 = vx0 + 8;
    const rx1 = vx1 - 8;
    const ry0 = vy0 + 8;
    const ry1 = vy1 - 8;
    g.fillStyle = tempColor(cells.refl);
    g.fillRect(rx0, ry0, rx1 - rx0, ry1 - ry0);
    // the bed
    const side = Math.max(18, Math.min(34, (rx1 - rx0) * 0.08));
    const bx0 = rx0 + side;
    const bx1 = rx1 - side;
    const by0 = ry0 + 10;
    const by1 = ry1 - 10;
    const lh = (by1 - by0) / cells.layers.length;
    const peak = Math.max(1e-9, ...cells.layers.map((l) => l.powerMW));
    cells.layers.forEach((l, k) => {
      const y = by0 + k * lh;
      g.fillStyle = "rgba(10,12,10,0.9)";
      g.fillRect(bx0, y, bx1 - bx0, lh);
      // a row of pebbles: graphite colour, fuel zone dot
      // the pebbles sit between the power bar (left) and the gas label (right)
      const px0 = bx0 + 22;
      const px1 = bx1 - 30;
      const pr = Math.max(3, Math.min(lh / 2 - 1, 7));
      const n = Math.max(3, Math.floor((px1 - px0) / (2 * pr + 2)));
      const step = (px1 - px0) / n;
      for (let i = 0; i < n; i++) {
        const cx = px0 + step * (i + 0.5);
        const cy = y + lh / 2 + (i % 2 ? 1.5 : -1.5);
        g.fillStyle = tempColor(l.mod);
        g.beginPath();
        g.arc(cx, cy, pr, 0, 2 * Math.PI);
        g.fill();
        g.fillStyle = tempColor(l.fuel);
        g.beginPath();
        g.arc(cx, cy, pr * 0.45, 0, 2 * Math.PI);
        g.fill();
      }
      // fission share as a bar on the left edge
      g.fillStyle = "rgba(232,226,210,0.85)";
      g.fillRect(bx0 + 2, y + lh / 2 - 1.5, Math.max(1, (l.powerMW / peak) * 18), 3);
      // helium leaving the layer
      if (cells.flow > 0.01) {
        g.fillStyle = "rgba(232,226,210,0.9)";
        g.textAlign = "right";
        g.fillText(`${Math.round(l.gas)}°`, bx1 - 3, y + lh / 2 + 3.5);
        g.textAlign = "left";
      }
    });
    // rods: the bank in the side reflector on both sides, dark from the top
    const rodLen = cells.rodFrac * (ry1 - ry0 - 4);
    g.fillStyle = "rgba(10,10,10,0.95)";
    g.fillRect(rx0 + side / 2 - 2.5, ry0, 5, rodLen);
    g.fillRect(rx1 - side / 2 - 2.5, ry0, 5, rodLen);
    // helium arrows down the bed, thicker with flow
    if (cells.flow > 0.01) {
      g.strokeStyle = "rgba(232,226,210,0.55)";
      g.lineWidth = 1 + 2.5 * cells.flow;
      const ax = (bx0 + bx1) / 2;
      g.beginPath();
      g.moveTo(ax, by0 - 9);
      g.lineTo(ax, by0 - 2);
      g.moveTo(ax - 4, by0 - 6);
      g.lineTo(ax, by0 - 2);
      g.lineTo(ax + 4, by0 - 6);
      g.moveTo(ax, by1 + 2);
      g.lineTo(ax, by1 + 9);
      g.moveTo(ax - 4, by1 + 5);
      g.lineTo(ax, by1 + 9);
      g.lineTo(ax + 4, by1 + 5);
      g.stroke();
    }
    // labels
    g.fillStyle = "rgba(232,226,210,0.85)";
    g.textAlign = "left";
    g.fillText(cells.flow > 0.01 ? `helium in ${Math.round(cells.tIn)} °C, ${Math.round(100 * cells.flow)} %` : "helium still: conduction and radiation only", vx0, 11);
    g.fillText(cells.flow > 0.01 ? `out ${Math.round(r.tOut)} °C · rods ${Math.round(100 * cells.rodFrac)} % in` : `rods ${Math.round(100 * cells.rodFrac)} % in`, vx0, h - 3);
    g.textAlign = "right";
    g.fillText(`panels ${Math.round(r.qRccsKW)} kW`, w - 2, h - 3);
    g.textAlign = "left";
  });
  return (
    <div className="mt-3 border border-good/30 px-2 py-2">
      <p className="text-[11px] tracking-widest text-good/80">CORE IN SECTION, TOP TO BOTTOM</p>
      <canvas
        ref={ref}
        data-testid="lp-map"
        className="mt-1 block h-56 w-full"
        aria-label={`Core map: pebbles from ${Math.round(Math.min(...cells.layers.map((l) => l.mod)))} to ${Math.round(Math.max(...cells.layers.map((l) => l.mod)))} °C, reflector ${Math.round(cells.refl)} °C, vessel ${Math.round(cells.vessel)} °C, rods ${Math.round(100 * cells.rodFrac)} % in`}
      />
      <p className="mt-1 text-[11px] text-good/60">Each pebble shows its graphite (ring) and fuel zone (dot). Colour runs from 20 °C (blue) to the 1230 °C fuel limit (red). The bars at left are each layer&apos;s share of the fission power; the numbers at right, the helium leaving it.</p>
    </div>
  );
}
