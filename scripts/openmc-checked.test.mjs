// Our OpenMC runs beside real reactors: the file is what the script writes, the measured numbers are the ones on record, and
// the words say what the numbers say.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-checked-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "m.mjs");
const from = (f) => JSON.stringify(join(root, "src/game", f));
writeFileSync(entry, `export * from ${from("academy/openmcChecked.ts")};\nexport { verdict } from ${from("academy/openmcVerdict.ts")};\nexport { REFS } from ${from("academy/refs.ts")};\nexport { flat, FLAT } from ${from("core3dModel.ts")};\n`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", "--loader:.json=json", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const real = JSON.parse(readFileSync(join(root, "reference/openmc/measured.json"), "utf8"));

test("openmcChecked.ts is what tools/openmc/checked.py writes", () => {
  const file = join(root, "src/game/academy/openmcChecked.ts");
  const before = readFileSync(file, "utf8");
  execFileSync("python3", [join(root, "tools/openmc/checked.py")]);
  assert.equal(readFileSync(file, "utf8"), before);
});

test("the measured side is the number on record, in the unit shown, with its page", () => {
  const want = { pwr: { boron: ["boron_ppm", 1], bankD: ["bank_d_pcm", 1], hotter: ["isothermal_pcm_per_F", 1.8], days: ["first_cycle_days", 1] }, msr: { rods: ["three_rods_pcm", 1], salt: ["fuel_salt_1e5_per_F", 1.8], hotter: ["isothermal_1e5_per_F", 1.8] }, pebble: { height: ["critical_height_cm", 1] }, bwr: {} };
  for (const [p, rows] of Object.entries(want)) {
    assert.deepEqual(Object.keys(M.CHECKED[p].rows).sort(), Object.keys(rows).sort(), p);
    for (const [id, [key, times]] of Object.entries(rows)) {
      const r = M.CHECKED[p].rows[id];
      assert.ok(Math.abs(r.real.v - real[p][key].v * times) < 0.006, `${p} ${id}`);
      assert.ok(M.REFS[r.cite.ref], r.cite.ref);
      assert.match(r.cite.page, /p\. \d/);
    }
  }
});

test("close, high, low and the wrong way", () => {
  const v = (a, s, c, t = null) => M.verdict({ v: a, s }, { v: c, s: t });
  assert.equal(v(1483, 2, 975).word, "52% high");
  assert.equal(v(422, 34, 788).mark, "▼");
  assert.equal(v(5.9, 1.9, -3.15).word, "wrong way");
  assert.equal(v(5484, 55, 5592).mark, "✓");
  assert.deepEqual([v(80, 15, 100).mark, v(80, 15, 100).word], ["✓", "within its error"]);
  assert.equal(v(-11.6, 0.2, -13.14).word, "12% weaker");
  assert.equal(v(80, 1, 100).mark, "▼");
});

test("rods only ever take away, and the curves end where the scorecard does", () => {
  for (const [p, pts] of Object.entries(M.WORTH)) for (let i = 1; i < pts.length; i++) assert.ok(pts[i][1] > pts[i - 1][1], `${p} at ${pts[i][0]}%`);
  assert.equal(M.WORTH.pwr.at(-1)[1], M.CHECKED.pwr.rows.bankD.ours.v);
  assert.equal(M.WORTH.msr.at(-1)[1], M.CHECKED.msr.rows.rods.ours.v);
});

test("a flat map is darkest at average and brighter the further from it", () => {
  const lum = (v) => M.flat(v).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (let i = 0; i < 10; i++) {
    assert.ok(lum(1 + (i + 1) / 10) > lum(1 + i / 10), `hot side at ${i}`);
    assert.ok(lum(1 - (i + 1) / 10) > lum(1 - i / 10), `cold side at ${i}`);
  }
});

test("the real first core, where it has been run, covers all 193 squares and averages 1", { skip: !M.CHECKED.pwr.first?.map }, () => {
  const f = M.CHECKED.pwr.first;
  const twins = (g) => { const [a, b] = g.split("-").map(Number); return a === 0 ? 1 : b === 0 || a === b ? 4 : 8; };
  const all = Object.entries(f.map);
  assert.equal(all.reduce((n, [g]) => n + twins(g), 0), 193);
  assert.ok(Math.abs(all.reduce((n, [g, v]) => n + twins(g) * v[0], 0) / 193 - 1) < 0.002);
  assert.equal(all.filter(([, v]) => v[2] !== null).length, 28);
});

test("the plant's own core gets each start-up test within its error", { skip: !M.CHECKED.pwr.first }, () => {
  for (const id of ["bankD", "hotter"]) {
    const r = M.CHECKED.pwr.rows[id];
    assert.ok(Math.abs(r.layout.v - r.real.v) <= 2 * r.layout.s, `${id}: ${r.layout.v} ± ${r.layout.s} against ${r.real.v}`);
    assert.ok(Math.abs(r.ours.v - r.real.v) > 2 * r.ours.s, `${id}: the teaching core is the one that's off`);
  }
});

test("the plant's own core holds steady at the plant's own boron", { skip: !M.CHECKED.pwr.first }, () => {
  const f = M.CHECKED.pwr.first;
  assert.ok(f.k.s < 0.001);
  assert.ok(Math.abs(f.k.v - 1) < 0.005, `k ${f.k.v}: more than 500 pcm off means the model or the data is wrong`);
});
