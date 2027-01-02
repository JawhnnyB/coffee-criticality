#!/usr/bin/env node
// Each reactor type's Friday (src/game/refuel/): the BWR bundle bench and TIP traces, the pebble bed's pass count,
// the molten-salt loop, and how the campaign reads for each type.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-refuel-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "refuel.mjs");
const mods = { B: "refuel/bwrBundle", P: "refuel/pebbleBed", S: "refuel/saltLoop", T: "refuel/byType", K: "campaign", W: "week", V: "coltVoice" };
writeFileSync(entry, Object.entries(mods).map(([k, f]) => `export * as ${k} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const { B, P, S, T, K, W, V } = await import(out);

const RUNS = JSON.parse(readFileSync(join(root, "scripts/fixtures/friday-runs.json"), "utf8")); // tools/openmc/friday/to_game.py

const failing = (list) => list.filter((c) => !c.ok).map((c) => c.id).sort();

test("each type's Friday, week by week; week 0 stays the original shuffle", () => {
  const row = (kind) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((w) => T.fridayJob(w, kind)).join(" ");
  assert.equal(row("pwr"), "legacy fluxmap shuffle fluxmap shuffle shuffle fluxmap fluxmap shuffle fluxmap fluxmap");
  assert.equal(row("bwr"), "legacy tip bundle tip bundle bundle tip tip bundle tip tip");
  assert.equal(row("pebble"), `legacy${" passes".repeat(10)}`);
  assert.equal(row("msr"), `legacy${" salt".repeat(10)}`);
  assert.equal(K.isOutageWeek(2, "pebble"), false);
  assert.equal(K.isOutageWeek(2, "msr"), false);
  assert.equal(K.isOutageWeek(2, "bwr"), true);
});

test("the brief and the sim's own lines read as each type's Friday", () => {
  const day5 = W.WEEK[4];
  const day4 = W.WEEK[3];
  const at = (week, kind) => K.dayVariant(day5, { week, plant: "holt", standDown: false, kind });
  assert.equal(at(2, "bwr").name, "Day 5 · Bundle bench");
  assert.equal(at(3, "bwr").name, "Day 5 · TIP traces");
  assert.equal(at(3, "pebble").name, "Day 5 · Pass count");
  assert.equal(at(3, "msr").name, "Day 5 · Salt loop");
  assert.equal(at(2, "pwr").name, day5.name);
  assert.equal(at(0, "msr"), day5, "week 0 is the original");
  assert.ok(K.dayVariant(day4, { week: 5, plant: "holt", standDown: false, kind: "msr" }).items.some((i) => i.startsWith("Tomorrow is the salt review")));
  const ctx = { week: 4, plant: "holt", standDown: false, kind: "pebble" };
  assert.equal(K.weekText("Reactor hall — fuel shuffle desk. Program the core.", ctx), "Reactor hall — pebble desk. Set the pass count.");
  assert.equal(K.weekText("Priya: Fq 1.004. Teaching model only. Now tell Holt.", ctx).startsWith("Priya: Settings signed. Core k 1.004."), true);
  const salt = K.weekText(V.plantText("Priya: Fq 652.30. Teaching model only. Now tell Holt.", "colt"), { ...ctx, kind: "msr", plant: "colt" });
  assert.equal(salt, "Priya: Salt week signed. Hottest hour 652 °C. Teaching model only. Now tell Colt.");
  assert.equal(T.fridayLog("bundle", 1.62), "Day 5 · Reload bundle signed, hottest pin 1.62. Teaching model only.");
});

test("the weeks read for each type: no boron in a BWR, no outages for a pebble bed or salt", () => {
  assert.match(K.cycleWeek(2, "bwr").numbers, /No soluble boron/);
  assert.match(K.cycleWeek(3, "bwr").line, /gadolinia/i);
  assert.match(K.cycleWeek(3, "pwr").numbers, /Boron ≈ 1425 ppm/);
  assert.match(K.cycleWeek(3, "pebble").friday, /pass-count review/);
  assert.equal(K.cycleWeek(2, "pebble").outageFriday, false);
  assert.match(K.cycleWeek(6, "msr").label, /Equilibrium salt/);
  assert.match(K.fuelLine(6, "bwr"), /one you designed/);
  assert.match(K.fuelLine(4, "msr"), /fuel is in the salt/);
  assert.match(K.verdictCard("finale", 5, "holt", "pebble").body[0], /^Ten weeks, and not one outage/);
  assert.equal(K.verdictCard("finale", 10, "colt", "msr").title, "The equilibrium salt");
});

test("BWR bench: each design lesson is a check that fails until it's learned", () => {
  const rim = (i) => [0, 9].includes(Math.floor(i / 10)) + [0, 9].includes(i % 10);
  const edges = (edge, corner) => B.uniformBundle("H").map((l) => l.map((p, i) => [p, edge, corner][rim(i)]));
  const ev = (x) => failing(B.checks(B.evaluate(x)));
  const all = ev(B.uniformBundle("H"));
  for (const id of ["enrich", "fz", "kboc", "local"]) assert.ok(all.includes(id), `the all-high start fails ${id}`);
  assert.deepEqual(ev(edges("L", "C")), ["fz", "kboc"], "weak edges and corners fix the enrichment and the pins, but without gadolinia nothing holds it down");
  assert.deepEqual(ev(B.referenceBundle()), [], "gadolinia in every layer, edges low, corners lowest: it passes");
  const bareTop = B.referenceBundle();
  bareTop[2] = bareTop[2].map((p) => (p === "G" ? "H" : p));
  const top = B.evaluate(bareTop);
  assert.ok(ev(bareTop).includes("fz") && top.power.indexOf(top.fz) >= 8, "a top layer without gadolinia takes the power");
  const same = B.referenceBundle();
  same[2][44] = same[2][55] = "G";
  const low = B.evaluate(same);
  assert.ok(low.fz > B.evaluate(B.referenceBundle()).fz && low.power.indexOf(low.fz) < 6, "as much at the top as at the bottom: power leans down again");
  for (const p of ["L", "H"]) {
    const corners = B.referenceBundle();
    for (const l of corners) for (const i of [0, 9, 90, 99]) l[i] = p;
    assert.deepEqual(ev(corners).filter((id) => id === "local"), ["local"], `corners of ${p} run hot`);
  }
});

test("BWR numbers: the desk's sums give back the OpenMC bundles they came from, and ones they never saw", () => {
  for (const [name, r] of Object.entries(RUNS.bundles)) {
    const layer = r.top ? 2 : 0;
    const b = B.uniformBundle("H");
    b[layer] = [...r.rods].map((p) => (p === "." ? "H" : p));
    const L = B.layerOf(b, layer);
    for (const [v, k] of Object.entries(r.k)) {
      const got = B.layerK(L, !!r.top, Number(v.slice(1)) / 100);
      assert.ok(Math.abs(got - k) < 0.015, `${name} ${v}: k ${got.toFixed(4)} against ${k.toFixed(4)}`);
    }
    const hot = Math.max(...r.pins);
    // Layers drawn by chance, never fitted, are harder: gadolinia side by side, strong rods on the rim.
    assert.ok(Math.abs(L.localPeak - hot) < (r.fitted ? 0.04 : 0.08), `${name}: hottest ${L.localPeak.toFixed(3)} against ${hot}`);
    const miss = Math.sqrt(r.pins.reduce((a, p, i) => a + (p ? (L.pinPower[i] - p) ** 2 : 0), 0) / L.pins);
    assert.ok(miss < (r.fitted ? 0.025 : 0.045), `${name}: ${miss.toFixed(3)}`);
  }
  for (const n of ["new_low", "new_top"]) assert.ok(Math.max(...RUNS.bundles[n].pins) <= B.LIMITS.local, `OpenMC agrees that ${n} is inside the pin limit`);
  const ref = B.referenceBundle();
  assert.equal(ref[0].map((p, i) => (B.hasPin(0, i) ? p : ".")).join(""), RUNS.bundles.new_low.rods, "the layer OpenMC checked is the one in the game");
  assert.equal(ref[2].map((p, i) => (B.hasPin(2, i) ? p : ".")).join(""), RUNS.bundles.new_top.rods);
  for (const [phase, week] of [["moc", 7], ["eoc", 4]]) {
    const cw = K.cycleWeek(week, "bwr");
    assert.equal(cw.phase, phase);
    const says = Number(cw.numbers.match(/Gadolinia left ≈ (\d+)%/)[1]) / 100;
    const left = B.cycleState(phase, ref).gadLeft.reduce((a, v) => a + v, 0) / 3;
    assert.ok(Math.abs(left - says) < 0.03, `${phase}: the brief says ${says}, the bundle has ${left}`);
  }
});

test("BWR physics: void climbs the channel, power leans down, part-length rods help the top", () => {
  const r = B.evaluate(B.uniformBundle("H"));
  for (let i = 1; i < B.NODES; i++) assert.ok(r.voidFrac[i] >= r.voidFrac[i - 1]);
  assert.ok(r.voidFrac[B.NODES - 1] > 0.6 && r.voidFrac[0] < 0.25);
  assert.ok(r.power.indexOf(r.fz) < 4, "plain bundle peaks in the bottom third");
  const gain = B.TUNE.vacatedGain;
  const top = (x) => x.power.slice(8).reduce((a, v) => a + v, 0);
  const withRods = top(B.evaluate(B.referenceBundle()));
  B.TUNE.vacatedGain = 0;
  const without = top(B.evaluate(B.referenceBundle()));
  B.TUNE.vacatedGain = gain;
  assert.ok(withRods > without, "the water above the part-length rods lifts the top");
});

test("TIP traces: the peak sinks as the bottom's gadolinia burns out, then ends the cycle up high", () => {
  const at = (phase) => {
    const r = B.evaluate(B.referenceBundle(), B.cycleState(phase, B.referenceBundle()));
    return r.power.reduce((s, p, i) => s + p * i, 0) / B.NODES;
  };
  assert.ok(at("moc") < at("boc") - 0.5 && at("eoc") > at("moc") + 0.5, `${at("boc")} ${at("moc")} ${at("eoc")}`);
  assert.ok(at("eoc") > at("boc"), "the bottom has burned most by the end");
  assert.equal(B.validBundle(B.referenceBundle()) !== null, true);
  assert.equal(B.validBundle([["X"]]), null);
});

test("pebble bed: HTR-PM's own settings pass, and each wrong choice fails its own check", () => {
  const ev = (plan) => failing(P.checks(P.evaluate(plan), plan));
  const r = P.evaluate(P.HTR_PM);
  assert.ok(Math.abs(r.daysPerPass - 70.5) < 1.5, `about 70.5 days a pass, as HTR-PM's benchmark (${r.daysPerPass.toFixed(1)})`);
  assert.ok(Math.abs(r.freshPerDay - 400) < 20);
  assert.deepEqual(ev(P.HTR_PM), []);
  assert.deepEqual(ev({ passes: 1, burnup: 90 }), ["burnup", "fuelC", "pebbleKw"], "once through: hot top, pebbles overshoot");
  assert.deepEqual(ev({ passes: 22, burnup: 90 }), ["handling"], "too many trips for the burnup meter");
  assert.deepEqual(ev({ passes: 15, burnup: 98 }), ["burnup", "k"], "burned too far: the core can not stay critical, and the outliers overshoot");
  assert.deepEqual(ev({ passes: 15, burnup: 70 }), ["economy", "handling"]);
  const once = P.evaluate({ passes: 1, burnup: 90 });
  assert.ok(once.power.indexOf(Math.max(...once.power)) <= 1, "once through, power peaks at the top");
  assert.ok(r.peakFuelC < P.LIMITS.fuelC);
  assert.ok(ev({ passes: 6, burnup: 90 }).includes("pebbleKw"), "six trips leave the top too hot");
});

test("pebble bed: the power shape is the one in the whole cores OpenMC ran", () => {
  for (const c of RUNS.cores) {
    const { power } = P.evaluate({ passes: c.passes, burnup: c.burnup });
    assert.ok(Math.abs(Math.max(...power) - Math.max(...c.axial)) < 0.1, `${c.passes} passes: ${Math.max(...power)} against ${Math.max(...c.axial)}`);
    power.forEach((p, i) => assert.ok(Math.abs(p - c.axial[i]) < 0.21, `${c.passes} passes, zone ${i}: ${p} against ${c.axial[i]}`));
  }
});

test("salt loop: last month's settings drift cold; the week has an answer; old salt needs cleanup", () => {
  for (const w of [1, 5, 10]) {
    const start = S.weekStart(w);
    assert.equal(S.runWeek(S.START_PLAN, start).inBand, false, `week ${w}: the old settings fail`);
    let found = null;
    for (let feed = 0; feed <= 4 && !found; feed += 0.1) for (let sparge = 0.3; sparge <= 0.71 && !found; sparge += 0.05) for (const cleanup of [0, 0.01, 0.02, 0.03]) {
      const plan = { feed: Math.round(feed * 10) / 10, sparge, cleanup };
      if (S.runWeek(plan, start).inBand) {
        found = plan;
        break;
      }
    }
    assert.ok(found, `week ${w} has a plan that holds the band`);
  }
  assert.ok(S.weekStart(10).lanth > S.weekStart(1).lanth, "the salt ages");
  const plan = { feed: 3, sparge: 0.5, cleanup: 0 };
  const end = (w, c) => S.runWeek({ ...plan, cleanup: c }, S.weekStart(w)).end.lanth - S.weekStart(w).lanth;
  assert.ok(end(10, 0.03) < end(10, 0), "cleanup pulls lanthanides out");
  const xe = (sp) => S.runWeek({ ...plan, sparge: sp }, S.weekStart(1)).end.xenon;
  assert.ok(xe(0.9) < xe(0.3), "stripping more in the pump bowl leaves less xenon");
});
