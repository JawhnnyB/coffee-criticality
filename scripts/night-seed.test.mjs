import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["nightwatch/model.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);
const SITES = ["pwr", "bwr", "pebble", "msr"];

test("the night keeps the seed that dealt it", () => {
  const n = W.newNight("pwr", 1, 42);
  assert.equal(n.seed, 42);
  W.setNextNightSeed(99);
  assert.equal(W.newNight("pwr", 2).seed, 99);
  assert.equal(W.newNight("pwr", 1).seed, W.seedFor("pwr", 1));
  assert.equal(W.newNight("pwr", 1, undefined, 2).seed, W.seedFor("pwr", 1, 2));
});

test("the four nights of one rotation mostly show new problems", () => {
  for (const site of SITES) {
    const ids = [1, 2, 3, 4].flatMap((k) => W.newNight(site, k).events.map((e) => e.def.id));
    assert.ok(new Set(ids).size >= ids.length - 3, `${site}: ${ids.join(" ")}`);
  }
});
