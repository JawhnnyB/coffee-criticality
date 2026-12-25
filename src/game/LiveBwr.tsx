"use client";

import { useEffect, useRef, useState } from "react";
import { BwrPlant3D } from "./LivePlant3D";
import { Annunciators, ClockBar, Hold, Panel, Read, Section, StripChart, usePlantLoop, type ChartPanel, type ChartSample } from "./LiveParts";
import { fmtPcm, fmtPower, fmtSur, sci, type Speed } from "./plantModel/board";
import {
  EHC,
  SETPOINT,
  bwrAct,
  bwrReadings,
  bwrRodBlock,
  inStabilityRegion,
  rodCursor,
  rodLine,
  stepBwr,
  type BwrAction,
  type BwrInputs,
  type BwrState,
} from "./plantModel/bwr";
import { BWR_SCENARIOS, bwrAnnunciators, bwrSample, bwrStatusLine, mapLines, type BwrScenario } from "./plantModel/bwrBoard";
import { cToF } from "./plantModel/steam";

const PANELS: ChartPanel[] = [
  { kind: "log" },
  { kind: "lines", unit: "", minSpan: 40, series: [{ key: "dome", color: "#ff8a7a" }], marks: [{ v: SETPOINT.scramPsig, label: "scram 1043" }, { v: 1105, label: "SRVs 1105" }] },
  { kind: "lines", unit: "″", minSpan: 30, series: [{ key: "level", color: "#7f9dff" }], marks: [{ v: SETPOINT.L8, label: "L8" }, { v: SETPOINT.L3, label: "L3" }, { v: SETPOINT.L2, label: "L2" }] },
];

/** The boiling water reactor's board: same clock and chart as the PWR's, its own controls and its own map. */
export function BwrBoard({ colorSafe }: { colorSafe: boolean }) {
  const [scenario, setScenario] = useState<BwrScenario>("heating");
  const plantRef = useRef<BwrState>(BWR_SCENARIOS[1].make());
  const baseRef = useRef(bwrReadings(plantRef.current).rho);
  const inputsRef = useRef<BwrInputs>({ rods: 0 });
  const [speed, setSpeedState] = useState<Speed>(1);
  const speedRef = useRef<number>(1);
  const samplesRef = useRef<ChartSample[]>([]);
  const [lever, setLever] = useState<-1 | 0 | 1>(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const lastScramRef = useRef<number | null>(null);
  const lineRef = useRef<{ demand: number; xe: number; at: number; pts: { flow: number; power: number }[] } | null>(null);
  const lineClockRef = useRef(0);

  usePlantLoop<BwrState>({
    plantRef,
    speedRef,
    samplesRef,
    step: (s, dt) => stepBwr(s, inputsRef.current, dt),
    sample: (s) => bwrSample(s) as ChartSample,
    onFrame: (s) => {
      if (s.scram && lastScramRef.current !== s.scram.t) {
        lastScramRef.current = s.scram.t;
        inputsRef.current = { rods: 0 };
        setLever(0);
        setMsg(`Scram: ${s.scram.cause}, at ${fmtPower(s.scram.n * 100)}.`);
      }
      // a rod block drops the withdraw signal, as the rod control system does: clear it, then press again
      if (inputsRef.current.rods === 1 && bwrRodBlock(s)) {
        inputsRef.current = { rods: 0 };
        setLever(0);
      }
    },
    redraw: () => setTick((t) => (t + 1) % 1e6),
  });

  const s = plantRef.current;
  const r = bwrReadings(s);
  // the rod line moves only with the rods and the xenon; recompute when either has moved, not every frame
  // (each solve is ~50 ms, so at most one every 1.5 s of your time)
  const ln = lineRef.current;
  const stale = !ln || Math.abs(ln.demand - s.rodDemand) > 0.25 || Math.abs(ln.xe - r.xenonPcm) > 15 || (!!s.scram && ln.at < s.scram.t);
  if (stale && (!ln || performance.now() - lineClockRef.current > 1500)) {
    lineClockRef.current = performance.now();
    lineRef.current = { demand: s.rodDemand, xe: r.xenonPcm, at: s.t, pts: s.scram ? [] : rodLine(s) };
  }
  const ann = bwrAnnunciators(s);
  const block = bwrRodBlock(s);
  const cursor = rodCursor(s.rodDemand);
  const scen = BWR_SCENARIOS.find((x) => x.id === scenario)!;

  const load = (id: BwrScenario) => {
    plantRef.current = BWR_SCENARIOS.find((x) => x.id === id)!.make();
    baseRef.current = bwrReadings(plantRef.current).rho;
    inputsRef.current = { rods: 0 };
    samplesRef.current = [];
    lastScramRef.current = null;
    lineRef.current = null;
    setScenario(id);
    setLever(0);
    setMsg(null);
  };
  const setSpeed = (v: Speed) => {
    speedRef.current = v;
    setSpeedState(v);
  };
  const doAct = (a: BwrAction) => {
    setMsg(bwrAct(plantRef.current, a));
    setTick((t) => t + 1);
  };
  const pull = (dir: -1 | 0 | 1) => {
    inputsRef.current = { rods: dir };
    setLever(dir);
  };
  const rodsSince = r.rho.rods - baseRef.current.rods;

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Scenario">
        {BWR_SCENARIOS.map((x) => (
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
        data-sur={r.sur.toFixed(3)}
        data-dome={r.domePsig.toFixed(1)}
        data-level={r.level.toFixed(2)}
        data-flow={r.coreFlowPct.toFixed(2)}
        data-void={r.voidPct.toFixed(2)}
        data-irm={r.irm.toFixed(1)}
        data-range={s.irmRange}
        data-mode={s.mode}
        data-demand={s.rodDemand.toFixed(2)}
        data-steam={r.steamPct.toFixed(2)}
        data-turbine={r.turbinePct.toFixed(2)}
        data-mwe={r.mwe.toFixed(1)}
        data-online={s.turbineOnline && !s.turbineTripped ? "yes" : "no"}
        data-pumps={s.pumpsTripped ? "tripped" : "running"}
        data-xenon={r.xenonPcm.toFixed(1)}
        data-rho={r.rho.total.toFixed(2)}
        data-scram={s.scram?.cause ?? ""}
      >
        {bwrStatusLine(s)}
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
            <span className="text-accent">━ power (log)</span> · <span className="text-warn">━ dome psig</span> · <span className="text-good">━ level in</span>
          </>
        }
      />
      <PowerFlowMap power={r.aprm} flow={r.coreFlowPct} line={lineRef.current?.pts ?? []} />

      <Section title="Nuclear">
        <Read k="APRM" v={fmtPower(r.aprm)} id="lp-aprm" warn={r.aprm > r.aprmBlockPct} />
        <Read k="Period" v={fmtSur(r.sur)} sub={Number.isFinite(r.period) ? `${Math.round(r.period)} s` : "∞"} id="lp-sur" />
        <Read k="IRM" v={s.mode === "run" ? "bypassed" : `${r.irm.toFixed(0)}/125`} sub={s.mode === "run" ? "mode in Run" : `range ${s.irmRange}`} id="lp-irm" warn={s.mode === "startup" && (r.irm > 108 || (s.irmRange > 1 && r.irm < 5))} />
        <Read k="SRM" v={r.srmCps === null ? "retracted" : r.srmCps >= 1e4 ? `${sci(r.srmCps)} cps` : `${Math.round(r.srmCps)} cps`} id="lp-srm" />
      </Section>
      <Section title="Vessel">
        <Read k="Dome" v={`${Math.round(r.domePsig)} psig`} sub={`${r.domeMPa.toFixed(2)} MPa`} id="lp-dome" warn={r.domePsig > SETPOINT.pressAlarmPsig} />
        <Read k="Level" v={`${r.level >= 0 ? "+" : ""}${r.level.toFixed(0)} in`} sub="L8 +56.5 · L3 +12.5 · L2 −38" id="lp-level" warn={r.level > SETPOINT.L7 || r.level < SETPOINT.L4} />
        <Read k="Core flow" v={`${r.coreFlowPct.toFixed(0)} %`} sub={s.pumpsTripped ? "pumps tripped" : `pumps set ${r.pumpSetPct.toFixed(0)} %`} id="lp-flow" />
        <Read k="Core voids" v={`${r.voidPct.toFixed(1)} %`} sub={`exit quality ${(r.exitQuality * 100).toFixed(1)} %`} id="lp-void" />
        <Read k="Inlet subcooling" v={`${r.subcoolingKJ.toFixed(0)} kJ/kg`} id="lp-sub" />
        <Read k="Fuel average" v={`${cToF(r.tFuel).toFixed(0)} °F`} sub={`${r.tFuel.toFixed(0)} °C`} id="lp-fuel" />
        <Read k="Thermal" v={`${Math.round(r.thermalMW)} MW`} sub={`decay ${Math.round(r.decayMW)} MW`} id="lp-thermal" />
        <Read k="SRVs" v={r.srvOpen ? "open" : "shut"} sub={s.injecting ? "HPCI + RCIC injecting" : "lift 1105 psig"} id="lp-srvs" warn={r.srvOpen} />
      </Section>
      <Section title="Steam and feed">
        <Read k="Steam" v={`${r.steamPct.toFixed(0)} %`} sub={`throttle ${Math.round(r.throttlePsig)} psig`} id="lp-steam" />
        <Read k="Generator" v={`${Math.round(r.mwe)} MWe`} sub={`turbine ${r.turbinePct.toFixed(0)} %`} id="lp-mwe" />
        <Read k="Bypass" v={`${r.bypassPct.toFixed(0)} %`} sub="capacity 25 %" id="lp-bypass" />
        <Read k="Feedwater" v={`${r.feedPct.toFixed(0)} %`} sub={`${cToF(r.fwTempC).toFixed(0)} °F`} id="lp-feed" />
      </Section>

      <div className="mt-3 border border-good/30 px-3 py-2 text-xs">
        <p className="tracking-widest">REACTIVITY SINCE {scen.label.toUpperCase()}</p>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3" data-testid="lp-rho">
          {[
            { k: "Rods", v: rodsSince },
            { k: "Voids", v: r.rho.voids - baseRef.current.voids },
            { k: "Doppler", v: r.rho.doppler - baseRef.current.doppler },
            { k: "Xenon", v: r.rho.xenon - baseRef.current.xenon },
            { k: "Samarium", v: r.rho.samarium - baseRef.current.samarium },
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

      <BwrPlant3D plantRef={plantRef} />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Panel title="Mode switch">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Mode switch">
            {(["startup", "run"] as const).map((m) => (
              <button key={m} type="button" data-testid={`lp-mode-${m}`} aria-pressed={s.mode === m} className="btn-ghost text-xs" disabled={!!s.scram} onClick={() => doAct({ kind: "mode", to: m })}>
                {m === "startup" ? "Startup" : "Run"}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" data-testid="lp-irm-down" className="btn-ghost flex-1 px-1 text-xs" disabled={s.mode === "run" || s.irmRange <= 1} onClick={() => doAct({ kind: "irm", step: -1 })}>
              IRM range ▼
            </button>
            <span className="tabular w-16 text-center text-xs text-fg" data-testid="lp-irm-range">
              {s.mode === "run" ? "—" : `range ${s.irmRange}`}
            </span>
            <button type="button" data-testid="lp-irm-up" className="btn-ghost flex-1 px-1 text-xs" disabled={s.mode === "run" || s.irmRange >= 10} onClick={() => doAct({ kind: "irm", step: 1 })}>
              IRM range ▲
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Startup: IRMs scram at 120/125, APRMs at 15 %. Run needs the APRMs on scale (5 %).</p>
        </Panel>

        <Panel title="Control rods">
          <p className="text-xs text-good/80" data-testid="lp-rods">
            Group {cursor.group} · position {String(cursor.position).padStart(2, "0")} of 48
          </p>
          <div className="mt-2 flex gap-2">
            <Hold testId="lp-rods-in" label="Notch IN" active={lever === -1} onHold={(on) => pull(on ? -1 : 0)} />
            <Hold testId="lp-rods-out" label="Notch OUT" active={lever === 1} onHold={(on) => pull(on ? 1 : 0)} />
          </div>
          <p className="mt-1 text-[11px] text-good/60" data-testid="lp-rodblock">
            {block && block !== "All rods out" ? `Rod block: ${block}. Withdraw stopped; clear it, then press again.` : "Hold to drive, about a notch every 2 s."}
          </p>
        </Panel>

        <Panel title="Recirculation">
          <p className="text-xs text-good/80">
            Core flow {r.coreFlowPct.toFixed(0)} % · pumps set {r.pumpSetPct.toFixed(0)} %
          </p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} type="button" data-testid={`lp-flow-${d > 0 ? "up" : "down"}${Math.abs(d)}`} className="btn-ghost px-0" disabled={s.pumpsTripped} onClick={() => doAct({ kind: "flow", set: s.pumpSet + d / 100 })}>
                {d > 0 ? "+" : "−"}
                {Math.abs(d)}
              </button>
            ))}
          </div>
          <button type="button" data-testid="lp-pumps" className="btn-ghost mt-2 w-full text-xs" onClick={() => doAct({ kind: s.pumpsTripped ? "startPumps" : "tripPumps" })}>
            {s.pumpsTripped ? "Start recirculation pumps" : "Trip recirculation pumps"}
          </button>
        </Panel>

        <Panel title="Pressure and turbine">
          <div className="flex items-center gap-2">
            <button type="button" data-testid="lp-press-down" className="btn-ghost flex-1 px-1 text-xs" onClick={() => doAct({ kind: "pressureSet", psig: s.regSetPsig - 5 })}>
              Set −5
            </button>
            <span className="tabular w-20 text-center text-xs text-fg" data-testid="lp-press-set">
              {Math.round(s.regSetPsig)} psig
            </span>
            <button type="button" data-testid="lp-press-up" className="btn-ghost flex-1 px-1 text-xs" onClick={() => doAct({ kind: "pressureSet", psig: s.regSetPsig + 5 })}>
              Set +5
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-sync" className="btn-ghost px-1 text-xs" disabled={s.turbineOnline && !s.turbineTripped} onClick={() => doAct({ kind: "sync" })}>
              Roll &amp; sync
            </button>
            <button type="button" data-testid="lp-trip-turbine" className="btn-ghost px-1 text-xs" disabled={!s.turbineOnline || s.turbineTripped} onClick={() => doAct({ kind: "tripTurbine" })}>
              Trip turbine
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">The regulator holds the turbine inlet at the setpoint, plus {Math.round(EHC.bandPsi)} psi at full steam.</p>
        </Panel>

        <Panel title="Protection">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-scram" className="rounded border-2 border-bad bg-bad/20 px-2 py-2 text-sm font-bold text-fg" onClick={() => doAct({ kind: "scram" })}>
              SCRAM
            </button>
            <button type="button" data-testid="lp-reset" className="btn-ghost text-xs" disabled={!s.scram} onClick={() => doAct({ kind: "reset" })}>
              Reset scram
            </button>
            <button type="button" data-testid="lp-reset-feed" className="btn-ghost col-span-2 text-xs" disabled={!s.fwTripped} onClick={() => doAct({ kind: "resetFeed" })}>
              Reset feed pumps
            </button>
          </div>
        </Panel>
      </div>

      <details className="mt-4 text-[11px] leading-snug text-good/70" data-testid="lp-about">
        <summary className="cursor-pointer text-good/80">What this model is, and what it leaves out</summary>
        <p className="mt-1">
          Peach Bottom 2 sized: six-group kinetics with its β, Doppler and drift-flux voids, xenon, samarium, decay heat,
          steam and liquid inventories with a five-section steam line, the pressure regulator, three-element feedwater,
          recirculation down to natural circulation, and the scrams, rod blocks and level actions. It leaves out the
          oscillations a BWR can have in the corner of the map it marks, the flux shape, and containment. Teaching
          model, not a procedure.
        </p>
      </details>
    </>
  );
}

/** Power–flow map: where the plant sits, the rod line through it, the APRM lines and the corner that can oscillate. */
function PowerFlowMap({ power, flow, line }: { power: number; flow: number; line: readonly { flow: number; power: number }[] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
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
    const L = 42;
    const B = 20;
    const X = (f: number) => L + ((w - L - 6) * f) / 110;
    const Y = (p: number) => h - B - ((h - B - 6) * p) / 125;
    g.font = '13px "Departure Mono", monospace';
    g.strokeStyle = "rgba(141,133,148,0.3)";
    g.fillStyle = "#e2dacd";
    for (const p of [0, 25, 50, 75, 100, 120]) {
      g.beginPath();
      g.moveTo(L, Y(p));
      g.lineTo(w, Y(p));
      g.stroke();
      g.fillText(`${p}%`, 2, Y(p) + 4);
    }
    for (const f of [0, 25, 50, 75, 100]) g.fillText(`${f}%`, X(f) - (f === 100 ? 22 : 10), h - 4);
    const m = mapLines();
    // the corner that can oscillate
    g.fillStyle = "rgba(255,90,95,0.14)";
    g.beginPath();
    g.moveTo(X(0), Y(20));
    g.lineTo(X(45), Y(20 + 0.75 * 45));
    g.lineTo(X(45), Y(125));
    g.lineTo(X(0), Y(125));
    g.closePath();
    g.fill();
    const poly = (pts: readonly { flow: number; power: number }[], color: string, dash: number[] = [], width = 1.2) => {
      if (pts.length < 2) return;
      g.strokeStyle = color;
      g.lineWidth = width;
      g.setLineDash(dash);
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(X(p.flow), Y(p.power)) : g.moveTo(X(p.flow), Y(p.power))));
      g.stroke();
      g.setLineDash([]);
    };
    poly(m.scram, "rgba(255,90,95,0.9)", [4, 3]);
    poly(m.block, "rgba(201,138,255,0.9)", [2, 3]);
    poly(m.natural, "rgba(141,133,148,0.7)", [1, 3]);
    g.strokeStyle = "rgba(141,133,148,0.6)";
    g.setLineDash([1, 3]);
    g.beginPath();
    g.moveTo(X(m.minPump), Y(0));
    g.lineTo(X(m.minPump), Y(125));
    g.stroke();
    g.setLineDash([]);
    poly(
      line.map((p) => ({ flow: p.flow * 100, power: p.power * 100 })),
      "#7f9dff",
      [],
      1.6,
    );
    // where the plant is
    g.fillStyle = "#ff8a7a";
    g.beginPath();
    g.arc(X(Math.min(110, flow)), Y(Math.min(125, power)), 4, 0, Math.PI * 2);
    g.fill();
  }, [power, flow, line]);
  const stab = inStabilityRegion(power, flow);
  return (
    <figure className="mt-3 border border-good/30 bg-black/20 p-1">
      <canvas ref={ref} data-testid="lp-map" className="block h-44 w-full" role="img" aria-label={`Power–flow map: ${power.toFixed(0)} % power at ${flow.toFixed(0)} % core flow${stab ? ", inside the region marked for oscillations" : ""}`} />
      <figcaption className="live-key px-1 pb-0.5 text-[10px] text-good/60">
        Power against core flow: <span className="text-warn">● plant</span> · <span className="text-good">━ rod line now</span> · <span className="text-bad">┅ APRM scram</span> · <span className="text-accent">┅ rod block</span> · shaded: oscillations possible (not modeled)
      </figcaption>
    </figure>
  );
}
