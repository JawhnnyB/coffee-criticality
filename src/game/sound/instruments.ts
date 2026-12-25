/** The band. Each one adds a note to a stereo part. Electric piano, upright bass, vibraphone, nylon guitar, flute, strings, celesta, a chip, and a drum kit. */
import { clamp, hz, Moving, pulse, rng, saw, sin, type Stereo } from "./dsp";

export interface Hit {
  at: number;
  dur: number;
  midi: number;
  vel: number;
  pan: number;
  seed: number;
}
export type Instrument = (o: Stereo, rate: number, h: Hit) => void;

const sides = (pan: number): [number, number] => {
  const a = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(a) * 1.414, Math.sin(a) * 1.414];
};
/** What one step multiplies by to fall 60 dB in `t` seconds. */
const fall = (t: number, rate: number) => Math.exp(-6.908 / (Math.max(0.002, t) * rate));

/** Runs a mono voice into the part: a short rise, then `v`, then a release once the key is up. */
function sound(o: Stereo, rate: number, h: Hit, rise: number, release: number, len: number, v: (i: number, t: number) => number): void {
  const n0 = Math.round(h.at * rate);
  const up = Math.max(1, Math.round(rise * rate));
  const off = Math.round(h.dur * rate);
  const n = Math.min(Math.round(Math.min(len, h.dur + release * 1.6) * rate), o.l.length - n0);
  const rel = fall(release * 1.6, rate);
  const [gl, gr] = sides(h.pan);
  let e = 1;
  for (let i = 0; i < n; i++) {
    if (i > off) e *= rel;
    const a = i < up ? 0.5 - 0.5 * Math.cos((Math.PI * i) / up) : 1;
    const y = v(i, i / rate) * a * e * h.vel;
    if (n0 + i < 0) continue;
    o.l[n0 + i] += y * gl;
    o.r[n0 + i] += y * gr;
  }
}

/** Electric piano. A tine and a tone bar: one sine bends another, more when it is struck harder. */
export const keys: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const ring = clamp(6 - (h.midi - 36) * 0.06, 1.6, 6);
  const top = Math.max(2, Math.min(14, Math.floor(6200 / f)));
  const da = fall(ring, rate);
  const db = fall(ring * 0.32, rate);
  const dc = fall(0.22, rate);
  let ph = 0;
  let a = 0.3;
  let bend = (0.06 + 0.2 * h.vel) * clamp(1.35 - (h.midi - 48) / 60, 0.45, 1.35);
  let tine = 0.045 + 0.05 * h.vel;
  const st = f / rate;
  sound(o, rate, h, 0.003, 0.16, ring, () => {
    ph += st;
    a *= da;
    bend *= db;
    tine *= dc;
    const y = sin(ph + bend * sin(ph + 0.02)) * a;
    return y + y * y * 0.35 * h.vel + sin(ph * top) * tine * 0.5;
  });
};

/** Upright bass. Mostly the second and third harmonic, so a laptop can hear it too. */
export const bass: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const r = rng(h.seed);
  const H = [0.34, 0.24, 0.13, 0.07, 0.035];
  const D = H.map((_, k) => fall(2.4 / (1 + k * 0.75), rate));
  const A = H.map((v, k) => v * (k ? 0.75 + 0.5 * h.vel : 1));
  const pd = fall(0.05, rate);
  let ph = 0;
  let slide = 0.014;
  let fing = 0.5;
  let lp = 0;
  sound(o, rate, h, 0.007, 0.09, 3, () => {
    slide *= pd;
    ph += (f * (1 + slide)) / rate;
    let y = 0;
    for (let k = 0; k < 5; k++) {
      A[k] *= D[k];
      y += sin(ph * (k + 1)) * A[k];
    }
    fing *= pd;
    lp += ((r() * 2 - 1) * fing - lp) * 0.16;
    return y + lp * 0.35;
  });
};

/** Vibraphone, with its motor turning slowly. */
export const vibes: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const da = fall(clamp(5 - (h.midi - 60) * 0.06, 1.8, 5), rate);
  const db = fall(0.5, rate);
  const dc = fall(0.09, rate);
  let ph = 0;
  let a = 0.3;
  let b = 0.05 + 0.09 * h.vel;
  let c = 0.05 * h.vel;
  const m0 = h.at * 4.6;
  sound(o, rate, h, 0.002, 0.45, 5, (_, t) => {
    ph += f / rate;
    a *= da;
    b *= db;
    c *= dc;
    return (sin(ph) * a + sin(ph * 3.98) * b + (f * 9.9 < rate * 0.45 ? sin(ph * 9.9) * c : 0)) * (0.86 + 0.14 * sin(m0 + t * 4.6));
  });
};

/** Celesta: small steel bars and a felt hammer. */
export const celesta: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const da = fall(clamp(3.2 - (h.midi - 60) * 0.04, 1.2, 3.2), rate);
  const db = fall(0.8, rate);
  const dc = fall(0.12, rate);
  let ph = 0;
  let a = 0.26;
  let b = 0.085;
  let c = 0.05;
  sound(o, rate, h, 0.0015, 0.6, 3.4, () => {
    ph += f / rate;
    a *= da;
    b *= db;
    c *= dc;
    return sin(ph) * a + sin(ph * 2.002) * b * 0.5 + (f * 4 < rate * 0.45 ? sin(ph * 4.01) * b : 0) + (f * 6.7 < rate * 0.45 ? sin(ph * 6.7) * c : 0);
  });
};

/** A plucked string: a burst of noise going round a loop exactly one note long. `felt` is a hand on the strings. */
const string =
  (ring: number, bright: number, felt: number): Instrument =>
  (o, rate, h) => {
    const f = hz(h.midi);
    const r = rng(h.seed);
    const per = rate / f;
    const damp = clamp(0.5 - bright * 0.32 + felt * 0.12, 0.08, 0.62);
    const whole = Math.max(2, Math.floor(per - damp - 0.3));
    const frac = per - damp - whole;
    const ap = (1 - frac) / (1 + frac);
    const g = 10 ** ((-3 * per) / rate / clamp(ring * (1 - (h.midi - 52) * 0.011), 0.12, 9));
    const line = new Float32Array(whole);
    const cut = clamp(0.18 + bright * 0.4 * (0.5 + h.vel), 0.1, 0.9);
    let z = 0;
    let z2 = 0;
    for (let i = 0; i < whole; i++) {
      z += (r() * 2 - 1 - z) * cut;
      z2 += (z - z2) * cut;
      line[i] = z2;
    }
    const pick = Math.max(1, Math.round(whole * 0.17));
    const was = line.slice();
    let mean = 0;
    let big = 0;
    for (let i = 0; i < whole; i++) {
      line[i] = was[i] - was[(i + whole - pick) % whole];
      mean += line[i] / whole;
    }
    for (let i = 0; i < whole; i++) big = Math.max(big, Math.abs((line[i] -= mean)));
    for (let i = 0; i < whole; i++) line[i] *= 0.42 / Math.max(1e-6, big);
    let at = 0;
    let last = 0;
    let ax = 0;
    let ay = 0;
    sound(o, rate, h, 0.0012, 0.12, ring * 1.1, () => {
      const y = line[at];
      const w = (y * (1 - damp) + last * damp) * g;
      last = y;
      ay = ap * (w - ay) + ax;
      ax = w;
      line[at] = ay;
      at = at + 1 === whole ? 0 : at + 1;
      return y;
    });
  };
export const guitar = string(3.4, 0.42, 0);
export const muted = string(0.42, 0.3, 1);

/** Flute: nearly a sine, breath around it, and a shake that arrives late. */
export const flute: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const r = rng(h.seed);
  let ph = 0;
  let b1 = 0;
  let b2 = 0;
  const g = 2 * Math.sin((Math.PI * Math.min(f * 2, rate * 0.2)) / rate);
  sound(o, rate, { ...h, dur: h.dur * 0.97 }, 0.055, 0.13, 30, (_, t) => {
    const shake = clamp((t - 0.22) * 2.2, 0, 1);
    ph += (f * (1 - 0.012 * Math.exp(-t * 26)) * (1 + 0.0052 * shake * sin(t * 5.1))) / rate;
    const n = r() * 2 - 1;
    b1 += g * (n - b1 * 0.35 - b2);
    b2 += g * b1;
    const push = 1 + 0.09 * shake * sin(t * 5.1 + 0.2) + 0.35 * Math.exp(-t * 14);
    return (sin(ph) * 0.27 + sin(ph * 2) * 0.05 * (0.5 + h.vel) + sin(ph * 3) * 0.022 + b1 * 0.012 * (1 + 3 * Math.exp(-t * 18))) * push;
  });
};

/** A melodica in the corner of the cafe: a reed, softened. */
export const reed: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  let ph = 0;
  let l1 = 0;
  let l2 = 0;
  const c = clamp((2 * Math.PI * (900 + f * 2.2)) / rate, 0.02, 0.8);
  sound(o, rate, { ...h, dur: h.dur * 0.95 }, 0.045, 0.1, 30, (_, t) => {
    const shake = clamp((t - 0.25) * 2, 0, 1);
    ph += (f * (1 + 0.003 * shake * sin(t * 5.4))) / rate;
    if (ph >= 1) ph -= 1;
    l1 += (pulse(ph, f / rate, 0.36) - l1) * c;
    l2 += (l1 - l2) * c;
    return l2 * 0.17 * (1 + 0.12 * shake * sin(t * 5.4));
  });
};

/** A string section: three slightly different players a side, behind a soft filter. */
export const strings: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const r = rng(h.seed);
  for (const side of [-0.7, 0.7]) {
    const P = [r(), r(), r()];
    const T = [-0.0042, 0.0006, 0.0047].map((d) => f * (1 + d * side + d * 0.35));
    let l1 = 0;
    let l2 = 0;
    const c = clamp((2 * Math.PI * (520 + f * 1.4 + 700 * h.vel)) / rate, 0.02, 0.7);
    const w0 = r();
    sound(o, rate, { ...h, pan: h.pan + side * 0.8 }, Math.min(0.55, h.dur * 0.35), 0.7, 40, (_, t) => {
      let y = 0;
      const bend = 1 + 0.0022 * sin(w0 + t * 4.7) * clamp(t - 0.4, 0, 1);
      for (let k = 0; k < 3; k++) {
        const d = (T[k] * bend) / rate;
        P[k] += d;
        if (P[k] >= 1) P[k] -= 1;
        y += saw(P[k], d);
      }
      l1 += (y - l1) * c;
      l2 += (l1 - l2) * c;
      return l2 * 0.062;
    });
  }
};

/** The cabinet's own chip. */
const chip =
  (width: number, ring: number, buzz = 0): Instrument =>
  (o, rate, h) => {
    const f = hz(h.midi);
    const d = f / rate;
    const da = fall(ring, rate);
    let ph = 0;
    let a = 0.16;
    let l = 0;
    sound(o, rate, h, 0.002, 0.05, ring, (_, t) => {
      ph += d * (1 + 0.004 * clamp((t - 0.18) * 4, 0, 1) * sin(t * 6));
      if (ph >= 1) ph -= 1;
      a *= da;
      l += (pulse(ph, d, width + buzz * sin(t * 1.7)) - l) * 0.55;
      return l * a;
    });
  };
export const lead = chip(0.25, 2.2, 0.06);
export const blip = chip(0.5, 0.35);
export const chipbass: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const d = f / rate;
  const da = fall(0.9, rate);
  let ph = 0;
  let a = 0.3;
  let l1 = 0;
  let l2 = 0;
  sound(o, rate, h, 0.003, 0.05, 1.2, (_, t) => {
    ph += d;
    if (ph >= 1) ph -= 1;
    a *= da;
    const c = clamp((2 * Math.PI * (260 + 1500 * h.vel * Math.exp(-t * 11))) / rate, 0.01, 0.8);
    l1 += (saw(ph, d) * 0.6 + pulse(ph, d, 0.5) * 0.5 - l1) * c;
    l2 += (l1 - l2) * c;
    return l2 * a + sin(ph) * a * 0.5;
  });
};
/** The bass with teeth, for the last hours of the night. */
export const growl: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  let p1 = 0;
  let p2 = 0.3;
  let l1 = 0;
  let l2 = 0;
  const d1 = (f * 0.997) / rate;
  const d2 = (f * 1.004) / rate;
  sound(o, rate, h, 0.004, 0.06, 6, (_, t) => {
    p1 = p1 + d1 >= 1 ? p1 + d1 - 1 : p1 + d1;
    p2 = p2 + d2 >= 1 ? p2 + d2 - 1 : p2 + d2;
    const c = clamp((2 * Math.PI * (190 + 900 * h.vel * Math.exp(-t * 7))) / rate, 0.01, 0.8);
    l1 += (Math.tanh((saw(p1, d1) + saw(p2, d2)) * 1.4) - l1) * c;
    l2 += (l1 - l2) * c;
    return l2 * 0.3 * Math.exp(-t * 1.6);
  });
};
/** Something struck in a stairwell: bars that do not agree with each other. */
export const iron: Instrument = (o, rate, h) => {
  const f = hz(h.midi);
  const R = [1, 2.03, 2.74, 3.76, 5.41, 6.8];
  const A = [0.16, 0.09, 0.1, 0.06, 0.05, 0.03].map((a) => a * (0.6 + 0.6 * h.vel));
  const D = [4.5, 3, 2.1, 1.4, 0.8, 0.4].map((t) => fall(t, rate));
  let ph = 0;
  sound(o, rate, h, 0.002, 2.2, 4.5, () => {
    ph += f / rate;
    let y = 0;
    for (let k = 0; k < 6; k++) {
      A[k] *= D[k];
      if (f * R[k] < rate * 0.45) y += sin(ph * R[k] + k * 0.13) * A[k];
    }
    return y;
  });
};

// ---------------------------------------------------------------------------------------------- the kit

/** Noise between two pitches, which is most of a drum kit. */
function hiss(o: Stereo, rate: number, h: Hit, lo: number, hi: number, len: number, level: number, rise = 0.001, bow = 0): void {
  const r = rng(h.seed);
  const up = new Moving(rate);
  const down = new Moving(rate);
  const d = fall(len, rate);
  let e = level;
  sound(o, rate, { ...h, dur: len * 1.2 }, rise, 0.02, len * 1.2, (_, t) => {
    const y = down.run(up.run(r() * 2 - 1, lo, 0.75).high, hi, 0.7).low;
    e *= d;
    return y * (bow ? level * Math.sin(Math.PI * clamp(t / (len * 1.15), 0, 1)) ** bow : e);
  });
}
function thump(o: Stereo, rate: number, h: Hit, from: number, to: number, drop: number, len: number, level: number): void {
  let ph = 0;
  const d = fall(len, rate);
  let e = level;
  sound(o, rate, { ...h, dur: len }, 0.0015, 0.03, len, (_, t) => {
    ph += (to + (from - to) * Math.exp(-t * drop)) / rate;
    e *= d;
    return sin(ph) * e;
  });
}
const metal = (o: Stereo, rate: number, h: Hit, R: number[], len: number, level: number) => {
  const d = fall(len, rate);
  let e = level / R.length;
  sound(o, rate, { ...h, dur: len }, 0.001, 0.05, len, (_, t) => {
    e *= d;
    let y = 0;
    for (const f of R) y += sin(f * t);
    return y * e;
  });
};

export const DRUMS: Record<string, Instrument> = {
  /** Kick. */
  k: (o, s, h) => {
    thump(o, s, h, 150, 52, 34, 0.42, 0.62);
    hiss(o, s, h, 900, 3200, 0.02, 0.22);
  },
  /** Snare. */
  s: (o, s, h) => {
    thump(o, s, h, 250, 182, 40, 0.16, 0.32);
    hiss(o, s, h, 1100, 9000, 0.24, 0.42);
  },
  /** Rim. */
  r: (o, s, h) => {
    metal(o, s, h, [1720, 1010, 2480], 0.07, 1.2);
    hiss(o, s, h, 1500, 6000, 0.02, 0.4);
  },
  /** A brush tapping, and a brush going round. */
  b: (o, s, h) => {
    hiss(o, s, h, 900, 6500, 0.17, 0.34, 0.004);
    thump(o, s, h, 215, 178, 40, 0.09, 0.08);
  },
  w: (o, s, h) => hiss(o, s, h, 1400, 6500, 0.55, 0.085, 0.05, 1.4),
  /** Hats, closed and open. */
  h: (o, s, h) => hiss(o, s, h, 6200, 13000, 0.055, 0.42),
  o: (o, s, h) => hiss(o, s, h, 5600, 13000, 0.36, 0.34),
  /** Ride. */
  y: (o, s, h) => {
    metal(o, s, h, [3127, 4210, 5388, 6421, 7893, 9127], 1.1, 0.2);
    hiss(o, s, h, 5200, 13000, 0.5, 0.09);
    metal(o, s, h, [2790], 0.09, 0.05);
  },
  /** Shaker. */
  j: (o, s, h) => hiss(o, s, h, 4800, 12000, 0.075, 0.42, 0.014, 1.2),
  /** Clap. */
  c: (o, s, h) => {
    for (const [d, g] of [[0, 0.3], [0.011, 0.26], [0.023, 0.4]]) hiss(o, s, { ...h, at: h.at + d, seed: h.seed + d * 1e4 }, 900, 5200, d < 0.02 ? 0.02 : 0.16, g);
  },
  /** Low drum in a big room. */
  t: (o, s, h) => {
    thump(o, s, h, 132, 62, 22, 0.9, 0.7);
    thump(o, s, h, 214, 98, 30, 0.4, 0.26);
    hiss(o, s, h, 300, 1900, 0.07, 0.4);
  },
  /** Higher drum. */
  u: (o, s, h) => {
    thump(o, s, h, 210, 118, 24, 0.5, 0.5);
    hiss(o, s, h, 500, 2600, 0.05, 0.3);
  },
  /** A clock, and a pipe. */
  q: (o, s, h) => metal(o, s, h, [2350, 3710], 0.03, 0.3),
  p: (o, s, h) => metal(o, s, h, [411, 1093, 1719, 2904], 0.9, 0.4),
};
