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

/** An 8-bit PNG with no interlace, see-through or not, with its colours in a list or not, which is what the painting tools write. */
function png(url, sheet = false) {
  const b = readFileSync(join(root, "public", url)), idat = [], of = {};
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), n = { 2: 3, 3: 1, 6: 4 }[b[25]];
  assert.deepEqual([b[24], b[28]], [8, 0], url);
  assert.ok(sheet ? b[25] === 6 || b[25] === 3 : b[25] === 2, url);
  if (!sheet) assert.deepEqual([w, h], [W, H], url);
  for (let i = 8; i < b.length; ) { const len = b.readUInt32BE(i), k = b.toString("latin1", i + 4, i + 8); if (k === "IDAT") idat.push(b.subarray(i + 8, i + 8 + len)); else of[k] = b.subarray(i + 8, i + 8 + len); i += len + 12; }
  const raw = inflateSync(Buffer.concat(idat)), row = w * n, out = new Uint8ClampedArray(w * h * 4), line = new Uint8Array(row), up = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const v = raw[y * (row + 1) + 1 + x], a = x < n ? 0 : line[x - n], u = up[x], c = x < n ? 0 : up[x - n], q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c);
      line[x] = v + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0);
    }
    up.set(line);
    for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) out[(y * w + x) * 4 + c] = n === 1 ? (c < 3 ? of.PLTE[line[x] * 3 + c] : of.tRNS?.[line[x]] ?? 255) : c < n ? line[x * n + c] : 255;
  }
  return sheet ? { px: out, w, h } : out;
}
const SCENES = Object.entries(MOVING).map(([id, m]) => { const src = png(m.base ?? `/art/scenes/${id}.png`), still = png(`/art/scenes/${id}.png`); return { id, src, still, once: m.once ?? 0, later: m.later ? png(m.later) : undefined, fx: m.make(src, still, m.sheet ? png(m.sheet, true) : undefined) }; });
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
    // Something that happens once (a crash) is over before the first minute is, and from then on it's a loop like the rest.
    const from = s.once ? LOOP : 0;
    assert.ok(s.once < LOOP / 2, `${s.id}: ${s.once} seconds before it settles`);
    for (const t of [0, 7.5, 44]) assert.deepEqual(frame(s, from + t), frame(s, from + t + LOOP), s.id);
    assert.deepEqual(frame(s, 17.25), frame(s, 17.25), s.id);
    // From the last picture back to the first is no bigger a step than any other.
    const steps = [3, 12, 24, 30, 41, 55].map((t) => apart(frame(s, from + t - 1 / FPS), frame(s, from + t))), seam = apart(frame(s, from + LOOP - 1 / FPS), frame(s, from + LOOP));
    assert.ok(seam <= Math.max(...steps) * 1.6 + 0.004, `${s.id} jumps at the end: ${seam.toFixed(4)} against ${Math.max(...steps).toFixed(4)}`);
  }
});

test("something moves in all of them, and the picture is still the picture", () => {
  for (const s of SCENES) {
    const a = frame(s, 2), moved = Math.max(...[6, 14, 27, 39, 52].map((t) => apart(a, frame(s, t))));
    assert.ok(moved > 0.0004, `${s.id} hardly moves: ${moved}`);
    for (const t of [2, 14, 39]) assert.ok(off(s.once ? s.still : s.src, frame(s, s.once ? LOOP + t : t)) < 12, `${s.id} at ${t}: too much of it has changed`);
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

test("the go-karts race: two or more in sight, never standing still, always on the dirt", () => {
  const s = SCENES.find((q) => q.id === "out-track"), empty = png("/art/scenes/out-track-m.png"), wheels = [];
  for (let t = 0; t < LOOP; t += 0.5) {
    const p = frame(s, t), q = frame(s, t + 1 / FPS);
    // Paint that is nowhere in the empty track, in blobs: the karts.
    const at = (f) => { const hit = []; for (let y = 90; y < 166; y++) for (let x = 78; x < 316; x++) { const i = (y * W + x) * 4; if (Math.abs(f[i] - empty[i]) + Math.abs(f[i + 1] - empty[i + 1]) + Math.abs(f[i + 2] - empty[i + 2]) > 150) hit.push([x, y]); } return hit; };
    const a = at(p), b = at(q), key = (l) => new Set(l.map(([x, y]) => `${x},${y}`)), kb = key(b);
    assert.ok(a.length > 40, `nobody on the track at ${t}`);
    assert.ok(a.filter(([x, y]) => !kb.has(`${x},${y}`)).length > a.length * 0.12, `nobody moves at ${t}`);
    for (const [x, y] of a) if (x < 235) wheels.push(y);
  }
  assert.ok(Math.max(...wheels) < 166, `nobody drives on the grass: ${Math.max(...wheels)}`);
});

// "I love number 2 for the kart racing but 1 and 3 and 4 are missing the same quality" (the same day).
test("race day, close up: it happens once, and it ends up as the still picture", () => {
  const day = JSON.parse(readFileSync(join(root, "src/game/motion/raceday.json"), "utf8")), of = (id) => SCENES.find((q) => q.id === id);
  // Something that wasn't in the empty place, in a part of it. The numbers are how many pixels.
  const there = (s, t, [x0, y0, x1, y1]) => { const p = frame(s, t); let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (Math.abs(p[i] - s.src[i]) + Math.abs(p[i + 1] - s.src[i + 1]) + Math.abs(p[i + 2] - s.src[i + 2]) > 90) n++; } return n; };
  const crash = of("out-track-crash"), blue = [230, 84, 252, 124], mid = [110, 84, 200, 126];
  assert.ok(there(crash, 0.4, blue) < 20, "nobody has crashed yet");
  assert.ok(there(crash, 1.5, mid) > 250, "the blue kart comes along the track");
  assert.ok(there(crash, 3, blue) > 250, "and stops in the bales");
  assert.ok(there(crash, 3, mid) < 60 && there(crash, 14, mid) > 250, "and the others come after it, and stop");
  const over = of("out-track-over"), help = of("out-track-help"), grass = [150, 72, 186, 98], beside = [208, 90, 232, 130];
  assert.ok(there(over, 0.2, grass) < 60 && there(over, 10, grass) > 150, "the smallest one pulls over onto the grass");
  assert.ok(there(help, 0.2, beside) < 60 && there(help, 14, beside) > 200, "its driver walks back to the blue one");
  // Each picture starts the way the one before it ended: the smallest kart is where you last saw it.
  const edges = (s, t, [x0, y0, x1, y1]) => { const p = frame(s, t), xs = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (Math.abs(p[i] - s.src[i]) + Math.abs(p[i + 1] - s.src[i + 1]) + Math.abs(p[i + 2] - s.src[i + 2]) > 120) xs.push(x); } return [Math.min(...xs), Math.max(...xs)]; };
  for (const [a, b, box] of [["out-track-crash", "out-track-over", [132, 80, 176, 104]], ["out-track-over", "out-track-help", grass]]) {
    const was = edges(of(a), LOOP + 0.1, box), is = edges(of(b), 0.1, box);
    assert.ok(Math.abs(was[0] - is[0]) <= 1 && Math.abs(was[1] - is[1]) <= 1, `${b} starts somewhere else: ${was} and ${is}`);
  }
  for (const id of Object.keys(day.shots)) {
    const s = of(id), { still } = s, end = frame(s, LOOP);
    assert.ok(apart(still, end) < (day.shots[id].crowd ? 0.25 : 0.12), `${id}: the still picture is how it ends up (${apart(still, end).toFixed(3)})`);
    for (const a of day.shots[id].actors) for (const [c] of [...a.first, ...a.then]) assert.ok(c === -1 || day.cells[c], `${id}: drawing ${c}`);
  }
});

test("bowling: the pins go down on the lane the ball went down, and come back", () => {
  const s = SCENES.find((q) => q.id === "out-league"), box = [57, 37, 76, 45]; // lane 6, thrown at one second
  const lit = (t) => { const p = frame(s, t); let n = 0; for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) { const i = (y * W + x) * 4; if (p[i] + p[i + 1] + p[i + 2] > 480) n++; } return n; };
  assert.ok(lit(0.5) > 18, `ten pins stand first: ${lit(0.5)}`);
  assert.ok(lit(4.3) < lit(0.5) / 3, `the pit is empty after: ${lit(4.3)}`);
  assert.equal(lit(8), lit(0.5), "and they're set up again");
});

// The owner, 24 December 2026: "be sure everything is moving appropriately ... nothing is see through that shouldn't".
// Each of these moved, or showed something through it, before it was looked at.
const SOLID = {
  "out-porch": { house: [62, 14, 236, 100], steps: [110, 102, 184, 134] },
  "out-boatyard": { hull: [84, 96, 250, 140], cabin: [144, 64, 206, 94], shed: [250, 50, 318, 118] },
  "out-party": { "window frame across": [40, 48, 74, 50], "window frame down": [55, 27, 56, 72], pictures: [222, 28, 304, 70], cake: [260, 99, 290, 112] },
  "out-reeds": { "third post": [259, 120, 266, 178], stools: [14, 154, 72, 172] },
  "out-school": { moon: [196, 32, 220, 58], chairs: [0, 134, 320, 180] },
  "out-pool": { windows: [22, 32, 252, 34], "lifeguard's chair": [253, 28, 277, 48], coat: [56, 79, 79, 95] },
  "out-hill": { dome: [202, 110, 221, 128], thermos: [131, 141, 138, 155], coat: [66, 153, 123, 171] },
  "out-trailend": { bench: [184, 131, 252, 170], chair: [58, 134, 80, 172] },
  "out-firehall": { sign: [10, 42, 98, 51], tables: [96, 144, 298, 178] },
  "out-bucket": { trucks: [44, 134, 186, 166], houses: [122, 80, 190, 104] },
  "out-soccer": { school: [16, 54, 130, 83], crossbar: [206, 78, 262, 80] },
  "out-supper": { trucks: [14, 80, 82, 104], jackets: [98, 82, 222, 98] },
  "home-holt": { photograph: [240, 38, 262, 56] },
  "out-track": { "grandstand roof": [16, 40, 174, 46] },
  "out-track-grid": { fence: [40, 60, 218, 63], toolbox: [266, 146, 298, 156], "bale you'd sit on": [6, 148, 44, 172] },
  "out-track-crash": { "pie tent": [194, 44, 246, 47], "pie table": [190, 62, 250, 66], "near bale": [58, 136, 98, 156] },
};
test("what's solid stays put, and nothing shows through it", () => {
  for (const [id, things] of Object.entries(SOLID)) {
    const s = SCENES.find((q) => q.id === id), frames = Array.from({ length: 90 }, (_, i) => frame(s, i * 0.667));
    for (const [name, [x0, y0, x1, y1]] of Object.entries(things)) for (const [k, p] of frames.entries()) {
      let n = 0;
      // Light may fall on it (a lamp, a cloud's shadow). It may not turn into something else.
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4, d = [0, 1, 2].map((c) => (p[i + c] + 6) / (s.src[i + c] + 6)); if (Math.max(...d) / Math.min(...d) > 1.32 || Math.max(...d) > 1.45 || Math.min(...d) < 0.62) n++; }
      assert.ok(n <= 2, `${id}: ${n} pixels of the ${name} changed at ${(k * 0.667).toFixed(1)}`);
    }
  }
});
