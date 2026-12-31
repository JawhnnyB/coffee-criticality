#!/usr/bin/env node
// The safety analysis (src/game/safety): its physics against published numbers, and what each case says about a design.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-safety-"));
writeFileSync(join(dir, "in.ts"), ["safety/physics", "safety/cases", "safety/neutronRuns", "plant", "heatLink", "academy/refs"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n") + `\nexport { linked as link } from ${JSON.stringify(join(root, "src/game/heatLink"))};\n`);
const out = join(dir, "out.mjs");
const built = spawnSync("npx", ["esbuild", join(dir, "in.ts"), "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--log-level=error"], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || "esbuild failed");
const M = await import(out);
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, wanted ${b} ± ${tol}`);
const FULL = { power: 1, flow: 1, tIn: 292, p: 15.5 };
const design = (over = {}) => M.link({ ...M.DEFAULT_PLANT, ...over });

test("the rod: 17.8 kW/m on average, a pellet near 650 °C, and a hot spot under melting", () => {
  near(M.Q_AVG, 17800, 100, "average W/m (Catawba and Watts Bar print 5.44 kW/ft)");
  const mean = M.steadyRod(M.Q_AVG, 34000, 310);
  near(M.fuelMean(mean), 640, 60, "average pellet");
  const hot = M.steadyRod(M.Q_AVG * M.F_Q, 34000, 340);
  assert.ok(hot[0] > 1900 && hot[0] < 2500, `hot centre ${hot[0]}`);
});

test("UO2 properties sit on the Fink curves", () => {
  near(M.kFuel(726.85), 100 / (7.5408 + 17.692 + 3.6142), 0.01, "conductivity at 1000 K, 95 % dense");
  near(M.hFuel(1526.85) / 1000, 445, 10, "enthalpy at 1800 K, kJ/kg");
  near((M.hFuel(1001) - M.hFuel(999)) / 2, M.cpFuel(1000), 0.5, "heat capacity is the slope of enthalpy");
});

test("W-3: more flow and less steam mean more room, and a normal day leaves about 2", () => {
  const { hf } = M.satH(15.5);
  near(hf, 1629.9, 1, "saturated water at 15.5 MPa (IF97)");
  assert.ok(M.w3(15.5, 3600, -0.05, hf, 1295) > M.w3(15.5, 3600, 0.1, hf, 1295));
  assert.ok(M.w3(15.5, 3600, 0, hf, 1295) > M.w3(15.5, 2500, 0, hf, 1295));
  near(M.channel(FULL).least, 2.05, 0.25, "minimum DNBR at full power, about 2.1 in plants that used W-3");
});

test("every pump stops: the trip turns it round, and without the trip it goes through the limit", () => {
  const run = M.lossOfFlow(FULL);
  const low = Math.min(...run.map((r) => r.dnbr));
  assert.ok(low > 1.3 && low < run[0].dnbr, `lowest ${low}`);
  assert.ok(run.at(-1).dnbr > run[0].dnbr, "it recovers");
  near(run.find((r) => r.t === 6).flow, 1 / 1.5, 0.01, "coasting pumps");
  assert.ok(Math.min(...M.lossOfFlow(FULL, 8, 0.25, false).map((r) => r.dnbr)) < 1.3, "no trip, no margin");
});

test("a rod thrown out agrees with the NRC's own 3D study of Three Mile Island 1", () => {
  // ML020430129: under 40 cal/g more for a $1.5 rod and under 70 for a $2.0 one; pulses 65 to 10 ms wide. Ours, a point model, may read a little over.
  const go = (d) => M.ejectRod(650 * d, 4, { weight: 2.2 });
  near(go(1.5).rise, 40, 8, "$1.5");
  near(go(2).rise, 70, 12, "$2.0");
  for (const d of [1.5, 2]) assert.ok(go(d).width > 0.008 && go(d).width < 0.065, `pulse ${go(d).width}`);
  assert.ok(go(0.8).rise < 10, "under a dollar nothing runs away");
});

test("boron dilution is the textbook sum", () => {
  const d = M.dilution({ marginPcm: 1300, criticalPpm: 1483, worthPcmPpm: 13.3, waterKg: 250000, kgS: 7.5 });
  near(d.lost, (250000 / 7.5) * Math.log((1483 + 1300 / 13.3) / 1483), 1e-6, "all of it");
  near(d.left + d.alarm, d.lost, 1e-6, "alarm and after");
});

test("decay heat: the NRC's own curve, never under Way and Wigner, and a blackout goes the way studies say", () => {
  // Worked by hand from the table on p. 9.2.5-9 of ASB 9-2 (docs/audit/2026-12-31-review).
  for (const [t, pct] of [[10, 4.995], [60, 3.716], [100, 3.374], [3600, 1.329], [86400, 0.496], [518400, 0.317]]) near(100 * M.decayAt(t), pct, 0.002, `share at ${t} s`);
  const ww = (t, T = 365 * 86400) => 0.0622 * (t ** -0.2 - (t + T) ** -0.2);
  for (const t of [1, 10, 60, 600, 3600, 86400, 604800]) assert.ok(M.decayAt(t) > ww(t), `not under it at ${t} s`);
  near(M.decayJoules(7200, 1) - M.decayJoules(3600, 1), 1e6 * 3600 * M.decayAt(5200), 4e5 * 3600 * 0.01, "an hour of it");
  const b = M.blackout(3411);
  assert.ok(b.dry > 45 * 60 && b.dry < 7200, `steam generators dry at ${b.dry / 60} min`);
  assert.ok(b.bare > b.dry + 1800 && b.bare < 4 * 3600);
  assert.ok(b.tankLasts > 4 * 3600);
});

test("a big break with no water: 2,200 °F inside a minute or so, and the steam reaction runs away after it", () => {
  const h = M.heatUp(1);
  const t = h.find((x) => x.f > 2200).t;
  assert.ok(t > 25 && t < 90, `${t} s`);
  const slope = (a, b) => (h.find((x) => x.f > b).t - h.find((x) => x.f > a).t) / (b - a);
  assert.ok(slope(2800, 3100) < slope(1600, 2000), "it gets faster");
});

test("the neutron numbers are real runs", () => {
  assert.notEqual(M.RUNS.made.by, "placeholder");
  assert.ok(M.RUNS.made.neutrons > 1e7);
  assert.equal(Object.keys(M.RUNS.stuck).length, 11, "every kind of rod was stuck once");
  assert.equal(Object.keys(M.RUNS.eject).length, 4);
  near(M.RUNS.rodsIn[0], 7008, 400, "all the rods, against the first full-core runs on the owner's PC");
  for (const [v, s] of [...Object.values(M.RUNS.stuck), ...Object.values(M.RUNS.eject).map((e) => e.pcm)]) assert.ok(v > -2 * s && v < 5000 && s < 150, `${v} ± ${s}`);
});

test("the design as given meets the ones we can judge, and says so for the ones we can't", () => {
  const rows = M.review(design());
  for (const { c, f } of rows) assert.equal(f.verdict, c.id === "break" ? "unsure" : c.id === "pool" ? "open" : "meets", `${c.id}: ${f.got}`);
});

test("without the overtemperature trip, slow pulls fall short, and that's what it's for", () => {
  const pull = M.CASES.pwr.find((c) => c.id === "pull");
  assert.equal(pull.run(design(), true).verdict, "short");
  assert.equal(pull.run(design(), false).verdict, "meets");
});

test("too much heat for the flow falls short, and more flow mends it", () => {
  const flow = M.CASES.pwr.find((c) => c.id === "flow");
  assert.equal(flow.run(design({ powerMW: 1300, flow: 106 })).verdict, "short");
  assert.equal(flow.run(design({ powerMW: 1300, flow: 120 })).verdict, "meets");
});

test("every case is fit to print", () => {
  for (const type of ["pwr", "bwr", "msr", "pebble"]) {
    const rows = M.review({ ...M.withTypeDefaults(M.DEFAULT_PLANT, type) });
    assert.ok(rows.length || M.ONLY[type], type);
    for (const { c, f } of rows) {
      for (const x of c.cites) assert.ok(M.REFS[x.ref], `${c.id}: ${x.ref}`);
      const words = [c.name, c.rule, c.what, c.why, c.law, c.how, c.missing, c.tryIt ?? "", f.got, f.limit, f.says, ...(f.rows ?? []).flatMap((r) => [r.label, r.got]), f.chart?.note ?? "", f.chart?.x ?? "", f.chart?.y ?? ""].join(" | ");
      if (f.chart?.mark) {
        const top = Math.max(...f.chart.pts.map((q) => q[1]));
        assert.ok(top / f.chart.mark.v > 0.4 && top / f.chart.mark.v < 6, `${c.id}: the chart and its limit are in the same units`);
      }
      assert.doesNotMatch(words, /[!–—]|NaN|undefined|Infinity|\b(spring|summer|autumn|winter)\b/i, c.id);
    }
  }
  assert.doesNotMatch(readFileSync(join(root, "src/game/safety/SafetyPage.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), /[–—]/);
});
