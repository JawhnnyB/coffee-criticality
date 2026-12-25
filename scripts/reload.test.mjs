/** The fuel shuffle on real numbers: the game's solver against the owner's OpenMC burn runs, and the outage rules. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-reload-"));
const entry = join(dir, "in.ts");
const g = (f) => JSON.stringify(join(root, "src/game", f));
writeFileSync(entry, `export { BURN } from ${g("reload/burnData.ts")};\nexport * as S from ${g("reload/solver.ts")};\nexport * as O from ${g("reload/outage.ts")};\nexport { cycleWeek } from ${g("campaign.ts")};\nexport { fridayText } from ${g("refuel/byType.ts")};`);
const out = join(dir, "reload.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--log-level=error"], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout || "esbuild failed");
const { BURN, S, O, cycleWeek, fridayText } = await import(out);

const start = (c) => Object.fromEntries(Object.entries(BURN.runs[c].layout).map(([k, [e, from]]) => [k, from ? BURN.after[from] : [e, 0, 0]]));
const ran = Object.fromEntries(Object.keys(BURN.runs).map((c) => [c, S.runCycle(BURN, start(c))]));
const rms = (a, b) => Math.sqrt(BURN.groups.reduce((n, k, i) => n + S.twins(k) * (a[k] - b[i]) ** 2, 0) / 193);

test("the data are the finished runs: 193 assemblies, power averages 1, boron falls to nothing", () => {
  assert.equal(BURN.groups.reduce((n, k) => n + S.twins(k), 0), 193);
  assert.equal(BURN.library, "ENDF/B-VIII.0");
  for (const [c, r] of Object.entries(BURN.runs)) {
    for (const s of r.steps) assert.ok(Math.abs(BURN.groups.reduce((n, k, i) => n + S.twins(k) * s.power[i], 0) / 193 - 1) < 1e-3, c);
    assert.ok(r.steps.at(-1).boron <= 0 && r.steps.at(-2).boron > 0, c);
    for (const s of r.steps) assert.ok(Math.abs(Object.values(s.who).reduce((a, b) => a + b, 0) - 1) < 0.01);
  }
});

test("each core runs as long as OpenMC says, within 2.5 %, the two it was never tuned on included", () => {
  for (const c of Object.keys(ran)) assert.ok(Math.abs(ran[c].days / BURN.runs[c].days - 1) < 0.025, `${c}: ${ran[c].days} against ${BURN.runs[c].days}`);
});

test("the starting peak is close, and the four cores keep their order", () => {
  for (const c of Object.keys(ran)) assert.ok(Math.abs(ran[c].steps[0].hottest - BURN.runs[c].steps[1].hottest) < 0.13, `${c}: ${ran[c].steps[0].hottest} against ${BURN.runs[c].steps[1].hottest}`);
  const order = (f) => Object.keys(ran).sort((a, b) => f(a) - f(b)).join();
  assert.equal(order((c) => ran[c].steps[0].hottest), order((c) => BURN.runs[c].steps[1].hottest));
  assert.equal(order((c) => ran[c].days), order((c) => BURN.runs[c].days));
});

test("the power maps match, position by position, near the noise of the runs themselves", () => {
  for (const c of Object.keys(ran)) {
    const each = ran[c].steps.slice(0, -1).map((s, i) => rms(s.power, BURN.runs[c].steps[i + 1].power));
    const mean = each.reduce((a, b) => a + b, 0) / each.length;
    assert.ok(mean < 0.07, `${c}: ${mean.toFixed(3)}`);
  }
});

test("boron follows the runs", () => {
  for (const c of ["core1", "core2_low", "core2_outer"])
    ran[c].steps.slice(0, -1).forEach((s, i) => assert.ok(Math.abs(s.boron - BURN.runs[c].steps[i + 1].boron) < 60, `${c} step ${i}: ${s.boron} against ${BURN.runs[c].steps[i + 1].boron}`));
});

test("the first outage takes out what OpenMC's did, and puts in as many", () => {
  const gone = O.leaving(O.leftOver(1, null));
  assert.ok(gone.every((k) => BURN.runs.core1.layout[k][0] === 1.6));
  assert.equal(gone.reduce((n, k) => n + S.twins(k), 0), O.RELOADED);
  const h = O.holes(1, O.leftOver(1, null));
  assert.equal(O.GROUPS.filter((k) => h.trips[k] === 0).reduce((n, k) => n + S.twins(k), 0), 72);
  assert.deepEqual(h.fuel["0-0"], BURN.after["0-0"]);
});

test("one sensible trade beats the lazy core on both counts, and only like sets trade", () => {
  const core = new S.Core(BURN);
  const h = O.holes(1, O.leftOver(1, null));
  const lazy = { hot: O.early(core, h).hot, days: S.runCycle(BURN, h.fuel).days };
  const better = O.swap(h, "5-2", "7-3"); // a tired one from inside goes to the edge
  assert.ok(O.early(core, better).hot < lazy.hot - 0.1);
  assert.ok(S.runCycle(BURN, better.fuel).days > lazy.days + 5);
  assert.equal(O.swap(h, "1-0", "2-1"), h);
  // New fuel at the edge is shorter, as OpenMC found.
  assert.ok(S.runCycle(BURN, O.swap(O.swap(h, "3-1", "7-1"), "4-2", "7-2").fuel).days < lazy.days);
});

test("four outages in a row: fuel ages, 72 leave each time, and the save survives a round trip", () => {
  let last = null;
  for (const n of [1, 2, 3, 4]) {
    const h = O.holes(n, O.leftOver(n, last));
    const count = O.GROUPS.filter((k) => h.trips[k] === 0).reduce((a, k) => a + S.twins(k), 0);
    assert.equal(count, 72);
    const r = S.runCycle(BURN, h.fuel);
    assert.ok(r.days > 200 && r.days < 420, `outage ${n}: ${r.days}`);
    assert.ok(Math.max(...Object.values(r.after).map((f) => f[1])) < 60, "no assembly burns far past the runs");
    if (n >= 3) {
      assert.ok(Object.values(h.trips).every((t) => t <= 2), "nothing from the first core is left");
      // What Priya's two lists say on the Friday of week 9 (flow/weeks/w09.ts).
      assert.deepEqual([0, 1, 2].map((t) => O.GROUPS.filter((k) => h.trips[k] === t).reduce((a, k) => a + S.twins(k), 0)), [72, 72, 49]);
    }
    last = O.validReload(JSON.parse(JSON.stringify(O.sign(n, h, r.days, 1.9))));
    assert.ok(last);
  }
  for (const bad of [null, {}, { outage: 1, fuel: {}, trips: {} }, { outage: 1, fuel: { "0-0": [9, 0, 0] }, trips: {} }]) assert.equal(O.validReload(bad), null);
});

test("Priya's limit is one number: a hot core is signed at less power, or not at all", () => {
  assert.equal(O.heldTo(O.LIMIT), 100);
  assert.equal(O.heldTo(1.92), 90, "one percent for each percent over");
  assert.equal(O.heldTo(2.3), null, "too hot to run at all");
  const h = O.holes(1, O.leftOver(1, null));
  const cool = O.validReload(JSON.parse(JSON.stringify(O.sign(1, h, 340, 1.7))));
  assert.equal(cool.held, undefined);
  assert.equal(O.validReload(JSON.parse(JSON.stringify(O.sign(1, h, 340, 1.92, 90)))).held, 90);
  assert.equal(O.heldPercent(O.sign(1, h, 340, 1.92, 90)), 90);
  assert.equal(O.heldPercent({ ...cool, held: 12 }), undefined, "a nonsense number means nothing");
  assert.equal(O.validReload(cool), cool, "the same object, or the desk starts over on every frame"); 
  // The first core she would sign at full power is one hint away from the lazy one, and she never points at a layout already tried.
  const core = new S.Core(BURN);
  const look = O.early(core, h);
  assert.ok(look.hot > O.LIMIT, "the lazy core isn't signable");
  const need = S.runCycle(BURN, h.fuel).days + O.MARGIN;
  const ask = (been) => {
    const it = O.hint(core, h, look, need - O.MARGIN, need, been);
    let n = it.next();
    while (!n.done) n = it.next();
    return n.value;
  };
  const first = ask(new Set([O.layoutKey(h)]));
  const next = O.swap(h, ...first);
  assert.ok(O.early(core, next, look).hot <= O.LIMIT && S.runCycle(BURN, next.fuel).days >= need);
  assert.notDeepEqual(ask(new Set([O.layoutKey(h), O.layoutKey(next)])), first);
});

test("the computer's outage app gets the same plan: twelve squares of each, new fuel where the new fuel is", () => {
  const h = O.holes(1, O.leftOver(1, null));
  const plan = O.toPlan(O.sign(1, h, 333, 1.9));
  assert.equal(plan.length, 36);
  for (const c of ["F", "1", "2"]) assert.equal(plan.filter((p) => p.cycle === c).length, 12);
  const at = (i, j) => plan.find((p) => p.i === i && p.j === j).cycle;
  assert.notEqual(at(0, 0), "F"); // the corner is the edge, where no new fuel stands in this layout
});

test("a flux map Friday measures the right core: OpenMC's in the first cycle, the player's after", () => {
  const first = O.measure(1, 0.07, null);
  assert.equal(first.openmc, true);
  assert.equal(Math.round(first.days), Math.round(BURN.runs.core1.steps[3].days));
  assert.equal(first.power["5-4"], BURN.runs.core1.steps[3].power[BURN.groups.indexOf("5-4")]);
  const later = O.measure(2, 0.5, null); // a save that never signed: the low-leakage layout stands in
  assert.equal(later.openmc, false);
  assert.ok(Math.abs(later.days - 179) < 20);
});

test("the brief's days and boron are the runs'", () => {
  for (let w = 1; w <= 10; w++) {
    const cw = cycleWeek(w);
    const run = cw.cycle === 1 ? "core1" : "core2_low";
    const s = BURN.runs[run].steps[{ boc: 3, eq: 3, moc: 8, eoc: 12 }[cw.phase]];
    assert.ok(Math.abs(cw.boronPpm - s.boron) <= 5, `part ${w}: ${cw.boronPpm} against ${s.boron}`);
    assert.ok(Math.abs(cw.efpd - s.days) <= 1, `part ${w}: ${cw.efpd} against ${s.days}`);
  }
});

test("every outage on the calendar has the fuel desk for it, one cycle after the last", () => {
  const parts = Array.from({ length: 10 }, (_, i) => cycleWeek(i + 1)).filter((c) => c.outageFriday);
  assert.deepEqual(parts.map((c) => c.cycle), [1, 2, 3, 4]);
});

test("signing says what the number is", () => {
  assert.equal(fridayText("Priya: Fq 1.71. Teaching model only. Now tell Holt.", "shuffle"), "Priya: Core signed. Hottest assembly 1.71 times the average. Teaching model only. Now tell Holt.");
});

test("no invented numbers on the desk: the text quotes what the solver was measured at", () => {
  const src = readFileSync(join(root, "src/game/reload/ReloadDesk.tsx"), "utf8");
  assert.match(src, /about 2% on days, and about 0\.1 on the peak at the start/);
  assert.match(src, /Teaching model, not a license/);
});
