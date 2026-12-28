/**
 * Paintings that move. A scene is a 320x180 picture and a list of small things that happen on top of it: bulbs
 * twinkle, water slides, steam rises, somebody blinks. Every one of them comes back to where it started after LOOP
 * seconds, so a scene is a one-minute loop with no seam. It is worked out from the clock alone (no state, no
 * Math.random), so the same second always gives the same picture, and a test can check it.
 *
 * Drawn on the painting's own pixels, twelve pictures a second, with ordered dither where something is see-through.
 * What moves in which picture is in scenes.ts. LivePainting.tsx puts it on the screen.
 */
export const W = 320;
export const H = 180;
/** Seconds before a scene is back where it began. Every period below divides it. */
export const LOOP = 60;
export const FPS = 12;

export type Pixels = Uint8ClampedArray;
export interface Frame {
  /** What goes on the screen. Starts as a copy of `src`. */
  px: Pixels;
  /** The painting, never changed. */
  src: Pixels;
  /** The painting a moment later (heron down, dog awake), if there is one. */
  later?: Pixels;
  /** Seconds into the loop, 0 up to LOOP. */
  t: number;
  /** Seconds since the picture came up. It only goes on past LOOP; most things don't need it. */
  since: number;
}
export type Effect = (f: Frame) => void;
export type Box = [x0: number, y0: number, x1: number, y1: number];
export type Rgb = [number, number, number];
export type Test = (r: number, g: number, b: number) => boolean;
export type Shape = [x: number, y: number][];
/** Which pixels of the painting are the thing itself, inside the shape it's in. */
export type Is = (r: number, g: number, b: number, x: number, y: number) => boolean;

const TAU = Math.PI * 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];
/** `k` whole turns in a loop. */
const wave = (t: number, k: number, ph = 0) => Math.sin(TAU * ((k * t) / LOOP + ph));
/** The same number for the same seed, 0 up to 1. */
export function hash(a: number, b = 0): number {
  let n = Math.imul(a + 1013, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const lum = (p: Pixels, i: number) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
const at = (x: number, y: number) => (y * W + x) * 4;

/** Lay a colour over a pixel. Four strengths, dithered between, so it stays pixel art. */
function lay(px: Pixels, x: number, y: number, c: Rgb, a: number) {
  if (!inside(x, y) || a <= 0) return;
  const k = Math.min(1, Math.floor(a * 4 + bayer(x, y)) / 4);
  if (!k) return;
  const i = at(x, y);
  px[i] += (c[0] - px[i]) * k; px[i + 1] += (c[1] - px[i + 1]) * k; px[i + 2] += (c[2] - px[i + 2]) * k;
}
/** More or less light on a pixel, in steps. */
function light(px: Pixels, x: number, y: number, gain: number) {
  if (!inside(x, y)) return;
  const k = 1 + Math.floor(gain * 16 + bayer(x, y)) / 16;
  if (k === 1) return;
  const i = at(x, y);
  px[i] *= k; px[i + 1] *= k; px[i + 2] *= k;
}
/** A round pool of light, worked out once, that gets brighter or darker. */
function pool(cx: number, cy: number, r: number, squash = 1): (px: Pixels, gain: number) => void {
  const where: number[] = [], much: number[] = [], grain: number[] = [];
  for (let y = Math.max(0, Math.floor(cy - r * squash)); y < H && y <= cy + r * squash; y++) for (let x = Math.max(0, Math.floor(cx - r)); x < W && x <= cx + r; x++) {
    const d = Math.hypot(x - cx, (y - cy) / squash) / r;
    if (d < 1) { where.push(at(x, y)); much.push(16 * (1 - d) ** 1.4); grain.push(bayer(x, y)); }
  }
  const w = Int32Array.from(where), m = Float32Array.from(much), b = Float32Array.from(grain);
  return (px, gain) => { for (let n = 0; n < w.length; n++) {
    const s = Math.floor(gain * m[n] + b[n]);
    if (!s) continue;
    const i = w[n], k = 1 + s / 16;
    px[i] *= k; px[i + 1] *= k; px[i + 2] *= k;
  } };
}
/** A soft round smudge of colour. */
function smudge(px: Pixels, cx: number, cy: number, rx: number, ry: number, c: Rgb, a: number) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (d < 1) lay(px, x, y, c, a * (1 - d * d));
  }
}
const copy = (px: Pixels, x: number, y: number, from: Pixels, sx: number, sy: number) => { const i = at(x, y), j = at(sx, sy); px[i] = from[j]; px[i + 1] = from[j + 1]; px[i + 2] = from[j + 2]; };

/** Points brighter than everything near them: bulbs on a string, stars. */
export function peaks(src: Pixels, [x0, y0, x1, y1]: Box, bright: number, apart: number, most = 80): [number, number][] {
  const all: [number, number, number][] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const l = lum(src, at(x, y)); if (l >= bright) all.push([l, x, y]); }
  all.sort((a, b) => b[0] - a[0] || a[2] - b[2] || a[1] - b[1]);
  const kept: [number, number][] = [];
  for (const [, x, y] of all) if (kept.length < most && kept.every(([u, v]) => Math.hypot(u - x, v - y) >= apart)) kept.push([x, y]);
  return kept;
}

const held = (boxes: Box[], x: number, y: number) => boxes.some((b) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]);
/** Inside a shape, but not where something else stands in front of it. */
function maskOf(where: Box | Shape, skip: Box[] = [], src?: Pixels, is?: Is): Uint8Array {
  const poly = typeof where[0] === "number" ? rect(where as Box) : (where as Shape);
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let on = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on;
    }
    const i = at(x, y);
    if (on && !held(skip, x, y) && (!src || !is || is(src[i], src[i + 1], src[i + 2], x, y))) m[y * W + x] = 1;
  }
  return m;
}
/** A round shape, for a treetop. */
export const round = (cx: number, cy: number, rx: number, ry: number): Shape => Array.from({ length: 20 }, (_, i) => [cx + rx * Math.cos((TAU * i) / 20), cy + ry * Math.sin((TAU * i) / 20)]);
/** Bulbs hung on a line that sags: the same sum tools/roomkit/outings.py draws them with. */
export const strung = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number): Shape => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [Math.round(x0 + (x1 - x0) * t - 0.5), Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) + 0.4)] as [number, number]; });
export const rect = ([x0, y0, x1, y1]: Box): Shape => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Leaves and grass. */
export const green: Test = (r, g, b) => g >= r - 6 && g > b + 8 && Math.max(r, g) - b > g * 0.16;
/** Leaves in sun, not the blue-green of woods a long way behind them. */
export const leaf: Test = (r, g, b) => green(r, g, b) && b < g * 0.68;
export const warm: Test = (r, g, b) => r > g + 18 && r > b + 30;

// ---------------------------------------------------------------------------------------------------------- light

/** Bulbs on a string. Each has its own slow swell, and now and then one dips. */
export function bulbs(points: [number, number][], r = 7, depth = 0.3): Effect {
  const pools = points.map(([x, y]) => pool(x, y, r));
  return ({ px, t }) => points.forEach(([x, y], i) => {
    const k = 5 + Math.floor(hash(i, 1) * 9), v = 0.6 * wave(t, k, hash(i, 2)) + 0.4 * wave(t, k * 2 + 3, hash(i, 3));
    pools[i](px, depth * v);
    if (v > 0.35) lay(px, x, y, [255, 248, 228], 0.6);
  });
}
/** One lamp, breathing a little, the way a filament does. */
export function lamp(x: number, y: number, r: number, depth = 0.09, squash = 1): Effect {
  const p = pool(x, y, r, squash);
  return ({ px, t }) => p(px, depth * (0.55 * wave(t, 11) + 0.3 * wave(t, 27, 0.3) + 0.15 * wave(t, 58, 0.7)));
}
/** A candle or coals: quicker and less even than a lamp. */
export function fire(points: [number, number][], r = 9, depth = 0.34, flame = true): Effect {
  const pools = points.map(([x, y]) => pool(x, y, r));
  return ({ px, t }) => points.forEach(([x, y], i) => {
    const q = Math.floor(t * 8), v = hash(q, i * 7 + 1) * 0.6 + hash(Math.floor(t * 4), i * 5 + 2) * 0.4;
    pools[i](px, depth * (v - 0.5));
    if (!flame) return;
    lay(px, x, y, [255, 224, 128], 0.9);
    lay(px, x + (hash(q, i + 40) > 0.72 ? (hash(q, i + 41) > 0.5 ? 1 : -1) : 0), y - 1, [255, 240, 190], v > 0.3 ? 0.95 : 0.4);
    if (v > 0.62) lay(px, x, y - 2, [240, 150, 70], 0.7);
  });
}
/** A light that turns on and off: a stack at night, a truck's flasher. Never quicker than once a second. */
export function beacon(x: number, y: number, every: number, col: Rgb, r = 6, ph = 0, on = 0.45): Effect {
  const p = pool(x, y, r * 0.7);
  return ({ px, t }) => {
    const u = (t / every + ph) % 1, a = u < on ? smooth(u * 8) * smooth((on - u) * 8) : 0;
    if (a > 0) { smudge(px, x, y, r, r * 0.8, col, 0.6 * a); lay(px, Math.round(x), Math.round(y), [255, 240, 220], a); }
    else p(px, -0.22);
  };
}
/** Stars. Only the small bright points move, never the sky. */
export function stars(points: [number, number][], depth = 0.55): Effect {
  return ({ px, t }) => points.forEach(([x, y], i) => {
    const v = wave(t, 7 + Math.floor(hash(i, 5) * 17), hash(i, 6));
    if (v < 0) light(px, x, y, depth * v); else if (v > 0.8) lay(px, x, y, [255, 255, 255], 0.8);
  });
}
/** A star that falls, at these seconds. */
export function falling(shots: { t: number; from: [number, number]; to: [number, number]; for?: number }[]): Effect {
  return ({ px, t }) => { for (const s of shots) {
    const d = s.for ?? 1.1, u = (t - s.t) / d;
    if (u < 0 || u > 1.5) continue;
    const head = Math.min(1, u), n = 46;
    for (let i = 0; i < n; i++) {
      const w = head - (i / n) * 0.62;
      if (w < 0) break;
      const x = s.from[0] + (s.to[0] - s.from[0]) * w, y = s.from[1] + (s.to[1] - s.from[1]) * w, a = (1 - i / n) ** 1.7 * (u > 1 ? 1 - (u - 1) * 2 : 1);
      lay(px, Math.round(x), Math.round(y), [255, 250, 228], a); if (i < 9) lay(px, Math.round(x), Math.round(y) + 1, [210, 220, 255], a * 0.7);
    }
    if (u <= 1.1) smudge(px, s.from[0] + (s.to[0] - s.from[0]) * head, s.from[1] + (s.to[1] - s.from[1]) * head, 5, 4.4, [220, 226, 255], 0.6);
  } };
}
/** A light that comes on in a window, and goes off again. */
export function windowOn(boxes: { box: Box; on: number; off: number }[], col: Rgb = [244, 208, 128]): Effect {
  return ({ px, t }) => { for (const { box: [x0, y0, x1, y1], on, off } of boxes) {
    const a = smooth((t - on) * 4) * smooth((off - t) * 4);
    if (a <= 0) continue;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) lay(px, x, y, col, a * 0.86);
    smudge(px, (x0 + x1) / 2, (y0 + y1) / 2, 11, 10, [230, 160, 80], 0.22 * a);
  } };
}
/** Headlights going by outside: a slanted band of light that crosses a window. */
export function passing(box: Box, when: number[], d = 2.6): Effect {
  return ({ px, t }) => { for (const s of when) {
    const u = (t - s) / d;
    if (u < 0 || u > 1) continue;
    const c = box[0] - 30 + (box[2] - box[0] + 60) * u;
    for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) { const q = 1 - Math.abs(x + (y - box[1]) * 0.5 - c) / 20; if (q > 0) light(px, x, y, 0.75 * q); }
  } };
}

// ------------------------------------------------------------------------------------------------ air and weather

/** Steam or smoke: puffs that rise, spread, lean with the wind and thin out. */
export function steam(x: number, y: number, o: { n?: number; rise?: number; lean?: number; r0?: number; r1?: number; col?: Rgb; a?: number; every?: number; sway?: number } = {}): Effect {
  const { n = 9, rise = 26, lean = 5, r0 = 1.2, r1 = 5, col = [232, 226, 214], a = 0.42, every = 6, sway = 2 } = o;
  return ({ px, t }) => { for (let i = 0; i < n; i++) {
    const u = (t / every + i / n) % 1, turn = Math.floor(t / every + i / n) % Math.round(LOOP / every);
    const s = hash(turn, i * 3) - 0.5, r = r0 + (r1 - r0) * u;
    smudge(px, x + lean * u ** 1.3 + sway * u * Math.sin(TAU * (u + s)) + s * r0, y - rise * u, r, r * 0.9, col, a * smooth(u * 7) * (1 - u) ** 1.1);
  } };
}
/** Rain. Nearer drops are longer and quicker. */
export function rain(n = 150, col: Rgb = [214, 226, 226], a = 0.5, box: Box = [0, 0, W, H]): Effect {
  return ({ px, t }) => { for (let i = 0; i < n; i++) {
    const near = hash(i, 11), k = 44 + Math.floor(near * 40), u = (k * t) / LOOP + hash(i, 12), turn = Math.floor(u) % k, len = 3 + Math.floor(near * 5);
    const y = Math.floor(box[1] - 10 + (u % 1) * (box[3] - box[1] + 20)), x = Math.floor(box[0] + hash(turn, i + 60) * (box[2] - box[0] + 30) - (y - box[1]) * 0.12);
    for (let q = 0; q < len; q++) if (y - q >= box[1] && y - q < box[3]) lay(px, x + (q > 3 ? 1 : 0), y - q, col, a * (0.35 + near * 0.6) * (1 - q / (len + 1)));
  } };
}
/** A tile of soft noise that joins up at the sides. */
function cloud(seed: number, cells: number): Float32Array {
  const m = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0, a = 0.55;
    for (let o = 0, c = cells; o < 3; o++, c *= 2, a /= 2) {
      const fx = (x / W) * c, fy = (y / H) * c * 1.6, ix = Math.floor(fx), iy = Math.floor(fy), u = smooth(fx - ix), w = smooth(fy - iy);
      const g = (p: number, q: number) => hash(((p % c) + c) % c, q * 131 + seed * 17 + o * 977);
      v += a * ((g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - w) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * w);
    }
    m[y * W + x] = v;
  }
  return m;
}
/** Mist that drifts past. */
export function mist(box: Box, col: Rgb, a = 0.4, turns = 1, seed = 3): Effect {
  const n = cloud(seed, 4), k = cloud(seed + 9, 7);
  return ({ px, t }) => {
    const s1 = Math.round((t / LOOP) * W * turns), s2 = Math.round((t / LOOP) * W * (turns + 1));
    for (let y = Math.max(0, box[1]); y < Math.min(H, box[3]); y++) {
      const e = Math.min(1, (y - box[1]) / 9, (box[3] - y) / 9);
      for (let x = box[0]; x < box[2]; x++) { const v = n[y * W + ((x + s1) % W)] * 0.6 + k[y * W + ((x + s2) % W)] * 0.4; if (v > 0.42) lay(px, x, y, col, a * e * smooth((v - 0.42) * 4)); }
    }
  };
}
/** The shadow of a cloud, going over the ground. It falls on all of a thing (`whole`) or none of it (`skip`). */
export function shade(box: Box, when = 0, wide = 120, dark = 0.2, o: { skip?: Box[]; whole?: Box[]; fade?: number; crossings?: number } = {}): Effect {
  const { skip = [], whole = [], fade = 5, crossings = 2 } = o, m = maskOf(box, skip);
  for (const b of whole) for (let y = b[1]; y < b[3]; y++) for (let x = b[0]; x < b[2]; x++) m[y * W + x] = 2;
  const from = Math.min(box[1], ...whole.map((b) => b[1]));
  return ({ px, t }) => {
    const c = box[0] - wide + (((t / LOOP) * crossings + when) % 1) * (box[2] - box[0] + wide * 2);
    for (let y = from; y < box[3]; y++) {
      const top = box[1] > 0 ? smooth((y - box[1] + 1) / fade) : 1;
      for (let x = box[0]; x < box[2]; x++) {
        const k = m[y * W + x], a = 1 - Math.abs(x - c + (y - box[1]) * 0.6 - (box[3] - box[1]) * 0.3) / wide;
        if (k && a > 0) light(px, x, y, -dark * (k === 2 ? 1 : top) * smooth(1.25 * a));
      }
    }
  };
}
/** Dust in a beam of light. */
export function motes(box: Box, n = 18, col: Rgb = [255, 240, 200], a = 0.6, skip: Box[] = []): Effect {
  return ({ px, t }) => { for (let i = 0; i < n; i++) {
    const every = [20, 30, 15][i % 3], u = (t / every + hash(i, 21)) % 1, turn = Math.floor(t / every + hash(i, 21)) % Math.round(LOOP / every);
    const x = box[0] + hash(turn, i + 80) * (box[2] - box[0]) + 5 * Math.sin(TAU * (u + hash(i, 23))), y = box[3] - (box[3] - box[1]) * ((u * 0.5 + hash(turn, i + 90)) % 1);
    if (!held(skip, Math.round(x), Math.round(y))) lay(px, Math.round(x), Math.round(y), col, a * Math.sin(Math.PI * u) * (0.6 + 0.4 * wave(t, 40, hash(i, 25))));
  } };
}
/** One moth. It never lands. */
export function moth(x: number, y: number, r: number, col: Rgb = [240, 222, 184]): Effect {
  return ({ px, t }) => {
    const u = x + r * (0.7 * wave(t, 9) + 0.4 * wave(t, 22, 0.2)), v = y + r * 0.7 * (0.6 * wave(t, 13, 0.4) + 0.5 * wave(t, 17, 0.1));
    lay(px, Math.round(u), Math.round(v), col, 1); if (Math.floor(t * 12) % 2) lay(px, Math.round(u) + 1, Math.round(v), col, 0.6);
  };
}
/** Birds, a long way up. They cross once at each of these seconds, and go out of sight `behind` a roof or a tree. */
export function birds(flights: { t: number; y: number; n?: number; left?: boolean; for?: number }[], col: Rgb = [58, 48, 52], behind: Box[] = []): Effect {
  return ({ px, t }) => { for (const f of flights) {
    const d = f.for ?? 20, u = (t - f.t) / d;
    if (u < 0 || u > 1) continue;
    for (let i = 0; i < (f.n ?? 5); i++) {
      const q = -20 + u * (W + 70) - i * 7 - hash(i, 31) * 4, x = Math.round(f.left ? W - q : q), y = Math.round(f.y + Math.abs(i - 2) * 2.4 + hash(i, 32) * 3 + 3 * Math.sin(u * 5 + i));
      if (behind.some((b) => x >= b[0] - 1 && x <= b[2] && y >= b[1] - 1 && y <= b[3])) continue;
      const up = Math.floor(t * 5 + hash(i, 33) * 4) % 4;
      lay(px, x, y, col, 0.9);
      for (const s of [-1, 1]) lay(px, x + s, y + (up === 0 ? -1 : up === 2 ? 1 : 0), col, 0.8);
    }
  } };
}

// --------------------------------------------------------------------------------------------------------- water

/** Water: each row slides a little way and back, more of it the nearer it is. Reflections go with it. */
export function water(poly: Shape, o: { amp?: number; turns?: number; skip?: Box[]; src?: Pixels; is?: Is } = {}): Effect {
  const { amp = 1.6, turns = 16, skip = [] } = o, m = maskOf(poly, skip, o.src, o.is), top = Math.max(0, Math.min(...poly.map((p) => p[1]))), low = Math.min(H, Math.max(...poly.map((p) => p[1])));
  return ({ px, src, t }) => { for (let y = Math.floor(top); y < low; y++) {
    const near = 0.35 + (0.65 * (y - top)) / Math.max(1, low - top), s = Math.sin(TAU * ((turns * t) / LOOP + y * (0.21 - near * 0.11))), s2 = Math.sin(TAU * ((-(turns >> 1) * t) / LOOP + y * 0.37));
    for (let x = 0; x < W; x++) if (m[y * W + x]) {
      const sx = x + Math.round(amp * near * (s + 0.5 * s2 * Math.sin(x * 0.09 + y)));
      if (sx >= 0 && sx < W && m[y * W + sx]) copy(px, x, y, src, sx, y);
    }
  } };
}
/** Short bright dashes that come and go on water. */
export function glints(poly: [number, number][], n = 26, col: Rgb = [240, 244, 236], a = 0.7, skip: Box[] = [], src?: Pixels, is?: Is): Effect {
  const m = maskOf(poly, skip, src, is), spots: number[] = [];
  for (let i = 0; i < m.length; i++) if (m[i]) spots.push(i);
  return ({ px, t }) => { for (let i = 0; i < n && spots.length; i++) {
    const every = [2, 3, 2.5, 4][i % 4], v = t / every + hash(i, 41), u = v % 1, turn = Math.floor(v) % Math.round(LOOP / every), s = spots[Math.floor(hash(turn, i + 100) * spots.length)];
    const x = s % W, y = (s - x) / W, len = 1 + Math.round(((y / H) * 4) * Math.sin(Math.PI * u));
    for (let q = -len; q <= len; q++) if (x + q >= 0 && x + q < W && m[y * W + x + q]) lay(px, x + q, y, col, a * Math.sin(Math.PI * u) * (1 - Math.abs(q) / (len + 1)));
  } };
}
/** Rings on still water: rain, or something that came up to look. */
export function rings(poly: [number, number][], n = 10, col: Rgb = [226, 236, 232], big = 7, every = 2, skip: Box[] = [], src?: Pixels, is?: Is): Effect {
  const m = maskOf(poly, skip, src, is), spots: number[] = [];
  for (let i = 0; i < m.length; i++) if (m[i]) spots.push(i);
  return ({ px, t }) => { for (let i = 0; i < n && spots.length; i++) {
    const v = t / every + i / n, u = v % 1, s = spots[Math.floor(hash(Math.floor(v) % Math.round(LOOP / every), i + 140) * spots.length)], x = s % W, y = (s - x) / W, r = big * u * (0.4 + (0.6 * y) / H);
    for (let q = 0; q < 26; q++) { const a = (TAU * q) / 26, rx = Math.round(x + Math.cos(a) * r), ry = Math.round(y + Math.sin(a) * r * 0.34); if (inside(rx, ry) && m[ry * W + rx]) lay(px, rx, ry, col, 0.75 * (1 - u)); }
  } };
}
/** Light off a pool, moving on a wall: a net of bright lines. */
export function net(box: Box, col: Rgb = [214, 240, 236], a = 0.4, skip: Box[] = []): Effect {
  const p = cloud(21, 9), q = cloud(35, 9), m = maskOf(box, skip);
  return ({ px, t }) => { const s = Math.round((t / LOOP) * W); for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) if (m[y * W + x]) {
    const d = Math.abs(p[y * W + ((x + s) % W)] - q[y * W + ((x - s + W * 2 + Math.round(3 * wave(t, 6, y * 0.02))) % W)]);
    if (d < 0.045) lay(px, x, y, col, a * (1 - d / 0.045));
  } };
}

// --------------------------------------------------------------------------------------------- things in the wind

/** Leaves turning over in a gust. The outline of the tree stays put. */
export function rustle(where: Box | Shape, test: Test = green, gusts = 14, wind = 0.35, skip: Box[] = []): Effect {
  const m = maskOf(where, skip);
  return ({ px, src, t }) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!m[y * W + x]) continue;
    const i = at(x, y);
    if (!test(src[i], src[i + 1], src[i + 2])) continue;
    const c = hash(x >> 2, (y / 3) | 0), g = 0.55 + 0.45 * wave(t, 3, -x / 400), v = g * wave(t, gusts, c * 0.35 - x / 130), d = v > wind ? 1 : v < -wind ? -1 : 0;
    if (!d) continue;
    const sx = clamp(x + d, 0, W - 1), sy = clamp(y + (c > 0.5 ? d : 0), 0, H - 1), j = at(sx, sy);
    if (m[sy * W + sx] && test(src[j], src[j + 1], src[j + 2])) copy(px, x, y, src, sx, sy);
  } };
}
/** Something that hangs from the top or stands on the bottom, and leans: a curtain, a sheet, reeds. */
export function sway(box: Box, o: { from?: "top" | "bottom"; amp?: number; turns?: number; ph?: number; skip?: Box[] } = {}): Effect {
  const { from = "top", amp = 1.4, turns = 9, ph = 0, skip = [] } = o, [x0, y0, x1, y1] = box;
  return ({ px, src, t }) => { for (let y = y0; y < y1; y++) {
    const u = from === "top" ? (y - y0) / (y1 - y0) : (y1 - y) / (y1 - y0);
    for (let x = x0; x < x1; x++) {
      const s = Math.round(amp * u ** 1.3 * (0.7 * wave(t, turns, ph + y * 0.004 + x * 0.006) + 0.3 * wave(t, turns * 2 + 1, ph + x * 0.013)));
      if (!s) continue;
      const sx = clamp(x - s, x0, x1 - 1);
      if (!held(skip, x, y) && !held(skip, sx, y)) copy(px, x, y, src, sx, y);
    }
  } };
}
/** A flag on a pole. Only its own colours move; what was behind it is filled in from beside it. */
export function flag(box: Box, test: Test, o: { amp?: number; turns?: number; f?: number; pole?: "left" | "top"; } = {}): Effect {
  const { amp = 2, turns = 34, f = 0.06, pole = "left" } = o, [x0, y0, x1, y1] = box, pad = Math.ceil(amp) + 1;
  const is = (src: Pixels, x: number, y: number) => { if (x < x0 || x >= x1 || y < y0 || y >= y1) return false; const i = at(x, y); return test(src[i], src[i + 1], src[i + 2]); };
  return ({ px, src, t }) => { for (let x = x0; x < x1; x++) for (let y = Math.max(0, y0 - pad); y < Math.min(H, y1 + pad); y++) {
    const u = pole === "left" ? (x - x0) / (x1 - x0) : clamp((y - y0) / (y1 - y0)), d = Math.round(amp * Math.min(1, u * 1.6) * Math.sin(TAU * ((turns * t) / LOOP - (x - x0) * f)));
    if (!d) continue;
    if (is(src, x, y - d)) copy(px, x, y, src, x, y - d);
    else if (is(src, x, y)) { let q = 1; while (q < 24 && is(src, x, y + (d > 0 ? -q : q))) q++; copy(px, x, y, src, x, clamp(y + (d > 0 ? -q - 1 : q + 1), 0, H - 1)); }
  } };
}

// ----------------------------------------------------------------------------------------------- people and things

/** Eyes that shut for a sixth of a second. `skin` is a spot of plain skin to borrow. */
export function blink(eyes: { eye: Box; skin: [number, number] }[], when: number[], lash: Rgb = [58, 32, 24]): Effect {
  return ({ px, src, t }) => { if (when.some((w) => t >= w && t < w + 0.17)) for (const { eye: [x0, y0, x1, y1], skin } of eyes)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { copy(px, x, y, src, skin[0], skin[1]); if (y === y1 - 2 && x > x0 && x < x1 - 1) lay(px, x, y, lash, 0.8); } };
}
/** Part of the picture as it is a moment later. */
export function swap(box: Box, spans: [from: number, to: number][]): Effect {
  return ({ px, later, t }) => { if (later && spans.some(([a, b]) => t >= a && t < b)) for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) copy(px, x, y, later, x, y); };
}
/** What is in the still picture and not in the base: one thing, cut out, with nothing of what's behind it. */
function cutOf(still: Pixels, base: Pixels, box: Box, fill: boolean): Uint8Array {
  const m = new Uint8Array(W * H), is = (x: number, y: number) => { const i = at(x, y); return Math.abs(still[i] - base[i]) + Math.abs(still[i + 1] - base[i + 1]) + Math.abs(still[i + 2] - base[i + 2]) > 20; };
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) if (is(x, y)) m[y * W + x] = 1;
  if (!fill) return m;
  // A pixel that happens to match what's behind it is still part of the thing.
  const whole = m.slice(), on = (x: number, y: number) => m[y * W + x] === 1;
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) if (!on(x, y)) {
    let l = false, r = false, u = false, d = false;
    for (let q = box[0]; q < x; q++) l ||= on(q, y);
    for (let q = x + 1; q < box[2]; q++) r ||= on(q, y);
    for (let q = box[1]; q < y; q++) u ||= on(x, q);
    for (let q = y + 1; q < box[3]; q++) d ||= on(x, q);
    if (l && r && u && d) whole[y * W + x] = 1;
  }
  return whole;
}
/** One thing that moves over the base: a flag, a child dressed as a tree. `by` says how far each part of it has gone. */
export function piece(still: Pixels, base: Pixels, box: Box, by: (x: number, y: number, t: number) => [dx: number, dy: number], reach = 4): Effect {
  const m = cutOf(still, base, box, true);
  return ({ px, t }) => { for (let y = Math.max(0, box[1] - reach); y < Math.min(H, box[3] + reach); y++) for (let x = Math.max(0, box[0] - reach); x < Math.min(W, box[2] + reach); x++) {
    const [dx, dy] = by(x, y, t), sx = x - Math.round(dx), sy = y - Math.round(dy);
    if (inside(sx, sy) && m[sy * W + sx]) copy(px, x, y, still, sx, sy);
  } };
}
/** Cloth on a pole at its left side. */
export const wavy = (box: Box, amp = 2, turns = 44, f = 0.045) => (x: number, _y: number, t: number): [number, number] => [0, amp * clamp((x - box[0]) / (box[2] - box[0])) * Math.sin(TAU * ((turns * t) / LOOP - (x - box[0]) * f))];
/** Somebody shifting from foot to foot. */
export const leaning = (box: Box, amp = 2.4, turns = 5) => (_x: number, y: number, t: number): [number, number] => [amp * clamp((box[3] - y) / (box[3] - box[1])) * wave(t, turns, 0.2), 0];

/** A crowd too far off to have faces. Now and then one of them stands up. */
export function crowd(still: Pixels, base: Pixels, box: Box, busy = 0.14): Effect {
  const m = cutOf(still, base, box, false);
  return ({ px, t }) => { const q = Math.floor(t * 3); for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) {
    const up = hash(q, ((x - box[0]) >> 2) * 31 + Math.floor((y - box[1]) / 9)) < busy ? 1 : 0;
    if (m[y * W + x]) copy(px, x, y - up, still, x, y);
  } };
}
/** A rope of floats: each row goes up and down and along together. */
export function floats(rows: Box[], amp = 1.4): Effect {
  return ({ px, src, t }) => rows.forEach(([x0, y0, x1, y1], i) => {
    const dx = Math.round(amp * wave(t, 9 + i, i * 0.3)), dy = Math.round(0.8 * wave(t, 14 - i, i * 0.17));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) copy(px, x, y, src, clamp(x - dx, 0, W - 1), clamp(y - dy, y0, y1 - 1));
  });
}
/** A screen: one faint line that runs down it, and squares that change as the numbers come in. */
export function screen(box: Box, cell = 7, seed = 1): Effect {
  return ({ px, t }) => {
    const [x0, y0, x1, y1] = box, row = y0 + Math.floor(((t / 4) % 1) * (y1 - y0 + 12)) - 6;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const c = ((x - x0) / cell | 0) * 13 + ((y - y0) / cell | 0) * 57 + seed * 1009, u = (t / 5 + hash(c)) % 1, n = Math.floor(t / 5 + hash(c)) % (LOOP / 5);
      light(px, x, y, (hash(n, c) - 0.5) * 0.22 * smooth(u * 6) * smooth((1 - u) * 6) + (Math.abs(y - row) < 2 ? 0.07 : 0));
    }
  };
}
/** An old film of a memory: a speck here and there, and the lamp in the projector. */
export function film(): Effect {
  return ({ px, t }) => {
    const q = Math.floor(t * 6), g = (hash(q, 3) - 0.5) * 0.03;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) light(px, x, y, g);
    for (let i = 0; i < 3; i++) if (hash(q, i + 50) < 0.3) { const x = Math.floor(hash(q, i + 60) * W), y = Math.floor(hash(q, i + 70) * H); lay(px, x, y, [250, 236, 206], 0.8); lay(px, x + 1, y + (i & 1), [250, 236, 206], 0.5); }
    const s = Math.floor(t / 4), u = (t / 4) % 1;
    if (hash(s, 5) < 0.5 && u < 0.3) { const x = Math.floor(hash(s, 6) * W); for (let y = 0; y < H; y++) if (hash(y >> 3, q) > 0.35) lay(px, x, y, [244, 226, 190], 0.3); }
  };
}

export interface Alley {
  /** The middle of lane `n` and how much smaller things are, `y` pixels down the picture. */
  lane: (n: number, y: number) => [x: number, scale: number];
  foul: number;
  pins: number;
  /** The middle of the pit at the end of lane `n`. */
  pit: (n: number) => number;
  /** Things that stand in front of the lanes. A ball goes behind them. */
  front: Box[];
}
/** A bowling alley with everybody playing. A ball goes down a lane, the pins go over, and the machine sets them up again. */
export function bowling(alley: Alley, throws: { lane: number; t: number; col: Rgb; left?: number }[]): Effect {
  const ROLL = 2.6, CLEAR = 2.2;
  return ({ px, src, t }) => { for (const th of throws) {
    const u = t - th.t;
    if (u < 0 || u > ROLL + CLEAR + 1.4) continue;
    if (u < ROLL) {
      // Evenly down a real lane is slower and slower up the picture.
      const far = 1 / alley.lane(th.lane, alley.pins)[1], near = 1 / alley.lane(th.lane, alley.foul)[1], want = 1 / (near + (far - near) * (u / ROLL));
      let y = alley.foul;
      while (y > alley.pins && alley.lane(th.lane, y)[1] > want) y -= 0.5;
      const [x, k] = alley.lane(th.lane, y), r = Math.max(1, 5.4 * k);
      for (let v = Math.floor(-r); v <= r; v++) for (let w = Math.floor(-r); w <= r; w++) {
        const d = Math.hypot(v, w) / r;
        if (d <= 1) { const hi = Math.hypot(w + r * 0.35, v + r * 0.4) < r * 0.3, dark = d > 0.8 || (r > 2 && Math.hypot(w - r * 0.4 * Math.cos(u * 14), v - r * 0.4 * Math.sin(u * 14)) < 0.8), X = Math.round(x + w), Y = Math.round(y - r + v); if (inside(X, Y) && !alley.front.some((b) => X >= b[0] && X < b[2] && Y >= b[1] && Y < b[3])) { const i = at(X, Y), q = hi ? 1.7 : dark ? 0.55 : 1; px[i] = th.col[0] * q; px[i + 1] = th.col[1] * q; px[i + 2] = th.col[2] * q; } }
      }
      continue;
    }
    // The pit, empty: the dark behind the pins, taken from just above them.
    const cx = alley.pit(th.lane), v = u - ROLL, x0 = Math.round(cx) - 10, x1 = Math.round(cx) + 9, y0 = alley.pins - 8, y1 = alley.pins + 4;
    const down = v < CLEAR ? 1 : 0;
    if (down) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = at(x, y);
      if (y < alley.pins) { if (lum(src, i) > 44 || src[i + 2] > src[i]) lay(px, x, y, [34, 24, 24], 1); }
      else if (src[i + 2] > 150 || lum(src, i) < 120) copy(px, x, y, src, x, y + 5);      // their feet, on the wood
    }
    if (v < 0.6) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * hash(i, th.t | 0)), q = v * (16 + 12 * hash(i, 9)), X = Math.round(cx + (i - 4) * 1.7 + Math.cos(a) * q * 0.7), Y = Math.round(alley.pins - 3 + Math.sin(a) * q * 0.5 + 14 * v * v); if (Y < alley.pins + 1 && Y > y0 - 1 && X >= x0 && X < x1 - 1) { lay(px, X, Y, [248, 240, 224], 1); lay(px, X + (i & 1), Y - 1 + (i & 1), [230, 214, 196], 1); } }
    if (down && th.left) for (let i = 0; i < th.left; i++) for (let y = alley.pins - 7; y < alley.pins + 1; y++) for (let x = 0; x < 2; x++) copy(px, Math.round(cx) - 6 + i * 6 + x, y, src, Math.round(cx) - 6 + i * 6 + x, y);
    // The bar comes down, and the new ones are lowered behind it.
    if (v > 0.9 && v < CLEAR + 1) { const h = Math.round(5 * smooth((v - 0.9) * 3) * smooth((CLEAR + 1 - v) * 3)); for (let y = y0; y < y0 + h; y++) for (let x = x0 + 1; x < x1 - 1; x++) lay(px, x, y, y === y0 + h - 1 ? [214, 196, 160] : [96, 72, 66], 1); }
  } };
}

/** Little pictures cut from one sheet, see-through where there's nothing. */
/** Something seen through a gap: nothing it does shows outside `gap`. */
export function through(gap: Shape, effects: Effect[]): Effect {
  const seen = maskOf(gap);
  return (f) => {
    const had = f.px.slice();
    for (const e of effects) e(f);
    for (let i = 0; i < seen.length; i++) if (!seen[i]) copy(f.px, i % W, Math.floor(i / W), had, i % W, Math.floor(i / W));
  };
}

/** Mabel's cabinets with nobody on them, playing to themselves: the windmill, the bucket, the rods, the pebbles. */
export function playing([golf, catching, rods, pebble]: Box[]): Effect {
  const dot = (px: Pixels, [x0, y0, x1, y1]: Box, x: number, y: number, c: Rgb) => { const a = Math.round(x), b = Math.round(y); if (a >= x0 && a < x1 && b >= y0 && b < y1) lay(px, a, b, c, 1); };
  return ({ px, t }) => {
    // The mill goes round, and a ball rolls up to it and through.
    const cx = (golf[0] + golf[2]) / 2 - 0.5, cy = golf[1] + 10;
    for (let k = 0; k < 4; k++) { const a = TAU * (k / 4 + (t * 8) / LOOP); for (let r = 1; r <= 8; r += 0.5) dot(px, golf, cx + Math.cos(a) * r, cy + Math.sin(a) * r, [206, 194, 172]); }
    const roll = (t % 6) / 6;
    if (roll > 0.15 && roll < 0.9 && Math.abs(roll - 0.5) > 0.06) dot(px, golf, golf[0] + 8 + 28 * smooth((roll - 0.15) / 0.75), golf[1] + 21, [240, 236, 224]);
    // Four things fall, one after the other, and the bucket gets under each of them.
    const drops: [number, Rgb][] = [[8, [226, 190, 106]], [33, [214, 122, 98]], [17, [214, 206, 190]], [27, [226, 190, 106]]], beat = 1.25, n = Math.floor(t / beat), q = t / beat - n;
    const to = catching[0] + drops[n % 4][0], was = catching[0] + drops[(n + 3) % 4][0], at = was + (to - was) * smooth(q * 1.4);
    for (let k = 0; k < 2; k++) { const [dx, c] = drops[(n + k) % 4], y = catching[1] + 25 * (q - k); if (y > catching[1]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) dot(px, catching, catching[0] + dx + a, y + b, c); }
    for (let y = 0; y < 4; y++) for (let x = -5 + (y >> 1); x <= 5 - (y >> 1); x++) dot(px, catching, at + x, catching[3] - 5 + y, y ? [150, 142, 146] : [196, 188, 184]);
    // The rods go up and down in banks, slowly.
    for (let k = 0; k < 7; k++) { const h = 11 + 7 * wave(t, 3, ((k * 3) % 7) / 7); for (let y = 0; y < h; y++) for (let x = 0; x < 3; x++) dot(px, rods, rods[0] + 5 + k * 5.2 + x, rods[1] + 3 + y, [122, 170, 196]); }
    // One pebble at a time comes down to the top of the pile.
    const p = (t % 3) / 3, px0 = pebble[0] + 6 + ((Math.floor(t / 3) * 7) % 32);
    if (p < 0.8) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(px, pebble, px0 + a, pebble[1] + 1 + 9 * p * p, [206, 176, 196]);
  };
}

export interface Sheet { px: Pixels; w: number; h: number }
/** Where a lap goes (tools/roomkit/karts.py writes it): the middle of the track, and from there across it. */
export interface Lap { cell: number[]; foot: number[]; every: number; columns: number; lap: number[][] }
export interface Racer {
  /** Its row on the sheet. */
  row: number;
  /** How many seconds ahead of the clock it is. */
  ahead: number;
  /** Which way it wanders, and how much it gains and loses on the others. */
  turns: number;
}
const stampAt = (px: Pixels, s: Sheet, sx: number, sy: number, w: number, h: number, x0: number, y0: number, keep: (x: number, y: number) => boolean) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = ((sy + y) * s.w + sx + x) * 4, X = x0 + x, Y = y0 + y;
    if (s.px[j + 3] < 128 || !inside(X, Y) || !keep(X, Y)) continue;
    const i = at(X, Y); px[i] = s.px[j]; px[i + 1] = s.px[j + 1]; px[i + 2] = s.px[j + 2];
  }
};
/**
 * A race. Each one comes in at the left on the near side, goes round the bend and out along the far side, and is out of
 * sight for the rest of a `lap` of that many seconds. The nearest is drawn last. `behind` is what stands in front of them.
 */
export function race(sheet: Sheet, way: Lap, racers: Racer[], lap: number, dust: Rgb, behind: (x: number, y: number) => boolean): Effect {
  const [cw, ch] = way.cell, [fx, fy] = way.foot, last = way.lap.length - 1;
  const spot = (n: number, q: number): [number, number] => {
    const c = clamp(n, 0, last), i = Math.min(last - 1, Math.floor(c)), f = c - i, a = way.lap[i], b = way.lap[i + 1], y = a[1] + (b[1] - a[1]) * f;
    // There's room to pass on the near side. On the far side the bales are close, so they keep to the outside.
    const near = clamp((y - 106) / 40), across = -0.12 + 0.19 * near + q * (0.05 + 0.13 * near);
    return [a[0] + (b[0] - a[0]) * f + (a[2] + (b[2] - a[2]) * f) * across, y + (a[3] + (b[3] - a[3]) * f) * across];
  };
  return ({ px, t }) => {
    const out: { n: number; q: number; x: number; y: number; row: number; i: number }[] = [];
    racers.forEach((r, i) => {
      const s = t + r.ahead + 0.45 * wave(t, r.turns, i * 0.21), n = (((s % lap) + lap) % lap) * FPS;
      if (n > last) return;
      const q = wave(t, r.turns + 1, i * 0.37), [x, y] = spot(n, q);
      out.push({ n, q, x, y, row: r.row, i });
    });
    for (const k of out) {
      const big = (7 + (k.y - 100) * 0.17) / 16;
      for (let d = 1; d <= 7; d++) { const n = k.n - 1 - d * 1.5; if (n < 0) break; const [x, y] = spot(n, k.q), g = hash(Math.floor(k.n) - d, k.i) - 0.5; if (behind(Math.round(x), Math.round(y - 2))) smudge(px, x + g * 2, y - 1 - d * 0.5 * big, (2.4 + d * 0.9) * big, (1.4 + d * 0.6) * big, dust, 0.62 * (1 - d / 8)); }
      smudge(px, k.x, k.y + 0.6, 17 * big, 3.6 * big, [40, 26, 20], 0.6);
    }
    for (const k of out.sort((a, b) => a.y - b.y)) {
      const col = Math.min(way.columns - 1, Math.round(k.n / way.every)), hop = hash(Math.floor(t * 9), k.i) < 0.22 && k.y > 118 ? 1 : 0;
      stampAt(px, sheet, col * cw, k.row * ch, cw, ch, Math.round(k.x) - fx, Math.round(k.y) - fy - hop, behind);
    }
  };
}
/** An engine turning over: the thing shivers where it stands. */
export const idling = (seed: number) => (_x: number, _y: number, t: number): [number, number] => [0, hash(Math.floor(t * 10), seed) < 0.3 ? -1 : 0];
/** It only stands there. */
export const still = (): [number, number] => [0, 0];

/** One drawing on for `n` pictures: which cell (-1 is nothing), where its corner goes, and how far down its feet are. */
type Held = [cell: number, x: number, y: number, feet: number, n: number];
/** A scene that was staged (tools/roomkit/raceday.py): what happens once, and what goes on afterwards. */
export interface Shot {
  actors: { first: Held[]; then: Held[]; /** Its engine is running. */ shiver?: number }[];
  /** Dust, once: when, where, how big at first and at last, how far it drifts, how long it lasts, and what it's behind. */
  puffs?: [at: number, x: number, y: number, r0: number, r1: number, dx: number, dy: number, life: number, feet: number][];
  /** Exhaust pipes: where, which way they point, pixels to a foot, and when the engine is standing still. */
  fumes?: [x: number, y: number, way: number, k: number, from: number][];
  /** People in a grandstand, behind a fence. Each look has a cell for every way of sitting. */
  crowd?: { cells: [cell: number, x: number, y: number][][]; people: [x: number, y: number, look: number][]; fence: number };
}
const pictures = (l: Held[]) => l.reduce((n, h) => n + h[4], 0);
const heldAt = (l: Held[], n: number): Held => { let k = n; for (const h of l) { if (k < h[4]) return h; k -= h[4]; } return l[l.length - 1]; };
/** How long the part that happens once is, in seconds. */
export const opening = (s: Shot) => Math.max(0, ...s.actors.map((a) => pictures(a.first) / FPS), ...(s.puffs ?? []).map((p) => p[0] + p[7]));
/** Play it: whoever's feet are furthest down the picture is in front. */
export function played(sheet: Sheet, cells: number[][], shot: Shot, dust: Rgb = [214, 176, 134]): Effect {
  const cast = shot.actors.map((a) => ({ ...a, once: pictures(a.first), round: pictures(a.then) }));
  const stamp = (px: Pixels, c: number, x0: number, y0: number, floor = H) => {
    const [sx, sy, w, h] = cells[c];
    for (let y = Math.max(0, -y0); y < h && y0 + y < floor; y++) for (let x = Math.max(0, -x0); x < w && x0 + x < W; x++) {
      const j = ((sy + y) * sheet.w + sx + x) * 4, a = sheet.px[j + 3];
      if (!a) continue;
      const i = at(x0 + x, y0 + y);
      // A pixel you can partly see through is a shadow.
      if (a < 200) { px[i] *= 0.62; px[i + 1] *= 0.62; px[i + 2] *= 0.62; } else { px[i] = sheet.px[j]; px[i + 1] = sheet.px[j + 1]; px[i + 2] = sheet.px[j + 2]; }
    }
  };
  // How somebody is sitting: they keep at it for a second or two, and then do something else.
  const LOOK = [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 0, 5, 5, 3, 7], fan = (i: number, t: number) => {
    const every = [2, 2.5, 3, 4][i % 4], k = Math.floor(t / every + hash(i, 5)) % (LOOP / every), way = LOOK[Math.floor(hash(k, i + 200) * LOOK.length)];
    return way > 2 && Math.floor(t * (way === 5 ? 4 : 3) + i) % 2 ? way + 1 : way;
  };
  return ({ px, t, since }) => {
    const c = shot.crowd;
    if (c) c.people.forEach(([x, y, look], i) => { const [cell, dx, dy] = c.cells[look][fan(i, t)]; stamp(px, cell, x + dx, y + dy, c.fence); });
    const n = Math.floor(since * FPS + 1e-6), todo: { feet: number; draw: () => void }[] = [];
    cast.forEach((a, i) => {
      const [cell, x, y, feet] = n < a.once ? heldAt(a.first, n) : heldAt(a.then, (n - a.once) % a.round), hop = a.shiver !== undefined && hash(Math.floor(t * 10), a.shiver + i * 7) < 0.26 ? 1 : 0;
      if (cell >= 0) todo.push({ feet, draw: () => stamp(px, cell, x, y - hop) });
    });
    for (const [from, x, y, r0, r1, dx, dy, life, feet] of shot.puffs ?? []) {
      const u = (since - from) / life, r = r0 + (r1 - r0) * Math.sqrt(Math.max(0, u));
      if (u > 0 && u < 1) todo.push({ feet, draw: () => smudge(px, x + dx * u, y + dy * u, r, r * 0.75, dust, 0.8 * (1 - u) ** 1.2) });
    }
    for (const d of todo.sort((a, b) => a.feet - b.feet)) d.draw();
    for (const [x, y, way, k, from] of shot.fumes ?? []) for (let i = 0; i < 5; i++) {
      const u = (t / 2 + i / 5) % 1, turn = Math.floor(t / 2 + i / 5) % (LOOP / 2);
      if (since - u * 2 < from) continue;
      smudge(px, x + way * k * (0.2 + 0.9 * u) + (hash(turn, i + x) - 0.5) * k * 0.4 * u, y - k * 0.75 * u, k * (0.07 + 0.2 * u), k * (0.07 + 0.18 * u), [226, 220, 210], 0.55 * smooth(u * 7) * (1 - u));
    }
  };
}

/** One picture of a scene, at this second. */
export function paint(px: Pixels, src: Pixels, effects: Effect[], t: number, later?: Pixels) {
  px.set(src);
  const f: Frame = { px, src, later, t: ((t % LOOP) + LOOP) % LOOP, since: Math.max(0, t) };
  for (const e of effects) e(f);
}
