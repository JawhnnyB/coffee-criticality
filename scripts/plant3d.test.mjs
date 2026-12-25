#!/usr/bin/env node
// The whole plant in 3D (src/game/plant3dTemps.ts, public/models): every plant with a button has a model, the model's
// parts have what the game reads, and the temperatures and the flow come from the live plant models.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-plant3d-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "plant.mjs");
const src = (f) => JSON.stringify(join(root, "src/game", f));
writeFileSync(entry, `export * from ${src("plant3dTemps.ts")};export { PLANTS_3D } from ${src("core3dModel.ts")};export * as B from ${src("plantModel/bwr.ts")};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const P = await import(out);
const models = join(root, "public/models");

/** The parts named in a model file, with what each says. */
function parts(kind) {
  const f = readFileSync(join(models, `${kind}.glb`));
  assert.equal(f.toString("ascii", 0, 4), "glTF");
  return JSON.parse(f.toString("utf8", 20, 20 + f.readUInt32LE(12))).nodes.filter((n) => n.mesh !== undefined);
}

test("the button, the models and the live plants name the same reactors", () => {
  const files = readdirSync(models).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4)).sort();
  assert.deepEqual([...P.PLANTS_3D].sort(), files);
  assert.deepEqual(Object.keys(P.FULL).sort(), files);
});

for (const kind of P.PLANTS_3D) {
  const meta = JSON.parse(readFileSync(join(models, `${kind}.json`), "utf8"));
  const now = P.FULL[kind]();

  test(`${kind}: every part says what it is and what it does`, () => {
    for (const n of parts(kind)) assert.ok(n.extras?.role && n.extras?.part && n.extras?.tell && "door" in n.extras, n.name);
  });

  test(`${kind}: the colors in the game are the ones the model was checked with`, () => {
    for (const [role, t] of Object.entries(meta.temps.C)) {
      if (now.temps[role] === undefined) assert.fail(`${role} has no temperature in the game`);
      [t].flat().forEach((v, i) => assert.ok(Math.abs([now.temps[role]].flat()[i] - v) <= 1, `${role}: ${now.temps[role]} and ${t}`));
    }
    for (const t of Object.values(now.temps).flat()) assert.ok(t >= now.range[0] && t <= now.range[1], `${t} is off the scale`);
  });

  test(`${kind}: every step of every loop has a line to follow`, () => {
    const line = new Set(meta.pipes.map((p) => p.name));
    meta.loops.forEach((loop, k) => loop.slice(0, -1).forEach((n) => assert.ok(line.has(n) || meta.inside[`${k + 1}:${n}`]?.length, `${k + 1}:${n}`)));
  });
}

test("the board moves the plant: slower pumps, slower loops and less power", () => {
  const s = P.B.bwrPresetFull();
  const was = P.bwrNow(s);
  assert.ok(Math.abs(was.flow.loop - 1) < 0.02 && Math.abs(was.power - 1) < 0.02 && Math.abs(was.level) < 0.05);
  assert.equal(P.B.bwrAct(s, { kind: "flow", set: 0.7 }), null);
  for (let i = 0; i < 1200; i += 1) P.B.stepBwr(s, { rods: 0 }, 0.1);
  const now = P.bwrNow(s);
  assert.ok(Math.abs(now.flow.loop - 0.7) < 0.02, `loop ${now.flow.loop}`);
  assert.ok(now.power < 0.85 && now.power > 0.6, `power ${now.power}`);
  P.B.bwrAct(s, { kind: "tripPumps" });
  for (let i = 0; i < 1200; i += 1) P.B.stepBwr(s, { rods: 0 }, 0.1);
  assert.ok(P.bwrNow(s).flow.loop < 0.02, "tripped pumps stop");
});
