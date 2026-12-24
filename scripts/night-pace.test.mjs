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
writeFileSync(entry, ["nightwatch/model.ts", "frameRate.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);

const pump = (n) => n.events.find((e) => e.def.id === "feed-pump").def.escalate;

test("night pace changes the time to act, the wait for coffee, and the drain", () => {
  const deal = (pace, night = 1) => {
    W.setNightPace(pace);
    return W.newNight("pwr", night);
  };
  const std = deal("standard");
  const rel = deal("relaxed");
  const nuke = deal("nuke");
  assert.deepEqual([pump(std), std.brewEvery, std.drain], [80, 75, 1]);
  assert.deepEqual([pump(rel), rel.brewEvery, rel.drain], [108, 55, 0.7]);
  assert.deepEqual([pump(nuke), nuke.brewEvery, nuke.drain], [58, 90, 1.3]);
  // The pace changes the time, never the problems.
  const ids = (n) => n.events.map((e) => e.def.id).join();
  assert.equal(ids(deal("relaxed", 3)), ids(deal("nuke", 3)));
  W.setNightPace("standard");
});
