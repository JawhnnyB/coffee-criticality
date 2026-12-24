// Pennsylvania and the Radiation app: the sums add up, every figure has a source, and nothing is left "pending".
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "region-"));
const entry = join(dir, "e.ts");
const from = (f) => JSON.stringify(join(root, "src/game", f));
writeFileSync(entry, `export * from ${from("region.ts")};\nexport * from ${from("radiation.ts")};\nexport { REFS } from ${from("academy/refs.ts")};\nexport { usesOf } from ${from("browser/pages.ts")};\nexport { skyMinutes, SUNRISE, SUNSET } from ${from("daylight.ts")};\n`);
const out = join(dir, "e.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || "esbuild failed");
const R = await import(out);

test("the region is Pennsylvania, and the data file says the same as the game", () => {
  const f = JSON.parse(readFileSync(join(root, "public/data/background.json"), "utf8"));
  assert.equal(R.REGION, "Pennsylvania");
  assert.equal(f.region, R.REGION);
  assert.deepEqual([f.cosmic, f.terrestrial, f.total], [R.GROUND.pa.cosmic, R.GROUND.pa.terrestrial, R.GROUND.pa.total]);
  assert.deepEqual(f.usAverage, R.GROUND.us);
  assert.ok(Math.abs(R.GROUND.pa.cosmic + R.GROUND.pa.terrestrial - R.GROUND.pa.total) < 0.05);
});

test("every radiation figure names a source that exists, and where in it to look", () => {
  assert.ok(R.ALL_FACTS.length > 30);
  for (const f of R.ALL_FACTS) {
    assert.ok(f.cites.length, `${f.label} has a source`);
    for (const c of f.cites) {
      assert.ok(R.REFS[c.ref], `${f.label}: ${c.ref}`);
      assert.ok(c.page.length > 2, f.label);
      if (R.REFS[c.ref].kind === "pdf") assert.match(c.page, /\d/, `${f.label} gives a page`);
      assert.ok(R.usesOf(c.ref).some((u) => u.label === f.label), `${f.label} is on its source's page in the Browser`);
    }
    assert.doesNotMatch(`${f.label} ${f.value} ${f.note ?? ""}`, /[Pp]ending/);
  }
});

test("doses run from small to large, and the legal limits match 10 CFR 20", () => {
  const m = R.DOSES.map((d) => d.mrem);
  assert.deepEqual(m, [...m].sort((a, b) => a - b));
  assert.deepEqual(R.DOSES.filter((d) => d.limit).map((d) => d.mrem), [100, 5000]);
});

test("the sliders use the halving and spreading laws", () => {
  assert.equal(R.left(1), 0.5);
  assert.equal(R.left(3), 0.125);
  assert.equal(R.doseNear(100, 1, 60), 100);
  assert.equal(R.doseNear(100, 2, 60), 25);
  assert.equal(R.doseNear(100, 1, 30), 50);
  // OSHA's tenth-value layers are its own check on the half-value ones: they should let through about a tenth.
  for (const k of ["cs137", "co60"]) for (const s of ["concrete", "steel", "lead"]) {
    const v = R.through(R.LAYERS[k].tenth[s], R.LAYERS[k].half[s]);
    assert.ok(v > 0.08 && v < 0.13, `${k} ${s}: ${v.toFixed(3)}`);
  }
});

test("Pennsylvania's days are longest in summer, and the painted sun keeps their hours", () => {
  const len = (s) => R.SEASON_PA[s].sunset - R.SEASON_PA[s].sunrise;
  assert.ok(len("summer") > len("spring") && len("spring") > len("fall") && len("fall") > len("winter"));
  for (const s of ["spring", "summer", "fall", "winter"]) {
    const f = R.SEASON_PA[s];
    assert.equal(R.skyMinutes(f.sunrise, f), R.SUNRISE, s);
    assert.equal(R.skyMinutes(f.sunset, f), R.SUNSET, s);
    let was = -1;
    for (let m = 0; m < 1440; m += 5) {
      const now = R.skyMinutes(m, f);
      assert.ok(now >= was && now >= 0 && now < 1440, `${s} ${m}`);
      was = now;
    }
    assert.match(R.seasonLine(s), /Harrisburg, Pennsylvania/);
  }
  assert.equal(R.skyMinutes(700), 700, "without a season the clock is the clock");
});
