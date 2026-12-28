#!/usr/bin/env node
// The live plant model (src/game/plantModel/) held to the textbook results it should reproduce: steady states that
// stay put, the prompt jump and stable period of six-group kinetics, the −80 s period after a trip, decay heat
// against Way–Wigner, the xenon peak after a trip, feedback and load following worked out by hand, the energy
// balance, and every trip and interlock firing where its Westinghouse setpoint says. Sources: DOE-HDBK-1019 and
// the NRC Westinghouse Technology Systems Manual sections 9.1 and 10.2 (see docs/audit/2026-11-28-plant/README.md).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-plant-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "plant.mjs");
writeFileSync(
  entry,
  [
    `export * from ${JSON.stringify(join(root, "src/game/plantModel/model.ts"))};`,
    `export * from ${JSON.stringify(join(root, "src/game/plantModel/steam.ts"))};`,
    `export * from ${JSON.stringify(join(root, "src/game/plantModel/decay.ts"))};`,
    `export * as B from ${JSON.stringify(join(root, "src/game/plantModel/board.ts"))};`,
    `export * as A from ${JSON.stringify(join(root, "src/game/academy/physics.ts"))};`,
  ].join("\n"),
);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const A = M.A;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} ± ${tol}`);
const HOLD = { rods: 0, boron: 0 };
const run = (s, seconds, opts, inp = HOLD) => M.stepPlant(s, inp, seconds, opts);

/* --------------------------------------------------------------- properties */

test("IF97 saturation: verification point, and the plant's three pressures", () => {
  near(M.psat(300 - 273.15), 0.00353658941, 1e-11, "IF97 psat(300 K)");
  near(M.tsat(M.psat(320)), 320, 1e-6, "tsat inverts psat");
  // 1092 psig is the no-load steam pressure because it is saturation at 557 °F [WTSM 11.2]
  near(M.cToF(M.tsat(M.psigToMPa(1092))), 557, 0.5, "1092 psig");
  near(M.tsat(M.psigToMPa(2235)), 344.8, 0.1, "2235 psig");
  near(M.TREF_NOLOAD, M.tsat(M.psigToMPa(1092)), 1e-9, "Tref at no load");
});

test("decay groups reproduce Way–Wigner after a year at power, 10 s to 30 days", () => {
  for (const t of [10, 60, 600, 3600, 36000, 86400, 864000, 2592000]) {
    const fit = M.DECAY_GROUPS.reduce((a, g) => a + g.a * Math.exp(-g.lambda * t), 0);
    near(fit / A.decayHeatFraction(t, 365 * 86400), 1, 0.006, `t = ${t} s`);
  }
});

/* ----------------------------------------------------------- steady states */

test("full power holds for half an hour: power, Tavg, pressure, level, xenon", () => {
  const s = M.presetHfp();
  const r0 = M.readings(s);
  near(r0.rho.total, 0, 1e-6, "critical");
  near(r0.tavg, 308.5, 1e-9, "Tavg");
  near(r0.steamMPa, 6.9, 1e-6, "steam");
  near(r0.xenonPcm, -2700, 1e-6, "equilibrium xenon");
  run(s, 1800);
  const r = M.readings(s);
  near(r.pr, 100, 0.02, "power %");
  near(r.thermalMW, 3411, 0.5, "thermal MW");
  near(r.tavg, 308.5, 0.01, "Tavg");
  near(r.pzrPsig, 2235, 0.5, "pressure");
  near(r.pzrLevel, 61.5, 0.05, "level");
  near(r.xenonPcm, -2700, 0.5, "xenon");
  assert.equal(s.trip, null);
});

test("hot standby sits at source level; critical at HZP rises only as fast as the source pushes it", () => {
  const sd = M.presetShutdown();
  const r = M.readings(sd);
  near(r.rho.total, -3880, 0.1, "rods-in reactivity is the Academy's −3880 pcm");
  assert.ok(r.srCps > 80 && r.srCps < 200, `shutdown counts ${r.srCps}`);
  run(sd, 1800);
  near(M.readings(sd).srCps, r.srCps, r.srCps * 1e-3, "counts steady");

  const hzp = M.presetHzp();
  const n0 = hzp.n;
  run(hzp, 1800);
  // exactly critical with a source: n grows linearly at S·Λ/ℓ_eff, ℓ_eff = Λ + Σβ/λ
  const lEff = A.GEN_TIME_PWR + A.KEEPIN_U235.reduce((a, g) => a + g.beta / g.lambda, 0);
  near(hzp.n - n0, (M.SOURCE * A.GEN_TIME_PWR * 1800) / lEff, 0.02 * n0, "source-driven rise");
  near(M.readings(hzp).tavg, M.feedbackReference(), 0.01, "Tavg at no load");
});

test("one core with the Academy: HZP critical bank position and the boron that full power needs", () => {
  const hzp = M.presetHzp();
  near(hzp.bankDemand, A.criticalDemand(), 0.01, "critical bank demand");
  const [, , , d] = A.bankPositions(hzp.bankDemand);
  assert.ok(d > 110 && d < 130, `bank D critical at ${d} steps`);
  const hfp = M.presetHfp();
  // dilution from HZP to full power pays for xenon (2700) and the power defect, less the rods withdrawn
  const r = M.readings(hfp);
  const powerDefect = r.rho.doppler + r.rho.moderator;
  assert.ok(powerDefect < -1000 && powerDefect > -1500, `power defect ${powerDefect} pcm (typical 1000–1500 early in a cycle)`);
  const rodsGain = r.rho.rods - M.readings(hzp).rho.rods;
  const hzpFb = M.readings(hzp).rho.doppler + M.readings(hzp).rho.moderator; // −0.009 pcm: HZP fuel runs 3 mK hot
  near((M.STARTUP_BORON - hfp.boronRcs) * -M.COEFF.boronPcmPpm, -(powerDefect - hzpFb + r.rho.xenon) - rodsGain, 1e-6, "boron balance");
});

/* ----------------------------------------------------------------- kinetics */

// The kinetics solver alone (no source, no feedback): these are the bare point-kinetics equations.
const bare = (pcm, seconds, h) => {
  const c = M.precursorsFor(1);
  let n = 1;
  const trace = [];
  const steps = Math.round(seconds / h);
  for (let i = 1; i <= steps; i++) {
    n = M.kineticsStep(n, c, pcm / 1e5, h, 0);
    trace.push(n);
  }
  return trace;
};

test("kinetics solver agrees with a fine RK4 reference integration", () => {
  // reference: classical RK4 on all seven equations at 1 µs, well inside the 3 ms prompt time
  const L = A.GEN_TIME_PWR;
  const G = A.KEEPIN_U235;
  const beta = A.betaTotal();
  for (const pcm of [100, -500]) {
    const rho = pcm / 1e5;
    const f = (y) => {
      const [n, ...c] = y;
      return [((rho - beta) / L) * n + G.reduce((a, g, i) => a + g.lambda * c[i], 0), ...G.map((g, i) => (g.beta / L) * n - g.lambda * c[i])];
    };
    let y = [1, ...M.precursorsFor(1)];
    const h = 1e-6;
    for (let i = 0; i < 2e6; i++) {
      const k1 = f(y);
      const k2 = f(y.map((v, j) => v + (h / 2) * k1[j]));
      const k3 = f(y.map((v, j) => v + (h / 2) * k2[j]));
      const k4 = f(y.map((v, j) => v + h * k3[j]));
      y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    }
    // the board's usual step (10 ms) and its longest (100 ms), against 2 s of the reference
    for (const step of [0.01, 0.1]) {
      const n = bare(pcm, 2, step).at(-1);
      near(n / y[0], 1, step === 0.01 ? 0.003 : 0.02, `${pcm} pcm, h = ${step} s`);
    }
  }
});

test("prompt jump: +100 pcm lifts power by β/(β − ρ) within a few prompt times", () => {
  // Λ/(β − ρ) ≈ 4 ms; at 20 ms the jump is complete and the delayed rise has barely started
  const n = bare(100, 0.02, 1e-5).at(-1);
  near(n, A.promptJump(0.001, A.betaTotal()), 0.01 * n, "n(20 ms)/n0");
  // and the jump down for a trip-sized insertion
  const down = bare(-5000, 0.02, 1e-5).at(-1);
  near(down, A.promptJump(-0.05, A.betaTotal()), 0.02 * down, "n(20 ms)/n0 at −5000 pcm");
});

for (const pcm of [20, 50, 100, 200, -100, -1000]) {
  test(`stable period at ${pcm > 0 ? "+" : ""}${pcm} pcm matches the six-group inhour equation`, () => {
    // let the transient modes (slowest ~70 s) die away, then read the period off the last 100 s
    const h = 0.01;
    const tr = bare(pcm, 900, h);
    const tau = 100 / Math.log(tr.at(-1) / tr.at(-1 - 100 / h));
    const want = A.stablePeriod(pcm / 1e5);
    near(tau, want, Math.abs(want) * 0.002, "period, s");
  });
}

test("the board's startup-rate meter reads the stable period at HZP", () => {
  const s = M.presetHzp();
  run(s, 200, { extraPcm: 100, freezePoisons: true }); // power still under 0.05 %: feedback under 1 pcm
  const want = A.startupRate(A.stablePeriod(0.001));
  near(M.readings(s).sur, want, want * 0.03, "SUR, DPM");
});

test("after a trip from full power: a prompt drop, then the −80 s period of the longest-lived group", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "trip" });
  run(s, 5);
  assert.ok(M.readings(s).pr < 6, `power 5 s after the trip ${M.readings(s).pr} %`);
  run(s, 295);
  const n1 = s.n;
  run(s, 300);
  const tau = 300 / Math.log(s.n / n1);
  assert.ok(tau < -75 && tau > -90, `negative period ${tau} s`);
  const sur = M.readings(s).sur;
  assert.ok(sur < -0.29 && sur > -0.37, `SUR ${sur} DPM, the textbook −1/3`);
});

/* --------------------------------------------------------------- decay heat */

test("decay heat after a trip follows Way–Wigner from 10 s to a day", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "trip" });
  // Way–Wigner assumes the fissions stop at t = 0. Here the rods take 2 s to fall and power drops through the
  // delayed tail, and those fissions make decay heat too: a few percent extra at 10 s, nothing by a minute.
  for (const [t, tol] of [[10, 0.07], [60, 0.03], [600, 0.02], [3600, 0.02], [36000, 0.02], [86400, 0.02]]) {
    run(s, t - s.t);
    const frac = s.flows.decay / M.PLANT.coreMW;
    near(frac / A.decayHeatFraction(t, 365 * 86400), 1, tol, `decay heat at ${t} s`);
  }
});

/* ------------------------------------------------------------------- xenon */

test("xenon after a trip peaks where the Academy's integration says, 8–11 h later", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "trip" });
  let peak = { t: 0, pcm: 0 };
  while (s.t < 20 * 3600) {
    run(s, 600, { maxStep: 1 });
    const pcm = M.readings(s).xenonPcm;
    if (pcm < peak.pcm) peak = { t: s.t, pcm };
  }
  const ref = A.xenonAfterTrip(20).reduce((a, x) => (x.xePcm < a.xePcm ? x : a));
  assert.ok(peak.t / 3600 > 8 && peak.t / 3600 < 11, `peak at ${(peak.t / 3600).toFixed(2)} h`);
  near(peak.t, ref.t, 0.25 * 3600, "peak time vs Academy");
  near(peak.pcm, ref.xePcm, Math.abs(ref.xePcm) * 0.02, "peak worth vs Academy");
});

/* ------------------------------------------------------------------ feedback */

test("at low power, extra reactivity stops where Doppler and moderator feedback cancel it", () => {
  const s = M.presetHzp();
  run(s, 5000, { extraPcm: 30, freezePoisons: true });
  const r = M.readings(s);
  near(r.rho.doppler + r.rho.moderator, -30, 0.3, "feedback cancels the 30 pcm");
  // Worked by hand: the dumps hold steam pressure, so feedback per MW is Doppler on Q/UA_fc plus both on the SG
  // and pump-heat ΔT. Re-derive the power that gives −30 pcm and compare.
  const fb = (q) => {
    const qSg = q + M.PLANT.pumpMW;
    const p = M.psigToMPa(M.DUMPS.setPsig + ((100 * qSg) / (M.DUMPS.capacity * M.NSSS_MW)) * M.DUMPS.psiPerPct);
    const tSg = M.tsat(p) + qSg / M.UA_SG - qSg / (2 * M.WCP);
    const tCold = tSg + M.PLANT.pumpMW / M.WCP;
    const tMod = tCold + q / (2 * M.WCP);
    const tFuel = tMod + q / M.UA_FC;
    return M.COEFF.dopplerPcmK * (tFuel - M.feedbackReference()) + M.COEFF.modPcmK * (tMod - M.feedbackReference());
  };
  let lo = 0;
  let hi = 1000;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (fb(m) > -30) lo = m;
    else hi = m;
  }
  near(r.thermalMW, lo, lo * 0.02, "settled power, MW");
  assert.ok(r.pr > 1 && r.pr < 5, `settles at ${r.pr} % (above the point of adding heat)`);
});

test("rods fixed, turbine 100 → 90 %: the reactor follows the turbine and Tavg rises by the worked amount", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "load", set: 0.9 });
  let peak = 0;
  for (let i = 0; i < 120; i++) {
    run(s, 10, { freezePoisons: true });
    peak = Math.max(peak, M.readings(s).pzrPsig);
  }
  const r = M.readings(s);
  const q = 0.9 * M.NSSS_MW - M.PLANT.pumpMW;
  near(r.thermalMW, q, 2, "reactor heat equals turbine steam less pump heat");
  // Δρ = 0: α_D (ΔTm + Δ(Q/UA_fc)) + α_M ΔTm = 0
  const dTm = (-M.COEFF.dopplerPcmK * ((q - M.PLANT.coreMW) / M.UA_FC)) / (M.COEFF.dopplerPcmK + M.COEFF.modPcmK);
  near(r.tMod - 308.5, dTm, 0.05, "moderator temperature rise");
  assert.equal(s.trip, null);
  assert.ok(peak < M.PZR.porvOpenPsig, `pressure peak ${peak} psig stays under the PORV`);
});

test("rods in automatic hold Tavg on the program through a 20 % load cut", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "auto", on: true });
  M.act(s, { kind: "load", set: 0.8 });
  run(s, 1200, { freezePoisons: true });
  const r = M.readings(s);
  assert.ok(Math.abs(r.tavg - r.tref) * 1.8 < M.RODS.deadbandF, `Tavg − Tref ${((r.tavg - r.tref) * 1.8).toFixed(2)} °F`);
  near(r.thermalMW, 0.8 * M.NSSS_MW - M.PLANT.pumpMW, 3, "power");
  near(r.pzrPsig, 2235, 15, "pressure back near setpoint");
  near(r.pzrLevel, r.levelProgram, 1, "level on program");
  assert.equal(s.trip, null);
});

test("energy is conserved through a load change and a trip", () => {
  const s = M.presetHfp();
  const e0 = M.storedEnergy(s);
  M.act(s, { kind: "load", set: 0.7 });
  run(s, 400);
  M.act(s, { kind: "trip" });
  run(s, 600);
  const gained = M.storedEnergy(s) - e0;
  near(gained, s.eIn - s.eOut, 1e-6 * s.eIn, "ΔE = in − out (MJ)");
});

/* ------------------------------------------------------------ protection */

test("source range trips at 10⁵ cps unless blocked above P-6", () => {
  const s = M.presetShutdown();
  for (let i = 0; i < 4000 && !s.trip; i++) run(s, 1, {}, { rods: 1, boron: 0 });
  assert.equal(s.trip?.cause, "source range high flux");
  near(M.NI.srCpsPerN * s.trip.n, 1e5, 2e3, "counts at the trip");
  assert.ok(s.trip.t > 600, "after the rods have pulled the core critical");
});

test("P-6 and P-10 blocks: refused below the permissive, taken above it", () => {
  const s = M.presetShutdown();
  assert.match(M.act(s, { kind: "blockSR" }) ?? "", /P-6/);
  assert.match(M.act(s, { kind: "blockIR" }) ?? "", /P-10/);
  const h = M.presetHzp();
  assert.equal(M.act(h, { kind: "blockSR" }), null);
  assert.match(M.act(h, { kind: "blockIR" }) ?? "", /P-10/);
});

test("power range low setpoint trips at 25 % until blocked", () => {
  const s = M.presetHzp();
  for (let i = 0; i < 4000 && !s.trip; i++) run(s, 1, { extraPcm: Math.min(800, i * 0.5), freezePoisons: true });
  assert.equal(s.trip?.cause, "power range low setpoint");
  near(s.trip.n, 0.25, 0.002, "at 25 %");
});

test("power range high setpoint trips at 109 %; a fast step trips on positive rate first", () => {
  const slow = M.presetHfp();
  for (let i = 0; i < 2000 && !slow.trip; i++) run(slow, 1, { extraPcm: i * 0.3, freezePoisons: true, noHotTrip: true });
  assert.equal(slow.trip?.cause, "power range high setpoint");
  near(slow.trip.n, 1.09, 0.002, "at 109 %");
  const fast = M.presetHfp();
  run(fast, 1, { extraPcm: 80, maxStep: 0.001, freezePoisons: true });
  assert.equal(fast.trip?.cause, "power range positive rate");
});

test("overtemperature ΔT: a slow pull trips on it, well before the high setpoint; a steady plant and one at low power don't", () => {
  const s = M.presetHfp();
  for (let i = 0; i < 2000 && !s.trip; i++) run(s, 1, { extraPcm: i * 0.3, freezePoisons: true });
  assert.equal(s.trip?.cause, "overtemperature ΔT");
  assert.ok(s.trip.n < 1.05, `power ${s.trip.n}`);
  assert.ok(M.otdtLimit(M.TREF_FULL + 5, 2235) < M.otdtLimit(M.TREF_FULL, 2235), "warmer water, lower limit");
  assert.ok(M.otdtLimit(M.TREF_FULL, 2100) < M.otdtLimit(M.TREF_FULL, 2235), "lower pressure, lower limit");
  const warm = M.presetHfp();
  for (let i = 0; i < 2000 && !M.rodStop(warm)?.startsWith("C-3"); i++) run(warm, 1, { extraPcm: i * 0.3, freezePoisons: true });
  assert.equal(warm.trip, null, "the C-3 rod stop comes before the trip");
  const calm = M.presetHfp();
  run(calm, 1800, { freezePoisons: true });
  assert.equal(calm.trip, null);
  const easing = M.presetHfp();
  easing.loadSet = 0.5;
  easing.rodsAuto = true;
  run(easing, 1500, { freezePoisons: true });
  assert.equal(easing.trip, null, "an ordinary load drop with the rods in automatic stays under it");
});

test("pressurizer trips: pressure low (above P-7) at 1865 psig, high at 2385, level high at 92 %", () => {
  const lo = M.presetHfp();
  lo.pzrP = M.psigToMPa(1860); // test setup: put the pressure there
  run(lo, 0.1);
  assert.equal(lo.trip?.cause, "pressurizer pressure low");
  const loSd = M.presetShutdown();
  loSd.pzrP = M.psigToMPa(1860);
  run(loSd, 0.1);
  assert.equal(loSd.trip, null, "blocked below P-7");
  const hi = M.presetHfp();
  hi.pzrP = M.psigToMPa(2390);
  run(hi, 0.1);
  assert.equal(hi.trip?.cause, "pressurizer pressure high");
  const lvl = M.presetHfp();
  lvl.pzrVw = 0.93 * M.PZR.volM3;
  run(lvl, 0.1);
  assert.equal(lvl.trip?.cause, "pressurizer level high");
});

test("startup rate over 1 DPM is an alarm, not a trip", () => {
  const s = M.presetHzp();
  run(s, 30, { extraPcm: 250, freezePoisons: true });
  const r = M.readings(s);
  assert.ok(r.sur > 1, `SUR ${r.sur}`);
  assert.equal(s.trip, null);
  assert.ok(M.annunciators(s).find((a) => a.id === "sur")?.on);
});

test("rod interlocks: shutdown banks first, C-1, C-5, and reset only once the signal clears", () => {
  const s = M.presetHfp();
  M.act(s, { kind: "trip" });
  assert.match(M.act(s, { kind: "reset" }) ?? "", /dropping/);
  run(s, 600);
  assert.equal(M.act(s, { kind: "reset" }), null);
  const d0 = s.bankDemand;
  run(s, 10, {}, { rods: 1, boron: 0 });
  assert.equal(s.bankDemand, d0, "control banks stay put while the shutdown banks withdraw");
  run(s, 240);
  assert.equal(s.sdSteps, 228, "shutdown banks out at 64 steps/min");
  run(s, 10, {}, { rods: 1, boron: 0 });
  near(s.bankDemand, 8, 0.01, "then 48 steps/min");

  const c1 = M.presetHzp();
  c1.n = 0.21; // test setup: above the 20 % intermediate-range rod stop
  assert.match(M.rodStop(c1) ?? "", /C-1/);

  const c5 = M.presetHzp();
  M.act(c5, { kind: "auto", on: true });
  c5.tCold -= 3; // Tavg well below Tref: auto would withdraw
  const before = c5.bankDemand;
  run(c5, 5, { freezePoisons: true });
  assert.equal(c5.bankDemand, before, "C-5 blocks automatic withdrawal below 15 % turbine load");
});

test("boron: dilution and boration run at the stated rates and the core sees them through the mixing lag", () => {
  const s = M.presetHfp();
  const c0 = s.boronRcs;
  run(s, 60, { freezePoisons: true }, { rods: 0, boron: -1 });
  near(c0 - s.boronRcs, c0 * (1 - Math.exp(-(M.BORON.diluteKgS / M.BORON.rcsKg) * 60)), 0.01, "ppm diluted in a minute");
  assert.ok(s.boronCore > s.boronRcs, "core lags the RCS");
});

/* ------------------------------------------------------------------ board */

test("board readouts: log-meter notation, the clock, and reactivity bookkeeping that starts at zero", () => {
  const B = M.B;
  assert.equal(B.sci(0.00123), "1.2×10⁻³");
  assert.equal(B.fmtPower(1e-3), "1.0×10⁻³ %");
  assert.equal(B.fmtPower(42.42), "42.4 %");
  assert.equal(B.fmtCps(null), "blocked");
  assert.equal(B.clock(3723), "T+01:02:03");
  assert.equal(B.decadeLabel(-4), "10⁻⁴");
  for (const sc of B.SCENARIOS) {
    const s = sc.make();
    const r = M.readings(s);
    assert.ok(B.rhoSince(r.rho, r.rho).every((row) => row.v === 0), `${sc.id}: nothing moved yet`);
    assert.match(B.statusLine(s), /not tripped/);
  }
  const t = B.tempRange([{ t: 0, logN: 0, tavgF: 587, trefF: 587 }]);
  assert.ok(t.hi - t.lo >= 10, "temperature axis is at least 10 °F tall");
});
