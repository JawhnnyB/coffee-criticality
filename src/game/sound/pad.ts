/** What a sound effect is built on: noise, tones, struck things, mouths and bubbles, laid over each other. */
import { amp, clamp, eq2, loudness, mixInto, Moving, pulse, rng, room, saw, sin, soft, stereo, type Shape, type Stereo } from "./dsp";
import type { Instrument } from "./instruments";

const fall = (t: number, rate: number) => Math.exp(-6.908 / (Math.max(0.002, t) * rate));
type Mode = [hertz: number, gain: number, ring: number];
/** The first three resonances of a throat, for each vowel. */
const MOUTH = { a: [760, 1220, 2550], o: [470, 830, 2400], u: [330, 720, 2250], e: [480, 1820, 2500], i: [300, 2250, 2950], uh: [600, 1050, 2400], r: [420, 1180, 1650] } as const;
export type Vowel = keyof typeof MOUTH;

export class Pad {
  x: Stereo;
  r: () => number;
  constructor(public rate: number, public seconds: number, seed: number) {
    this.x = stereo(Math.ceil(seconds * rate));
    this.r = rng(seed);
  }
  /** Close to `v`, never the same twice. */
  near(v: number, by = 0.08): number {
    return v * (1 - by + this.r() * by * 2);
  }
  private lay(at: number, len: number, pan: number, v: (i: number, t: number) => number): this {
    const n0 = Math.round(at * this.rate);
    const n = Math.min(Math.round(len * this.rate), this.x.l.length - n0);
    const a = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
    const gl = Math.cos(a) * 1.414;
    const gr = Math.sin(a) * 1.414;
    const out = Math.min(n, Math.round(0.004 * this.rate));
    for (let i = 0; i < n; i++) {
      const y = v(i, i / this.rate) * (i > n - out ? (n - i) / out : 1);
      this.x.l[n0 + i] += y * gl;
      this.x.r[n0 + i] += y * gr;
    }
    return this;
  }
  /** Air: noise between two pitches. `to` moves both as it goes. `swell` makes it rise and fall instead of being struck. */
  air(o: { at?: number; len: number; lo: number; hi: number; g?: number; rise?: number; to?: number; swell?: number; pan?: number; q?: number; flutter?: number }): this {
    const { at = 0, len, lo, hi, g = 0.5, rise = 0.001, to = 1, swell = 0, pan = 0, q = 0.75, flutter = 0 } = o;
    const a = new Moving(this.rate);
    const b = new Moving(this.rate);
    const d = fall(len, this.rate);
    let e = g;
    let f = 0;
    return this.lay(at, len, pan, (_, t) => {
      const k = to === 1 ? 1 : to ** (t / len);
      e *= d;
      if (flutter) f += (this.r() * 2 - 1 - f) * 0.004;
      const y = b.run(a.run(this.r() * 2 - 1, lo * k, q).high, hi * k, q).low;
      return y * (swell ? g * Math.sin(Math.PI * clamp(t / len, 0, 1)) ** swell : e * Math.min(1, t / rise)) * (1 + f * flutter);
    });
  }
  /** A tone that slides from `f` to `to`. */
  tone(o: { at?: number; len: number; f: number; to?: number; g?: number; rise?: number; drop?: number; shape?: "sin" | "saw" | "pulse"; wide?: number; pan?: number; hold?: boolean; fade?: number; shake?: number; shakes?: number }): this {
    const { at = 0, len, f, to = f, g = 0.4, rise = 0.002, drop = 6, shape = "sin", wide = 0.5, pan = 0, hold = false, fade = Math.min(0.05, len / 3), shake = 0, shakes = 6 } = o;
    const d = fall(len, this.rate);
    let e = g;
    let ph = 0;
    return this.lay(at, len, pan, (_, t) => {
      const h = (to + (f - to) * Math.exp((-t / len) * drop)) * (1 + shake * sin(t * shakes));
      const s = h / this.rate;
      ph += s;
      if (ph >= 1) ph -= Math.floor(ph);
      e *= d;
      const y = shape === "sin" ? sin(ph) : shape === "saw" ? saw(ph, s) : pulse(ph, s, wide);
      return y * (hold ? g * Math.min(1, (len - t) / fade) : e) * Math.min(1, t / rise);
    });
  }
  /** Something struck: each mode has its own pitch and its own ring. */
  ring(o: { at?: number; modes: Mode[]; g?: number; pan?: number; pitch?: number; loose?: number; click?: number }): this {
    const { at = 0, modes, g = 1, pan = 0, pitch = 1, loose = 0.02, click = 0 } = o;
    const M = modes.map(([f, a, t]) => ({ f: this.near(f * pitch, loose), a: a * this.near(1, 0.12), d: fall(t, this.rate), p: this.r() * 0.05 }));
    const long = Math.max(...modes.map((m) => m[2]));
    if (click) this.air({ at, len: 0.012, lo: 1200, hi: 9000, g: click * g, pan });
    return this.lay(at, long * 1.05, pan, (_, t) => {
      let y = 0;
      for (const m of M) {
        m.a *= m.d;
        if (m.f < this.rate * 0.45) y += sin(m.p + m.f * t) * m.a;
      }
      return y * g * Math.min(1, t / 0.0006);
    });
  }
  /** A throat. `pitch` and `says` are what it does from start to end; `rough` is gravel; `breath` is air. */
  mouth(o: { at?: number; len: number; pitch: number[]; says: Vowel[]; g?: number; rough?: number; breath?: number; rise?: number; end?: number; size?: number; pan?: number; open?: number }): this {
    const { at = 0, len, pitch, says, g = 0.6, rough = 0, breath = 0.1, rise = 0.03, end = 0.08, size = 1, pan = 0, open = 1 } = o;
    const F = [new Moving(this.rate), new Moving(this.rate), new Moving(this.rate)];
    const G = [1, 0.5 * open, 0.24 * open];
    const Q = [6, 9, 10];
    let ph = 0;
    let wob = 1;
    let shim = 1;
    let odd = 1;
    let lp = 0;
    const along = <T>(list: T[], u: number, mix: (a: T, b: T, k: number) => number) => {
      const p = clamp(u, 0, 0.9999) * (list.length - 1);
      const i = Math.floor(p);
      return mix(list[i], list[Math.min(list.length - 1, i + 1)], p - i);
    };
    return this.lay(at, len, pan, (_, t) => {
      const u = t / len;
      const f = along(pitch, u, (a, b, k) => a + (b - a) * k) * wob;
      const d = f / this.rate;
      ph += d;
      if (ph >= 1) {
        ph -= 1;
        wob = 1 + (this.r() - 0.5) * 0.24 * rough;
        shim = 1 - this.r() * 0.6 * rough;
        // Every other beat of the folds is weaker. It is what makes a growl a growl.
        odd = odd === 1 ? 1 - 0.65 * Math.min(1, rough) : 1;
      }
      lp += (saw(ph, d) - lp) * 0.5;
      const src = lp * shim * odd + (this.r() * 2 - 1) * breath * (0.4 + 0.6 * ph);
      let y = 0;
      for (let k = 0; k < 3; k++) y += F[k].run(src, along(says, u, (a, b, m) => MOUTH[a][k] + (MOUTH[b][k] - MOUTH[a][k]) * m) * size, Q[k]).band * G[k];
      return y * g * Math.min(1, t / rise) * Math.min(1, (len - t) / end);
    });
  }
  /** One bubble: a small round note that rises as it goes. */
  bubble(at: number, f: number, len = 0.05, g = 0.3, pan = 0): this {
    return this.tone({ at, len, f, to: f * 1.55, drop: 2.2, g, rise: 0.003, pan });
  }
  /** A note from the band. */
  play(i: Instrument, midi: number, at: number, dur: number, vel = 0.8, pan = 0): this {
    i(this.x, this.rate, { at, dur, midi, vel, pan, seed: 1 + Math.floor(this.r() * 1e6) });
    return this;
  }
  /** Pushes it into the tape. */
  drive(k: number): this {
    for (const s of [this.x.l, this.x.r]) for (let i = 0; i < s.length; i++) s[i] = Math.tanh(s[i] * k) / Math.tanh(k);
    return this;
  }
  eq(shape: Shape, f: number, db = 0, q = 0.707): this {
    eq2(this.x, this.rate, shape, f, q, db);
    return this;
  }
  hall(size: number, level: number, dark = 0.4, scale = 1, pre = 0.01): this {
    mixInto(this.x, room(this.x, this.rate, size, dark, scale, pre), level);
    return this;
  }
  /** Sets how loud its loudest moment is, trims the silence off the end, and never lets the last sample click. */
  done(level: number): Stereo {
    eq2(this.x, this.rate, "high", 28);
    const q = loudness(this.x, this.rate, 0.05);
    const g = amp(level - q.top);
    const { l, r } = this.x;
    let end = l.length;
    while (end > 64 && Math.abs(l[end - 1] * g) < 0.0004 && Math.abs(r[end - 1] * g) < 0.0004) end--;
    const out = stereo(end);
    const f = Math.min(end, Math.round(0.006 * this.rate));
    for (let i = 0; i < end; i++) {
      const k = i > end - f ? (end - i) / f : 1;
      out.l[i] = soft(l[i] * g) * k;
      out.r[i] = soft(r[i] * g) * k;
    }
    return out;
  }
}
