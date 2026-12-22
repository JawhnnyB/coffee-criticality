#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-skip-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, `export { canSkipAhead } from ${JSON.stringify(join(root, "src/game/skipAhead.ts"))};\nexport { UI } from ${JSON.stringify(join(root, "src/game/uiStrings.ts"))};\n`);
const out = join(dir, "skip.mjs");
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const { canSkipAhead, UI } = await import(out);

const base = () => ({ period: "morning", flags: {}, objective: "", day: 1, shuffleDone: false });

test("false at the start of day 1", () => {
  assert.equal(canSkipAhead(base()), false);
});
test("true with jobsDoneEarly in the morning", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  assert.equal(canSkipAhead(s), true);
});
test("false once it is afternoon", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  s.period = "afternoon";
  assert.equal(canSkipAhead(s), false);
});
test("false on a night rotation", () => {
  const s = base();
  s.objective = UI.jobsDoneEarly;
  s.flags["rot:nights"] = true;
  assert.equal(canSkipAhead(s), false);
});
test("true on Friday after Priya has seen the map", () => {
  const s = base();
  s.day = 5;
  s.shuffleDone = true;
  s.flags.priyaMap = true;
  assert.equal(canSkipAhead(s), true);
});
test("false on Friday before the map", () => {
  const s = base();
  s.day = 5;
  s.shuffleDone = true;
  assert.equal(canSkipAhead(s), false);
});
