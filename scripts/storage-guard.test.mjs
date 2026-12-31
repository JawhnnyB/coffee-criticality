// A browser that refuses storage used to get a blank page, because naming localStorage throws there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const { build } = await loadEsbuild();
const o = await build({ entryPoints: [join(root, "src/game/storageGuard.ts")], bundle: true, format: "esm", write: false });
const { guardStorage } = await import("data:text/javascript;base64," + Buffer.from(o.outputFiles[0].text).toString("base64"));

test("refused storage gets a stand-in that works for the visit", () => {
  const w = {};
  Object.defineProperty(w, "localStorage", { configurable: true, get() { throw new Error("denied"); } });
  assert.equal(guardStorage(w), false);
  w.localStorage.setItem("a", 1);
  assert.equal(w.localStorage.getItem("a"), "1");
  assert.equal(w.localStorage.getItem("b"), null);
  assert.deepEqual([w.localStorage.length, w.localStorage.key(0)], [1, "a"]);
  w.localStorage.removeItem("a");
  assert.equal(w.localStorage.length, 0);
});

test("working storage is left alone", () => {
  const box = { getItem: () => null };
  const w = { localStorage: box };
  assert.equal(guardStorage(w), true);
  assert.equal(w.localStorage, box);
});

test("the guard is the first thing the game loads", () => {
  const s = readFileSync(join(root, "src/game/GameApp.tsx"), "utf8");
  assert.match(/^import .*$/m.exec(s)[0], /storageGuard/);
});
