// Cabinet callbacks keep one identity across GameApp renders, so pausing does not restart a cabinet.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-stable-"));
const out = join(dir, "stableHandlers.mjs");
const built = spawnSync(
  process.env.ESBUILD ?? "npx",
  [...(process.env.ESBUILD ? [] : ["esbuild"]), join(root, "src/game/stableHandlers.ts"), "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`],
  { encoding: "utf8", cwd: root },
);
if (built.status !== 0) throw new Error(built.stderr || built.stdout || "esbuild failed");
const { makeStableHandlers } = await import(out);

test("same key keeps the same function across renders", () => {
  const h = makeStableHandlers();
  const first = h("ov1:onAbort", () => "render 1");
  const second = h("ov1:onAbort", () => "render 2");
  assert.equal(first, second);
});

test("the stable function calls the newest one given", () => {
  const h = makeStableHandlers();
  const f = h("ov1:onDone", (n) => n + 1);
  h("ov1:onDone", (n) => n * 10);
  assert.equal(f(3), 30);
});

test("different keys stay separate", () => {
  const h = makeStableHandlers();
  const a = h("ov1:onDone", () => "a");
  const b = h("ov2:onDone", () => "b");
  assert.notEqual(a, b);
  assert.equal(a(), "a");
  assert.equal(b(), "b");
});

test("arguments pass through, default parameters included", () => {
  const h = makeStableHandlers();
  const f = h("ov3:onDone", (score, leftover = 0) => [score, leftover]);
  assert.deepEqual(f(7), [7, 0]);
  assert.deepEqual(f(7, 2), [7, 2]);
});
