#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-bdef-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, `export { withTypeDefaults, DEFAULT_PLANT } from ${JSON.stringify(join(root, "src/game/plant.ts"))};\nexport { computeKeff } from ${JSON.stringify(join(root, "src/game/nuclearLab.ts"))};\n`);
const out = join(dir, "bdef.mjs");
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const { withTypeDefaults, DEFAULT_PLANT, computeKeff } = await import(out);

test("all four types hold after withTypeDefaults", () => {
  for (const t of ["pwr", "bwr", "pebble", "msr"]) {
    const p = withTypeDefaults(DEFAULT_PLANT, t);
    const k = computeKeff(p);
    // The frozen sim still scores a day with this old formula, so the defaults must keep it near 1.
    assert.ok(Math.abs(k.kCore - 1) <= 0.005, `${t}: ${k.kCore}`);
  }
});
test("pebble then PWR resets enrich and burnup", () => {
  const pebble = withTypeDefaults(DEFAULT_PLANT, "pebble");
  const pwr = withTypeDefaults(pebble, "pwr");
  assert.equal(pwr.enrich, 4.5);
  assert.equal(pwr.burnupMWd_kg, 0);
});
