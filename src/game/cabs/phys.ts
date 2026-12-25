/**
 * PHYS.CAB. One neutron at a time, three ways: hold a pin critical with the rod, keep a whole core's flux level, then
 * find where the rod makes it critical by counting histories.
 *
 * The first board couldn't be won. Its k was fissions over captures, so it left out both ν and the neutrons that
 * fission itself uses up, and the rod was so far out in the water that moving it changed nothing. k is now what it is,
 * ν × fissions / everything absorbed, and there's a rod either side with real worth. A classroom version, not a license
 * calculation.
 */
import { ARC, arcFade } from "../arcadePalette";
import type { PlantType } from "../plant";
import { type Base, type Bit, type Cab, type G, type Rnd, base, box, clamp, disc, drawBits, puff, stepBits, words } from "./kit";

export const NU = 2.43;
export type Mat = "fuel" | "clad" | "slow" | "rod" | "gap" | "out";
const CX = 84, CY = 92, R = 74;
/** For each reactor: how likely a thermal neutron that hits something in the fuel is to split it. Set so that k is 1 with the rod about half in. */
export const FIS: Record<PlantType, number> = { pwr: 0.7, bwr: 0.76, pebble: 0.34, msr: 0.335 };
const PEBBLES: [number, number][] = [[0, 0], [30, 0], [-30, 0], [15, 26], [-15, 26], [15, -26], [-15, -26]];
export interface Neutron { x: number; y: number; vx: number; vy: number; hot: boolean }
export interface Cell { type: PlantType; insert: number; xe: number; heat: number; steam: number }
export function matAt(c: Cell, x: number, y: number): Mat {
  const dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy);
  if (r > R) return "out";
  // A rod either side, in the water. From below in a BWR.
  if (Math.abs(Math.abs(dx) - 50) < 8) { const deep = c.insert * 2 * R; if (c.type === "bwr" ? dy > R - deep : dy < -R + deep) return "rod"; }
  if (c.type === "msr") return r < 40 ? "fuel" : "slow";
  if (c.type === "pebble") { for (const [px, py] of PEBBLES) { const d = Math.hypot(dx - px, dy - py); if (d < 9) return "fuel"; if (d < 13) return "slow"; } return "gap"; }
  return r < 26 ? "fuel" : r < 29 ? "gap" : r < 34 ? "clad" : "slow";
}
/** Chance per pixel of hitting something. */
const sig = (c: Cell, m: Mat): number => (m === "fuel" ? 0.12 : m === "rod" ? 0.4 : m === "slow" ? 0.09 * (1 - c.steam * 0.6) : m === "clad" ? 0.05 : 0.002);
export interface Tally { fis: number; cap: number }
/** Move one neutron. Returns false once it's gone, and puts the new ones in `born`. */
export function fly(c: Cell, p: Neutron, dt: number, r: Rnd, t: Tally, born: { x: number; y: number }[]): boolean {
  p.x += p.vx * dt; p.y += p.vy * dt;
  let m = matAt(c, p.x, p.y);
  if (m === "out") {
    // The next cell along is the same as this one, so what leaves comes back. In a pebble bed it comes back off graphite.
    const dx = p.x - CX, dy = p.y - CY, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, v = p.vx * nx + p.vy * ny;
    if (v > 0) { p.vx -= 2 * v * nx; p.vy -= 2 * v * ny; }
    p.x = CX + nx * (R - 1); p.y = CY + ny * (R - 1);
    if (c.type === "pebble" && p.hot && r() < 0.6) { p.hot = false; const k = 0.5; p.vx *= k; p.vy *= k; }
    m = "gap";
  }
  const v = Math.hypot(p.vx, p.vy);
  if (r() >= 1 - Math.exp(-sig(c, m) * v * dt)) return true;
  const u = r(), go = (s: number) => { const a = r() * Math.PI * 2; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; };
  if (m === "fuel") {
    // Xenon eats thermal ones. Hot fuel's resonances are wider, so more of the fast ones never slow down.
    const f = p.hot ? 0.05 : FIS[c.type] * (1 - c.xe * 0.2), k = p.hot ? 0.06 + c.heat * (c.type === "msr" ? 0.04 : 0.08) : 0.2 + c.xe * 0.12;
    if (u < f) { t.fis += 1; born.push({ x: p.x, y: p.y }); return false; }
    if (u < f + k) { t.cap += 1; return false; }
  } else if (m === "rod" && !p.hot && u < 0.9) { t.cap += 1; return false; }
  else if (m === "clad" && u < 0.01) { t.cap += 1; return false; }
  else if (m === "slow") { if (p.hot && u < 0.5) p.hot = false; else if (u > 0.988) { t.cap += 1; return false; } }
  go(p.hot ? 150 : 74);
  return true;
}
export const kOf = (t: Tally) => (NU * t.fis) / Math.max(1, t.fis + t.cap);
/** Watch it for a while with nobody touching anything, and say what k is. */
export function measure(c: Cell, r: Rnd, histories = 6000): number {
  const t: Tally = { fis: 0, cap: 0 }, born: { x: number; y: number }[] = [];
  let list: Neutron[] = [], sites: { x: number; y: number }[] = [{ x: CX, y: CY }], n = 0;
  for (let g = 0; n < histories; g++) {
    const N = 300; list = Array.from({ length: N }, () => start(sites[Math.floor(r() * sites.length)], r)); born.length = 0;
    const now: Tally = { fis: 0, cap: 0 };
    while (list.length) list = list.filter((p) => fly(c, p, 1 / 60, r, now, born));
    if (g >= 3) { t.fis += now.fis; t.cap += now.cap; n += N; }
    sites = born.length ? [...born] : sites;
  }
  return kOf(t);
}
export const start = (at: { x: number; y: number }, r: Rnd): Neutron => { const a = r() * Math.PI * 2; return { x: at.x, y: at.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, hot: true }; };

// The core board: one line across it, by diffusion. dφ/dt = D φ'' + (what it makes − what it eats) φ, kept at the same total.
const NX = 56, X0 = 16, WX = 288;
export interface Slab { phi: number[]; absorber: number; xeL: number; left: number; right: number; bare: boolean }
export const slab = (): Slab => ({ phi: Array.from({ length: NX }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / NX) + 0.2), absorber: 0.5, xeL: 0, left: 0.1, right: 0.9, bare: false });
export function diffuse(s: Slab, dt: number): void {
  const n = 12, q = dt / n, D = 260, rate = 9;
  for (let k = 0; k < n; k++) {
    const f = s.phi, next = f.map((v, i) => {
      // What's beyond an edge: a reflector gives most of it back, and nothing gives back nothing.
      const x = (i + 0.5) / NX, core = x > s.left && x < s.right, a = f[i - 1] ?? v * 0.82, b = f[i + 1] ?? v * (s.bare ? 0.1 : 0.82);
      const eat = 0.42 * Math.exp(-(((x - s.absorber) / 0.2) ** 2)) + (core ? s.xeL * 0.5 * Math.max(0, 1 - x / 0.55) : 0) + (core ? 0 : 0.6);
      return Math.max(0, v + q * (D * (a - 2 * v + b) + ((core ? 1 : 0) - eat) * v * rate));
    }), sum = next.reduce((p, v) => p + v, 0) || 1;
    s.phi = next.map((v) => (v / sum) * NX);
  }
}
/** How far it's leaning: right half less left half, over all of it. */
export const tilt = (s: Slab) => { let l = 0, r = 0; s.phi.forEach((v, i) => { if (i < NX / 2) l += v; else r += v; }); return (r - l) / (l + r); };
export const leakOf = (s: Slab) => (s.phi[0] * 0.18 + s.phi[NX - 1] * (s.bare ? 0.9 : 0.18)) / 3;

export interface Phys extends Base {
  rnd: Rnd; board: "pin" | "core" | "mc" | "done"; cell: Cell; list: Neutron[]; tally: Tally; k: number; acc: number; hold: number; bad: number; bt: number; ev: number; note: string; noteT: number;
  trace: number[]; bits: Bit[]; slab: Slab; lean: number; gens: number[]; gen: Tally; sites: { x: number; y: number }[]; flying: boolean; fired: number; at: number; score: number; flash: { x: number; y: number; t: number; fis: boolean }[]; fire: boolean; ended: number; line: string; head: string; geiger: number; dots: number[];
}
export const HOLD = { pin: 10, core: 9 }, BAND = { pin: 0.06, core: 0.09 }, HIST = 240, BUDGET = 18;
export const GOAL = { k: 0.045, sd: 0.045 };
export function stats(s: Phys): { k: number; sd: number } { const g = s.gens, n = g.length; if (!n) return { k: 1, sd: 1 }; const m = g.reduce((a, b) => a + b, 0) / n; if (n < 2) return { k: m, sd: 0.2 }; return { k: m, sd: Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1) / n) }; }
export function board(s: Phys, to: Phys["board"]): void {
  s.board = to; s.hold = 0; s.bad = 0; s.bt = 0; s.ev = 0; s.note = ""; s.noteT = 0; s.flash = [];
  if (to === "mc") { s.cell = { ...s.cell, xe: 0, heat: 0, steam: 0, insert: s.rnd() < 0.5 ? 0.12 : 0.9 }; s.list = []; s.gens = []; s.gen = { fis: 0, cap: 0 }; s.sites = [{ x: CX, y: CY }]; s.flying = false; s.fired = 0; s.at = s.cell.insert; }
  s.says.push(to);
}
function stop(s: Phys, score: number, head: string, line: string, cue: string): void { s.board = "done"; s.ended = 0; s.score = score; s.head = head; s.line = line; s.cues.push(cue); if (cue === "great") puff(s.bits, s.rnd, 34, 160, 90, [ARC.green, ARC.blue, ARC.purple, "#ffffff"], { v: 100, life: 1 }); }
const say = (s: Phys, note: string, cue: string) => { s.note = note; s.noteT = 2.4; s.says.push(cue); s.cues.push("tock"); };

export const phys: Cab<Phys> = {
  id: "phys", title: "Phys", tag: "Teaching only", clear: 8, w: 320, h: 180,
  how: [["The pin", "hold k in the green with the rods. Up pulls them out, or drag"], ["The core", "it leans when something changes. Move the absorber to level it"], ["The count", "find the rod that makes k 1. Fire histories until σ is small enough to be sure"]],
  art: [],
  fresh({ rnd, plant, from }) {
    const type = plant ?? "pwr", s: Phys = { ...base(), rnd, board: "pin", cell: { type, insert: 0.5, xe: 0, heat: 0, steam: 0 }, list: [], tally: { fis: 0, cap: 0 }, k: 1, acc: 0, hold: 0, bad: 0, bt: 0, ev: 0, note: "", noteT: 0, trace: [], bits: [], slab: slab(), lean: 0, gens: [], gen: { fis: 0, cap: 0 }, sites: [], flying: false, fired: 0, at: 0.5, score: 0, flash: [], fire: false, ended: 0, line: "", head: "", geiger: 0, dots: Array.from({ length: 60 }, () => rnd()) };
    s.list = Array.from({ length: 130 }, () => start({ x: CX + (rnd() - 0.5) * 40, y: CY + (rnd() - 0.5) * 40 }, rnd));
    if (from === "mc") { board(s, "mc"); s.says.length = 0; }
    return s;
  },
  extra: (s) => (s.board === "mc" ? [{ id: "fire", label: "Fire a generation", key: "Space" }] : []),
  step(s, i, dt) {
    const r = s.rnd, c = s.cell;
    s.t += dt; s.bt += dt; s.noteT = Math.max(0, s.noteT - dt); s.shake = Math.max(0, s.shake - dt * 9); stepBits(s.bits, dt);
    for (const f of s.flash) f.t += dt;
    s.flash = s.flash.filter((f) => f.t < 0.25);
    if (s.board === "done") { s.ended += dt; if (s.ended > 1.4 && !s.over) s.over = { score: s.score, head: s.head, line: s.line }; return; }
    if (s.board === "pin") {
      const EV = [[4, "xe"], [8.5, "heat"], [12.5, "steam"]] as const;
      while (s.ev < 3 && s.bt > EV[s.ev][0]) { const q = EV[s.ev++][1]; if (q === "xe") say(s, "Xenon", "xenon"); else if (q === "heat") say(s, "Fuel's hot", "doppler"); else say(s, "Steam", "steam"); c[q] = q === "steam" ? 0.55 : 0.8; }
      c.xe = Math.max(0, c.xe - dt * 0.05); c.heat = Math.max(0, c.heat - dt * 0.05); c.steam = Math.max(0, c.steam - dt * 0.05);
      if (i.ay) c.insert = clamp(c.insert + i.ay * dt * 0.5, 0, 1);
      if (i.held && i.pointer && i.on && i.mx < 172) { const to = clamp((i.my - (CY - R)) / (2 * R), 0, 1), want = c.type === "bwr" ? 1 - to : to; c.insert += clamp(want - c.insert, -0.9 * dt, 0.9 * dt); }
      const born: { x: number; y: number }[] = [], was = s.tally.fis + s.tally.cap;
      const keep: Neutron[] = [];
      for (const p of s.list) { const f0 = s.tally.fis; if (fly(c, p, dt, r, s.tally, born)) keep.push(p); else s.flash.push({ x: p.x, y: p.y, t: 0, fis: s.tally.fis > f0 }); }
      for (const b of born) { const n = r() < NU - 2 ? 3 : 2; for (let q = 0; q < n; q++) keep.push(start(b, r)); }
      // Kept at about the same number, the way a code does it, so there's always enough of them to count.
      while (keep.length > 150) keep.splice(Math.floor(r() * keep.length), 1);
      while (keep.length < 120) keep.push(start(keep.length ? keep[Math.floor(r() * keep.length)] : { x: CX, y: CY }, r));
      s.list = keep;
      s.geiger += (s.tally.fis + s.tally.cap - was) * 0.09; if (s.geiger > 1) { s.geiger = 0; s.cues.push("count"); }
      s.acc += dt;
      if (s.acc > 0.12) { const g = kOf(s.tally), w = clamp((s.tally.fis + s.tally.cap) / 190, 0, 0.5); s.k += (g - s.k) * w; s.tally = { fis: 0, cap: 0 }; s.acc = 0; s.trace.push(s.k); if (s.trace.length > 70) s.trace.shift(); }
      const good = Math.abs(s.k - 1) < BAND.pin;
      if (good) { s.hold += dt; if (Math.floor(s.hold) !== Math.floor(s.hold - dt)) s.cues.push("tick"); } else s.hold = Math.max(0, s.hold - dt * 0.15);
      s.bad = Math.abs(s.k - 1) > 0.13 ? s.bad + dt : Math.max(0, s.bad - dt * 2);
      if (s.bad > 1.4 && s.bad - dt <= 1.4) s.cues.push("tock");
      if (s.bad > 3.5) { s.shake = 4; if (s.k > 1) stop(s, 0, "It ran away", "k stayed well over 1 and every generation was bigger than the last. Rods in first, questions after.", "alarm"); else stop(s, 1, "The chain died", "k stayed well under 1, so every generation was smaller than the last. When something starts eating neutrons, give some back.", "no"); s.says.push(s.k > 1 ? "ran" : "died"); return; }
      if (s.hold >= HOLD.pin) { s.cues.push("great"); board(s, "core"); }
      return;
    }
    if (s.board === "core") {
      const EV = [[3, "xe"], [7.5, "small"], [11, "bare"]] as const, q = s.slab;
      while (s.ev < 3 && s.bt > EV[s.ev][0]) { const e = EV[s.ev++][1]; if (e === "xe") { say(s, "Xenon on the left", "tiltxe"); } else if (e === "small") { q.left = 0.2; q.right = 0.84; say(s, "The core's smaller", "smaller"); } else { q.bare = true; say(s, "No reflector on the right", "bare"); } }
      if (i.ax) q.absorber = clamp(q.absorber + i.ax * dt * 0.34, 0.08, 0.92);
      if (i.held && i.pointer && i.on) q.absorber += clamp(clamp((i.mx - X0) / WX, 0.08, 0.92) - q.absorber, -0.7 * dt, 0.7 * dt);
      // Xenon builds and burns off, so it doesn't stay put either.
      if (s.ev > 0) q.xeL += ((s.ev < 3 ? 0.75 : 0.4) + 0.25 * Math.sin(s.bt * 0.7) - q.xeL) * Math.min(1, dt * 1.6);
      diffuse(q, dt); s.lean = tilt(q);
      const good = Math.abs(s.lean) < BAND.core;
      if (good) { s.hold += dt; if (Math.floor(s.hold) !== Math.floor(s.hold - dt)) s.cues.push("tick"); } else s.hold = Math.max(0, s.hold - dt * 0.15);
      s.bad = Math.abs(s.lean) > 0.16 ? s.bad + dt : Math.max(0, s.bad - dt * 2);
      if (s.bad > 9 || s.bt > 70) { stop(s, 4, "It leaned over", "The pin held and the core didn't. One side made nearly all the power and leaked it out of the edge. That's why a pin is not a plant.", "no"); s.says.push("leaned"); return; }
      if (s.hold >= HOLD.core) { s.cues.push("great"); board(s, "mc"); }
      return;
    }
    // Counting histories. A generation starts where the last one's fissions were.
    if (!s.flying) {
      const was = c.insert;
      if (i.ay) c.insert = clamp(c.insert + i.ay * dt * 0.5, 0, 1);
      if (i.held && i.pointer && i.on && i.mx < 172) { const to = clamp((i.my - (CY - R)) / (2 * R), 0, 1), want = c.type === "bwr" ? 1 - to : to; c.insert += clamp(want - c.insert, -1.1 * dt, 1.1 * dt); }
      if (c.insert !== was && Math.abs(c.insert - s.at) > 0.015 && s.gens.length) { s.gens = []; s.cues.push("slide"); }
      if (i.key === "Space" || i.key === "Enter" || i.key === "KeyE" || (i.hit && i.pointer && i.on && i.mx >= 176)) {
        s.flying = true; s.fired += 1; s.at = c.insert; s.gen = { fis: 0, cap: 0 }; s.list = Array.from({ length: HIST }, () => start(s.sites[Math.floor(r() * s.sites.length)], r)); s.sites = []; s.cues.push("strike");
      }
      return;
    }
    for (let q = 0; q < 5 && s.list.length; q++) s.list = s.list.filter((p) => { const f0 = s.gen.fis, on = fly(c, p, dt, r, s.gen, s.sites); if (!on && r() < 0.3) s.flash.push({ x: p.x, y: p.y, t: 0, fis: s.gen.fis > f0 }); return on; });
    // The last few stragglers are counted where they are.
    if (s.list.length < 4) { s.gen.cap += s.list.length; s.list = []; }
    if (s.list.length) return;
    s.flying = false; if (!s.sites.length) s.sites = [{ x: CX, y: CY }];
    s.gens.push(kOf(s.gen)); s.cues.push("stamp");
    const q = stats(s);
    if (s.gens.length >= 3 && q.sd <= GOAL.sd && Math.abs(q.k - 1) <= GOAL.k) { stop(s, s.fired <= 10 ? 10 : 9, "You found it", `Critical with the rods ${Math.round(c.insert * 100)}% in: k ${q.k.toFixed(3)} ± ${q.sd.toFixed(3)} after ${s.fired} generations. σ falls as one over the square root of how many you count, so four times the wait for half the doubt.`, "great"); s.says.push("found"); return; }
    if (s.gens.length === 3 && Math.abs(q.k - 1) > GOAL.k + q.sd) s.says.push(q.k > 1 ? "toohigh" : "toolow");
    if (s.fired >= BUDGET) { stop(s, 8, "Out of computer time", `The pin held and the core held. The count got to k ${q.k.toFixed(2)} ± ${q.sd.toFixed(2)}. Move the rods first, then count. Every move starts the count again.`, "good"); s.says.push("late"); }
  },
  hud: (s) => (s.board === "pin" ? [`k ${s.k.toFixed(2)}`, `Rods ${Math.round(s.cell.insert * 100)}% in`, "Board 1 of 3"] : s.board === "core" ? [`Lean ${s.lean >= 0 ? "right" : "left"} ${Math.abs(Math.round(s.lean * 100))}%`, "Board 2 of 3"] : s.board === "mc" ? [`k ${s.gens.length ? stats(s).k.toFixed(3) : "?"} ± ${s.gens.length > 1 ? stats(s).sd.toFixed(3) : "?"}`, `Rods ${Math.round(s.cell.insert * 100)}% in`, `${BUDGET - s.fired} left`, "Board 3 of 3"] : [s.head]),
  draw,
};

function cellPicture(g: G, s: Phys, t: number): void {
  const c = s.cell;
  disc(g, CX, CY, R + 3, R + 3, ARC.outline); disc(g, CX, CY, R + 1, R + 1, c.type === "msr" ? ARC.graphite : c.type === "pebble" ? ARC.ground : "#16328a");
  g.save(); g.beginPath(); g.arc(CX, CY, R + 1, 0, Math.PI * 2); g.clip();
  if (c.type !== "pebble" && c.type !== "msr") { for (let k = 0; k < 26; k++) { const u = (t * 0.12 + k * 0.37) % 1; g.globalAlpha = 0.25; box(g, CX - R + ((k * 41) % 148), CY + R - u * 150, 1, 3, "#6a90ff"); } if (c.steam > 0.03) for (let k = 0; k < 40 * c.steam; k++) { const u = (t * 0.5 + k * 0.29) % 1, x = CX - 66 + ((k * 47) % 132); if (Math.abs(x - CX) < 36) continue; g.globalAlpha = 0.5; disc(g, x, CY + R - u * 150, 2 + (k % 3), 2 + (k % 3), "#c8d8ff"); } g.globalAlpha = 1; }
  const heat = c.heat > 0.05 ? arcFade(ARC.red, c.heat * 0.7) : null;
  if (c.type === "msr") { disc(g, CX, CY, 41, 41, ARC.outline); disc(g, CX, CY, 40, 40, "#1a7a3a"); for (let k = 0; k < 14; k++) { const u = (t * 0.25 + k * 0.13) % 1; g.globalAlpha = 0.4; box(g, CX - 28 + ((k * 23) % 56), CY + 36 - u * 72, 2, 5, ARC.green); } g.globalAlpha = 1; if (heat) disc(g, CX, CY, 40, 40, heat); }
  else if (c.type === "pebble") for (const [x, y] of PEBBLES) { disc(g, CX + x, CY + y, 14, 14, ARC.outline); disc(g, CX + x, CY + y, 13, 13, ARC.graphite); disc(g, CX + x, CY + y, 9, 9, "#5a2a8a"); if (heat) disc(g, CX + x, CY + y, 9, 9, heat); }
  else { disc(g, CX, CY, 34, 34, ARC.steelDim); disc(g, CX, CY, 29, 29, ARC.ground); disc(g, CX, CY, 26, 26, "#5a2a8a"); disc(g, CX - 5, CY - 5, 14, 14, "#7038b0"); if (heat) disc(g, CX, CY, 26, 26, heat); }
  if (c.xe > 0.05) { const spots = c.type === "pebble" ? PEBBLES : [[0, 0], [-14, 6], [12, -9], [4, 14], [-8, -13]]; spots.forEach(([x, y], k) => { g.globalAlpha = c.xe * (0.4 + 0.2 * Math.sin(t * 2 + k)); disc(g, CX + x, CY + y, 8, 8, "#e8e4d4"); }); g.globalAlpha = 1; }
  // The rods, either side.
  for (const q of [-1, 1]) { const x = CX + q * 50 - 8, deep = c.insert * 2 * R; box(g, x - 1, CY - R - 2, 18, 2 * R + 6, arcFade(ARC.ground, 0.4)); const y = c.type === "bwr" ? CY + R - deep : CY - R - 2; box(g, x, y, 16, deep + 2, ARC.outline); box(g, x + 1, y + 1, 14, deep, ARC.graphite); box(g, x + 3, y + 1, 3, deep, ARC.graphiteMid); box(g, x + 1, c.type === "bwr" ? y : y + deep - 2, 14, 3, ARC.steel); }
  for (const f of s.flash) { const k = f.t / 0.25; g.globalAlpha = 1 - k; disc(g, f.x, f.y, (f.fis ? 3 : 1.5) + k * (f.fis ? 6 : 3), (f.fis ? 3 : 1.5) + k * (f.fis ? 6 : 3), f.fis ? "#ffe080" : ARC.red); }
  g.globalAlpha = 1;
  for (const p of s.list) { if (p.hot) { g.globalAlpha = 0.5; box(g, p.x - p.vx * 0.02, p.y - p.vy * 0.02, 1, 1, "#ffffff"); g.globalAlpha = 1; box(g, p.x - 0.5, p.y - 0.5, 1.4, 1.4, "#ffffff"); } else box(g, p.x - 1, p.y - 1, 2.2, 2.2, ARC.green); }
  g.restore();
}
/** A dial with the part you want in green. v, and the edges of the green, are all 0 to 1. */
function dial(g: G, cx: number, cy: number, R0: number, v: number, lo: number, hi: number, shake: number): void {
  const ang = (q: number) => Math.PI * (1.08 + 0.84 * clamp(q, 0, 1)), arc = (a: number, b: number, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, R0, ang(a), ang(b)); g.stroke(); };
  arc(0, 1, ARC.outline, 11); arc(0, 1, ARC.graphiteDeep, 9); arc(0, 0.14, ARC.blue, 9); arc(0.86, 1, ARC.red, 9); arc(lo, hi, ARC.green, 9);
  const a = ang(v) + shake; g.strokeStyle = "#ffffff"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R0 + 2), cy + Math.sin(a) * (R0 + 2)); g.stroke(); disc(g, cx, cy, 5, 5, ARC.outline); disc(g, cx, cy, 3, 3, ARC.light);
}
function draw(g: G, s: Phys, o: { calm: boolean }): void {
  const t = o.calm ? 0 : s.t, was = s.board === "done" ? (s.score === 4 ? "core" : s.score >= 8 ? "mc" : "pin") : s.board;
  g.save(); if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 95) * s.shake * 0.5, 0);
  box(g, -6, 0, 332, 180, ARC.ground); for (let x = 0; x < 320; x += 20) box(g, x, 0, 1, 180, ARC.grid); for (let y = 0; y < 180; y += 20) box(g, 0, y, 320, 1, ARC.grid);
  const bar = (x: number, y: number, w: number, k: number, on: boolean) => { box(g, x, y, w, 11, ARC.outline); box(g, x + 1, y + 1, w - 2, 9, ARC.graphiteDeep); box(g, x + 1, y + 1, Math.round((w - 2) * clamp(k, 0, 1)), 9, on ? ARC.green : ARC.graphite); };
  if (was === "pin") {
    cellPicture(g, s, t);
    const good = Math.abs(s.k - 1) < BAND.pin; dial(g, 246, 66, 44, (s.k - 0.75) / 0.5, (0.25 - BAND.pin) / 0.5, (0.25 + BAND.pin) / 0.5, o.calm ? 0 : Math.sin(s.t * 13) * 0.01);
    words(g, `k ${s.k.toFixed(2)}`, 246, 74, good ? ARC.green : "#ffffff", { k: 3, edge: null }); bar(196, 96, 100, s.hold / HOLD.pin, good); words(g, good ? "Hold it" : s.k > 1 ? "Rods in" : "Rods out", 246, 112, good ? ARC.green : "#ffe080", { k: 2, edge: null });
    box(g, 188, 130, 116, 40, ARC.outline); box(g, 189, 131, 114, 38, ARC.graphiteDeep); const Y = (k: number) => 150 - clamp((k - 1) / 0.3, -1, 1) * 17; g.globalAlpha = 0.22; box(g, 189, Y(1 + BAND.pin), 114, Y(1 - BAND.pin) - Y(1 + BAND.pin), ARC.green); g.globalAlpha = 1; g.strokeStyle = ARC.green; g.lineWidth = 1.5; g.beginPath(); s.trace.forEach((k, n) => { const x = 301 - (s.trace.length - 1 - n) * 1.6; if (n) g.lineTo(x, Y(k)); else g.moveTo(x, Y(k)); }); g.stroke();
  } else if (was === "core") {
    const q = s.slab, top = Math.max(...q.phi), at = (i: number) => X0 + ((i + 0.5) / NX) * WX, y0 = 122, H = 84, hgt = (v: number) => (v / Math.max(2.1, top)) * H;
    box(g, X0 - 2, 34, WX + 4, 92, ARC.outline); box(g, X0 - 1, 35, WX + 2, 90, "#0c1430"); box(g, X0 + q.left * WX, 35, (q.right - q.left) * WX, 90, ARC.graphiteDeep); for (let x = X0 + q.left * WX + 4; x < X0 + q.right * WX - 4; x += 10) box(g, x, 37, 6, 86, "#231d2c");
    if (q.xeL > 0.05) for (let k = 0; k < 16; k++) { g.globalAlpha = 0.28 * q.xeL * (0.7 + 0.3 * Math.sin(t * 2 + k)); disc(g, X0 + q.left * WX + 6 + ((k * 37) % 92), 46 + ((k * 23) % 70), 9, 9, "#e8e4d4"); } g.globalAlpha = 1;
    q.phi.forEach((v, i) => { const h = hgt(v), hot = v / 2.1, col = hot < 0.3 ? ARC.green : hot < 0.55 ? ARC.blue : hot < 0.85 ? ARC.purple : ARC.red; g.globalAlpha = 0.85; box(g, at(i) - 2, y0 - h, 4, h, col); g.globalAlpha = 1; box(g, at(i) - 2, y0 - h, 4, 2, "#ffffff"); });
    // Neutrons where the flux is, and out through an edge with nothing beyond it.
    if (!o.calm) s.dots.forEach((d, n) => { const u = (d + t * 0.03 * (1 + (n % 3))) % 1, i = Math.floor(((d * 7.3 + n * 0.13) % 1) * NX), h = hgt(q.phi[i]); box(g, at(i) + Math.sin(t * 3 + n) * 4, y0 - u * h, 1.5, 1.5, "#ffffff"); }); const out = Math.round(leakOf(q) * 30); for (let n = 0; n < Math.min(14, out); n++) { const u = (t * 0.9 + n * 0.17) % 1; g.globalAlpha = 1 - u; box(g, X0 + WX + 2 + u * 14, 50 + ((n * 29) % 66), 3, 1.5, ARC.red); g.globalAlpha = 1; }
    for (const [side, on] of [[0, true], [1, !q.bare]] as const) if (on) { const x = side ? X0 + WX + 3 : X0 - 11; box(g, x, 34, 8, 92, ARC.outline); box(g, x + 1, 35, 6, 90, ARC.graphite); }
    const ax = X0 + q.absorber * WX; box(g, ax - 7, 24, 14, 102, ARC.outline); box(g, ax - 6, 25, 12, 100, ARC.graphite); box(g, ax - 3, 25, 3, 100, ARC.graphiteMid); box(g, ax - 6, 25, 12, 3, ARC.steel); g.fillStyle = "#ffe080"; for (const d of [-1, 1]) { const b = ax + d * (13 + (o.calm ? 0 : Math.abs(Math.sin(t * 3)) * 2)); g.beginPath(); g.moveTo(b + d * 5, 28); g.lineTo(b, 23); g.lineTo(b, 33); g.closePath(); g.fill(); }
    const good = Math.abs(s.lean) < BAND.core, bx = 160 + clamp(s.lean / 0.4, -1, 1) * 90; box(g, 68, 140, 184, 9, ARC.outline); box(g, 69, 141, 182, 7, ARC.graphiteDeep); box(g, 160 - (BAND.core / 0.4) * 90, 141, (BAND.core / 0.4) * 180, 7, ARC.green); box(g, bx - 2, 136, 5, 17, ARC.ground); box(g, bx - 1, 137, 3, 15, "#ffffff"); bar(110, 158, 100, s.hold / HOLD.core, good); words(g, good ? "Level" : s.lean > 0 ? "Leaning right" : "Leaning left", 160, 8, good ? ARC.green : "#ffe080", { k: 2, edge: null }); words(g, "Hold", 88, 159, ARC.light, { k: 2, edge: null });
  } else {
    cellPicture(g, s, t);
    const q = stats(s), Y = (k: number) => 72 - clamp((k - 1) / 0.35, -1, 1) * 44; box(g, 184, 24, 124, 96, ARC.outline); box(g, 185, 25, 122, 94, ARC.graphiteDeep); g.globalAlpha = 0.24; box(g, 185, Y(1 + GOAL.k), 122, Y(1 - GOAL.k) - Y(1 + GOAL.k), ARC.green); g.globalAlpha = 1; box(g, 185, 72, 122, 1, ARC.green); words(g, "k", 192, 28, ARC.light, { k: 2, edge: null }); words(g, "1", 192, 67, ARC.green, { k: 2, edge: null });
    if (s.gens.length > 1) { g.globalAlpha = 0.35; box(g, 200, Y(q.k + q.sd), 106, Math.max(1.5, Y(q.k - q.sd) - Y(q.k + q.sd)), "#ffffff"); g.globalAlpha = 1; } if (s.gens.length) box(g, 200, Y(q.k) - 0.7, 106, 1.6, "#ffffff"); s.gens.forEach((k, n) => { const x = 206 + n * Math.min(12, 96 / Math.max(1, s.gens.length)); disc(g, x, Y(k), 3.4, 3.4, ARC.ground); disc(g, x, Y(k), 2.6, 2.6, ARC.purple); });
    const close = s.gens.length >= 2 && Math.abs(q.k - 1) <= GOAL.k; box(g, 184, 126, 124, 26, ARC.outline); box(g, 185, 127, 122, 24, s.flying ? ARC.graphiteDeep : ARC.graphiteMid); if (s.flying) { box(g, 185, 127, 122 * (1 - s.list.length / HIST), 24, ARC.purple); words(g, `${s.list.length}`, 246, 134, "#ffffff", { k: 2, edge: null }); } else words(g, "Fire", 246, 131, "#ffffff", { k: 3, edge: null });
    words(g, s.board === "done" ? "" : s.flying ? "Counting" : !s.gens.length ? "Set the rods" : close ? "Count more" : s.gens.length < 2 ? "Once more" : q.k > 1 ? "Rods in" : "Rods out", 246, 160, close && !s.flying ? ARC.green : "#ffe080", { k: 2, edge: null });
  }
  if (s.noteT > 0 && s.board !== "done") { const k = clamp(Math.min(s.noteT, 2.4 - s.noteT) * 6, 0, 1), x = was === "core" ? 160 : CX; g.globalAlpha = k; words(g, s.note, x, was === "core" ? 46 : 84, "#ffe080", { k: s.note.length > 16 ? 2 : 3 }); g.globalAlpha = 1; }
  if (s.bt < 1.6 && s.board !== "done") { const k = clamp(Math.min(s.bt, 1.6 - s.bt) * 5, 0, 1); g.globalAlpha = k * 0.85; box(g, 0, 70, 320, 40, ARC.ground); g.globalAlpha = k; words(g, was === "pin" ? "The pin" : was === "core" ? "The core" : "The count", 160, 80, "#ffffff", { k: 4 }); g.globalAlpha = 1; }
  drawBits(g, s.bits);
  if (s.board === "done") { const ok = s.score >= 8; box(g, 0, 72, 320, 36, arcFade(ARC.ground, 0.88)); words(g, s.head, 160, 82, ok ? ARC.green : "#ff8a90", { k: 3 }); }
  g.restore();
}
