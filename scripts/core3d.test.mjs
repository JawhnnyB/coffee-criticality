#!/usr/bin/env node
// The 3D cores on the design screens (src/game/core3dModel.ts): the data adds up, the colours run green to red, and
// three.js stays out of the game's own bundle.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-core3d-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "core.mjs");
writeFileSync(entry, `export * from ${JSON.stringify(join(root, "src/game/core3dModel.ts"))};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const C = await import(out);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

test("each core has the right number of columns, and power averages 1", () => {
  assert.equal(C.CORES.pwr.xy.length, 193);
  assert.equal(C.CORES.bwr.xy.length, 740);
  for (const kind of ["pwr", "bwr", "msr"])
    for (const s of C.CORES[kind].states) {
      assert.equal(s.r.length, C.CORES[kind].xy.length, `${kind} ${s.label}`);
      assert.ok(Math.abs(mean(s.r) - 1) < 0.002, `${kind} ${s.label} map`);
      assert.ok(Math.abs(mean(s.a) - 1) < 0.002, `${kind} ${s.label} height`);
    }
});

test("the boiling water core is the same in every eighth at all five blade positions, and matches the reference and the Academy", () => {
  const { xy, w, states } = C.CORES.bwr;
  const ref = JSON.parse(readFileSync(join(root, "reference/openmc/bwr_even_map.json"), "utf8")).states;
  assert.equal(states.length, 5);
  states.forEach((s, q) => {
    const E = ref[q].grid;
    assert.equal(Math.round(s.rod * 100), ref[q].blades);
    assert.ok(Math.abs(s.k - ref[q].k) < 0.00006 && s.s === ref[q].s, `${s.label} k`);
    assert.ok(ref[q].agree_rms_pct < 1.2 && ref[q].gap_sigmas < 2, `${s.label}: the two runs agree`);
    s.a.forEach((v, i) => assert.ok(Math.abs(v - ref[q].axial[i]) < 0.002, `${s.label} height ${i}`));
    const n = E.length;
    const at = E.map(() => Array(n).fill(0)); // bundle centers sit half a width off the middle
    xy.forEach(([x, y], i) => (at[Math.round(y / w - 0.5) + n / 2][Math.round(x / w - 0.5) + n / 2] = s.r[i]));
    for (let j = 0; j < n; j += 1)
      for (let i = 0; i < n; i += 1) {
        assert.ok(Math.abs(at[j][i] - E[j][i]) < 0.002, `${i},${j} is the reference map's`);
        for (const twin of [at[j][n - 1 - i], at[n - 1 - j][i], at[i][j]]) assert.ok(Math.abs(at[j][i] - twin) < 0.0011, `${i},${j} and its twin`);
      }
  });
  const academy = readFileSync(join(root, "src/game/academy/openmcResults.ts"), "utf8").match(/"radialPower":.*?"bwr":\{"pitchCm":[\d.]+,"grid":(\[\[.*?\]\])/)[1];
  assert.deepEqual(JSON.parse(academy), ref[0].grid.map((row) => row.map((v) => Number(v.toFixed(3)))));
});

test("rods going in always lower k, and the pebble bed goes critical between 80 and 100 cm", () => {
  for (const kind of ["pwr", "bwr", "msr"]) {
    const k = C.CORES[kind].states.map((s) => s.k);
    for (let i = 1; i < k.length; i += 1) assert.ok(k[i] < k[i - 1], `${kind} step ${i}`);
  }
  const at = (l) => C.CORES.pebble.states.find((s) => s.label === l).k;
  assert.ok(at("80 cm") < 1 && at("100 cm") > 1);
});

test("the coldest piece is green and the hottest is red", () => {
  const [r, g, bl] = C.heat(0);
  assert.ok(g > 0.9 && r < 0.3 && bl < 0.4);
  const h = C.heat(5);
  assert.ok(h[0] > 0.9 && h[1] < 0.2 && h[2] < 0.3);
});

test("pieces fill every core, and graphite pebbles make no power", () => {
  assert.equal(C.pieces("pwr", 0).length, 193 * 24);
  const p = C.pieces("pebble", 2);
  assert.ok(p.some((c) => !c.fuel) && p.every((c) => (c.fuel ? c.v > 0 : c.v === 0)));
});

test("three.js loads only with the 3D view", () => {
  const builder = readFileSync(join(root, "src/game/ReactorBuilder.tsx"), "utf8");
  assert.match(builder, /lazy\(\(\) => import\("\.\/Core3D"\)/);
  for (const f of ["ReactorBuilder.tsx", "ParlorApps.tsx", "GameApp.tsx"])
    assert.doesNotMatch(readFileSync(join(root, "src/game", f), "utf8"), /from "\.\/(Core3D|core3dScene)"/);
  for (const f of ["LivePlant3D.tsx", "LiveBwr.tsx", "usePlant3d.ts"])
    assert.doesNotMatch(readFileSync(join(root, "src/game", f), "utf8"), /import \{[^}]*\} from "(three|\.\/(core3dScene|plant3dModel))/, f);
  assert.doesNotMatch(readFileSync(join(root, "src/game/Core3D.tsx"), "utf8"), /import \{[^}]*\} from "\.\/plant3dModel"/);
});
