// The curves in the Results app are the run's own cases: rebuild the file from summary.csv and compare.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "src/game/academy/openmcCurves.ts");

test("openmcCurves.ts is what tools/openmc/curves.py writes from reference/openmc", () => {
  const before = readFileSync(file, "utf8");
  execFileSync("python3", [join(root, "tools/openmc/curves.py")]);
  assert.equal(readFileSync(file, "utf8"), before);
});

test("every k on a curve is a finished case", () => {
  const ks = new Set(["summary.csv", "neutron_life.csv"].flatMap((f) => readFileSync(join(root, "reference/openmc", f), "utf8").trim().split("\n").slice(1)).map((l) => l.match(/,(\d\.\d{6,}),/)?.[1]).map((k) => Number(k).toFixed(5)));
  for (const q of JSON.parse(readFileSync(join(root, "reference/openmc/bwr_even_map.json"), "utf8")).states) ks.add(q.k.toFixed(5));
  const text = readFileSync(file, "utf8");
  const pts = [...text.matchAll(/\[[\d.]+, (\d\.\d+), 0\.\d+\]/g)].map((m) => Number(m[1]).toFixed(5));
  assert.ok(pts.length >= 35);
  for (const k of pts) assert.ok(ks.has(k), `${k} is a case`);
});
