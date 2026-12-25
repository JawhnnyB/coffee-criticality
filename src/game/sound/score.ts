/** Reading and playing written music: chord names, tunes as text, walking bass, and the mix at the end. */
import { amp, clamp, eq2, loudness, mixInto, rng, room, soft, stereo, type Stereo } from "./dsp";
import { DRUMS, type Instrument } from "./instruments";

/** Beat, length in beats, pitch, how hard. */
export type Note = [number, number, number, number];
export interface Chord {
  at: number;
  len: number;
  root: number;
  tones: number[];
  name: string;
}
export interface Part {
  name: string;
  play: Instrument;
  notes: Note[];
  gain: number;
  pan?: number;
  /** How far the notes spread left to right, low to high. */
  wide?: number;
  /** How much goes to the room. */
  send?: number;
  /** Beats late, in seconds. A relaxed player sits behind the beat. */
  lay?: number;
  /** Tone control: [shape, hertz, dB]. */
  tone?: ["low" | "high" | "lowshelf" | "highshelf" | "peak", number, number?][];
}
export interface Song {
  title: string;
  bpm: number;
  beats: number;
  /** Where the off-beat falls: 0.5 is straight, 0.66 is a full swing. `per` is the length of the pair, in beats. */
  swing?: number;
  per?: number;
  room: { size: number; dark: number; scale: number; level: number };
  parts: Part[];
  /** Loudness target, LUFS. */
  level: number;
  /** Gentle master tone: bass and treble shelves, dB. */
  tilt?: [number, number];
}

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function pitch(s: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error(`not a note: ${s}`);
  return STEP[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
/** What a hand plays over each kind of chord. The bass has the root. */
const KIND: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  add9: [2, 4, 7, 12],
  6: [4, 7, 9, 14],
  m6: [3, 7, 9, 14],
  maj7: [4, 7, 11, 14],
  maj9: [4, 7, 11, 14],
  m7: [3, 7, 10, 12],
  m9: [3, 7, 10, 14],
  7: [4, 7, 10, 12],
  9: [4, 7, 10, 14],
  13: [4, 9, 10, 14],
  "7b9": [4, 7, 10, 13],
  "7sus": [5, 7, 10, 14],
  sus: [2, 5, 7],
  dim7: [0, 3, 6, 9],
  m7b5: [3, 6, 10, 12],
};
/** "Fmaj9 | Dm9 | Gm9 C13": bars, and chords that share a bar evenly. */
export function chords(text: string, perBar = 4): Chord[] {
  const out: Chord[] = [];
  text
    .split("|")
    .map((b) => b.trim())
    .filter(Boolean)
    .forEach((bar, i) => {
      const names = bar.split(/\s+/);
      names.forEach((name, k) => {
        const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name);
        const tones = m && KIND[m[2]];
        if (!m || !tones) throw new Error(`not a chord: ${name}`);
        const len = perBar / names.length;
        const r = pitch(`${m[1]}2`) % 12;
        out.push({ at: i * perBar + k * len, len, root: m[3] ? pitch(`${m[3]}2`) % 12 : r, tones: tones.map((t) => (r + t) % 12), name });
      });
    });
  return out;
}
export const total = (c: Chord[]) => (c.length ? c[c.length - 1].at + c[c.length - 1].len : 0);

/** Places each chord near the one before it, the way a hand would, between `lo` and `hi`. */
export function voicings(cs: Chord[], lo = 53, hi = 72): number[][] {
  let was: number[] | null = null;
  return cs.map((c) => {
    const want = [...new Set(c.tones)];
    let best: number[] = [];
    let score = Infinity;
    for (let start = 0; start < want.length * 2; start++) {
      const notes: number[] = [];
      let at = lo + Math.floor(start / want.length) * 6;
      for (let k = 0; k < want.length; k++) {
        const pc = want[(start + k) % want.length];
        while (at % 12 !== pc) at++;
        notes.push(at);
        at++;
      }
      notes.sort((a, b) => a - b);
      const mid = notes.reduce((a, b) => a + b, 0) / notes.length;
      let s = Math.abs(mid - (lo + hi) / 2) * 0.5 + Math.max(0, notes[notes.length - 1] - hi) * 4;
      // Two notes side by side at the bottom of the hand turn to mud.
      if (notes[1] - notes[0] < 2 && notes[0] < 60) s += 5;
      if (was) s += notes.reduce((a, n, i) => a + Math.abs(n - (was![i] ?? was![was!.length - 1])), 0);
      if (s < score) {
        score = s;
        best = notes;
      }
    }
    was = best;
    return best;
  });
}
/** Plays the chords in a rhythm: [beat in the pattern, length, how hard]. */
export function comp(cs: Chord[], beats: [number, number, number][], per: number, o: { lo?: number; hi?: number; from?: number; roll?: number; drop?: number } = {}): Note[] {
  const v = voicings(cs, o.lo, o.hi);
  const end = total(cs);
  const out: Note[] = [];
  for (let b = 0; b < end; b += per) {
    for (const [at, len, vel] of beats) {
      const t = b + at;
      if (t >= end) continue;
      // A chord struck just ahead of the bar belongs to the bar it is leaning into.
      const i = cs.findIndex((c) => t >= c.at && t < c.at + c.len);
      const lean = cs[i].at + cs[i].len - t <= 0.5 && len > 0.6 && i + 1 < cs.length ? i + 1 : i;
      v[lean].forEach((n, k) => {
        if (o.drop && k < o.drop) return;
        out.push([(o.from ?? 0) + t + k * (o.roll ?? 0.012), len, n, vel * (k === v[lean].length - 1 ? 1 : 0.82)]);
      });
    }
  }
  return out;
}
/** Breaks each chord into single notes, in a repeating order. 9 is the bass note. */
export function broken(cs: Chord[], order: number[], step: number, vel: number, o: { lo?: number; hi?: number; from?: number; hold?: number } = {}): Note[] {
  const v = voicings(cs, o.lo, o.hi);
  const out: Note[] = [];
  cs.forEach((c, i) => {
    for (let k = 0; k * step < c.len; k++) {
      const w = order[k % order.length];
      if (w < 0) continue;
      const n = w === 9 ? 36 + ((c.root + 12 - 4) % 12) + 4 : v[i][w % v[i].length] + (w >= v[i].length ? 12 : 0);
      out.push([(o.from ?? 0) + c.at + k * step, o.hold ?? step * 1.6, n, vel * (k % 4 === 0 ? 1.1 : 0.88)]);
    }
  });
  return out;
}
/** "C5:1.5 D5:.5 r:2 | …": a tune. Bars are only there to be counted. */
export function tune(text: string, perBar = 4, vel = 0.72, from = 0, up = 0): Note[] {
  const out: Note[] = [];
  text
    .split("|")
    .map((b) => b.trim())
    .filter(Boolean)
    .forEach((bar, i) => {
      let at = 0;
      for (const w of bar.split(/\s+/)) {
        const [n, l, hard] = w.split(":");
        const len = Number(l);
        if (n !== "r") out.push([from + i * perBar + at, len, pitch(n) + up, clamp(vel * (at % 2 === 0 ? 1.04 : 0.94) * (hard ? Number(hard) : 1), 0, 1)]);
        at += len;
      }
      if (Math.abs(at - perBar) > 1e-6) throw new Error(`bar ${i + 1} is ${at} beats, not ${perBar}: ${bar}`);
    });
  return out;
}
const low = (pc: number, near = 33) => near + ((((pc - near) % 12) + 12) % 12);
/** A bass line that walks: root, a chord note or two, then a step into the next root. */
export function walk(cs: Chord[], vel = 0.72, from = 0): Note[] {
  const out: Note[] = [];
  let was = 38;
  cs.forEach((c, i) => {
    const next = cs[(i + 1) % cs.length];
    let r = low(c.root, 28);
    if (Math.abs(r + 12 - was) < Math.abs(r - was) && r + 12 <= 47) r += 12;
    const goal = low(next.root, 28) + (Math.abs(low(next.root, 28) + 12 - r) < Math.abs(low(next.root, 28) - r) && low(next.root, 28) + 12 <= 47 ? 12 : 0);
    const n = Math.round(c.len);
    for (let k = 0; k < n; k++) {
      let p = r;
      if (k > 0 && k === n - 1) p = goal + (goal > r ? -1 : 1);
      else if (k > 0) {
        const pcs = [...c.tones, (c.root + 7) % 12];
        const want = r + ((goal - r) * k) / n + (k % 2 ? 5 : 2) * (goal >= r ? 1 : -1);
        let far = 99;
        for (let q = 28; q <= 50; q++) {
          if (!pcs.includes(q % 12) || q === was) continue;
          const d = Math.abs(q - want);
          if (d < far) {
            far = d;
            p = q;
          }
        }
      }
      out.push([from + c.at + k, 0.92, p, vel * (k % 2 ? 0.92 : 1)]);
      was = p;
    }
  });
  return out;
}
/** The root and the fifth, in a rhythm: [beat, length, which (0 root, 1 fifth, 2 octave), how hard]. */
export function roots(cs: Chord[], beats: [number, number, 0 | 1 | 2, number][], per: number, from = 0, near = 28): Note[] {
  const out: Note[] = [];
  const end = total(cs);
  for (let b = 0; b < end; b += per) {
    for (const [at, len, w, vel] of beats) {
      const t = b + at;
      const c = cs.find((x) => t >= x.at && t < x.at + x.len);
      if (!c) continue;
      const r = low(c.root, near);
      const fifth = c.tones.includes((c.root + 6) % 12) && !c.tones.includes((c.root + 7) % 12) ? 6 : 7;
      out.push([from + t, len, w === 2 ? r + 12 : w === 1 ? (r + fifth <= near + 15 ? r + fifth : r + fifth - 12) : r, vel]);
    }
  }
  return out;
}
/** Long chords for strings: each note held until it changes. */
export function held(cs: Chord[], lo: number, hi: number, vel: number, from = 0): Note[] {
  const v = voicings(cs, lo, hi);
  const out: Note[] = [];
  cs.forEach((c, i) => {
    for (const n of v[i]) {
      if (i && v[i - 1].includes(n)) {
        const old = out.filter((x) => x[2] === n).pop();
        if (old && Math.abs(old[0] + old[1] - (from + c.at)) < 0.01) {
          old[1] += c.len;
          continue;
        }
      }
      out.push([from + c.at, c.len, n, vel]);
    }
  });
  return out;
}
/** Drums as text, one letter per step. A capital is a hard hit, a comma a soft one after the letter: "k.h.S.h." */
export function beat(lines: string[], step: number, bars: number, perBar: number, from = 0): { part: string; notes: Note[] }[] {
  const by = new Map<string, Note[]>();
  for (let b = 0; b < bars; b++) {
    for (const line of lines) {
      const [which, ...rest] = line.split(" ");
      const patterns = rest;
      const p = patterns[b % patterns.length];
      if (p === "-") continue;
      [...p].forEach((c, i) => {
        if (c === ".") return;
        const vel = c === "X" ? 1 : c === "x" ? 0.72 : c === "o" ? 0.42 : Number(c) / 9;
        const list = by.get(which) ?? [];
        list.push([from + b * perBar + i * step, step, 60, vel]);
        by.set(which, list);
      });
    }
  }
  return [...by].map(([part, notes]) => ({ part, notes }));
}
/** Turns `beat` text into parts, one per drum. */
export function kit(lines: string[], step: number, bars: number, perBar: number, from: number, gain: number, send = 0.12, lay = 0): Part[] {
  const PAN: Record<string, number> = { h: 0.28, o: 0.3, y: -0.35, j: 0.4, r: -0.15, w: 0.1, b: 0.06, q: -0.5, p: 0.5, u: 0.3, c: 0.05 };
  return beat(lines, step, bars, perBar, from).map((d) => ({ name: `drum ${d.part}`, play: DRUMS[d.part], notes: d.notes, gain, pan: PAN[d.part] ?? 0, send, lay }));
}

/** Turns a song into sound. The tail of the last bar is folded back over the first, so it goes round without a seam. */
export function perform(song: Song, rate: number): Stereo {
  const spb = 60 / song.bpm;
  const len = Math.round(song.beats * spb * rate);
  const tail = Math.round(rate * Math.max(3, song.room.size + 1.5));
  const dry = stereo(len + tail);
  const wet = stereo(len + tail);
  const sw = song.swing ?? 0.5;
  const per = song.per ?? 1;
  const time = (b: number) => {
    const k = b / per;
    const i = Math.floor(k + 1e-9);
    const f = k - i;
    return (i + (f < 0.5 ? f * 2 * sw : sw + (f - 0.5) * 2 * (1 - sw))) * per * spb;
  };
  song.parts.forEach((p, pi) => {
    const bus = stereo(len + tail);
    const r = rng(pi * 97 + song.title.length * 13 + 5);
    const mid = p.notes.reduce((a, n) => a + n[2], 0) / Math.max(1, p.notes.length);
    for (const [b, d, midi, vel] of p.notes) {
      // Nobody lands exactly on the beat, or twice at the same strength.
      const at = Math.max(0, time(b) + (p.lay ?? 0) + (r() - 0.5) * 0.009);
      p.play(bus, rate, { at, dur: Math.max(0.03, time(b + d) - time(b)), midi, vel: clamp(vel * (0.93 + r() * 0.14), 0.05, 1.1), pan: clamp((p.pan ?? 0) + ((midi - mid) / 24) * (p.wide ?? 0), -1, 1), seed: 1 + Math.floor(r() * 1e6) });
    }
    for (const [shape, f, db] of p.tone ?? []) eq2(bus, rate, shape, f, 0.707, db ?? 0);
    mixInto(dry, bus, p.gain);
    if (p.send) mixInto(wet, bus, p.gain * p.send);
  });
  mixInto(dry, room(wet, rate, song.room.size, song.room.dark, song.room.scale), song.room.level);
  const out = stereo(len);
  for (let i = 0; i < len + tail; i++) {
    out.l[i % len] += dry.l[i];
    out.r[i % len] += dry.r[i];
  }
  return master(out, rate, song.level, song.tilt);
}

/** Takes out the rumble, sets the tone, then the loudness, then rounds off the peaks. Runs round the loop so the join stays clean. */
export function master(x: Stereo, rate: number, level: number, tilt: [number, number] = [0, 0]): Stereo {
  const n = x.l.length;
  const lead = Math.min(n, Math.round(rate * 0.5));
  const long = stereo(n + lead);
  for (const s of ["l", "r"] as const) {
    long[s].set(x[s].subarray(n - lead));
    long[s].set(x[s], lead);
  }
  eq2(long, rate, "high", 32);
  if (tilt[0]) eq2(long, rate, "lowshelf", 180, 0.707, tilt[0]);
  if (tilt[1]) eq2(long, rate, "highshelf", 3200, 0.707, tilt[1]);
  const out: Stereo = { l: long.l.slice(lead), r: long.r.slice(lead) };
  const g = amp(level - loudness(out, rate).mean);
  for (let i = 0; i < n; i++) {
    out.l[i] = soft(out.l[i] * g);
    out.r[i] = soft(out.r[i] * g);
  }
  return out;
}
