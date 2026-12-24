// Paintings that move (src/game/motion/). The owner, 24 December 2026: "make a 30 second or 60 second loop for each...
// Our game needs more animations."
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const dir = mkdtempSync(join(tmpdir(), "motion-"));
await build({ entryPoints: ["motion/engine", "motion/scenes", "weekend/places", "weekend/socials", "socialPlaces"].map((m) => join(root, "src/game", `${m}.ts`)), outdir: dir, outbase: join(root, "src/game"), bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, define: { "import.meta.env": "{}" }, logLevel: "error" });
const at = (m) => import(pathToFileURL(join(dir, `${m}.mjs`)));
const [E, { MOVING }, P, , B] = await Promise.all(["motion/engine", "motion/scenes", "weekend/places", "weekend/socials", "socialPlaces"].map(at));
const { W, H, LOOP, FPS } = E;

/** An 8-bit RGB PNG with no interlace, which is what the painting tools write. */
function png(url) {
  const b = readFileSync(join(root, "public", url)), idat = [];
  assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20), b[24], b[25], b[28]], [W, H, 8, 2, 0], url);
  for (let i = 8; i < b.length; ) { const n = b.readUInt32BE(i), k = b.toString("latin1", i + 4, i + 8); if (k === "IDAT") idat.push(b.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const raw = inflateSync(Buffer.concat(idat)), row = W * 3, out = new Uint8ClampedArray(W * H * 4), line = new Uint8Array(row), up = new Uint8Array(row);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const v = raw[y * (row + 1) + 1 + x], a = x < 3 ? 0 : line[x - 3], u = up[x], c = x < 3 ? 0 : up[x - 3], q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c);
      line[x] = v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0);
    }
    up.set(line);
    for (let x = 0; x < W; x++) { out[(y * W + x) * 4] = line[x * 3]; out[(y * W + x) * 4 + 1] = line[x * 3 + 1]; out[(y * W + x) * 4 + 2] = line[x * 3 + 2]; out[(y * W + x) * 4 + 3] = 255; }
  }
  return out;
}
const SCENES = Object.entries(MOVING).map(([id, m]) => { const src = png(m.base ?? `/art/scenes/${id}.png`); return { id, src, later: m.later ? png(m.later) : undefined, fx: m.make(src) }; });
const frame = (s, t) => { const px = new Uint8ClampedArray(W * H * 4); E.paint(px, s.src, s.fx, t, s.later); return px; };
/** How many pixels are clearly different, 0 to 1. */
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n / (W * H); };
/** How far off a pixel is, on average, out of 255. */
const off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / (W * H * 3); };
const light = (p) => { let n = 0; for (let i = 0; i < p.length; i += 4) n += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; return n / (W * H); };

test("every weekend place and every crew scene moves", () => {
  for (const id of [...Object.keys(P.OUT_PLACES), ...Object.keys(B.BACKDROPS)]) assert.ok(MOVING[id], `${id} stands still`);
  for (const id of Object.keys(MOVING)) assert.ok(existsSync(join(root, `public/art/scenes/${id}.png`)), `${id} has no picture`);
  const extra = readdirSync(join(root, "public/art/scenes")).filter((f) => /-(m|b)\.png$/.test(f)).map((f) => `/art/scenes/${f}`);
  const used = new Set(Object.values(MOVING).flatMap((m) => [m.base, m.later]));
  for (const f of extra) assert.ok(used.has(f), `${f} is never shown`);
});

test("a loop is a minute with no seam, and the same second is always the same picture", () => {
  assert.equal(LOOP, 60);
  for (const s of SCENES) {
    assert.deepEqual(frame(s, 0), frame(s, LOOP), s.id);
    assert.deepEqual(frame(s, 17.25), frame(s, 17.25), s.id);
    // From the last picture back to the first is no bigger a step than any other.
    const steps = [3, 12, 24, 30, 41, 55].map((t) => apart(frame(s, t - 1 / FPS), frame(s, t))), seam = apart(frame(s, LOOP - 1 / FPS), frame(s, 0));
    assert.ok(seam <= Math.max(...steps) * 1.6 + 0.004, `${s.id} jumps at the end: ${seam.toFixed(4)} against ${Math.max(...steps).toFixed(4)}`);
  }
});

test("something moves in all of them, and the picture is still the picture", () => {
  for (const s of SCENES) {
    const a = frame(s, 2), moved = Math.max(...[6, 14, 27, 39, 52].map((t) => apart(a, frame(s, t))));
    assert.ok(moved > 0.0004, `${s.id} hardly moves: ${moved}`);
    for (const t of [2, 14, 39]) assert.ok(off(s.src, frame(s, t)) < 12, `${s.id} at ${t}: too much of it has changed`);
    for (const t of [1, 33]) { const p = frame(s, t); for (let i = 3; i < p.length; i += 4) assert.equal(p[i], 255, s.id); }
  }
});

// WCAG 2.3.1: no more than three flashes in a second. A flash is the whole picture going up and down by a tenth or more.
test("nothing flashes", () => {
  for (const s of SCENES) {
    const l = Array.from({ length: LOOP * FPS }, (_, i) => light(frame(s, i / FPS)));
    for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i] - l[i - 1]) < 5, `${s.id} at ${(i / FPS).toFixed(2)}: ${l[i - 1].toFixed(1)} to ${l[i].toFixed(1)}`);
  }
});

test("a picture takes a small part of the time it has", () => {
  for (const s of SCENES) {
    frame(s, 0);
    const from = performance.now();
    for (let i = 0; i < 24; i++) frame(s, i * 2.4);
    const ms = (performance.now() - from) / 24;
    assert.ok(ms < 30, `${s.id}: ${ms.toFixed(1)} ms`);
  }
});

test("bowling: the pins go down on the lane the ball went down, and come back", () => {
  const s = SCENES.find((q) => q.id === "out-league"), box = [57, 37, 76, 45]; // lane 6, thrown at one second
  const lit = (t) => { const p = frame(s, t); let n = 0; for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) { const i = (y * W + x) * 4; if (p[i] + p[i + 1] + p[i + 2] > 480) n++; } return n; };
  assert.ok(lit(0.5) > 18, `ten pins stand first: ${lit(0.5)}`);
  assert.ok(lit(4.3) < lit(0.5) / 3, `the pit is empty after: ${lit(4.3)}`);
  assert.equal(lit(8), lit(0.5), "and they're set up again");
});
