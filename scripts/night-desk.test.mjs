import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["keyOwner.ts", "nightwatch/cameraPass.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);

const read = (f) => readFileSync(join(root, "src", f), "utf8");
const ui = read("game/nightwatch/NightShift.tsx");

test("bugs 1 and 4: the night has its own pause card, a button for it, and the question about leaving is on it", () => {
  assert.ok(ui.includes("ownPause()"));
  assert.ok(ui.includes('data-testid="nw-pause"'));
  assert.ok(read("game/GameApp.tsx").includes('e.code !== "Escape" || keysOwned() || pauseOwned()'));
  assert.ok(read("game/Desktop.tsx").includes("keysOwned() || pauseOwned()"));
  const card = ui.slice(ui.indexOf('data-testid="nw-paused"'));
  assert.ok(card.includes('data-testid="nw-leave-ask"'));
  const release = W.ownPause();
  assert.equal(W.pauseOwned(), true);
  release();
  release();
  assert.equal(W.pauseOwned(), false);
});

test("bug 11: changing camera needs the tablet, and a full pair of hands says why", () => {
  assert.ok(ui.includes("if (!n.tablet && !lift(true)) return;"));
  assert.ok(ui.includes("You're pouring. Give it a minute."));
});

test("the board and the cameras are never on screen together", () => {
  const at = ui.indexOf("{n.tablet ? (");
  const desk = ui.indexOf('className="nw-desk"');
  assert.ok(at > 0 && ui.indexOf('className="nw-tablet"') > at && desk > ui.indexOf('className="nw-tablet"'));
  assert.ok(ui.slice(at, desk).includes("nw-canvas") && !ui.slice(at, desk).includes("nw-tile-"));
});

test("the camera pass can be turned off, and the painter asks", () => {
  assert.deepEqual(W.cameraPass({}), { breathe: true, grain: true, bar: true, vignette: true });
  assert.deepEqual(W.cameraPass({ photo: true }), { breathe: false, grain: false, bar: false, vignette: false });
  const src = read("game/nightwatch/cameras.ts");
  for (const key of ["cameraPass(opts)", "pass.breathe", "pass.grain", "pass.bar", "pass.vignette"]) assert.ok(src.includes(key), key);
  assert.ok(ui.includes("photo: photo.current"));
});
