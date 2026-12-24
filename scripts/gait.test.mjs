// How people walk and stand (src/game/gait.ts, tools/artkit/chibi.py). The owner, 24 December 2026: "Can you also tell
// me how the walking animation and in game walking, lighting and animations are? Is there anything you want to perfect".
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const out = join(mkdtempSync(join(tmpdir(), "gait-")), "gait.mjs");
await build({ entryPoints: [join(root, "src/game/gait.ts")], outfile: out, bundle: true, format: "esm", platform: "node", logLevel: "error" });
const G = await import(pathToFileURL(out));
const CREW = ["player", "mabel", "holt", "colt", "elena", "tommy", "marcus", "priya", "jordan"];

/** An 8-bit RGBA PNG with no interlace. */
function png(path) {
  const b = readFileSync(join(root, path)), idat = [], w = b.readUInt32BE(16), h = b.readUInt32BE(20), n = 4, row = w * n;
  assert.deepEqual([b[24], b[25], b[28]], [8, 6, 0], path);
  for (let i = 8; i < b.length; ) { const len = b.readUInt32BE(i), k = b.toString("latin1", i + 4, i + 8); if (k === "IDAT") idat.push(b.subarray(i + 8, i + 8 + len)); i += len + 12; }
  const raw = inflateSync(Buffer.concat(idat)), px = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < row; x++) {
    const f = raw[y * (row + 1)], v = raw[y * (row + 1) + 1 + x], a = x < n ? 0 : px[y * row + x - n], u = y ? px[(y - 1) * row + x] : 0, c = x < n || !y ? 0 : px[(y - 1) * row + x - n], q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c);
    px[y * row + x] = v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0);
  }
  return { w, h, px, cell: (col, line) => { const o = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const i = ((line * 64 + y) * w + col * 32 + x) * 4; o.push(px[i + 3] ? (px[i] << 16) | (px[i + 1] << 8) | px[i + 2] : -1); } return o; } };
}
const rows = (c) => { const ys = c.flatMap((v, i) => (v < 0 ? [] : [Math.floor(i / 32)])); return [Math.min(...ys), Math.max(...ys)]; };
/** How far apart the feet are: the width of what touches the floor. */
const spread = (c) => { const xs = c.flatMap((v, i) => (v < 0 || Math.floor(i / 32) < 61 ? [] : [i % 32])); return Math.max(...xs) - Math.min(...xs) + 1; };

test("a foot lands when you hear it land", () => {
  // playFoot sounds as the phase passes an odd number. Pictures 0 and 4 have a heel on the floor.
  assert.equal(G.stepAt(1), 0); assert.equal(G.stepAt(3), 4); assert.equal(G.stepAt(5), 0);
  assert.deepEqual(new Set(Array.from({ length: 32 }, (_, i) => G.stepAt(i / 8))), new Set([0, 1, 2, 3, 4, 5, 6, 7]));
  assert.match(readFileSync(join(root, "src/game/audio.ts"), "utf8"), /step % 2 !== 1\) return;/);
});

test("the crew's steps are measured on the floor, whoever says they're moving", () => {
  assert.equal(G.strideOf("tommy", "maintenance", 100, 100, 1), null, "just met");
  const seen = []; let t = 1;
  for (let i = 1; i <= 48; i++) { t += 1 / 60; seen.push(G.strideOf("tommy", "maintenance", 100 + i * 0.5, 100, t)); }
  assert.deepEqual(new Set(seen), new Set([0, 1, 2, 3, 4, 5, 6, 7]), "24 pixels is one whole stride");
  assert.equal(G.strideOf("tommy", "maintenance", 124, 100, t + 0.05), seen.at(-1), "a frame without moving isn't stopping");
  assert.equal(G.strideOf("tommy", "maintenance", 124, 100, t + 0.2), null, "standing still is");
  assert.equal(G.strideOf("tommy", "maintenance", 300, 100, t + 0.3), null, "being put somewhere else isn't walking");
  assert.equal(G.strideOf("tommy", "corridor", 300, 100, t + 0.4), null, "nor is a door");
});

test("people breathe and blink, not all at once, and hold still if you've asked for that", () => {
  const at = (who, f = "down") => Array.from({ length: 1200 }, (_, i) => G.standing(who, f, i / 20, false).col);
  for (const who of CREW) {
    const front = at(who), blinks = front.filter((c) => c === 1).length, breath = front.filter((c) => c === 0).length;
    assert.ok(blinks > 15 && blinks < 90, `${who} has their eyes shut ${blinks} pictures of 1200`);
    assert.ok(breath > 400 && breath < 700, `${who}: ${breath}`);
    assert.ok(at(who, "up").every((c) => c === 4 || c === 7), "nobody blinks with the back of their head");
    assert.ok(Array.from({ length: 200 }, (_, i) => G.standing(who, "left", i / 7, true)).every((p) => p.col === 6 && p.row === 3));
  }
  const a = at("holt"), b = at("mabel");
  assert.ok(a.filter((c, i) => c !== b[i]).length > 200, "each has their own time");
});

test("the walk is a walk: feet on the floor, a real stride, and still the same people", () => {
  for (const who of CREW) {
    const m = png(`public/art/gen/sprites/${who}_move.png`), old = png(`public/art/gen/sprites/${who}_walk4.png`);
    assert.deepEqual([m.w, m.h], [256, 256]);
    for (let r = 0; r < 3; r++) {
      assert.deepEqual(m.cell(5 + r, 3), old.cell(0, r), `${who} standing is who they always were`);
      for (let c = 0; c < 8; c++) {
        const [top, foot] = rows(m.cell(c, r)), [was] = rows(old.cell(0, r));
        assert.equal(foot, 63, `${who} ${r},${c}: somebody's off the floor`);
        assert.ok(was - top <= 1 && was - top >= 0, `${who} ${r},${c}: the head goes up a pixel, no more`);
      }
    }
    const wide = [0, 4].map((c) => spread(m.cell(c, 1))), shut = [2, 6].map((c) => spread(m.cell(c, 1)));
    assert.ok(Math.min(...wide) > Math.max(...shut) + (who === "mabel" ? 1 : 4), `${who}: ${wide} apart, ${shut} together`);
    // Mabel takes shorter ones, in a skirt.
    assert.ok(Math.min(...wide) >= (who === "mabel" ? 12 : 17), `${who}: ${wide}`);
  }
});

test("the sun throws a long shadow early and late, and none at night", () => {
  const am = G.sunShadow({ x: 0.04, h: 0.12 }), noon = G.sunShadow({ x: 0.5, h: 1 }), pm = G.sunShadow({ x: 0.96, h: 0.12 });
  assert.ok(am.dx > 12 && pm.dx < -12 && Math.abs(noon.dx) <= 1, JSON.stringify([am, noon, pm]));
  assert.equal(G.sunShadow(null), null);
});
