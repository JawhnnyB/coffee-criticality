#!/usr/bin/env node
// The live MSR (src/game/plantModel/msr.ts) held to ORNL's Molten-Salt Reactor Experiment and to the physics worked by
// hand: the delayed neutrons the circulating salt carries out of the core (0.212 % measured), the precursors' return
// after the pump starts, the full-load heat balance at the measured heat-exchanger and radiator UA, the nuclear-mean
// temperatures and power coefficient, six-group kinetics, the reactor following the radiator with no rods, the
// temperature servo's tests, stability by power level, xenon with stripping, the pump trip, load scram, scram, drain
// and the interlocks. Sources: docs/audit/2026-11-29-msr/README.md.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-msr-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "msr.mjs");
writeFileSync(entry, `export * from ${JSON.stringify(join(root, "src/game/plantModel/msr.ts"))};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const near = (a, x, tol, msg) => assert.ok(Math.abs(a - x) <= tol, `${msg}: ${a} vs ${x} ± ${tol}`);
const HOLD = { reg: 0, shim: 0, doors: 0 };
const run = (s, seconds, opts = { freezePoisons: true }, inp = HOLD) => M.stepMsr(s, inp, seconds, opts);
const R = (s) => M.msrReadings(s);

/** Inhour, stationary fuel: ρ = Λω + Σ βᵢ ω/(ω + λᵢ). */
const inhour = (omega) => M.MSR_LAMBDA * omega + M.MSR_GROUPS.reduce((a, g) => a + (g.beta * omega) / (omega + g.lambda), 0);
const omegaFor = (rho) => {
  let lo = 1e-6;
  let hi = 10;
  for (let i = 0; i < 100; i++) {
    const m = Math.sqrt(lo * hi);
    if (inhour(m) > rho) hi = m;
    else lo = m;
  }
  return Math.sqrt(lo * hi);
};
/** A stationary-fuel zero-power core, just critical. */
function stationaryZero() {
  const s = M.msrPresetZero();
  M.msrAct(s, { kind: "fuelPump", on: false });
  s.fuelPumpFlow = 0;
  s.flow = 0;
  s.c = M.precursorsSteady(s.n, 0);
  s.rods[0] = M.criticalReg(s);
  return s;
}

/* ------------------------------------------------------------- the data */

test("delayed neutrons, generation time and the loops are the MSRE's", () => {
  near(M.MSR_BETA, 0.00666, 1e-5, "Σβ, U-235, effective with the fuel stationary (ORNL-4233 Table 2)");
  assert.equal(M.MSR_LAMBDA, 2.4e-4);
  const loop = M.FUEL_CELLS.reduce((a, c) => a + c.tau, 0);
  near(loop, 25.19, 0.02, "fuel loop time (Kerlin: 8.46 + 16.73 s)");
  const core = M.FUEL_CELLS.filter((c) => c.part === "core").reduce((a, c) => a + c.tau, 0);
  near(core, 8.46, 1e-9, "core channels");
  // the salt spends about two thirds of the loop in the vessel (benchmark volume table)
  const vessel = M.FUEL_CELLS.filter((c) => ["lower head", "core", "upper head", "downcomer"].includes(c.part)).reduce((a, c) => a + c.tau, 0);
  near(vessel / loop, 0.78, 0.01, "share of the loop inside the vessel");
  near(M.COOL_CELLS.reduce((a, c) => a + c.tau, 0), 21.48, 0.01, "coolant loop time");
});

test("circulating the salt costs 0.212 % (the one fitted number), and stopping it gives it back", () => {
  near(M.circulationLossPcm(1), 212, 5, "loss at full flow, pcm (measured 212 ± 4)");
  near(M.circulationLossPcm(0), 0, 1e-6, "stationary");
  const half = M.circulationLossPcm(0.5);
  assert.ok(half > 120 && half < 200, `half flow loses less: ${half.toFixed(0)} pcm`);
});

/* ------------------------------------------------------------ steady states */

test("the three starting points hold still for half an hour", () => {
  for (const [name, mk, tol] of [
    ["zero power", M.msrPresetZero, 0.02],
    ["1 MW, Run", M.msrPresetLow, 0.02],
    ["full load, Run", M.msrPresetFull, 0.02],
  ]) {
    const s = mk();
    const r0 = R(s);
    run(s, 1800);
    const r = R(s);
    near(r.powerMW / r0.powerMW, 1, tol, `${name}: power`);
    near(r.tOut, r0.tOut, 1, `${name}: outlet °F`);
    assert.equal(s.scram, null);
    assert.equal(s.loadScram, null);
  }
});

test("full load: the radiator takes about 7.5 MW with the outlet at 1210 °F, at the measured exchanger and radiator", () => {
  const s = M.msrPresetFull();
  const r = R(s);
  // heat balance said 8.0 MW, isotopic analysis 7.34; the measured UAs give
  assert.ok(r.powerMW > 7.2 && r.powerMW < 8.2, `full load ${r.powerMW.toFixed(2)} MW`);
  near(r.tOut, 1210, 0.1, "outlet");
  assert.ok(r.tOut - r.tIn > 30 && r.tOut - r.tIn < 40, `core rise ${(r.tOut - r.tIn).toFixed(1)} °F (Kerlin, 8 MW: 1170 → 1210)`);
  near(r.qRad, r.powerMW, 0.01, "radiator takes it all");
  // coolant: about 60 °F across the radiator, near 1010 → 1070
  assert.ok(r.coolCold > 990 && r.coolCold < 1030 && r.coolHot > 1050 && r.coolHot < 1090, `coolant ${r.coolCold.toFixed(0)} → ${r.coolHot.toFixed(0)} °F`);
  // the regulating rod's whole swing from zero power to full load: the "normal 6-inch travel range"
  const z = M.msrPresetZero();
  const swing = s.rods[0] - z.rods[0];
  assert.ok(swing > 4 && swing < 9, `regulating rod moves ${swing.toFixed(1)} in from zero power to full`);
});

test("nuclear-mean temperatures: the salt 0.7–0.8 of the way up, the graphite about 35 °F above it, and a small negative power coefficient", () => {
  const s = M.msrPresetFull();
  const r = R(s);
  const frac = (r.fuelNuc - r.tIn) / (r.tOut - r.tIn);
  assert.ok(frac > 0.7 && frac < 0.8, `fuel nuclear mean at ${frac.toFixed(2)} of the rise (ORNL: 0.76)`);
  const dg = r.graphiteNuc - r.fuelNuc;
  // ORNL: 44 °F at 10 MW, so about 33 at this power
  assert.ok(dg > 28 && dg < 40, `graphite ${dg.toFixed(1)} °F above the salt`);
  // with the outlet held, going from zero power to full: ORNL −0.006 to −0.008 %/MW
  const pc = (r.rho.fuel + r.rho.graphite - (M.COEF.fuelPcmF + M.COEF.graphitePcmF) * (M.MSR.tOutF - M.T_REF)) / 1e3 / r.powerMW;
  assert.ok(pc < -0.004 && pc > -0.009, `power coefficient ${pc.toFixed(4)} %/MW`);
});

/* ------------------------------------------------------------- kinetics */

test("stationary fuel: the stable period matches the MSRE's own six-group inhour equation", () => {
  for (const pcm of [30, 100, -200]) {
    const s = stationaryZero();
    // just critical with the source in means a few pcm below zero: that counts too
    const base = R(s).rho.total;
    // the slowest group lives 80 s: give the period a few of those to settle
    run(s, pcm === 30 ? 900 : 300, { freezePoisons: true, extraPcm: pcm });
    const want = omegaFor((pcm + base) / 1e5);
    const got = s.sur / 26.06;
    if (pcm > 0) near(got / want, 1, 0.03, `+${pcm} pcm`);
    else assert.ok(got < 0 && got > -0.02, `${pcm} pcm: settles toward the source, ω ${got.toFixed(4)}`);
  }
});

test("stopping the fuel pump at zero power returns the 212 pcm: power climbs on the period that much reactivity gives", () => {
  const s = M.msrPresetZero();
  M.msrAct(s, { kind: "fuelPump", on: false });
  run(s, 120);
  const want = omegaFor(M.circulationLossPcm(1) / 1e5);
  near(s.sur / 26.06 / want, 1, 0.08, "period after the pump stops");
  // about 17 s
  assert.ok(1 / (s.sur / 26.06) > 14 && 1 / (s.sur / 26.06) < 22, `period ${(26.06 / s.sur).toFixed(1)} s`);
});

test("starting the pump: power falls as precursors are swept out, then the first of them come back round, about 13 s on", () => {
  const s = stationaryZero();
  M.msrAct(s, { kind: "fuelPump", on: true });
  let prev = Math.log(s.n);
  const rate = [];
  for (let t = 1; t <= 40; t++) {
    run(s, 1);
    const l = Math.log(s.n);
    rate.push(l - prev);
    prev = l;
  }
  // the fall is steepest, then eases as the salt that left the core returns (ORNL-4233: about 13 s)
  let iMin = 0;
  for (let i = 1; i < rate.length; i++) if (rate[i] < rate[iMin]) iMin = i;
  assert.ok(iMin + 1 >= 8 && iMin + 1 <= 15, `fall steepest at ${iMin + 1} s`);
  const back = rate.findIndex((x, i) => i > iMin && x > 0);
  assert.ok(back + 1 >= 14 && back + 1 <= 25, `power turns back up at ${back + 1} s`);
});

/* ------------------------------------------------------------- following the load */

test("the reactor follows the radiator with no rod motion: 2 MW to full load in about a minute and a half", () => {
  const s = M.msrPreset({ mode: "start", doors: 0, blowers: 1, tSet: 1210, P: 2, xenon: true, shims: 40 });
  const reg = s.rods[0];
  s.doors = 1;
  s.blowers = 2;
  let t90 = null;
  let lo = 1e9;
  let hi = 0;
  for (let t = 5; t <= 600; t += 5) {
    run(s, 5);
    const r = R(s);
    lo = Math.min(lo, r.tOut);
    hi = Math.max(hi, r.tOut);
    if (t90 === null && r.powerMW > 2 + 0.9 * (r.qRad - 2) && t > 10) t90 = t;
  }
  assert.equal(s.rods[0], reg, "no rod moved");
  // ORNL saw about 50 s for 2 → 7 MW; the model's exchanger, at its measured UA, cools the salt about 10 °F a pass
  assert.ok(t90 > 50 && t90 < 150, `90 % of the new load at ${t90} s`);
  assert.ok(R(s).powerMW > 7, `ends at ${R(s).powerMW.toFixed(2)} MW`);
  assert.ok(hi - lo < 12, `outlet moves ${(hi - lo).toFixed(1)} °F with nobody steering`);
});

test("the temperature servo: holds the outlet while the load rises, follows a setpoint change, and rides a 25 °F error", () => {
  // raise the load from 1 MW to full under the servo
  let s = M.msrPresetLow();
  s.blowers = 2;
  let dev = 0;
  for (let t = 1; t <= 900; t++) {
    run(s, 1, { freezePoisons: true }, { reg: 0, shim: 0, doors: 1 });
    dev = Math.max(dev, Math.abs(R(s).tOut - 1210));
  }
  assert.ok(R(s).powerMW > 7, `servo brought power up to ${R(s).powerMW.toFixed(2)} MW`);
  assert.ok(dev < 10, `outlet held within ${dev.toFixed(1)} °F`);
  // setpoint 1210 → 1225 at 5 °F/min: "a change of about 1 MW in power followed it"
  s = M.msrPresetFull();
  const p0 = R(s).powerMW;
  M.msrAct(s, { kind: "setpoint", tF: 1225 });
  let pk = 0;
  for (let t = 1; t <= 600; t++) {
    run(s, 1);
    pk = Math.max(pk, R(s).powerMW);
  }
  assert.ok(pk - p0 > 0.5 && pk - p0 < 1.5, `power rose ${(pk - p0).toFixed(2)} MW while the setpoint moved`);
  near(R(s).tOut, 1225, 1, "outlet on the new setpoint");
  // a sudden 25 °F drop: ORNL saw power go from 7.1 to about 1.5 MW before it recovered
  s = M.msrPresetFull();
  s.tSet = s.tSetTarget = 1185;
  let pmin = 99;
  for (let t = 1; t <= 900; t++) {
    run(s, 1);
    pmin = Math.min(pmin, R(s).powerMW);
  }
  assert.ok(pmin > 0.8 && pmin < 3, `power dipped to ${pmin.toFixed(2)} MW`);
  near(R(s).tOut, 1185, 1, "and settled on the new setpoint");
  assert.equal(s.scram, null);
});

test("stability by power: slow and lightly damped at 1 MW, quicker and well damped at full load", () => {
  const response = (mk) => {
    const s = mk();
    M.msrAct(s, { kind: "mode", to: "start" });
    const p0 = R(s).powerMW;
    const ps = [];
    for (let t = 2; t <= 1200; t += 2) {
      run(s, 2, { freezePoisons: true, extraPcm: 10 });
      ps.push(R(s).powerMW / p0 - 1);
    }
    const peaks = [];
    const troughs = [];
    for (let i = 1; i < ps.length - 1; i++) {
      if (ps[i] > ps[i - 1] && ps[i] >= ps[i + 1]) peaks.push({ t: (i + 1) * 2, v: ps[i] });
      if (ps[i] < ps[i - 1] && ps[i] <= ps[i + 1]) troughs.push({ t: (i + 1) * 2, v: ps[i] });
    }
    return { peaks, troughs, end: ps.at(-1) };
  };
  const lo = response(M.msrPresetLow);
  const hi = response(M.msrPresetFull);
  // at 1 MW the first swing undershoots below where it started, then comes back: lightly damped, period of minutes
  assert.ok(lo.troughs[0].v < 0, `1 MW: undershoot to ${(lo.troughs[0].v * 100).toFixed(1)} %`);
  assert.ok(lo.peaks[1] && lo.peaks[1].t - lo.peaks[0].t > 300, `1 MW: ${lo.peaks[1]?.t - lo.peaks[0].t} s between peaks`);
  // at full load it peaks sooner and never dips below the start
  assert.ok(hi.peaks[0].t < lo.peaks[0].t, `full load peaks at ${hi.peaks[0].t} s, 1 MW at ${lo.peaks[0].t} s`);
  assert.ok(hi.troughs.length === 0 || hi.troughs[0].v > 0, "full load: no undershoot");
});

/* ------------------------------------------------------------- xenon */

test("xenon: stripped down to about 0.27 % at full power, and only a small rise after a shutdown", () => {
  const s = M.msrPresetFull();
  const eq = -R(s).xenonPcm;
  // 270 at 8 MW; at this load
  near(eq, 270 * (R(s).fissionMW / 8) * 1.02, 20, "equilibrium xenon, pcm (measured 0.26–0.28 %)");
  M.msrAct(s, { kind: "scram" });
  let pk = eq;
  let tPk = 0;
  for (let t = 600; t <= 12 * 3600; t += 600) {
    run(s, 600, {});
    const x = -R(s).xenonPcm;
    if (x > pk) {
      pk = x;
      tPk = t;
    }
  }
  // a water reactor's xenon would double or more; here the off-gas takes it as fast as it forms
  assert.ok(pk < 1.25 * eq, `peak ${pk.toFixed(0)} pcm at ${(tPk / 3600).toFixed(1)} h after the scram`);
  assert.ok(-R(s).xenonPcm < 0.5 * eq, `12 h later: ${(-R(s).xenonPcm).toFixed(0)} pcm`);
});

/* ------------------------------------------------------------- upsets */

test("fuel pump trip at full load: the servo drops out, natural circulation takes over, and the outlet stays under 1300 °F", () => {
  const s = M.msrPresetFull();
  M.msrAct(s, { kind: "fuelPump", on: false });
  let pk = 0;
  for (let t = 1; t <= 600; t++) {
    run(s, 1);
    pk = Math.max(pk, R(s).tOut);
  }
  const r = R(s);
  assert.equal(s.mode, "start");
  assert.equal(s.scram, null);
  assert.ok(pk < 1300, `outlet peaked at ${pk.toFixed(0)} °F`);
  assert.ok(r.flowPct > 8 && r.flowPct < 25, `natural circulation ${r.flowPct.toFixed(1)} %`);
  assert.ok(r.tOut - r.tIn > 100, `core rise ${(r.tOut - r.tIn).toFixed(0)} °F on the slow salt`);
});

test("load scram: the doors drop shut, the salt warms and power falls away with no rods moved by hand", () => {
  const s = M.msrPresetFull();
  M.msrAct(s, { kind: "mode", to: "start" });
  const reg = s.rods[0];
  M.msrAct(s, { kind: "loadScram" });
  run(s, 12);
  assert.equal(s.doors, 0, "doors shut within 12 s");
  run(s, 300);
  const r = R(s);
  assert.ok(r.powerMW < 1, `power ${r.powerMW.toFixed(2)} MW`);
  assert.ok(r.tOut < 1300 && r.tOut > 1210, `outlet ${r.tOut.toFixed(0)} °F`);
  assert.equal(s.rods[0], reg);
  assert.equal(s.scram, null);
});

test("scram: three rods on the seat in 0.8 s, and the core at least 3.5 % shutdown at 1200 °F", () => {
  const s = M.msrPresetFull();
  M.msrAct(s, { kind: "scram" });
  run(s, 0.85);
  for (const x of s.rods) near(x, 0, 1e-9, "rod on the seat");
  const z = M.msrPresetZero();
  z.rods = [0, 0, 0];
  const margin = -(R(z).rho.total - M.circulationLossPcm(1));
  assert.ok(margin > 3500, `shutdown margin ${margin.toFixed(0)} pcm (design: 3.5 % or more)`);
});

test("drain: the rods drop, the freeze valve thaws for 5 minutes, then the salt leaves and takes the core far subcritical", () => {
  const s = M.msrPresetFull();
  M.msrAct(s, { kind: "drain" });
  assert.ok(s.scram && s.drain && !s.fuelPump);
  run(s, 290, {});
  assert.equal(s.drained, 0, "still thawing");
  run(s, 610, {});
  near(s.drained, 1, 1e-9, "drained");
  assert.ok(R(s).rho.total < -30000, "far subcritical");
  assert.equal(s.flow, 0);
});

/* ------------------------------------------------------------- interlocks and trips */

test("interlocks: withdrawal stops at a 10 s period by hand; Run needs 1 MW and the pump; trips at 15 MW, 1 s and 1300 °F", () => {
  // hold the regulating rod out from 10 W
  let s = M.msrPresetZero();
  for (let t = 0; t < 60; t++) run(s, 1, { freezePoisons: true }, { reg: 1, shim: 0, doors: 0 });
  assert.match(M.msrRodBlock(s), /period under 10 s/);
  near(26.06 / s.sur, 10, 1.5, "the period it holds at");
  // Run refused at zero power
  assert.match(M.msrAct(s, { kind: "mode", to: "run" }) ?? "", /1 MW/);
  // keep holding: the period carries power to the flux scram
  for (let t = 0; t < 200 && !s.scram; t++) run(s, 1, { freezePoisons: true }, { reg: 1, shim: 0, doors: 0 });
  assert.equal(s.scram?.cause, "flux above 15 MW");
  // a big step: the 1 s period scram
  s = M.msrPresetZero();
  run(s, 2, { freezePoisons: true, extraPcm: 600 });
  assert.equal(s.scram?.cause, "period shorter than 1 s");
  // outlet above 1300 °F: rods and drain
  s = M.msrPresetLow();
  M.msrAct(s, { kind: "mode", to: "start" });
  M.msrAct(s, { kind: "loadScram" });
  // a slow reactivity ramp (1 pcm/s) with nowhere for the heat to go
  for (let t = 0; t < 3600 && !s.scram; t += 5) run(s, 5, { freezePoisons: true, extraPcm: Math.min(1200, t) });
  assert.equal(s.scram?.cause, "core outlet above 1300 °F");
  assert.ok(s.drain, "and the drain started");
});

test("the radiator's load scram catches cold salt before it freezes", () => {
  // scram at full load with the doors open: decay heat can't keep the radiator salt warm
  const s = M.msrPresetFull();
  M.msrAct(s, { kind: "scram" });
  let minOut = 1e9;
  for (let t = 0; t < 1800; t += 5) {
    run(s, 5, {});
    minOut = Math.min(minOut, R(s).radOut);
  }
  assert.ok(s.loadScram, "load scram came in");
  assert.match(s.loadScram.cause, /900/);
  assert.equal(s.radFrozen, false);
  assert.ok(minOut > M.MSR.liquidusCoolF, `radiator salt bottomed at ${minOut.toFixed(0)} °F`);
});

test("energy: what the salt stores changes by exactly what fission and decay put in less what the radiator took", () => {
  const s = M.msrPresetFull();
  const e0 = M.msrStoredEnergy(s);
  s.eIn = 0;
  s.eOut = 0;
  M.msrAct(s, { kind: "fuelPump", on: false });
  run(s, 300);
  M.msrAct(s, { kind: "fuelPump", on: true });
  s.blowers = 1;
  run(s, 300);
  const dE = M.msrStoredEnergy(s) - e0;
  near(dE, s.eIn - s.eOut, 1e-6 * s.eIn, "MJ");
});
