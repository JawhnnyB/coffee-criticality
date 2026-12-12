// Talk choices from the keyboard, the walking prompt's names, and who gets E when a person and an object are both
// in reach. Pure helpers: choiceKeys.ts and nearLabel.ts.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-feel-"));
async function load(name) {
  const out = join(dir, `${name}.mjs`);
  const built = spawnSync(
    process.env.ESBUILD ?? "npx",
    [...(process.env.ESBUILD ? [] : ["esbuild"]), join(root, `src/game/${name}.ts`), "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`],
    { encoding: "utf8", cwd: root },
  );
  if (built.status !== 0) throw new Error(built.stderr || built.stdout || "esbuild failed");
  return import(out);
}
const { choiceKey } = await load("choiceKeys");
const { callName, nearPrompt, npcOverObject } = await load("nearLabel");

test("number keys pick that choice, and only choices that exist", () => {
  assert.equal(choiceKey("Digit1", 3, -1), 0);
  assert.equal(choiceKey("Numpad3", 3, 0), 2);
  assert.equal(choiceKey("Digit3", 2, 0), null);
  assert.equal(choiceKey("Digit0", 3, 0), null);
});

test("Enter, Space and E pick the focused choice, or the first", () => {
  for (const k of ["Enter", "NumpadEnter", "Space", "KeyE"]) {
    assert.equal(choiceKey(k, 3, 1), 1);
    assert.equal(choiceKey(k, 3, -1), 0);
  }
});

test("other keys and an empty list do nothing", () => {
  assert.equal(choiceKey("KeyS", 3, 0), null);
  assert.equal(choiceKey("ArrowDown", 3, 0), null);
  assert.equal(choiceKey("Digit1", 0, -1), null);
});

test("people are called what the story calls them", () => {
  assert.equal(callName("mabel", "Dr. Mabel Quinn"), "Mabel");
  assert.equal(callName("elena", "Elena Voss"), "Elena");
  assert.equal(callName("holt", "Mr. Reginald Holt"), "Holt");
  assert.equal(nearPrompt("Meet Quinn", "mabel", "Dr. Mabel Quinn"), "Meet Mabel");
  assert.equal(nearPrompt("Greet Voss", "elena", "Elena Voss"), "Greet Elena");
  assert.equal(nearPrompt("Meet Holt", "holt", "Mr. Reginald Holt"), "Meet Holt");
});

test("labels that are not a greeting are left alone", () => {
  assert.equal(nearPrompt("Board A", null, undefined), "Board A");
  assert.equal(nearPrompt("Valve 14 — hissing", "elena", "Elena Voss"), "Valve 14 — hissing");
});

const board = { x: 64, y: 80, w: 96, h: 48 };
// The control room board (content.ts) and Holt where he stands at 07:30, a step left of the player.
const holt = { id: "holt", x: 117, y: 140 };

test("facing the object keeps the object", () => {
  assert.equal(npcOverObject({ x: 136, y: 138, facing: "up" }, board, [holt]), null);
});

test("facing the person gives E to the person", () => {
  assert.equal(npcOverObject({ x: 136, y: 138, facing: "left" }, board, [holt]), "holt");
});

test("a person out of reach never takes E", () => {
  assert.equal(npcOverObject({ x: 136, y: 138, facing: "left" }, board, [{ id: "holt", x: 90, y: 138 }]), null);
});

test("no object means nothing to override", () => {
  assert.equal(npcOverObject({ x: 136, y: 138, facing: "left" }, null, [holt]), null);
});
