#!/usr/bin/env node
// The live pebble bed (src/game/plantModel/pebble.ts) held to China's HTR-10 and to the physics worked by hand: the
// benchmark's delayed neutrons, generation time and temperature coefficients, the full-power heat balance, six-group
// kinetics, power following the helium flow, the 2003 blower trip at 3 MW with the scram bypassed (shut down by itself,
// critical again about an hour later, settling where the cavity cooling carries the heat), the two rod-withdrawal
// tests without scram, scram and shutdown margin, xenon, the trips, the inhibit, the test switch, and the energy books.
// Sources: docs/audit/2026-11-30-pebble/README.md.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-pebble-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "pebble.mjs");
writeFileSync(
  entry,
  `export * from ${JSON.stringify(join(root, "src/game/plantModel/pebble.ts"))};\nexport * from ${JSON.stringify(join(root, "src/game/plantModel/pebbleBoard.ts"))};\nexport { kineticsStepWith, precursorsWith } from ${JSON.stringify(join(root, "src/game/plantModel/core.ts"))};`,
);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const H = await import(out);
const near = (a, x, tol, msg) => assert.ok(Math.abs(a - x) <= tol, `${msg}: ${a} vs ${x} ± ${tol}`);
const HOLD = { rods: 0, blower: 0 };
const R = (s) => H.htrReadings(s);

/** Inhour: ρ = Λω + Σ βᵢ ω/(ω + λᵢ). */
const inhour = (omega) => H.HTR_LAMBDA * omega + H.HTR_GROUPS.reduce((a, g) => a + (g.beta * omega) / (omega + g.lambda), 0);
const omegaFor = (rho) => {
  let lo = 1e-7;
  let hi = 10;
  for (let i = 0; i < 100; i++) {
    const m = Math.sqrt(lo * hi);
    if (inhour(m) > rho) hi = m;
    else lo = m;
  }
  return Math.sqrt(lo * hi);
};

/**
 * The demonstrations started at 3 MW with the test switch on. Run one: `extra(t)` is reactivity added (a rod pulled by
 * the test), the blower trips at `tripAt` seconds, or when power first passes 120 % of the start if `tripAt` is null.
 */
function demo({ seconds, extra = () => 0, tripAt = 0, dt = 0.5, every = 0 }) {
  const s = H.htrPresetTest();
  H.htrAct(s, { kind: "bypass", on: true });
  const p0 = R(s).powerMW;
  let tripped = tripAt === 0 ? 0 : null;
  if (tripAt === 0) H.htrAct(s, { kind: "blowerTrip" });
  const trace = [];
  let maxFuel = 0;
  for (let t = dt; t <= seconds + 1e-9; t = +(t + dt).toFixed(3)) {
    H.stepHtr(s, HOLD, dt, { extraPcm: extra(t) });
    const r = R(s);
    maxFuel = Math.max(maxFuel, r.maxFuel);
    if (tripped === null && (tripAt === null ? r.powerMW > 1.2 * p0 : t >= tripAt)) {
      tripped = t;
      H.htrAct(s, { kind: "blowerTrip" });
    }
    if (!every || Math.abs(t / every - Math.round(t / every)) < 1e-9) trace.push({ t, p: r.powerMW / p0, rho: r.rho.total + extra(t), r });
  }
  return { s, p0, trace, maxFuel, tripped };
}
/** Local maxima of power after `after` seconds, as [t, fraction of the start]. */
function peaks(trace, after) {
  const out = [];
  for (let i = 1; i < trace.length - 1; i++) {
    const a = trace[i];
    if (a.t > after && a.p > trace[i - 1].p && a.p >= trace[i + 1].p) out.push([a.t, a.p]);
  }
  return out;
}

/* ------------------------------------------------------------- the data */

test("delayed neutrons, generation time, coefficients and rods are the benchmark's", () => {
  near(H.HTR_BETA, 0.00726, 1e-9, "β (IAEA-TECDOC-1694)");
  near(H.HTR_GROUPS.reduce((a, g) => a + g.beta, 0), 0.00726, 1e-9, "the six groups sum to β");
  assert.equal(H.HTR_LAMBDA, 0.00168, "Λ, s (TECDOC-1694)");
  assert.deepEqual({ ...H.COEF }, { fuelPcmK: -2.13, modPcmK: -16.2, reflPcmK: 7.71 }, "fuel, moderator, reflector, pcm/K (TECDOC-1694)");
  assert.equal(H.RODS.worth, 15870, "ten rods, 15.87 % Δk/k (MCNP6)");
  assert.equal(H.RODS.speed, 1, "1 cm/s (Lang & Dong)");
  assert.equal(H.HTR.ratedMW, 10);
  assert.equal(H.HTR.heliumKgS, 4.32);
  assert.equal(H.HTR.tInC, 250);
  assert.equal(H.HTR.tOutC, 700);
  assert.equal(H.HTR.bedShare, 0.87, "87 % of the helium through the bed (TECDOC-1694)");
  // the rated flow carries the rated heat between 250 and 700 °C
  near(H.HTR.heliumKgS * H.HTR.cpHe * (H.HTR.tOutC - H.HTR.tInC), 10.1, 0.05, "4.32 kg/s × 5.193 kJ/kg·K × 450 K, MW");
  // the bank's S-curve: half its worth at half stroke, most of it in the middle
  near(H.rodWorth(H.RODS.stroke / 2), -H.RODS.worth / 2, 1e-6, "half worth at mid-stroke");
  near(H.rodWorth(H.RODS.stroke), -H.RODS.worth, 1e-6, "full worth fully in");
});

/* ------------------------------------------------------------- steady states */

test("full power: 10 MW into the helium, 250 °C in and about 700 °C out, about 200 kW to the cavity panels", () => {
  const s = H.htrPresetFull();
  const r = R(s);
  near(r.powerMW, 10, 1e-6, "power");
  near(r.tOut, 700, 12, "core outlet, °C");
  near(r.tIn, 250, 0.5, "core inlet, °C");
  // heat books: what the solids give the helium plus what the cavity takes is the power
  near(r.qGas + r.qRccsKW / 1000, r.powerMW, 1e-3, "gas + cavity = power");
  // the helium's own temperature rise carries it (the 1 % the cold gas gives the vessel on its way down aside)
  near((H.HTR.heliumKgS * H.HTR.cpHe * (r.tOut - r.tIn)) / r.qGas, 1, 0.02, "ṁ·cp·ΔT over the heat to the gas");
  assert.ok(r.qRccsKW > 150 && r.qRccsKW < 250, `cavity cooling ${r.qRccsKW} kW`);
  // fuel a little over the pebble graphite; the hottest fuel well inside the 1230 °C limit
  near(r.tFuelNuc - r.tModNuc, 25, 3, "fuel over moderator, K (PKBENCH: 853 over 827.6)");
  assert.ok(r.maxFuel > 750 && r.maxFuel < 1000, `max fuel ${r.maxFuel}`);
  // reactor critical on the rods with xenon in, the bank about a fifth of the way in
  assert.ok(r.rodInCm > 20 && r.rodInCm < 80, `rods ${r.rodInCm} cm in`);
  assert.ok(r.xenonPcm < -1500 && r.xenonPcm > -2500, `xenon ${r.xenonPcm}`);
});

test("the three starting points hold still for half an hour", () => {
  for (const [name, make] of [
    ["full", H.htrPresetFull],
    ["test", H.htrPresetTest],
    ["zero", H.htrPresetZero],
  ]) {
    const s = make();
    const a = R(s);
    H.stepHtr(s, HOLD, 1800, { freezePoisons: true });
    const z = R(s);
    near(z.powerMW / a.powerMW, 1, 0.002, `${name}: power`);
    near(z.tOut, a.tOut, 0.2, `${name}: outlet`);
    near(z.tRefl, a.tRefl, 0.2, `${name}: reflector`);
    near(z.tVessel, a.tVessel, 0.2, `${name}: vessel`);
    assert.equal(s.scram, null, `${name}: no scram`);
  }
  const t = R(H.htrPresetTest());
  near(t.powerMW, 3, 1e-6, "test preset: 3 MW");
  near(t.flowPct, 33.3, 0.1, "at a third of the flow");
  near(R(H.htrPresetZero()).powerMW, 1e-3, 1e-9, "zero preset: 1 kW");
});

/* ------------------------------------------------------------- kinetics */

test("hot zero power: a step of reactivity gives the period of the benchmark's own six-group inhour equation", () => {
  for (const pcm of [50, 100]) {
    const s = H.htrPresetZero();
    const base = R(s).rho.total; // the source's fraction of a pcm
    H.stepHtr(s, HOLD, 150, { freezePoisons: true, extraPcm: pcm });
    const r = R(s);
    assert.ok(Math.abs(r.rho.total - base) < 3, `feedback still small at ${(r.powerMW * 1e3).toFixed(1)} kW: ${r.rho.total - base} pcm`);
    const want = omegaFor((pcm + base) / 1e5);
    near(s.sur / 26.06 / want, 1, 0.05, `+${pcm} pcm: ω ${s.sur / 26.06} vs inhour ${want}`);
  }
});

test("with no feedback at all, point kinetics caps the rod tests' first peaks: 152 % for 1 mk in 20 s, 173 % for 5 mk in 128 s", () => {
  // the measured peaks (149 % at 22 s, 241 % at 30 s; Jun et al.) are at or past what the ramps can give with no feedback,
  // so the ex-core chambers beside the pulled rod read high, or the rod's worth came out faster than a straight ramp
  for (const [pcm, dur, at, want] of [
    [100, 20, 22, 1.52],
    [498, 128, 30, 1.73],
  ]) {
    let n = 1;
    const c = H.precursorsWith(H.HTR_GROUPS, H.HTR_LAMBDA, 1);
    const h = 0.01;
    for (let t = h; t <= at + 1e-9; t += h) n = H.kineticsStepWith(H.HTR_GROUPS, H.HTR_LAMBDA, n, c, Math.min(pcm, (pcm * t) / dur) / 1e5, h, 0);
    near(n, want, 0.01, `${pcm} pcm over ${dur} s, power at ${at} s`);
  }
});

/* ------------------------------------------------------------- the demonstrations */

test("blower trip at 3 MW with the scram bypassed: shut down by itself, critical again in about an hour, then settling", () => {
  const d = demo({ seconds: 4 * 3600, dt: 0.5 });
  const at = (t) => d.trace.find((x) => x.t >= t);
  assert.ok(at(300).p < 0.1, `power at 5 minutes ${at(300).p}`);
  // subcritical while the heat soaks outward, then the reflector and the cooling bed give it back
  const firstPositive = d.trace.find((x) => x.t > 600 && x.rho > 0);
  assert.ok(firstPositive && firstPositive.t > 2000 && firstPositive.t < 4500, `reactivity back above zero at ${firstPositive?.t} s`);
  // the power itself comes back an hour or so later still, climbing from the source level (measured recriticality 4075 s)
  const fisBack = d.trace.find((x) => x.t > 600 && x.r.fissionMW > 0.01 * d.p0);
  assert.ok(fisBack && fisBack.t > 3300 && fisBack.t < 4800, `fission power back above 1 % of the start at ${fisBack?.t} s`);
  const pk = peaks(d.trace, 1800);
  assert.ok(pk.length >= 2, "swings");
  // measured: first return peak about 25 % of the start near 4325 s (TECDOC-1694; Hu et al.)
  assert.ok(pk[0][0] > 2500 && pk[0][0] < 6000, `first return peak at ${pk[0][0]} s`);
  assert.ok(pk[0][1] > 0.1 && pk[0][1] < 0.5, `first return peak ${pk[0][1]}`);
  assert.ok(pk[1][1] < pk[0][1], "the second swing smaller");
  assert.ok(d.maxFuel < H.HTR.fuelLimitC, `max fuel ${d.maxFuel} under the 1230 °C limit`);
  // four hours on: a few hundred kW, about what the cavity panels carry off (the test settled near 200 kW)
  const end = d.trace.at(-1).r;
  assert.ok(end.powerMW > 0.05 && end.powerMW < 0.3, `power at 4 h ${end.powerMW} MW`);
  assert.ok(end.qRccsKW > 100 && end.qRccsKW < 300, `cavity ${end.qRccsKW} kW`);
  assert.equal(d.s.scram, null, "no scram: the test switch was on");
});

test("rod withdrawal without scram, 1 mk in 20 s: power up a third, the blower trips, feedback shuts it down", () => {
  // Jun et al.: 3.315 MW, 1 mk in 20 s, circulator tripped at 120 %; measured peak 149 % at 22 s, return peak 25 % at 4200 s
  const d = demo({ seconds: 6000, extra: (t) => Math.min(100, 5 * t), tripAt: null, dt: 0.1, every: 1 });
  assert.ok(d.tripped > 5 && d.tripped < 25, `blower trip at ${d.tripped} s`);
  const first = d.trace.filter((x) => x.t < 300).reduce((a, x) => (x.p > a.p ? x : a));
  assert.ok(first.t > 15 && first.t < 35, `first peak at ${first.t} s`);
  assert.ok(first.p > 1.2 && first.p < 1.55, `first peak ${first.p}`);
  assert.ok(d.trace.find((x) => x.t >= 300).p < 0.1, "under 10 % by 5 minutes");
  const back = peaks(d.trace, 1800)[0];
  assert.ok(back[0] > 3000 && back[0] < 5500, `return peak at ${back[0]} s`);
  assert.ok(back[1] > 0.1 && back[1] < 0.5, `return peak ${back[1]}`);
});

test("rod withdrawal without scram, 5 mk over 128 s: higher, still turned round by feedback inside a minute", () => {
  const d = demo({ seconds: 900, extra: (t) => Math.min(498, (498 * t) / 128), tripAt: null, dt: 0.1, every: 1 });
  const first = d.trace.filter((x) => x.t < 300).reduce((a, x) => (x.p > a.p ? x : a));
  assert.ok(first.t > 20 && first.t < 60, `first peak at ${first.t} s`);
  assert.ok(first.p > 1.25 && first.p < 1.75, `first peak ${first.p} (measured 241 %; the no-feedback cap is 173 %)`);
  assert.ok(d.trace.find((x) => x.t >= 300).p < 0.15, "power down again by 5 minutes, with the rod still out");
  assert.ok(d.maxFuel < 900, `max fuel ${d.maxFuel}`);
});

test("power follows the helium: blower to half with the rods still, and the core settles near half power at the same outlet", () => {
  const s = H.htrPresetFull();
  s.blowerSet = 0.5;
  H.stepHtr(s, HOLD, 1800, { freezePoisons: true });
  const r = R(s);
  assert.equal(s.scram, null);
  assert.ok(r.powerMW > 4.5 && r.powerMW < 6, `power ${r.powerMW}`);
  near(r.tOut, R(H.htrPresetFull()).tOut, 15, "outlet held by the temperature coefficient");
  // and back up
  s.blowerSet = 1;
  H.stepHtr(s, HOLD, 1800, { freezePoisons: true });
  near(R(s).powerMW, 10, 0.3, "back to full power");
});

/* ------------------------------------------------------------- protection */

test("scram: the bank falls in 8 s, power drops to decay heat, and the core stays shut down cold and clean", () => {
  const s = H.htrPresetFull();
  H.htrAct(s, { kind: "scram" });
  H.stepHtr(s, HOLD, 10);
  const r = R(s);
  assert.equal(s.rodIn, H.RODS.stroke, "all in");
  assert.ok(r.rho.total < -10000, `hot shutdown ${r.rho.total}`);
  assert.ok(r.powerMW < 0.7 && r.decayMW > 0.3, `decay heat ${r.decayMW} of ${r.powerMW} MW`);
  // cold (20 °C), no xenon, every rod in: still shut down by several per cent
  const c = H.htrPreset({ n: 1e-6, flow: 0.3, xenonAt: 0 });
  c.rodIn = H.RODS.stroke;
  c.tm = c.tm.map(() => 20);
  c.tf = c.tf.map(() => 20);
  c.tr = 20;
  const cold = H.htrReactivity(c).total;
  assert.ok(cold < -3000, `cold clean shutdown ${cold}`);
  // reset: the rods stay in
  assert.match(H.htrAct(s, { kind: "reset" }), /stay in/);
  H.stepHtr(s, HOLD, 5);
  assert.equal(s.rodIn, H.RODS.stroke);
});

test("xenon: about 1.9 % at full power, peaking near 2.9 % some seven hours after a shutdown", () => {
  const s = H.htrPresetFull();
  const x0 = R(s).xenonPcm;
  near(x0, -1900, 100, "equilibrium xenon");
  H.htrAct(s, { kind: "scram" });
  let pk = { x: 0, t: 0 };
  for (let t = 600; t <= 30 * 3600; t += 600) {
    H.stepHtr(s, HOLD, 600);
    const x = R(s).xenonPcm;
    if (x < pk.x) pk = { x, t };
  }
  assert.ok(pk.x < -2500 && pk.x > -3300, `peak ${pk.x}`);
  assert.ok(pk.t > 5 * 3600 && pk.t < 10 * 3600, `at ${pk.t / 3600} h`);
});

test("trips: 120 % power, the blower lost at power, the inlet over 350 °C with the feedwater off", () => {
  const a = H.htrPresetFull();
  H.stepHtr(a, HOLD, 60, { extraPcm: 200 });
  assert.equal(a.scram?.cause, "power above 120 %");
  const b = H.htrPresetFull();
  H.htrAct(b, { kind: "blowerTrip" });
  H.stepHtr(b, HOLD, 2);
  assert.equal(b.scram?.cause, "blower tripped at power");
  const c = H.htrPresetFull();
  assert.match(H.htrAct(c, { kind: "feed", on: false }), /stops taking heat/);
  for (let t = 0; t < 600 && !c.scram; t++) H.stepHtr(c, HOLD, 1);
  assert.equal(c.scram?.cause, "core inlet above 350 °C");
  assert.ok(c.scram.t > 10 && c.scram.t < 120, `inlet trip at ${c.scram.t} s`);
});

test("the inhibit stops withdrawal at a period under 30 s; the test switch lifts it and every automatic trip, but not the manual scram", () => {
  const s = H.htrPresetZero();
  H.stepHtr(s, { rods: -1, blower: 0 }, 1);
  assert.match(H.htrRodBlock(s), /period under 30 s/);
  const held = s.rodIn;
  H.stepHtr(s, { rods: -1, blower: 0 }, 2);
  assert.ok(s.rodIn >= held - 0.25, "held while the period is short");
  // inserting is never blocked
  H.stepHtr(s, { rods: 1, blower: 0 }, 2);
  assert.ok(s.rodIn > held + 1, "goes in");
  // bypassed: no inhibit, no trip
  const t = H.htrPresetFull();
  assert.match(H.htrAct(t, { kind: "bypass", on: true }), /bypassed/);
  assert.match(H.htrAct(t, { kind: "blowerTrip" }), /no scram/);
  H.stepHtr(t, HOLD, 30);
  assert.equal(t.scram, null, "no automatic scram with the switch on");
  H.htrAct(t, { kind: "scram" });
  assert.equal(t.scram?.cause, "manual");
  const z = H.htrPresetZero();
  H.htrAct(z, { kind: "bypass", on: true });
  H.stepHtr(z, { rods: -1, blower: 0 }, 3);
  assert.equal(H.htrRodBlock(z), null, "no inhibit with the switch on");
});

test("the blower: ramps 2 % a second on the lever, coasts down on a trip, restarts", () => {
  const s = H.htrPresetFull();
  H.stepHtr(s, { rods: 0, blower: -1 }, 10, { freezePoisons: true });
  near(s.blowerSet, 0.8, 1e-6, "command down 20 % in 10 s");
  H.htrAct(s, { kind: "bypass", on: true });
  H.htrAct(s, { kind: "blowerTrip" });
  H.stepHtr(s, HOLD, 30);
  assert.ok(s.blower < 0.06, `coasted to ${s.blower}`);
  H.htrAct(s, { kind: "blowerStart" });
  H.stepHtr(s, HOLD, 60);
  assert.ok(s.blower > 0.75, `back up to ${s.blower}`);
});

test("energy: what the graphite stores changes by exactly what fission and decay put in less what the helium and cavity took", () => {
  const d = demo({ seconds: 0.5 });
  const s = d.s;
  const e0 = H.htrStoredEnergy(s);
  const i0 = s.eIn;
  const o0 = s.eOut;
  H.stepHtr(s, HOLD, 7200);
  const stored = H.htrStoredEnergy(s) - e0;
  near(stored, s.eIn - i0 - (s.eOut - o0), 1e-6 * Math.max(1, Math.abs(stored)), "MJ");
});

/* ------------------------------------------------------------- the board */

test("the board: three scenarios, the annunciators, the status line and the core map", () => {
  assert.deepEqual(
    H.HTR_SCENARIOS.map((x) => x.id),
    ["zero", "test", "full"],
  );
  const s = H.htrPresetTest();
  const lamps = H.htrAnnunciators(s);
  assert.ok(lamps.length >= 12 && lamps.length <= 14, "fits two rows");
  assert.equal(lamps.find((l) => l.id === "bypass").on, false);
  H.htrAct(s, { kind: "bypass", on: true });
  H.htrAct(s, { kind: "blowerTrip" });
  H.stepHtr(s, HOLD, 60);
  const on = H.htrAnnunciators(s).filter((l) => l.on).map((l) => l.id);
  for (const id of ["bypass", "blower"]) assert.ok(on.includes(id), `${id} lit: ${on}`);
  const line = H.htrStatusLine(s);
  for (const bit of ["power", "core outlet", "helium", "rods", "test switch on"]) assert.ok(line.includes(bit), `status line has ${bit}: ${line}`);
  const cells = H.coreCells(s);
  assert.equal(cells.layers.length, H.NB);
  assert.ok(cells.layers.every((l) => l.fuel >= l.mod - 1e-9), "fuel at or over its pebbles");
});
