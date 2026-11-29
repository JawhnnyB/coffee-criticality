"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { act, annunciators, readings, rodStop, stepPlant, type PlantAction, type PlantInputs, type PlantState } from "./plantModel/model";
import {
  LOG_MAX,
  LOG_MIN,
  SCENARIOS,
  SPEEDS,
  clock,
  decadeLabel,
  fmtAmps,
  fmtCps,
  fmtF,
  fmtPcm,
  fmtPower,
  fmtSur,
  rhoSince,
  sample,
  speedLabel,
  statusLine,
  tempRange,
  yLog,
  type Sample,
  type Scenario,
  type Speed,
} from "./plantModel/board";

const KEEP = 240; // samples on the chart: one every 0.25 s of your time, so the window is a minute of yours

/**
 * The live plant: a reference 4-loop PWR on a control board, running in real time (or faster). Everything shown
 * comes from plantModel/model.ts; this file only draws it and passes the levers through. It does not touch the
 * shift's run state, so nothing here moves the bench, the save or the frozen simulation.
 */
export function LivePlant({ onBack, colorSafe = false }: { onBack: () => void; colorSafe?: boolean }) {
  const [scenario, setScenario] = useState<Scenario>("hzp");
  const plantRef = useRef<PlantState>(SCENARIOS[1].make());
  const baseRef = useRef(readings(plantRef.current).rho);
  const inputsRef = useRef<PlantInputs>({ rods: 0, boron: 0 });
  const [speed, setSpeedState] = useState<Speed>(1);
  const speedRef = useRef<Speed>(1);
  const samplesRef = useRef<Sample[]>([]);
  const [boron, setBoron] = useState<-1 | 0 | 1>(0);
  const [lever, setLever] = useState<-1 | 0 | 1>(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const lastTripRef = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let draw = 0;
    let sampleAcc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = plantRef.current;
      if (speedRef.current > 0) {
        stepPlant(s, inputsRef.current, dt * speedRef.current);
        sampleAcc += dt;
        if (sampleAcc >= 0.25) {
          sampleAcc = 0;
          samplesRef.current.push(sample(s));
          if (samplesRef.current.length > KEEP) samplesRef.current.shift();
        }
      }
      if (s.trip && lastTripRef.current !== s.trip.t) {
        lastTripRef.current = s.trip.t;
        inputsRef.current = { rods: 0, boron: inputsRef.current.boron };
        setLever(0);
        setMsg(`Reactor trip: ${s.trip.cause}, at ${fmtPower(s.trip.n * 100)}.`);
      }
      draw += dt;
      if (draw >= 0.1) {
        draw = 0;
        setTick((t) => (t + 1) % 1e6);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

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
    <div data-testid="live-plant" className="live-plant font-mono text-good">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-widest">LIVE PLANT · 4-LOOP PWR · 3411 MWt</p>
          <h2 className="mt-1 text-xl">Run the reference plant</h2>
        </div>
        <button type="button" className="btn-ghost" data-testid="lp-back" onClick={onBack}>
          Bench
        </button>
      </div>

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

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="tabular text-sm text-fg" data-testid="lp-clock">
          {clock(s.t)}
        </span>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Clock speed">
          {SPEEDS.map((v) => (
            <button
              key={v}
              type="button"
              data-testid={`lp-speed-${v}`}
              aria-pressed={speed === v}
              className={"rounded border px-2 py-1 " + (speed === v ? "border-good bg-good/15 text-fg" : "border-good/30 text-good/80")}
              onClick={() => setSpeed(v)}
            >
              {speedLabel(v)}
            </button>
          ))}
        </div>
      </div>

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

      <Chart samples={samplesRef.current} />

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
            <Hold testId="lp-rods-in" label="IN" active={lever === -1} onHold={(on) => pull(on ? -1 : 0)} />
            <Hold testId="lp-rods-out" label="OUT" active={lever === 1} disabled={s.rodsAuto} onHold={(on) => pull(on ? 1 : 0)} />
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
          power trips. It leaves out the flux shape and axial offset, the ΔT trips, pump trips, steam generator level,
          the Tavg mode of the steam dumps, and two-phase pressurizer physics. Teaching model, not a procedure.
        </p>
      </details>
    </div>
  );
}

function Annunciators({ items, colorSafe }: { items: ReturnType<typeof annunciators>; colorSafe: boolean }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-7" data-testid="lp-annunciators">
      {items.map((a) => {
        const on = a.on;
        const lit =
          a.kind === "trip"
            ? "border-bad bg-bad text-fg"
            : a.kind === "alarm"
              ? colorSafe
                ? "border-fg bg-fg text-bg"
                : "border-warn bg-warn text-bg"
              : "border-good bg-good/40 text-fg";
        return (
          <div
            key={a.id}
            data-testid={`lp-ann-${a.id}`}
            data-on={on ? "yes" : "no"}
            className={"flex min-h-8 items-center justify-center border px-1 py-1 text-center text-[9px] leading-tight " + (on ? lit : "border-good/20 text-good/35")}
          >
            {on && a.kind !== "status" ? "■ " : ""}
            {a.label}
          </div>
        );
      })}
    </div>
  );
}

function Chart({ samples }: { samples: readonly Sample[] }) {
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
    const left = 34;
    const top1 = 6;
    const h1 = h * 0.55 - 14;
    const top2 = h * 0.55 + 12;
    const h2 = h - top2 - 6;
    g.font = "9px ui-monospace, monospace";
    g.fillStyle = "rgba(107,143,113,0.7)";
    g.strokeStyle = "rgba(107,143,113,0.18)";
    g.lineWidth = 1;
    for (let d = LOG_MIN; d <= 0; d += 2) {
      const y = yLog(d, top1, h1);
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(w, y);
      g.stroke();
      g.fillText(decadeLabel(d), 2, y + 3);
    }
    const tr = tempRange(samples);
    for (const f of [tr.lo, (tr.lo + tr.hi) / 2, tr.hi]) {
      const y = top2 + h2 * (1 - (f - tr.lo) / (tr.hi - tr.lo));
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(w, y);
      g.stroke();
      g.fillText(`${f.toFixed(0)}°F`, 2, y + 3);
    }
    if (samples.length < 2) return;
    const x = (i: number) => left + ((w - left) * i) / (KEEP - 1);
    const off = KEEP - samples.length;
    const line = (color: string, y: (s: Sample) => number, dash: number[] = []) => {
      g.strokeStyle = color;
      g.lineWidth = 1.6;
      g.setLineDash(dash);
      g.beginPath();
      samples.forEach((s, i) => (i ? g.lineTo(x(i + off), y(s)) : g.moveTo(x(i + off), y(s))));
      g.stroke();
      g.setLineDash([]);
    };
    line("#c4783a", (s) => yLog(s.logN, top1, h1));
    const yT = (f: number) => top2 + h2 * (1 - (f - tr.lo) / (tr.hi - tr.lo));
    line("rgba(181,164,140,0.8)", (s) => yT(s.trefF), [4, 3]);
    line("#6b8f71", (s) => yT(s.tavgF));
  }, [samples, samples.length, samples.at(-1)?.t]);
  return (
    <figure className="mt-3 border border-good/30 bg-black/20 p-1">
      <canvas ref={ref} data-testid="lp-chart" className="block h-40 w-full" aria-label="Strip chart: power on a log scale above, Tavg and Tref below" role="img" />
      <figcaption className="px-1 pb-0.5 text-[10px] text-good/60">
        <span className="text-accent">━ power (log)</span> · <span className="text-good">━ Tavg</span> · <span className="text-muted">┅ Tref</span> · last minute of your time
      </figcaption>
    </figure>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3">
      <p className="text-[10px] tracking-widest text-good/70">{title.toUpperCase()}</p>
      <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">{children}</div>
    </div>
  );
}

function Read({ k, v, sub, id, warn }: { k: string; v: string; sub?: string; id: string; warn?: boolean }) {
  return (
    <div className="rounded-md border border-border bg-surface px-2 py-1.5" data-testid={id}>
      <div className="text-[10px] text-subtle">{k}</div>
      <div className={"tabular text-sm " + (warn ? "text-warn" : "text-fg")}>{v}</div>
      {sub ? <div className="tabular text-[10px] text-subtle">{sub}</div> : null}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border border-good/30 px-3 py-2">
      <p className="text-xs tracking-widest">{title.toUpperCase()}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** A press-and-hold lever: moves while held (pointer, or Space/Enter), stops on release. */
function Hold({ label, testId, active, disabled, onHold }: { label: string; testId: string; active: boolean; disabled?: boolean; onHold: (on: boolean) => void }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      disabled={disabled}
      className={"btn-ghost flex-1 touch-none select-none " + (active ? "border-good bg-good/20 text-fg" : "")}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onLostPointerCapture={() => onHold(false)}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          onHold(true);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") onHold(false);
      }}
      onBlur={() => onHold(false)}
    >
      Rods {label}
    </button>
  );
}
