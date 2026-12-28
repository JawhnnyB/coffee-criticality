"use client";

import { useRef, useState } from "react";
import { BwrBoard } from "./LiveBwr";
import { MsrBoard } from "./LiveMsr";
import { PebbleBoard } from "./LivePebble";
import { Annunciators, ClockBar, Hold, Panel, Read, Section, StripChart, usePlantLoop, type ChartPanel, type ChartSample } from "./LiveParts";
import { act, annunciators, readings, rodStop, stepPlant, type PlantAction, type PlantInputs, type PlantState } from "./plantModel/model";
import { SCENARIOS, fmtAmps, fmtCps, fmtF, fmtPcm, fmtPower, fmtSur, rhoSince, sample, statusLine, type Scenario, type Speed } from "./plantModel/board";

export type LiveType = "pwr" | "bwr" | "msr" | "pebble";

/**
 * The live plants: reference reactors on control boards, running in real time (or faster). Everything shown comes
 * from plantModel/; these files only draw it and pass the levers through. Nothing here touches the shift's run
 * state, so the bench, the save and the frozen simulation stay as they were.
 */
export function LivePlant({ onBack, colorSafe = false, initialType = "pwr" }: { onBack: () => void; colorSafe?: boolean; initialType?: LiveType }) {
  const [type, setType] = useState<LiveType>(initialType);
  return (
    <div data-testid="live-plant" data-type={type} className="live-plant font-mono text-good">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-widest">{type === "pwr" ? "LIVE PLANT · 4-LOOP PWR · 3411 MWt" : type === "bwr" ? "LIVE PLANT · BWR/4 · 3293 MWt" : type === "msr" ? "LIVE PLANT · MSRE · 8 MWt" : "LIVE PLANT · HTR-10 · 10 MWt"}</p>
          <h2 className="mt-1 text-xl">Run the reference plant</h2>
        </div>
        <button type="button" className="btn-ghost" data-testid="lp-back" onClick={onBack}>
          Bench
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Plant type">
        {(["pwr", "bwr", "msr", "pebble"] as const).map((t) => (
          <button key={t} type="button" data-testid={`lp-type-${t}`} aria-pressed={type === t} className="btn-ghost px-3 py-1 text-xs" onClick={() => setType(t)}>
            {t === "pwr" ? "Pressurized water" : t === "bwr" ? "Boiling water" : t === "msr" ? "Molten salt" : "Pebble bed"}
          </button>
        ))}
      </div>
      {type === "pwr" ? <PwrBoard colorSafe={colorSafe} /> : type === "bwr" ? <BwrBoard colorSafe={colorSafe} /> : type === "msr" ? <MsrBoard colorSafe={colorSafe} /> : <PebbleBoard colorSafe={colorSafe} />}
    </div>
  );
}

const PWR_PANELS: ChartPanel[] = [
  { kind: "log" },
  {
    kind: "lines",
    unit: "°F",
    minSpan: 10,
    series: [
      { key: "trefF", color: "rgba(181,164,140,0.8)", dash: [4, 3] },
      { key: "tavgF", color: "#7f9dff" },
    ],
  },
];

function PwrBoard({ colorSafe }: { colorSafe: boolean }) {
  const [scenario, setScenario] = useState<Scenario>("hzp");
  const plantRef = useRef<PlantState>(SCENARIOS[1].make());
  const baseRef = useRef(readings(plantRef.current).rho);
  const inputsRef = useRef<PlantInputs>({ rods: 0, boron: 0 });
  const [speed, setSpeedState] = useState<Speed>(1);
  const speedRef = useRef<number>(1);
  const samplesRef = useRef<ChartSample[]>([]);
  const [boron, setBoron] = useState<-1 | 0 | 1>(0);
  const [lever, setLever] = useState<-1 | 0 | 1>(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const lastTripRef = useRef<number | null>(null);

  usePlantLoop<PlantState>({
    plantRef,
    speedRef,
    samplesRef,
    step: (s, dt) => stepPlant(s, inputsRef.current, dt),
    sample: (s) => sample(s) as ChartSample,
    onFrame: (s) => {
      if (s.trip && lastTripRef.current !== s.trip.t) {
        lastTripRef.current = s.trip.t;
        inputsRef.current = { rods: 0, boron: inputsRef.current.boron };
        setLever(0);
        setMsg(`Reactor trip: ${s.trip.cause}, at ${fmtPower(s.trip.n * 100)}.`);
      }
    },
    redraw: () => setTick((t) => (t + 1) % 1e6),
  });

  const s = plantRef.current;
  const r = readings(s);
  const ann = annunciators(s);
  const stop = rodStop(s);
  const scen = SCENARIOS.find((x) => x.id === scenario)!;

  const load = (id: Scenario) => {
    const sc = SCENARIOS.find((x) => x.id === id)!;
    plantRef.current = sc.make();
    baseRef.current = readings(plantRef.current).rho;
    inputsRef.current = { rods: 0, boron: 0 };
    samplesRef.current = [];
    lastTripRef.current = null;
    setScenario(id);
    setBoron(0);
    setLever(0);
    setMsg(null);
  };
  const setSpeed = (v: Speed) => {
    speedRef.current = v;
    setSpeedState(v);
  };
  const doAct = (a: PlantAction) => {
    const no = act(plantRef.current, a);
    setMsg(no);
    setTick((t) => t + 1);
  };
  const pull = (dir: -1 | 0 | 1) => {
    inputsRef.current = { ...inputsRef.current, rods: dir };
    setLever(dir);
  };
  const flipBoron = (dir: -1 | 1) => {
    const next = boron === dir ? 0 : dir;
    inputsRef.current = { ...inputsRef.current, boron: next };
    setBoron(next);
  };
  const devF = (r.tavg - r.tref) * 1.8;

  return (
    <>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Scenario">
        {SCENARIOS.map((x) => (
          <button
            key={x.id}
            type="button"
            data-testid={`lp-scenario-${x.id}`}
            aria-pressed={scenario === x.id}
            className={"btn-ghost " + (scenario === x.id ? "border-good bg-good/20 text-fg" : "")}
            onClick={() => load(x.id)}
          >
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
        data-tavg={r.tavg.toFixed(3)}
        data-tref={r.tref.toFixed(3)}
        data-psig={r.pzrPsig.toFixed(1)}
        data-level={r.pzrLevel.toFixed(2)}
        data-load={r.loadPct.toFixed(2)}
        data-banks={r.banks.map((b) => b.toFixed(1)).join("/")}
        data-boron={r.boronPpm.toFixed(1)}
        data-xenon={r.xenonPcm.toFixed(1)}
        data-rho={r.rho.total.toFixed(2)}
        data-trip={s.trip?.cause ?? ""}
      >
        {statusLine(s)}
      </p>
      {msg ? (
        <p className={"mt-2 text-xs " + (s.trip ? "text-bad" : "text-warn")} role="status" data-testid="lp-msg">
          {msg}
        </p>
      ) : null}

      <StripChart
        samples={samplesRef.current}
        panels={PWR_PANELS}
        legend={
          <>
            <span className="text-accent">━ power (log)</span> · <span className="text-good">━ Tavg</span> · <span className="text-muted">┅ Tref</span>
          </>
        }
      />

      <Section title="Nuclear">
        <Read k="Power range" v={fmtPower(r.pr)} id="lp-pr" />
        <Read k="Startup rate" v={fmtSur(r.sur)} id="lp-sur" warn={r.sur > 1} />
        <Read k="Source range" v={fmtCps(r.srCps)} id="lp-sr" />
        <Read k="Intermediate" v={fmtAmps(r.irAmps)} id="lp-ir" />
      </Section>
      <Section title="Primary">
        <Read k="Tavg" v={fmtF(r.tavg)} sub={`${r.tavg.toFixed(1)} °C`} id="lp-tavg" />
        <Read k="Tref" v={fmtF(r.tref)} sub={`Tavg ${devF >= 0 ? "+" : "−"}${Math.abs(devF).toFixed(1)} °F`} id="lp-tref" warn={s.load > 0.15 && Math.abs(devF) > 5} />
        <Read k="Pressurizer" v={`${Math.round(r.pzrPsig)} psig`} sub={`${r.pzrMPa.toFixed(2)} MPa`} id="lp-pzr" warn={r.pzrPsig < 2210 || r.pzrPsig > 2310} />
        <Read k="Pzr level" v={`${r.pzrLevel.toFixed(1)} %`} sub={`program ${r.levelProgram.toFixed(1)} %`} id="lp-level" />
        <Read k="T-hot / T-cold" v={`${Math.round(r.tHot * 1.8 + 32)} / ${Math.round(r.tCold * 1.8 + 32)} °F`} id="lp-loop" />
        <Read k="Fuel average" v={fmtF(r.tFuel)} id="lp-fuel" />
        <Read k="Heaters · spray" v={`${Math.round(r.heatersKW)} kW · ${Math.round(r.sprayPct)} %`} id="lp-pzrctl" />
        <Read k="Charging" v={`${Math.round(r.chargingGpm)} gpm`} id="lp-charging" />
      </Section>
      <Section title="Secondary">
        <Read k="Thermal" v={`${Math.round(r.thermalMW)} MW`} sub={`decay ${Math.round(r.decayMW)} MW`} id="lp-thermal" />
        <Read k="Steam" v={`${Math.round(r.steamPsig)} psig`} sub={`${r.steamMPa.toFixed(2)} MPa`} id="lp-steam" />
        <Read k="Turbine" v={`${r.loadPct.toFixed(1)} %`} sub={`set ${r.loadSetPct.toFixed(0)} %`} id="lp-load" />
        <Read k="Steam dumps" v={`${r.dumpPct.toFixed(1)} %`} id="lp-dumps" />
      </Section>

      <div className="mt-3 border border-good/30 px-3 py-2 text-xs">
        <p className="tracking-widest">REACTIVITY SINCE {scen.label.toUpperCase()}</p>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 sm:grid-cols-3" data-testid="lp-rho">
          {rhoSince(r.rho, baseRef.current).map((row) => (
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
        <Panel title="Rods">
          <p className="text-xs text-good/80" data-testid="lp-banks">
            A {Math.round(r.banks[0])} · B {Math.round(r.banks[1])} · C {Math.round(r.banks[2])} · D {Math.round(r.banks[3])}
            <span className="text-good/60"> · SD {Math.round(r.sdSteps)}</span>
          </p>
          <div className="mt-2 flex gap-2">
            <Hold testId="lp-rods-in" label="Rods IN" active={lever === -1} onHold={(on) => pull(on ? -1 : 0)} />
            <Hold testId="lp-rods-out" label="Rods OUT" active={lever === 1} disabled={s.rodsAuto} onHold={(on) => pull(on ? 1 : 0)} />
            <button
              type="button"
              data-testid="lp-auto"
              aria-pressed={s.rodsAuto}
              disabled={!!s.trip}
              className={"btn-ghost flex-1 " + (s.rodsAuto ? "border-good bg-good/20 text-fg" : "")}
              onClick={() => doAct({ kind: "auto", on: !s.rodsAuto })}
            >
              Auto
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60" data-testid="lp-rodstop">
            {stop && stop !== "Banks fully out" ? `Withdrawal blocked: ${stop}.` : s.rodsAuto ? "Auto holds Tavg on Tref (8–72 steps/min)." : "Hold to move, 48 steps/min."}
          </p>
        </Panel>

        <Panel title="Boron">
          <p className="text-xs text-good/80" data-testid="lp-boron">
            {Math.round(r.boronPpm)} ppm
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" data-testid="lp-dilute" aria-pressed={boron === -1} className={"btn-ghost flex-1 " + (boron === -1 ? "border-good bg-good/20 text-fg" : "")} onClick={() => flipBoron(-1)}>
              {boron === -1 ? "Diluting" : "Dilute"}
            </button>
            <button type="button" data-testid="lp-borate" aria-pressed={boron === 1} className={"btn-ghost flex-1 " + (boron === 1 ? "border-good bg-good/20 text-fg" : "")} onClick={() => flipBoron(1)}>
              {boron === 1 ? "Borating" : "Borate"}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">120 gpm of water, or 40 gpm of acid. The core sees it over a minute or two.</p>
        </Panel>

        <Panel title="Turbine">
          <p className="text-xs text-good/80">
            Load {r.loadPct.toFixed(1)} % · set {r.loadSetPct.toFixed(0)} % · 5 %/min
          </p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[-10, -1, 1, 10].map((d) => (
              <button key={d} type="button" data-testid={`lp-load-${d > 0 ? "up" : "down"}${Math.abs(d)}`} className="btn-ghost px-0" disabled={!!s.trip} onClick={() => doAct({ kind: "load", set: s.loadSet + d / 100 })}>
                {d > 0 ? "+" : "−"}
                {Math.abs(d)}
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Protection">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" data-testid="lp-block-sr" className="btn-ghost px-1 text-xs" disabled={s.srBlocked || !r.p6} onClick={() => doAct({ kind: "blockSR" })}>
              {s.srBlocked ? "SR blocked" : "Block SR"}
            </button>
            <button type="button" data-testid="lp-block-ir" className="btn-ghost px-1 text-xs" disabled={s.irBlocked || !r.p10} onClick={() => doAct({ kind: "blockIR" })}>
              {s.irBlocked ? "IR/PR-lo blocked" : "Block IR/PR-lo"}
            </button>
            <button type="button" data-testid="lp-trip" className="rounded border-2 border-bad bg-bad/20 px-2 py-2 text-sm font-bold text-fg" onClick={() => doAct({ kind: "trip" })}>
              TRIP
            </button>
            <button type="button" data-testid="lp-reset" className="btn-ghost text-xs" disabled={!s.trip} onClick={() => doAct({ kind: "reset" })}>
              Reset trip
            </button>
          </div>
          <p className="mt-1 text-[11px] text-good/60">Block SR above P-6. Block IR and PR-low above P-10.</p>
        </Panel>
      </div>

      <details className="mt-4 text-[11px] leading-snug text-good/70" data-testid="lp-about">
        <summary className="cursor-pointer text-good/80">What this model is, and what it leaves out</summary>
        <p className="mt-1">
          Six-group point kinetics, Doppler and moderator feedback, xenon, samarium, decay heat, the Academy&apos;s rod
          worths, a lumped loop and steam generators, the pressurizer at Westinghouse setpoints, and the startup and
          power trips. It leaves out the flux shape and axial offset, the overpower ΔT trip, pump trips, steam generator level,
          the Tavg mode of the steam dumps, and two-phase pressurizer physics. Teaching model, not a procedure.
        </p>
      </details>
    </>
  );
}
