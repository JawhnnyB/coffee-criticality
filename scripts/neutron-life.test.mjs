/** The neutron screen's numbers: they come from finished runs, they add up, and nothing is filled in where no run exists. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-life-"));
const entry = join(dir, "in.ts");
const src = join(root, "src/game/neutrons");
writeFileSync(entry, `export * as M from ${JSON.stringify(join(src, "model.ts"))};\nexport { LIFE } from ${JSON.stringify(join(src, "life.ts"))};`);
const out = join(dir, "life.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout || "esbuild failed");
const { M, LIFE } = await import(out);
const csv = readFileSync(new URL("../reference/openmc/summary.csv", import.meta.url), "utf8").trim().split("\n");
const head = csv[0].split(",");
const FIRST = Object.fromEntries(csv.slice(1).map((l) => { const c = l.split(","); return [c[0], { k: Number(c[head.indexOf("keff")]), s: Number(c[head.indexOf("sigma")]) }]; }));
// The boiling water core's blade positions were run twice more, for longer; the game shows the average of the two.
const LONG = Object.fromEntries(JSON.parse(readFileSync(new URL("../reference/openmc/bwr_even_map.json", import.meta.url), "utf8")).states.map((q) => [q.blades, q]));
const lives = Object.entries(LIFE).flatMap(([kind, by]) => Object.entries(by).map(([x, l]) => ({ kind, x: Number(x), l })));

test("every stop on every control is a finished run with that k", () => {
  for (const [kind, knob] of Object.entries(M.KNOB)) {
    for (const [x, k] of knob.pts) {
      const run = FIRST[`${kind}/${knob.deck(x)}`];
      assert.ok(run, `${kind} ${x}: no run called ${knob.deck(x)}`);
      const long = kind === "bwr" ? LONG[x] : null;
      assert.ok(Math.abs((long ?? run).k - k) < 1e-5, `${kind} ${x}`);
      if (long) assert.ok(Math.abs(long.k - run.k) < 3 * Math.hypot(long.s, run.s), `${kind} ${x}: the longer runs agree with the first one`);
    }
  }
});

test("a counted run is long enough to quote, and its k agrees with the first run of the same model", () => {
  assert.ok(lives.length >= 1);
  for (const { l } of lives) {
    assert.ok(l.histories >= 1_500_000, `${l.deck}: only ${l.histories} neutrons`);
    assert.ok(l.k[1] < 0.0012, `${l.deck}: ± ${l.k[1]}`);
    // The library may differ (VII.1 here, VIII.0 first), which moves k by a few tenths of a percent.
    assert.ok(Math.abs(l.k[0] - FIRST[l.deck].k) < 0.01, `${l.deck}: ${l.k[0]} against ${FIRST[l.deck].k}`);
  }
});

test("the six factors multiply back to the k OpenMC counted", () => {
  for (const { l } of lives) {
    const f = (n) => l.factors[n][0];
    const six = f("eps") * f("p") * f("f") * f("eta") * f("PFNL") * f("PTNL") * f("extra");
    assert.ok(Math.abs(six - f("product")) < 2e-4);
    assert.ok(Math.abs(six - l.k[0]) < 4 * Math.hypot(l.k[1], l.factors.product[1]) + 1e-3, `${l.deck}: ${six} against ${l.k[0]}`);
  }
});

test("all four plants are counted, and each explanation is true of its own numbers", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(LIFE).map(([k, by]) => [k, Object.keys(by)])), { pwr: ["975", "1500"], bwr: ["0", "75"], msr: ["0"], pebble: ["100", "175"] });
  const six = ["eps", "p", "f", "eta", "PFNL", "PTNL"];
  const move = (kind, a, b) => Object.fromEntries(six.map((n) => [n, LIFE[kind][b].factors[n][0] / LIFE[kind][a].factors[n][0] - 1]));
  const pwr = move("pwr", "975", "1500"), bwr = move("bwr", "0", "75"), peb = move("pebble", "100", "175");
  assert.ok(pwr.f < -0.05 && six.every((n) => n === "f" || Math.abs(pwr[n]) < 0.02), JSON.stringify(pwr)); // boron: f drops the most
  assert.ok(bwr.p < -0.1 && bwr.eps > 0.05 && six.every((n) => n === "p" || Math.abs(bwr[n]) < Math.abs(bwr.p)), JSON.stringify(bwr)); // steam: p drops, eps rises
  assert.ok(["eps", "p", "f", "eta"].every((n) => Math.abs(peb[n]) < 0.01) && peb.PFNL > 0.2, JSON.stringify(peb)); // size: only the two about staying in
});

test("the salt count is per neutron born in the core, and only the salt has fuel outside it", () => {
  for (const { kind, l } of lives) assert.ok(kind === "msr" ? Math.abs(l.bornInCore - 0.89) < 0.005 : l.bornInCore === 1, `${kind} ${l.bornInCore}`);
});

test("every neutron is accounted for: the bars add to 1,000 plus the few knocked loose", () => {
  for (const { l } of lives) {
    const s = M.summary(l);
    assert.ok(Math.abs(s.total - 1000 * l.factors.extra[0]) < 1.5, `${l.deck}: ${s.total}`);
    assert.ok(s.perSplit > 2.4 && s.perSplit < 2.6, `${l.deck}: ${s.perSplit} per split`);
    for (const fate of M.fates(l)) assert.ok(fate.n > 0 && fate.s < 5, `${l.deck} ${fate.id} ${fate.n}`);
    const slowOut = Math.max(0, 1000 * l.factors.L2[0]); // slow ones lost, where the edge takes those too
    assert.ok(Math.abs(s.outFast + slowOut - s.back - s.edge) < 0.5, "what flew out less what came back is what the edge kept");
  }
});

test("where each core holds matches the numbers worked out from the first runs", () => {
  assert.ok(Math.abs(M.criticalSetting(M.KNOB.pwr.pts).at - 1483) < 3);
  assert.ok(Math.abs(M.criticalSetting(M.KNOB.pebble.pts).at - 97.1) < 0.6);
  assert.equal(M.criticalSetting(M.KNOB.msr.pts).exact, true);
  assert.equal(M.criticalSetting(M.KNOB.bwr.pts).rough, true);
});

test("the textbook curve is claimed only for the cores that follow it", () => {
  assert.equal(M.hillFits(M.hillOf("msr")), true);
  assert.equal(M.hillFits(M.hillOf("pwr")), true);
  assert.equal(M.hillFits(M.hillOf("bwr")), false);
  assert.equal(M.hillFits(M.hillOf("pebble")), false);
  const msr = M.hillOf("msr");
  assert.ok(Math.abs(Math.PI / msr.B - 197) < 2, `${Math.PI / msr.B}`);
});
