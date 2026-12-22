#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-b-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, `export { dtHoldLine, fuelPriyaLine, scalePriyaLine, coldOpenLine, priyaHonestLine } from ${JSON.stringify(join(root, "src/game/siteText.ts"))};\n`);
const out = join(dir, "b.mjs");
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const { dtHoldLine, fuelPriyaLine, scalePriyaLine, coldOpenLine, priyaHonestLine } = await import(out);

test("ΔT hold range changes with reactor", () => {
  assert.match(dtHoldLine("pwr"), /twenty-eight to thirty-six/);
  assert.match(dtHoldLine("bwr"), /eight to fourteen/);
  assert.match(dtHoldLine("pebble"), /four hundred fifty to five hundred/);
  assert.match(dtHoldLine("msr"), /forty to eighty/);
});
test("fuel Priya line changes with reactor", () => {
  assert.match(fuelPriyaLine("pwr"), /cladding/);
  assert.match(fuelPriyaLine("pebble"), /coatings/);
  assert.match(fuelPriyaLine("msr"), /uranium in the salt/);
});
test("scale line is the same for all", () => {
  assert.equal(scalePriyaLine(), "Same equation, three boundaries. Depletion poisons k∞. Teaching proxies, not OpenMC.");
});
test("cold open and Priya honest lines drop loading sheet for pebble and salt", () => {
  assert.match(coldOpenLine("pwr"), /loading sheet/);
  assert.doesNotMatch(coldOpenLine("pebble"), /loading sheet/);
  assert.doesNotMatch(priyaHonestLine("msr"), /loading sheet/);
});
