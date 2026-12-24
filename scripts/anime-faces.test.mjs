#!/usr/bin/env node
// Talk faces with feeling (AnimeFace.tsx, tools/artkit/anime_faces.py): a sheet per crew member with a row for every
// mood the dialogue uses and three frames (shut, open, blink); the emotes; and the art repaints pixel for pixel.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, readdirSync } from "node:fs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public/art/ui/faces");
const size = (f) => { const b = readFileSync(join(dir, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const CREW = ["mabel", "holt", "colt", "elena", "tommy", "marcus", "priya", "jordan"];

test("a sheet per crew member: 3 frames by 6 moods of 64x64", () => {
  for (const who of CREW) assert.deepEqual(size(`${who}.png`), [192, 384], who);
});

test("the sheet's rows are the moods the dialogue uses, in content.ts order", () => {
  const content = readFileSync(join(root, "src/game/content.ts"), "utf8");
  const moods = content.match(/export type Mood = ([^;]+);/)[1].match(/"(\w+)"/g).map((m) => m.slice(1, -1));
  const face = readFileSync(join(root, "src/game/AnimeFace.tsx"), "utf8");
  const rows = Object.fromEntries([...face.matchAll(/(\w+): (\d)/g)].filter(([, k]) => moods.includes(k)).map(([, k, v]) => [k, Number(v)]));
  assert.deepEqual(Object.keys(rows).sort(), [...moods].sort(), "every mood has a row");
  const py = readFileSync(join(root, "tools/artkit/anime_faces.py"), "utf8");
  const order = py.match(/MOODS = \[([^\]]+)\]/)[1].match(/'(\w+)'/g).map((m) => m.slice(1, -1));
  for (const [k, v] of Object.entries(rows)) assert.equal(order[v], k, `row ${v} is ${k} in the painter too`);
});

test("the crew's faces: the default set, 48px a frame, drawn from the sprites, and the opening's stills match", () => {
  const at = (f) => { const b = readFileSync(join(root, "public/art/ui", f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  for (const who of CREW) assert.deepEqual(at(`faces-crew/${who}.png`), [144, 288], who);
  for (const who of [...CREW, "player"]) for (const m of ["smile", "talk"]) assert.deepEqual(at(`portraits/portrait-${who}-${m}.png`), [48, 48], who);
  const face = readFileSync(join(root, "src/game/AnimeFace.tsx"), "utf8");
  assert.match(face, /anime: \{ dir: "faces-crew", px: 48 \}/);
  const r = spawnSync("python3", ["tools/artkit/crew_faces.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the emotes are there", () => {
  const files = readdirSync(dir);
  for (const e of ["sparkle", "heart", "vein", "sweat"]) {
    assert.ok(files.includes(`emote-${e}.png`), e);
    assert.deepEqual(size(`emote-${e}.png`), [16, 16]);
  }
});

test("the faces repaint the same, pixel for pixel", () => {
  const r = spawnSync("python3", ["tools/artkit/anime_faces.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the DS trainer-card set: same layout at 80px a frame, 15 colours a frame at most", () => {
  const gdir = join(root, "public/art/ui/faces-gen4");
  for (const who of CREW) {
    const b = readFileSync(join(gdir, `${who}.png`));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [240, 480], who);
  }
  const r = spawnSync("python3", ["-c", `
import sys
from PIL import Image
import numpy as np
for who in ${JSON.stringify(CREW)}:
    a = np.asarray(Image.open('public/art/ui/faces-gen4/' + who + '.png').convert('RGBA'))
    for ry in range(6):
        for cx in range(3):
            f = a[ry*80:(ry+1)*80, cx*80:(cx+1)*80]
            n = len(np.unique(f[f[..., 3] > 0][:, :3], axis=0))
            if n > 15: print(who, ry, cx, n); sys.exit(1)
`], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("no cream teaching picture is left: they are dark plant screens", () => {
  const r = spawnSync("python3", ["tools/artkit/dark_screens.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
