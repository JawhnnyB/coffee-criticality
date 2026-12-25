/**
 * What every cabinet in Mabel's parlor is built on: one clock, one set of controls, and the small moving things
 * (dust, sparks, words that float up). A game is a plain object that steps and draws, so a test can play it with no
 * screen at all (scripts/cabs.test.mjs).
 */
import type { PlantType } from "../plant";
import type { CabLevel } from "../cabLevels";
import type { PlayerLook } from "../artSpec";
import type { EffectName } from "../sound/names";

export type G = CanvasRenderingContext2D;
export type Rnd = () => number;

/** One way to play all of them: point, press, walk. A mouse, a finger or the keyboard can each do the lot. */
export interface In {
  /** Where you're pointing, in the cabinet's own pixels. */
  mx: number;
  my: number;
  /** The button: the mouse, a finger, Space, E or Enter. */
  held: boolean;
  hit: boolean;
  let: boolean;
  /** Walking, from the keys or the thumb pad. */
  ax: number;
  ay: number;
  /** The key that has just gone down. */
  key: string | null;
  /** E, or the Use button, being held. Only for a game that asks for it (Cab.use). */
  use: boolean;
  /** You last used a pointer. False once you touch the keyboard. */
  pointer: boolean;
  /** The pointer is on the picture. */
  on: boolean;
}
export const idle = (): In => ({ mx: 160, my: 90, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: true, on: false });

export interface Over {
  score: number;
  head: string;
  line: string;
  /** What your best is counted in, when it isn't the score: a name for it, how many, and what they are. */
  best?: { id: string; n: number; what: string };
}
/** What a game tells the cabinet as it goes: sounds to play, things for the host to say something about. */
export interface Base {
  t: number;
  cues: string[];
  says: string[];
  over: Over | null;
  shake: number;
}
/** A cue with a place: how far across the picture it is from you, and how far off. sounds.ts reads it back. */
export const there = (name: EffectName, dx: number, dy: number, reach = 260): string =>
  `${name}@${clamp(dx / 170, -0.85, 0.85).toFixed(2)},${Math.max(0.14, 1 - Math.hypot(dx, dy) / reach).toFixed(2)}`;
export const base = (): Base => ({ t: 0, cues: [], says: [], over: null, shake: 0 });

export interface Fresh {
  level: CabLevel;
  rnd: Rnd;
  day: number;
  /** The reactor this plant is, for the one that asks. */
  plant?: PlantType;
  /** Which part of it to start at, if you've come for that part. */
  from?: string;
}
/** One thing to learn. It waits until you've done it. */
export interface Lesson<S> {
  say: string;
  /** The same thing for a thumb, when the words are different. */
  touch?: string;
  /** What to look at, in the picture's own pixels. */
  at?: (s: S, t: number) => [number, number, number, number] | null;
  /** Set the scene for it, once. */
  set?: (s: S) => void;
  /** Keep it set, every step. */
  keep?: (s: S, dt: number) => void;
  /** Just something to read. The picture stops until you press. */
  read?: boolean;
  done?: (s: S, i: In) => boolean;
}
export interface Extra {
  id: string;
  label: string;
  /** The key that does the same. */
  key: string;
  /** It's held, not pressed: this is the Use button. */
  use?: boolean;
}
export interface Cab<S extends Base = Base> {
  id: string;
  title: string;
  /** What the marquee says on the right. */
  tag?: string;
  /** The score that pays the second token, for a cabinet that hasn't got levels (cabLevels.ts has the rest). */
  clear?: number;
  w: number;
  h: number;
  /** How to play, in three lines or fewer. The bold word first. */
  how: [string, string][];
  /** The same for a phone, when it's not the same. */
  thumbs?: [string, string][];
  fresh(o: Fresh): S;
  step(s: S, i: In, dt: number): void;
  draw(g: G, s: S, o: { now: number; calm: boolean; look?: PlayerLook; touch?: boolean }): void;
  /** The line of figures over the picture. Short: it has to fit a phone. */
  hud(s: S): string[];
  /** The thumb pad, on a phone. */
  pad?: boolean;
  /** E is for using things here, and doesn't fire. */
  use?: boolean;
  /** The mouse is a red cross hair. */
  sight?: boolean;
  /** More than one way to play it. The first is the one that has levels. */
  modes?: { id: string; label: string; line: string; clear?: number }[];
  /** How bad it's getting, 0 to 1. The music leans on it. */
  heat?(s: S): number;
  /** Buttons under the picture, for things a finger can't reach any other way. */
  extra?(s: S): Extra[];
  /** Being shown how. Every step's something you do, in the game itself, with nothing at stake. */
  lesson?: { fresh?(o: Fresh): S; steps: Lesson<S>[] };
  /** Pictures to have ready before the first frame. */
  art: string[];
}

export function rnd(seed: number): Rnd {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Out fast, in soft. */
export const ease = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;
/** Past the mark and back, for things that pop up. */
export const spring = (k: number) => {
  const q = clamp(k, 0, 1);
  return 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2;
};

// ---------------------------------------------------------------------------------------------------------------------
// Pictures

const shelf = new Map<string, HTMLImageElement>();
export function pic(src: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let im = shelf.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    shelf.set(src, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
export type Frames = Record<string, readonly [number, number, number, number]>;
/** One picture off a sheet, by name. x and y are its top left corner. */
export function put(g: G, im: CanvasImageSource | null, f: readonly [number, number, number, number] | undefined, x: number, y: number, o: { flip?: boolean; k?: number; a?: number; turn?: number } = {}): void {
  if (!im || !f) return;
  const [sx, sy, w, h] = f, k = o.k ?? 1;
  if (!o.flip && !o.a && !o.turn) {
    g.drawImage(im, sx, sy, w, h, x, y, w * k, h * k);
    return;
  }
  g.save();
  if (o.a !== undefined) g.globalAlpha *= o.a;
  g.translate(x + (w * k) / 2, y + (h * k) / 2);
  if (o.turn) g.rotate(o.turn);
  if (o.flip) g.scale(-1, 1);
  g.drawImage(im, sx, sy, w, h, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
  g.restore();
}
const washed = new Map<string, HTMLCanvasElement>();
/** The same sheet in one flat colour: white for the moment something is hit. */
export function wash(im: HTMLImageElement | null, colour: string): CanvasImageSource | null {
  if (!im || typeof document === "undefined") return null;
  const key = `${im.src}|${colour}`;
  const had = washed.get(key);
  if (had) return had;
  const c = document.createElement("canvas");
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const g = c.getContext("2d");
  if (!g) return im;
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = colour;
  g.fillRect(0, 0, c.width, c.height);
  washed.set(key, c);
  return c;
}
export const box = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
export const disc = (g: G, x: number, y: number, rx: number, ry: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
  g.fill();
};

// ---------------------------------------------------------------------------------------------------------------------
// Dust, sparks, splashes, and words that float up

export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  c: string;
  s: number;
}
export function puff(to: Bit[], r: Rnd, n: number, x: number, y: number, c: readonly string[], o: { v?: number; g?: number; life?: number; s?: number; up?: number } = {}): void {
  for (let i = 0; i < n && to.length < 260; i++) {
    const a = r() * Math.PI * 2, v = (o.v ?? 40) * (0.35 + r() * 0.8), life = (o.life ?? 0.6) * (0.6 + r() * 0.7);
    to.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 0), g: o.g ?? 0, life, max: life, c: c[Math.floor(r() * c.length)], s: o.s ?? 2 });
  }
}
export function stepBits(bits: Bit[], dt: number): void {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.life -= dt;
    b.vy += b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life <= 0) bits.splice(i, 1);
  }
}
export function drawBits(g: G, bits: readonly Bit[]): void {
  for (const b of bits) {
    const k = b.life / b.max;
    g.globalAlpha = Math.min(1, k * 2);
    const s = Math.max(1, Math.round(b.s * (0.5 + k * 0.6)));
    box(g, Math.round(b.x - s / 2), Math.round(b.y - s / 2), s, s, b.c);
  }
  g.globalAlpha = 1;
}
export interface Pop {
  x: number;
  y: number;
  t: number;
  text: string;
  c: string;
  k: number;
}
export function stepPops(pops: Pop[], dt: number): void {
  for (let i = pops.length - 1; i >= 0; i--) {
    pops[i].t += dt;
    if (pops[i].t > 1.1) pops.splice(i, 1);
  }
}

/** 3 by 5 capitals, the same ones on the signs in the rooms. Drawn, so they're sharp at any size. */
const GLYPH: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101110100110101",
  L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100", Q: "010101101110011", R: "110101110110101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010",
  W: "101101111111101", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", "0": "010101101101010", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110", "4": "101101111001001", "5": "111100110001110",
  "6": "011100110101010", "7": "111001010010010", "8": "010101010101010", "9": "010101011001110", "+": "000010111010000", "-": "000000111000000", ".": "000000000000010", "/": "001001010100100", "?": "110001010000010", ":": "000010000010000", "'": "010010000000000", " ": "000000000000000", "%": "101001010100101", "=": "000111000111000", ",": "000000000010100",
};
/** The letters three pixels can't tell apart, and the thin ones. Each is a list of rows. */
const FIT: Record<string, string[]> = {
  "8": ["111", "101", "111", "101", "111"], M: ["10001", "11011", "10101", "10001", "10001"], W: ["10001", "10001", "10101", "11011", "10001"], N: ["1001", "1101", "1011", "1001", "1001"], "!": ["1", "1", "1", "0", "1"], ".": ["0", "0", "0", "0", "1"], ":": ["0", "1", "0", "1", "0"], "'": ["1", "1", "0", "0", "0"],
};
const rowsOf = (ch: string): string[] => FIT[ch] ?? [0, 3, 6, 9, 12].map((i) => (GLYPH[ch] ?? GLYPH[" "]).slice(i, i + 3));
export const wide = (text: string, k = 1) => [...text.toUpperCase()].reduce((n, ch) => n + (rowsOf(ch)[0].length + 1) * k, -k);
/** Words on the picture, with an ink edge so they can sit on anything. */
export function words(g: G, text: string, x: number, y: number, c: string, o: { k?: number; mid?: boolean; edge?: string | null } = {}): void {
  const k = o.k ?? 2, left = Math.round(o.mid === false ? x : x - wide(text, k) / 2), top = Math.round(y), edge = o.edge === undefined ? "#2a1610" : o.edge;
  const run = (dx: number, dy: number, col: string) => {
    g.fillStyle = col;
    let at = left + dx;
    for (const ch of text.toUpperCase()) {
      const rows = rowsOf(ch);
      rows.forEach((row, y0) => { for (let i = 0; i < row.length; i++) if (row[i] === "1") g.fillRect(at + i * k, top + dy + y0 * k, k, k); });
      at += (rows[0].length + 1) * k;
    }
  };
  if (edge) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2]]) run(dx, dy, edge);
  run(0, 0, c);
}
export function drawPops(g: G, pops: readonly Pop[]): void {
  for (const p of pops) {
    g.globalAlpha = clamp((1.1 - p.t) * 3, 0, 1);
    words(g, p.text, p.x, p.y - ease(p.t / 0.8) * 16, p.c, { k: p.t < 0.08 ? p.k + 1 : p.k });
  }
  g.globalAlpha = 1;
}
/** A meter: how far along, and the part you want to be in. */
export function meter(g: G, x: number, y: number, w: number, h: number, v: number, c: string, good?: [number, number]): void {
  box(g, x - 1, y - 1, w + 2, h + 2, "#2a1610");
  box(g, x, y, w, h, "#5a4030");
  if (good) box(g, x + Math.round(w * good[0]), y, Math.max(2, Math.round(w * (good[1] - good[0]))), h, "#7fae5a");
  box(g, x, y + (good ? Math.floor(h / 2) - 1 : 0), Math.round(w * clamp(v, 0, 1)), good ? 3 : h, c);
  box(g, x, y, w, 1, "rgba(255,240,210,0.28)");
}

/** Brackets round the thing you're being shown, and an arrow at it. */
export function point(g: G, at: [number, number, number, number], t: number, w: number, h: number): void {
  const k = Math.sin(t * 5) * 1.5, x = clamp(at[0] - 3 - k, 2, w - 8), y = clamp(at[1] - 3 - k, 2, h - 8), x1 = clamp(at[0] + at[2] + 3 + k, 8, w - 2), y1 = clamp(at[1] + at[3] + 3 + k, 8, h - 2), q = Math.min(9, (x1 - x) / 3, (y1 - y) / 3);
  const run = (c: string, lw: number) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (const [px, py, sx, sy] of [[x, y, 1, 1], [x1, y, -1, 1], [x, y1, 1, -1], [x1, y1, -1, -1]]) { g.moveTo(px + sx * q, py); g.lineTo(px, py); g.lineTo(px, py + sy * q); } g.stroke(); };
  g.lineCap = "square"; run("#2a1610", 4.5); run("#ffe080", 2.2);
  // Something big enough doesn't need an arrow as well, and the arrow would only cover what's next to it.
  if (x1 - x > 96 && y1 - y > 56) return;
  const mx = (x + x1) / 2, up = y > 26, ty = up ? y - 5 - Math.abs(k) * 2 : y1 + 5 + Math.abs(k) * 2, d = up ? 1 : -1;
  for (const [c, r] of [["#2a1610", 9], ["#ffe080", 6.5]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(mx, ty + (r === 9 ? 2 : 0) * d); g.lineTo(mx - r, ty - r * 1.25 * d); g.lineTo(mx + r, ty - r * 1.25 * d); g.closePath(); g.fill(); }
}

let sight = "";
/** A red cross hair for the mouse, drawn once. It's the mouse's own picture, so it's never a frame behind your hand. */
export function redSight(): string {
  if (sight || typeof document === "undefined") return sight || "crosshair";
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = c.height = 32;
  if (!g) return "crosshair";
  for (const [e, col] of [[1, "#1a0606"], [0, "#ff1f1f"]] as const) { g.fillStyle = col; for (const [x, y, w, h] of [[14, 1, 4, 9], [14, 22, 4, 9], [1, 14, 9, 4], [22, 14, 9, 4], [15, 15, 2, 2]]) g.fillRect(x - e, y - e, w + e * 2, h + e * 2); }
  return (sight = `url(${c.toDataURL("image/png")}) 16 16, crosshair`);
}
