#!/usr/bin/env node
// The Academy's physics (src/game/academy/physics.ts) held to the published numbers it teaches. Sources are the
// research sheet in docs/audit/2026-11-28-academy/README.md: DOE-HDBK-1019, the NRC Westinghouse Technology Systems
// Manual, and Catawba / Watts Bar / Salem UFSAR tables.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-acphys-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "phys.mjs");
writeFileSync(entry, `export * from ${JSON.stringify(join(root, "src/game/academy/physics.ts"))};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const P = await import(out);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} ± ${tol}`);

test("Keepin six groups sum to β = 0.0065 and group 1 sets the −80 s shutdown period", () => {
  near(P.betaTotal(), 0.0065, 1e-5, "β");
  for (const g of P.KEEPIN_U235) near(g.lambda, Math.LN2 / g.halfLife, g.lambda * 0.01, `λ for ${g.halfLife} s`);
  const tau = P.stablePeriod(-0.05);
  assert.ok(tau < -75 && tau > -82, `deep negative ρ gives about −80 s, got ${tau}`);
});

test("stable period: inhour agrees with DOE's one-group example and the prompt-critical form", () => {
  // DOE worked example: ρ = 0.00249, β = 0.0070, λ = 0.1 → τ = 18.1 s, SUR 1.44 DPM
  near(P.periodOneGroup(0.00249, 0.007, 0.1), 18.1, 0.05, "DOE example period");
  near(P.startupRate(18.1), 1.44, 0.01, "DOE example SUR");
  // +100 pcm with U-235 data: one-group says 55 s; the six-group inhour gives the same order
  const six = P.stablePeriod(0.001);
  assert.ok(six > 40 && six < 70, `six-group period at +100 pcm, got ${six}`);
  // at $1 and beyond, the period is milliseconds-to-tens-of-ms, and τ ≈ Λ/(ρ − β) far above
  const over = 0.0065 + 0.001;
  near(P.stablePeriod(over), P.periodPrompt(over), P.periodPrompt(over) * 0.35, "prompt supercritical");
  assert.ok(P.stablePeriod(0.0065) < 1, "at $1 the period is under a second");
  // the period shortens smoothly through $1 (DOE: no dramatic change at prompt critical)
  let prev = Infinity;
  for (let r = 0.0001; r < 0.009; r += 0.0001) {
    const t = P.stablePeriod(r);
    assert.ok(t < prev, `monotonic at ρ=${r}`);
    prev = t;
  }
});

test("prompt jump and subcritical multiplication", () => {
  near(P.promptJump(-0.0065), 0.5, 1e-9, "−$1 halves power promptly");
  // DOE: going from −1000 pcm to −500 pcm doubles the count rate
  const cr = (rho) => P.multiplication(P.kOfRho(rho));
  near(cr(-0.005) / cr(-0.01), 2, 0.02, "count rate doubles");
});

test("rod worth: S-curve integral, bell differential peaking mid-core, zero when fully out", () => {
  const W = 1000;
  near(P.integralWorthInserted(P.STEPS_OUT, W), 0, 1e-9, "fully withdrawn");
  near(P.integralWorthInserted(0, W), W, 1e-9, "fully inserted = whole bank");
  near(P.integralWorthInserted(114, W), W / 2, 1e-9, "half in = half worth");
  const d = [10, 60, 114, 170, 220].map((s) => P.differentialWorth(s, W));
  assert.ok(d[2] > d[1] && d[1] > d[0] && d[2] > d[3] && d[3] > d[4], `bell ${d}`);
  // the bell integrates to the S-curve
  let sum = 0;
  for (let s = 0; s < P.STEPS_OUT; s++) sum += P.differentialWorth(s + 0.5, W);
  near(sum, W, 2, "∑ differential = integral");
  // overlap: A starts first; B starts when A reaches 128; D last
  assert.deepEqual(P.bankPositions(0), [0, 0, 0, 0]);
  assert.deepEqual(P.bankPositions(128), [128, 0, 0, 0]);
  assert.deepEqual(P.bankPositions(200), [200, 72, 0, 0]);
  assert.deepEqual(P.bankPositions(P.BANK_TOTAL_STEPS), [228, 228, 228, 228]);
});

test("xenon after a trip from equilibrium: peak 8–11 h later, back below equilibrium about a day later, nearly gone in 3 days", () => {
  const h = P.xenonAfterTrip(96);
  const at = (hours) => h.find((x) => Math.abs(x.t - hours * 3600) < 1);
  near(at(0).xe, 1, 1e-6, "starts at equilibrium");
  const peak = h.reduce((m, x) => (x.xe > m.xe ? x : m), h[0]);
  const peakH = peak.t / 3600;
  assert.ok(peakH >= 8 && peakH <= 11, `peak at ${peakH} h`);
  // the two-equation model can never peak later than ln(λ_I/λ_Xe)/(λ_I − λ_Xe) ≈ 11.1 h
  const lI = Math.LN2 / P.POISON.halfI, lX = Math.LN2 / P.POISON.halfXe;
  near(Math.log(lI / lX) / (lI - lX) / 3600, 11.1, 0.1, "latest possible peak");
  assert.ok(peak.xe > 1.4 && peak.xe < 2.6, `peak ${peak.xe}× equilibrium`);
  // back below equilibrium about a day after the trip (DOE gives ~20 h for its example)
  const cross = h.find((x) => x.t > peak.t && x.xe <= 1);
  assert.ok(cross.t / 3600 > 16 && cross.t / 3600 < 34, `back to equilibrium at ${cross.t / 3600} h`);
  assert.ok(at(72).xe < 0.15, `"xenon free" after ~3 days: ${at(72).xe}`);
  near(at(0).xePcm, -P.POISON.xeEqPcm, 1e-6, "pcm scale");
});

test("xenon builds to equilibrium in 40–50 h from a clean start; samarium is power-independent and rises after shutdown", () => {
  const up = P.poisonHistory(() => 1, 60 * 3600, { I: 0, Xe: 0, Pm: 0, Sm: 0 });
  const t95 = up.find((x) => x.xe >= 0.95).t / 3600;
  assert.ok(t95 > 25 && t95 < 50, `95% of equilibrium at ${t95} h`);
  // 25% power holds more than half the full-power xenon (DOE)
  const q = P.poisonEquilibrium(0.25).Xe / P.poisonEquilibrium(1).Xe;
  assert.ok(q > 0.5, `xenon at 25% power: ${q}`);
  // samarium equilibrium is the same at any power
  const e = P.poisonEquilibrium(1);
  near(P.poisonEquilibrium(0.5).Sm, e.Sm, e.Sm * 1e-9, "Sm independent of power");
  // after a trip Pm decays into stable Sm: Sm climbs and stays
  const after = P.poisonHistory(() => 0, 20 * 86400, e, 86400, 300);
  const last = after[after.length - 1].sm;
  assert.ok(last > 1.2 && last < 1.5, `Sm after shutdown ${last}× equilibrium`);
  for (let i = 1; i < after.length; i++) assert.ok(after[i].sm >= after[i - 1].sm - 1e-9, "never falls while shut down");
});

test("decay heat (Way–Wigner): ~6% at 1 s, ~2.5% at 1 min, ~1% at 1 h, ~0.4–0.5% at 1 day, ~0.2% at 1 week", () => {
  near(P.decayHeatFraction(1), 0.06, 0.004, "1 s");
  near(P.decayHeatFraction(60), 0.025, 0.002, "1 min");
  near(P.decayHeatFraction(3600), 0.01, 0.0015, "1 h");
  near(P.decayHeatFraction(86400), 0.0044, 0.0008, "1 day");
  near(P.decayHeatFraction(7 * 86400), 0.0024, 0.0005, "1 week");
  // 1% of 3411 MWt is still ~34 MW an hour after the trip
  near(P.decayHeatFraction(3600) * 3411, 34, 6, "MW at 1 h");
});

test("heat balance: 3411 MWt through 18,250 kg/s gives the vessel ΔT of ~34–35 °C", () => {
  near(P.deltaT(3411, 18250), 34.6, 0.6, "ΔT");
  near(P.PWR4.tHotC - P.PWR4.tColdC, 33, 2, "T_hot − T_cold");
});

test("Doppler: hotter fuel widens the line, keeps its area, and raises self-shielded capture", () => {
  assert.ok(P.dopplerWidth(6.67, 900) > P.dopplerWidth(6.67, 300));
  const cold = P.resonance(300, 401, 1.2);
  const hot = P.resonance(900, 401, 1.2);
  const area = (r) => r.sigma.reduce((s, v, i) => (i ? s + v * (r.e[i] - r.e[i - 1]) : s), 0);
  near(area(hot) / area(cold), 1, 0.03, "area conserved");
  assert.ok(Math.max(...hot.sigma) < Math.max(...cold.sigma), "peak drops");
  assert.ok(P.effectiveCapture(900) > P.effectiveCapture(300) * 1.05, "capture rises");
});

test("six factors: a fresh lattice runs k∞ ≈ 1.3; size: a large core leaks a few percent, a small one far more", () => {
  near(P.kInf(P.FRESH_LATTICE), 1.32, 0.03, "k∞");
  const L = P.lifeCycle(P.FRESH_LATTICE);
  near(L[L.length - 1].n / 1000, P.kEff(P.FRESH_LATTICE), 1e-9, "the life cycle is k_eff");
  const big = P.nonLeakage(170, 366);
  assert.ok(big > 0.97 && big < 0.995, `large PWR P_NL ${big}`);
  assert.ok(P.nonLeakage(30) < 0.8, "a small core leaks a lot");
});

test("axial shape: bare cosine without feedback (F_Z ≈ π/2), flatter with it; rods from the top push power down", () => {
  near(P.axialShape(0, 72, 0.0004, 0).fz, Math.PI / 2, 0.06, "cosine peaking");
  const out = P.axialShape(0);
  assert.ok(out.fz > 1.2 && out.fz < 1.45, `feedback flattens: ${out.fz}`);
  near(out.ao, 0, 0.01, "symmetric");
  const rodded = P.axialShape(0.35);
  assert.ok(rodded.ao < -0.05 && rodded.ao > -0.3, `bottom-skewed AO ${rodded.ao}`);
  assert.ok(rodded.k < out.k, "rods cost reactivity");
});

test("Monte Carlo: the running mean closes on k∞ and its standard error falls as 1/√N", () => {
  const m = P.monteCarloK(400);
  const end = m.run[m.run.length - 1];
  assert.ok(Math.abs(end.mean - m.exact) < 4 * end.se, `mean ${end.mean} vs ${m.exact} ± ${end.se}`);
  const r = m.run[99].se / m.run[399].se;
  near(r, 2, 0.35, "4× the batches halves σ");
});

test("fission energy: ~200 MeV recoverable, neutrinos lost, ~6.5% arrives later as decay", () => {
  const total = P.FISSION_ENERGY.reduce((s, x) => s + x.mev, 0);
  const heat = P.FISSION_ENERGY.filter((x) => x.heat).reduce((s, x) => s + x.mev, 0);
  const later = P.FISSION_ENERGY.filter((x) => !x.now && x.heat).reduce((s, x) => s + x.mev, 0);
  assert.equal(total, 210);
  assert.equal(heat, 200);
  near(later / heat, 0.065, 0.001, "delayed share");
});
