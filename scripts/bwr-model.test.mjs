#!/usr/bin/env node
// The live BWR (src/game/plantModel/bwr.ts) held to Peach Bottom 2 and to the physics worked by hand: the rated
// heat balance, the void fraction at the TT2 test point (no fitting), the 1977 turbine trip test's pressure wave,
// steady states that stay put, six-group kinetics with the BWR's own β, power following flow along a rod line,
// pressure raising power, the shrink after a scram, natural circulation, the feedwater-loss sequence through L3,
// L2 and HPCI, and the mode switch, IRM and pressure interlocks. Sources: docs/audit/2026-11-29-bwr/README.md.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-bwr-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "bwr.mjs");
writeFileSync(
  entry,
  [
    `export * from ${JSON.stringify(join(root, "src/game/plantModel/bwr.ts"))};`,
    `export * as W from ${JSON.stringify(join(root, "src/game/plantModel/water.ts"))};`,
    `export * as S from ${JSON.stringify(join(root, "src/game/plantModel/steam.ts"))};`,
    `export * as A from ${JSON.stringify(join(root, "src/game/academy/physics.ts"))};`,
    `export * as C from ${JSON.stringify(join(root, "src/game/plantModel/core.ts"))};`,
  ].join("\n"),
);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const B = await import(out);
const { W, S, A, C } = B;
const near = (a, x, tol, msg) => assert.ok(Math.abs(a - x) <= tol, `${msg}: ${a} vs ${x} ± ${tol}`);
const HOLD = { rods: 0 };
const run = (s, seconds, opts, inp = HOLD) => B.stepBwr(s, inp, seconds, opts);
const R = (s) => B.bwrReadings(s);

/* --------------------------------------------------------------- the water */

test("saturated-water table agrees with IF97 at every row (so it was copied right)", () => {
  // the table is the older printing (before IAPWS-95), which sits about 0.05 °C above IF97 throughout
  for (const [p, t] of W.SAT_TABLE) near(t, S.tsat(p), 0.08, `Tsat at ${p} MPa`);
  // and the interpolated slopes have the right signs: liquid lighter, steam denser, as pressure rises
  const a = W.sat(7e6);
  assert.ok(a.drf < 0 && a.drg > 0 && a.dhf > 0 && a.dhg < 0);
});

/* ----------------------------------------------------- Peach Bottom 2, rated */

test("rated heat balance: Peach Bottom's steam flow, dome pressure, feedwater and output", () => {
  const s = B.bwrPresetFull();
  const r = R(s);
  // 3293 MWt plus pump heat makes steam from 191 °C feedwater: Peach Bottom lists 1686 kg/s
  near(s.flows.steam, 1686, 0.5 * 16.86, "steam flow, kg/s (within 0.5 %)");
  // GE's vessel instrumentation table gives 1005 psig as normal operating pressure; Peach Bottom's, 1020 psia (1005 psig)
  near(r.domePsig, 1008, 6, "dome pressure, psig");
  near(r.throttlePsig, B.S.mpaToPsig(6.653), 1, "turbine inlet, 965 psia");
  near(r.fwTempC, 191.2, 0.5, "feedwater temperature");
  near(r.mwe, 1098, 11, "gross output, MWe");
  near(r.level, 37, 1e-6, "normal water level, +37 in");
  // mixed core exit quality 0.129 (Peach Bottom); ours is the channels' 0.154 mixed with 12 % bypass
  near(r.exitQuality * (1 - B.BWR.bypassFlow), 0.129, 0.01, "core average exit quality");
});

test("voids at the TT2 test point from textbook drift flux, without fitting: 0.309 against the benchmark's 0.304", () => {
  const s = B.bwrPresetTT2();
  near(s.p / 1e6, 6.798, 0.002, "dome pressure (set to the test's)");
  near(s.voidCore, 0.304, 0.304 * 0.03, "core average void");
  near(R(s).exitQuality * (1 - B.BWR.bypassFlow), 0.097, 0.097 * 0.05, "core average exit quality");
  near(R(s).subcoolingKJ, 48.0, 48 * 0.1, "inlet subcooling, kJ/kg");
});

/* ----------------------------------------------------------- steady states */

for (const [name, make, tol] of [
  ["hot standby", B.bwrPresetShutdown, 1e-3],
  ["heating at 1 %", B.bwrPresetHeating, 5e-3], // xenon starts to build at 1 %
  ["rated", B.bwrPresetFull, 1e-3],
]) {
  test(`${name} holds for half an hour`, () => {
    const s = make();
    const r0 = R(s);
    run(s, 1800);
    const r = R(s);
    near(s.n / (r0.aprm / 100), 1, tol, "power");
    near(r.domePsig, r0.domePsig, 0.5, "dome pressure");
    near(r.level, r0.level, 0.3, "level");
    assert.equal(s.scram, null);
  });
}

/* ----------------------------------------------------------------- kinetics */

test("the BWR's kinetics: β = 0.5526 % in Keepin's shape, and the stable period from its own inhour equation", () => {
  near(B.BWR_GROUPS.reduce((a, g) => a + g.beta, 0), 0.005526, 1e-12, "β");
  for (const pcm of [30, 100, -300]) {
    // the solver alone, no source and no feedback: the bare equations with the BWR's groups and Λ
    const c = C.precursorsWith(B.BWR_GROUPS, B.BWR_LAMBDA, 1);
    let n = 1;
    const h = 0.01;
    const trace = [];
    for (let i = 0; i < 90000; i++) {
      n = C.kineticsStepWith(B.BWR_GROUPS, B.BWR_LAMBDA, n, c, pcm / 1e5, h, 0);
      trace.push(n);
    }
    const tau = 100 / Math.log(trace.at(-1) / trace.at(-1 - 100 / h));
    const want = A.stablePeriod(pcm / 1e5, 1, B.BWR_LAMBDA, B.BWR_GROUPS);
    near(tau, want, Math.abs(want) * 0.002, `period at ${pcm} pcm, s`);
  }
  // smaller β than fresh U-235: the same 100 pcm gives a shorter period than the PWR's
  assert.ok(A.stablePeriod(0.001, 1, B.BWR_LAMBDA, B.BWR_GROUPS) < A.stablePeriod(0.001));
  const s = B.bwrPresetShutdown();
  assert.ok(s.n > 1e-9 && s.n < 1e-8, "hot standby sits near 3×10⁻⁹");
});

/* ------------------------------------------------------- flow and pressure */

test("recirculation flow moves power along the rod line: flow 100 → 60 % takes power to about 70 %", () => {
  const s = B.bwrPresetFull();
  const line = B.rodLine(s);
  const at60 = line.find((x) => Math.abs(x.flow - 0.6) < 1e-9).power;
  B.bwrAct(s, { kind: "flow", set: 0.6 });
  run(s, 600, { freezePoisons: true });
  const r = R(s);
  near(r.aprm / 100, at60, 0.02, "power on the rod line at 60 % flow");
  assert.ok(at60 > 0.6 && at60 < 0.85, `power falls less than flow (${at60})`);
  // voids return close to where they were: that is what makes power follow flow
  near(s.voidCore, B.bwrPresetFull().voidCore, 0.03, "core voids");
  // the 100 % rod line at minimum pump speed lands near half power
  const at30 = line[0].power;
  assert.ok(at30 > 0.45 && at30 < 0.62, `100 % rod line at 30 % flow: ${at30}`);
});

test("raising the pressure setpoint raises power: higher pressure collapses voids", () => {
  const s = B.bwrPresetFull();
  const v0 = s.voidCore;
  B.bwrAct(s, { kind: "pressureSet", psig: B.EHC.setPsig + 15 });
  run(s, 300, { freezePoisons: true });
  assert.ok(R(s).aprm > 101, `power ${R(s).aprm} %`);
  assert.ok(R(s).domePsig > 1015, `dome ${R(s).domePsig} psig`);
  assert.equal(s.scram, null);
  assert.ok(Math.abs(s.voidCore - v0) < 0.01, "voids end close to where they started: the extra power makes up the void the pressure took");
});

/* -------------------------------------------------- the Peach Bottom TT2 test */

test("turbine trip test TT2 replayed: the pressure wave arrives on time, power peaks on time, the rise is the right size", () => {
  const s = B.bwrPresetTT2();
  const n0 = s.n;
  const p0 = s.p;
  B.bwrAct(s, { kind: "tripTurbine" });
  let first = null;
  let peak = { n: n0, t: 0 };
  let pMax = p0;
  for (let i = 0; i < 600; i++) {
    run(s, 0.005, { scramAt: 0.63, noTsvScram: true }); // as tested: stop-valve scram held off, scram at 630 ms
    if (first === null && s.p - p0 > 2 * 6894.76) first = s.t; // 2 psi: a rise a plant pressure channel shows above its noise
    if (s.n > peak.n) peak = { n: s.n, t: s.t };
    pMax = Math.max(pMax, s.p);
  }
  // measured: vessel pressure first responds at 432 ms; peak flux at 726 ms; vessel 986 → 1038 psia
  // the model's front is sharper than the plant's: its first 0.5 psi arrives at 0.30 s, 2 psi at 0.35 s, 5 psi at 0.40 s
  assert.ok(first > 0.3 && first < 0.5, `vessel sees the wave at ${first} s (measured 0.432 s)`);
  assert.ok(peak.t > 0.65 && peak.t < 0.85, `power peaks at ${peak.t} s (measured 0.726 s)`);
  // measured peak vessel rise 52 psi; ours runs higher (about 70), with Peach Bottom's bypass capacity assumed at 25 %
  const rise = (pMax - p0) / 6894.76;
  assert.ok(rise > 30 && rise < 80, `vessel pressure rise ${rise.toFixed(0)} psi (measured 52)`);
  // The spike is there but smaller than the measured 4.5×: one core node with a mid-cycle void coefficient
  // under-reads an end-of-cycle core whose top collapses hardest. Recorded in the README; held here so it can't vanish.
  assert.ok(peak.n / n0 > 1.2 && peak.n / n0 < 4.5, `peak ${(peak.n / n0).toFixed(2)}× initial`);
});

test("turbine trip from rated: the stop-valve scram, bypass and SRVs carry the pressure, and it settles", () => {
  const s = B.bwrPresetFull();
  B.bwrAct(s, { kind: "tripTurbine" });
  let pMax = 0;
  let srv = false;
  for (let i = 0; i < 300; i++) {
    run(s, 0.1);
    pMax = Math.max(pMax, R(s).domePsig);
    srv ||= s.srvOpen;
  }
  assert.equal(s.scram?.cause, "turbine stop valve closure");
  assert.ok(pMax > B.SETPOINT.scramPsig && pMax < 1160, `peak ${pMax} psig`);
  run(s, 300);
  assert.ok(R(s).domePsig < 1000, "bypass brings pressure back down");
  assert.ok(R(s).level > B.SETPOINT.L2, "level stays above L2");
});

/* ------------------------------------------------------------- inventory */

test("scram from rated: voids collapse, level shrinks below L3 but not to L2, then feedwater brings it back", () => {
  const s = B.bwrPresetFull();
  B.bwrAct(s, { kind: "scram" });
  let min = 99;
  for (let i = 0; i < 1200; i++) {
    run(s, 0.5);
    min = Math.min(min, R(s).level);
  }
  assert.ok(min < B.SETPOINT.L3 && min > B.SETPOINT.L2, `lowest level ${min} in`);
  near(R(s).level, 37, 10, "level back near normal after 10 minutes");
  assert.ok(s.voidCore < 0.02, "voids gone with the power");
});

test("feed pumps lost at rated: L3 scrams it, L2 starts HPCI and RCIC and trips the recirculation pumps, L8 stops them", () => {
  const s = B.bwrPresetFull();
  s.fwTripped = true; // test setup: both feed pumps trip
  let injected = false;
  let min = 99;
  for (let i = 0; i < 3000 && !(injected && !s.injecting); i++) {
    run(s, 0.5);
    injected ||= s.injecting;
    min = Math.min(min, R(s).level);
  }
  assert.equal(s.scram?.cause, "reactor water level low (L3)");
  assert.ok(injected, "HPCI and RCIC started at L2");
  assert.ok(s.pumpsTripped, "recirculation pumps tripped at L2");
  assert.ok(min > B.SETPOINT.L1, `level stayed above L1 (lowest ${min} in)`);
  assert.equal(s.injecting, false, "injection stopped at L8");
});

test("recirculation pumps trip at rated: natural circulation, power near 40 %, inside the region marked for oscillations", () => {
  const s = B.bwrPresetFull();
  B.bwrAct(s, { kind: "tripPumps" });
  run(s, 300, { freezePoisons: true });
  const r = R(s);
  assert.equal(s.scram, null);
  assert.ok(r.coreFlowPct > 20 && r.coreFlowPct < 38, `core flow ${r.coreFlowPct} %`);
  assert.ok(r.aprm > 30 && r.aprm < 50, `power ${r.aprm} %`);
  assert.ok(B.inStabilityRegion(r.aprm, r.coreFlowPct));
});

test("startup from hot standby: the counts climb notch by notch, critical in group 3, and boiling turns the period over below 1 %", () => {
  const s = B.bwrPresetShutdown();
  const irm = () => (125 * s.n) / B.irmFullScale(s.irmRange);
  const range = () => {
    if (irm() > 75 && s.irmRange < 10) B.bwrAct(s, { kind: "irm", step: 1 });
    else if (irm() < 15 && s.irmRange > 1) B.bwrAct(s, { kind: "irm", step: -1 });
  };
  const cps0 = R(s).srmCps;
  for (let k = 0; k < 2; k++) {
    run(s, 36, {}, { rods: 1 });
    run(s, 72);
  }
  assert.ok(R(s).srmCps > 3 * cps0 && R(s).srmCps < 10 * cps0, `two groups out: ${cps0.toFixed(0)} → ${R(s).srmCps.toFixed(0)} cps, still well subcritical`);
  // a notch at a time: subcritical, the period after each pull dies away; critical, it holds
  let crit = false;
  let onScaleCps = null;
  for (let k = 0; k < 30 && !crit; k++) {
    run(s, 2, {}, { rods: 1 });
    run(s, 30);
    const a = s.sur;
    run(s, 30);
    crit = s.sur > 0.05 && s.sur >= 0.75 * a;
  }
  assert.ok(crit, "went critical");
  const c = B.rodCursor(s.rodDemand);
  assert.match(`group ${c.group}`, /group 3/, `critical at ${s.rodDemand.toFixed(1)} notches`);
  // a long period: one more notch, for a startup rate near half a decade a minute
  if (s.sur < 0.2) run(s, 2, {}, { rods: 1 });
  // ride it up, ranging the IRMs; note the SRM count when IRM range 1 first reads 5/125
  let peak = 0;
  for (let i = 0; i < 3000; i++) {
    run(s, 1);
    if (onScaleCps === null && s.irmRange === 1 && irm() >= 5) onScaleCps = R(s).srmCps;
    range();
    peak = Math.max(peak, s.sur);
    if (s.n > 5e-4 && R(s).rho.voids < -1 && s.sur < peak / 3) break;
  }
  assert.equal(s.scram, null);
  // GE 5.2: IRM range 1 should be on scale with the SRMs between 10⁴ and 10⁵ cps
  assert.ok(onScaleCps > 1e4 && onScaleCps < 1e5, `IRM range 1 on scale at ${onScaleCps?.toFixed(0)} cps`);
  const r = R(s);
  assert.ok(r.aprm > 0.05 && r.aprm < 1, `point of adding heat at ${r.aprm.toFixed(2)} %`);
  assert.ok(r.rho.voids < -1 && r.voidPct > 0, `voids ${r.voidPct.toFixed(2)} % worth ${r.rho.voids.toFixed(1)} pcm`);
  assert.ok(s.sur < peak / 3, `period ${s.sur.toFixed(2)} DPM, down from ${peak.toFixed(2)}`);
});

/* ------------------------------------------------------------- interlocks */

test("mode switch: Run is refused with the APRMs downscale; Startup above 15 % scrams on the setdown", () => {
  const h = B.bwrPresetHeating();
  assert.match(B.bwrAct(h, { kind: "mode", to: "run" }) ?? "", /downscale/);
  const f = B.bwrPresetFull();
  assert.equal(B.bwrAct(f, { kind: "mode", to: "startup" }), null);
  run(f, 0.1);
  // back in Startup the IRMs and the 15 % setdown both come into service at once, and both are tripped
  assert.match(f.scram?.cause ?? "", /IRM high flux|APRM setdown/);
});

test("IRMs: holding OUT without ranging up, the 108/125 block stops the rods but the period it built carries on to the 120/125 scram", () => {
  const s = B.bwrPresetHeating();
  let blockedAt = null;
  for (let i = 0; i < 2400 && !s.scram; i++) {
    run(s, 0.05, { freezePoisons: true }, { rods: 1 }); // the player holds OUT
    if (blockedAt === null && /IRM upscale/.test(B.bwrRodBlock(s) ?? "")) blockedAt = s.rodDemand;
  }
  assert.ok(blockedAt !== null, "the IRM upscale rod block came in");
  // the block is not latched: as feedback holds the needle near 108 it drops out and back in, so the rods creep
  assert.ok(s.rodDemand - blockedAt < 2, `rods crept ${(s.rodDemand - blockedAt).toFixed(2)} notch past the block`);
  assert.equal(s.scram?.cause, "IRM high flux");
  near((125 * s.scram.n) / B.irmFullScale(8), 120, 1, "scram at 120/125 on range 8");
  // ranging up as the needle passes 75/125 keeps the IRMs on scale through the same pull
  const t = B.bwrPresetHeating();
  for (let i = 0; i < 400; i++) {
    run(t, 0.05, { freezePoisons: true }, { rods: 1 });
    if (R(t).irm > 75) B.bwrAct(t, { kind: "irm", step: 1 });
  }
  assert.equal(t.scram, null, "ranged up, no IRM scram");
  assert.ok(t.irmRange > 8 && R(t).aprm > 2, `IRMs on range ${t.irmRange}, power ${R(t).aprm.toFixed(1)} %`);
});

test("pressure setpoint pushed too high: voids collapse and the flow-biased APRM scrams before pressure does", () => {
  const s = B.bwrPresetFull();
  B.bwrAct(s, { kind: "pressureSet", psig: 1000 });
  let pMax = 0;
  for (let i = 0; i < 1200 && !s.scram; i++) {
    run(s, 0.1);
    pMax = Math.max(pMax, R(s).domePsig);
  }
  assert.equal(s.scram?.cause, "APRM flow-biased high flux");
  assert.ok(pMax < B.SETPOINT.scramPsig, `pressure ${pMax} psig, still under 1043`);
});

/* ------------------------------------------------------------ conservation */

test("mass is conserved exactly, and energy to within 0.1 % of what flowed through (steam's compression work is not carried)", () => {
  const s = B.bwrPresetFull();
  const m0 = s.mg + s.ml;
  const e0 = B.bwrStoredEnergy(s);
  B.bwrAct(s, { kind: "flow", set: 0.7 });
  run(s, 120);
  B.bwrAct(s, { kind: "tripTurbine" });
  run(s, 120);
  near(s.mg + s.ml - m0, s.mIn - s.mOut, 1e-6 * m0, "vessel mass, kg");
  const gained = B.bwrStoredEnergy(s) - e0;
  near(gained, s.eIn - s.eOut, 0.001 * (s.eIn + s.eOut), "energy, J");
});
