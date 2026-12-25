/**
 * The arithmetic under every sound in the game: oscillators, noise, filters, a room, and a loudness meter.
 * Pure functions on arrays of numbers. No Web Audio in here, so the same code runs in the game's worker, in the
 * tests, and in scripts/sound-render.mjs. No samples, no recordings.
 */
export interface Stereo {
  l: Float32Array;
  r: Float32Array;
}
export const stereo = (n: number): Stereo => ({ l: new Float32Array(n), r: new Float32Array(n) });
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const amp = (db: number) => 10 ** (db / 20);

/** The same seed gives the same sound, on every machine. */
export function rng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAB = 8192;
const SIN = new Float32Array(TAB + 1);
for (let i = 0; i <= TAB; i++) SIN[i] = Math.sin((i / TAB) * Math.PI * 2);
/** A sine, with its phase in turns. */
export function sin(turns: number): number {
  const p = (turns - Math.floor(turns)) * TAB;
  const i = p | 0;
  return SIN[i] + (SIN[i + 1] - SIN[i]) * (p - i);
}
/** Takes the corner off a saw or a pulse, so it does not whistle at the top. */
function blep(p: number, d: number): number {
  if (p < d) {
    const t = p / d;
    return t + t - t * t - 1;
  }
  if (p > 1 - d) {
    const t = (p - 1) / d;
    return t * t + t + t + 1;
  }
  return 0;
}
export const saw = (p: number, d: number) => 2 * p - 1 - blep(p, d);
export function pulse(p: number, d: number, w: number): number {
  const q = p + 1 - w;
  return (p < w ? 1 : -1) + blep(p, d) - blep(q >= 1 ? q - 1 : q, d);
}

export type Shape = "low" | "high" | "band" | "peak" | "lowshelf" | "highshelf";
/** One second-order filter, run over a whole array in place. */
export function eq(x: Float32Array, rate: number, shape: Shape, f: number, q = 0.707, db = 0): Float32Array {
  const w = (2 * Math.PI * clamp(f, 10, rate * 0.49)) / rate;
  const c = Math.cos(w);
  const s = Math.sin(w);
  const al = s / (2 * q);
  const A = 10 ** (db / 40);
  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let a0 = 1 + al;
  let a1 = -2 * c;
  let a2 = 1 - al;
  if (shape === "low") {
    b1 = 1 - c;
    b0 = b2 = b1 / 2;
  } else if (shape === "high") {
    b1 = -(1 + c);
    b0 = b2 = -b1 / 2;
  } else if (shape === "band") {
    b0 = al;
    b2 = -al;
  } else if (shape === "peak") {
    b0 = 1 + al * A;
    b1 = -2 * c;
    b2 = 1 - al * A;
    a0 = 1 + al / A;
    a2 = 1 - al / A;
  } else {
    const k = shape === "lowshelf" ? 1 : -1;
    const t = 2 * Math.sqrt(A) * al;
    b0 = A * (A + 1 - k * (A - 1) * c + t);
    b1 = k * 2 * A * (A - 1 - k * (A + 1) * c);
    b2 = A * (A + 1 - k * (A - 1) * c - t);
    a0 = A + 1 + k * (A - 1) * c + t;
    a1 = -k * 2 * (A - 1 + k * (A + 1) * c);
    a2 = A + 1 + k * (A - 1) * c - t;
  }
  b0 /= a0;
  b1 /= a0;
  b2 /= a0;
  a1 /= a0;
  a2 /= a0;
  let z1 = 0;
  let z2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = b0 * v + z1;
    z1 = b1 * v - a1 * y + z2;
    z2 = b2 * v - a2 * y;
    x[i] = y;
  }
  return x;
}
export function eq2(x: Stereo, rate: number, shape: Shape, f: number, q = 0.707, db = 0): Stereo {
  eq(x.l, rate, shape, f, q, db);
  eq(x.r, rate, shape, f, q, db);
  return x;
}

/** A filter whose pitch can move while it runs: mouths, steam, wind. */
export class Moving {
  private a = 0;
  private b = 0;
  low = 0;
  band = 0;
  high = 0;
  constructor(private rate: number) {}
  run(x: number, f: number, q: number): this {
    const g = Math.tan((Math.PI * clamp(f, 15, this.rate * 0.45)) / this.rate);
    const k = 1 / q;
    const h = 1 / (1 + g * (g + k));
    this.high = h * (x - this.a * (g + k) - this.b);
    this.band = g * this.high + this.a;
    this.a = g * this.high + this.band;
    this.low = g * this.band + this.b;
    this.b = g * this.band + this.low;
    this.band *= k;
    return this;
  }
}

/** A room. Eight delay lines that feed each other; `size` is seconds of ring, `dark` is how fast the top goes. */
export function room(x: Stereo, rate: number, size: number, dark = 0.4, scale = 1, pre = 0.012): Stereo {
  const n = x.l.length;
  const out = stereo(n);
  const D = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0591, 0.0677, 0.0731].map((s) => Math.max(8, Math.round(s * scale * rate) | 1));
  const line = D.map((d) => new Float32Array(d));
  const at = new Int32Array(8);
  const lp = new Float32Array(8);
  const g = D.map((d) => 10 ** ((-3 * d) / rate / size));
  const AP = [0.0047, 0.0036, 0.0127, 0.0093].map((s) => Math.max(4, Math.round(s * rate) | 1));
  const ap = AP.map((d) => new Float32Array(d));
  const api = new Int32Array(4);
  const p0 = Math.round(pre * rate);
  const v = new Float32Array(8);
  for (let i = 0; i < n; i++) {
    let a = i >= p0 ? x.l[i - p0] : 0;
    let b = i >= p0 ? x.r[i - p0] : 0;
    for (let k = 0; k < 4; k++) {
      const buf = ap[k];
      const j = api[k];
      const w = buf[j];
      const s = k % 2 ? b : a;
      const y = w - 0.6 * s;
      buf[j] = s + 0.6 * y;
      if (k % 2) b = y;
      else a = y;
      api[k] = j + 1 === AP[k] ? 0 : j + 1;
    }
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const y = line[k][at[k]];
      lp[k] += (y - lp[k]) * (1 - dark);
      v[k] = lp[k] * g[k];
      sum += v[k];
    }
    sum *= 0.25;
    for (let k = 0; k < 8; k++) {
      line[k][at[k]] = v[k] - sum + (k % 2 ? b : a) * 0.5;
      at[k] = at[k] + 1 === D[k] ? 0 : at[k] + 1;
    }
    out.l[i] = v[0] + v[2] - v[5] + v[6];
    out.r[i] = v[1] + v[3] - v[4] + v[7];
  }
  return out;
}

export function mixInto(to: Stereo, from: Stereo, gain: number, at = 0): void {
  const n = Math.min(to.l.length - at, from.l.length);
  for (let i = 0; i < n; i++) {
    to.l[at + i] += from.l[i] * gain;
    to.r[at + i] += from.r[i] * gain;
  }
}

/** Loudness as an ear hears it (the broadcast K curve), in windows of `win` seconds. The loudest, and the average of the loud part. */
export function loudness(x: Stereo, rate: number, win = 0.4): { top: number; mean: number; peak: number } {
  const k = { l: x.l.slice(), r: x.r.slice() };
  eq2(eq2(k, rate, "highshelf", 1681, 0.707, 4), rate, "high", 38, 0.5);
  const w = Math.max(1, Math.min(k.l.length, Math.round(win * rate)));
  const hop = Math.max(1, w >> 2);
  const blocks: number[] = [];
  for (let at = 0; at + w <= k.l.length; at += hop) {
    let s = 0;
    for (let i = at; i < at + w; i++) s += k.l[i] * k.l[i] + k.r[i] * k.r[i];
    blocks.push(s / w);
  }
  const db = (v: number) => (v > 1e-12 ? -0.691 + 10 * Math.log10(v) : -120);
  const avg = (b: number[]) => b.reduce((a, c) => a + c, 0) / Math.max(1, b.length);
  const loud = blocks.filter((b) => db(b) > -70);
  const gate = db(avg(loud)) - 10;
  let peak = 0;
  for (let i = 0; i < x.l.length; i++) peak = Math.max(peak, Math.abs(x.l[i]), Math.abs(x.r[i]));
  return { top: db(Math.max(0, ...blocks)), mean: db(avg(loud.filter((b) => db(b) > gate))), peak };
}

/** Rounds the tops off instead of cutting them. Quiet sound passes through untouched. */
export function soft(v: number): number {
  const a = Math.abs(v);
  if (a <= 0.6) return v;
  return Math.sign(v) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38));
}
