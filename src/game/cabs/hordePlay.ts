/**
 * HORDE.CAB, the rules. The other night shift: zombies come through the plant, and you hold the floor.
 *
 *   Basic: one room, eight rounds, ten at night until six in the morning. A better gun every round.
 *   Endless: the whole plant with the power out. Points for hitting them, and doors, wall guns, coffees and a bench to
 *   spend them on. It doesn't end until you do.
 *
 * Both have crawlers, grenades and dog rounds, and the last dog of a round drops full mags.
 */
import { TUNE } from "../cabLevels";
import { type Arena, ARENAS, BOARDS, type Door, type Gap, type Nav, SPOTS, type Spot, type Thing, WALL_GUNS, cellOf, clear, downhill, firm, flood, makeDoors, makeGaps, navOf, plant, roomAt, solid } from "./hordeWorld";
import { BENCH, GUNS, type GunId, type Held, ORDER, RAFFLE, magOf, midName, nameOf, spareOf, take } from "./hordeGuns";
import { type Base, type Bit, type In, type Over, type Pop, type Rnd, base, clamp, puff, stepBits, stepPops, there } from "./kit";

export type ZedKind = "chase" | "flank" | "rush" | "wander" | "dog";
export type Face = "left" | "right" | "up" | "down";
export interface Zed {
  x: number; y: number; hp: number; full: number; v: number; kind: ZedKind; hurt: number; walk: number; side: 1 | -1;
  /** Coming in: how long is left of it, and which way from. */
  enter: number; ox: number; oy: number;
  /** The boards it's behind, or -1. */
  gap: number; tear: number;
  bite: number; face: Face; kx: number; ky: number; mad: boolean;
  /** No legs. It doesn't stop it. */
  crawl: boolean;
  /** Still blue from the last one, and for how long. */
  glow: number;
  /** How long it's been getting nowhere, and how long it's climbing for because of that. */
  stuck: number; climb: number; px: number; py: number;
}
/** Where one landed: on something that minds, or on a wall. */
export interface Struck { x: number; y: number; t: number; hit: boolean; a: number; blue: boolean }
export interface Shot { x0: number; y0: number; size: number; x: number; y: number; vx: number; vy: number; dmg: number; life: number; left: number; hit: Zed[]; bench: boolean }
export interface Fall { x: number; y: number; t: number; kind: ZedKind; dir: number; crawl: boolean }
export type DropKind = "coffee" | "heart" | "mags" | "oneshot" | "double" | "scram" | "boards";
export interface Drop { x: number; y: number; kind: DropKind; t: number }
export interface Bomb { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }
export interface Blast { x: number; y: number; t: number; r: number }
/** One that's just been fired, for the picture of the magazine. Nothing in the rules looks at it. */
export interface Spent { t: number; gun: GunId; bench: boolean; vx: number; spin: number }
export interface Prompt { text: string; cost: number; can: boolean; why?: string; x: number; y: number }
export interface Horde extends Base {
  mode: "basic" | "endless"; level: number;
  arena: Arena; nav: Nav; rnd: Rnd;
  x: number; y: number; hp: number; most: number; safe: number; rest: number; walk: number; face: Face; aim: number; kick: number; cam: [number, number];
  guns: Held[]; at: number; reload: number; cool: number; left: number; trigger: boolean; buzz: number; knife: number; stab: number;
  bombs: number; thrown: Bomb[]; blasts: Blast[];
  round: number; first: number; due: number; wait: number; quiet: number; kills: number; banner: number; news: string; dogs: boolean; calm: number; /** Until the next one makes a noise. */ throat: number;
  zeds: Zed[]; shots: Shot[]; falls: Fall[]; drops: Drop[]; bits: Bit[]; pops: Pop[]; flash: number; flood: number; dead: number; won: number; steam: number;
  /** The magazine, bottom left: what's gone, how far the rest have to move up, how long this gun's been in your hands, and how long this load takes. */
  /** The mouse, if it's you aiming. If it isn't, whoever's being aimed at for you. How long since you hit one, and if that was the last of it. */
  sight: { x: number; y: number } | null; mark: Zed | null; hitT: number; hitKill: boolean; struck: Struck[];
  spent: Spent[]; slide: number; swap: number; held: string; loadOf: number;
  /** Endless. */
  points: number; earned: number; doors: Door[]; gaps: Gap[]; power: boolean; powerT: number; drunk: Partial<Record<Thing, boolean>>; decafs: number; boardsPaid: number;
  one: number; double: number; raffle: { t: number; gun: GunId | null; spin: number }; bench: { t: number; gun: Held | null }; prompt: Prompt | null; used: number; hold: number; saved: number; opened: number; told: Record<string, boolean>; fog: number;
}
export const HEARTS = 6;
/** Basic runs for this many rounds, an hour each. */
export const NIGHT = 8;
export const START_POINTS = 500, MOST_UP = 22, MOST_BOMBS = 4;
export const crowd = (round: number) => 5 + Math.round(round * 3.4);
export const crowdEndless = (round: number) => Math.min(70, 6 + Math.round(round * 3.2));
export const hourOf = (s: Horde) => { const h = (22 + s.round - s.first) % 24; return `${h < 10 ? "0" : ""}${h}:00`; };
/** Every fifth round in endless. The fourth hour of a basic night. */
export const dogRound = (s: { mode: string; first: number }, round: number) => (s.mode === "endless" ? round % 5 === 0 : (round - s.first) % 4 === 3 && round - s.first < NIGHT - 1);
export const gunOf = (s: Horde) => s.guns[s.at];
export { spareOf as spareOfGun } from "./hordeGuns";
const perk = (s: Horde, t: Thing) => !!s.drunk[t];
const every = (s: Horde) => { const h = gunOf(s); return GUNS[h.id].every * (h.bench ? BENCH.every : 1) * (s.buzz > 0 ? 0.75 : 1) * (perk(s, "redeye") ? 0.75 : 1); };
const reloadOf = (s: Horde) => GUNS[gunOf(s).id].reload * (s.buzz > 0 ? 0.75 : 1) * (perk(s, "espresso") ? 0.5 : 1);
export const say = (s: Horde, k: string, once = false) => { if (once && s.told[k]) return; s.told[k] = true; s.says.push(k); };
const pop = (s: Horde, x: number, y: number, text: string, c = "#ffe080", k = 2) => s.pops.push({ x, y, t: 0, text, c, k });
function pay(s: Horde, n: number): void { if (s.mode !== "endless") return; const q = n * (s.double > 0 ? 2 : 1); s.points += q; s.earned += q; }

/** The rounds Tommy's got something to say about. */
export const TOLD = [2, 3, 4, 6, 7, 8, 9, 11, 13, 16, 21];
export function begin(s: Horde, round: number): void {
  s.round = round; s.dogs = dogRound(s, round); s.quiet = 0; s.banner = 2.6; s.wait = 2.1; s.calm = 0; s.boardsPaid = 0;
  s.due = s.dogs ? Math.min(20, 4 + Math.round(round * 0.8)) : s.mode === "endless" ? crowdEndless(round) : crowd(round);
  s.cues.push(s.dogs ? "howl" : "round");
  if (s.dogs) say(s, "dogs");
  else if (round > s.first && TOLD.includes(round)) say(s, `round${round}`);
  s.news = "";
  if (round > s.first) s.bombs = Math.min(MOST_BOMBS, s.bombs + 2);
  if (s.mode === "basic") {
    const g = ORDER[Math.min(ORDER.length, round) - 1];
    if (!s.guns.some((h) => h.id === g)) { s.guns.push(take(g)); s.at = s.guns.length - 1; s.reload = 0; s.news = GUNS[g].name; }
    // There's nothing left on the rack by the last hour, so whatever you've got comes back loaded with uranium.
    if (round - s.first === NIGHT - 1) { const n = s.guns.findIndex((h) => h.id === g); s.guns[n] = take(g, true); s.at = n; s.reload = 0; s.news = nameOf(s.guns[n]); say(s, "uranium"); }
  }
}
const KINDS: ZedKind[] = ["chase", "flank", "rush", "wander"];
export function health(s: Horde, kind: ZedKind): number {
  const q = s.round;
  if (kind === "dog") return 1.6 + q * 0.32;
  const b = s.mode === "endless" ? (q <= 10 ? 1.4 + q * 0.72 : 8.6 * 1.1 ** (q - 10)) : 1.2 + q * 0.7;
  return b * (kind === "rush" ? 0.75 : kind === "wander" ? 1.6 : 1);
}
function speed(s: Horde, kind: ZedKind): number {
  const q = Math.min(s.round, 14);
  const v = kind === "dog" ? 92 + q * 1.5 : kind === "rush" ? 44 + q * 3.6 : kind === "wander" ? 20 + q * 2 : 26 + q * 3.2;
  return Math.min(kind === "dog" ? 108 : kind === "rush" ? 88 : 72, v) * (0.92 + s.rnd() * 0.16);
}
const blank = (): Omit<Zed, "x" | "y" | "hp" | "full" | "v" | "kind" | "px" | "py"> => ({ hurt: 0, walk: 0, side: 1, enter: 0.55, ox: 0, oy: 0, gap: -1, tear: 0, bite: 0, face: "down", kx: 0, ky: 0, mad: false, crawl: false, glow: 0, stuck: 0, climb: 0 });
export function send(s: Horde, dog = s.dogs): void {
  const r = s.rnd, side = r() < 0.5 ? 1 : -1;
  if (dog) {
    // Out of the steam, somewhere you can see it coming from.
    for (let k = 0; k < 40; k++) {
      const a = r() * Math.PI * 2, d = 80 + r() * 90, x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      if (solid(s.arena, x, y, 7) || s.nav.dist[cellOf(s.arena, s.nav, x, y)] > 4000) continue;
      const hp = health(s, "dog"); s.zeds.push({ ...blank(), side, x, y, px: x, py: y, hp, full: hp, v: speed(s, "dog"), kind: "dog", enter: 0.8 }); s.cues.push(there("steam", x - s.x, y - s.y)); puff(s.bits, r, 12, x, y - 8, ["#c8d4e8", "#eef4ff"], { v: 34, life: 0.8, up: 26 }); return;
    }
    return;
  }
  const kind = KINDS[Math.min(3, Math.floor(r() * (1 + s.round / 2.4)))], hp = health(s, kind), v = speed(s, kind), crawl = s.round >= 4 && r() < 0.06, j = (r() - 0.5) * 18, z = { ...blank(), side, hp, full: hp, v: crawl ? v * 0.6 : v, kind, crawl, walk: r() * 8 } as const;
  if (s.mode === "endless") {
    // Whichever gaps are near enough to matter, and in rooms you've opened.
    const list = s.gaps.map((g, k) => ({ g, k, d: s.nav.dist[cellOf(s.arena, s.nav, g.x - g.dx * 8, g.y - g.dy * 8)] })).filter((q) => q.d < 32000 && Math.hypot(q.g.x - s.x, q.g.y - s.y) > 50).sort((a, b) => a.d - b.d).slice(0, 5);
    if (!list.length) return;
    const { g, k } = list[Math.floor(r() * r() * list.length)], x = g.x - g.dx * 6 + (g.dy ? j : 0), y = g.y - g.dy * 6 + (g.dx ? j : 0);
    s.zeds.push({ ...z, x, y, px: x, py: y, gap: k, enter: 0.6, ox: g.dx * 30, oy: g.dy * 30, face: g.dx > 0 ? "left" : g.dx < 0 ? "right" : g.dy > 0 ? "up" : "down" });
  } else {
    const far = s.arena.doors.filter((d) => Math.hypot(d.x - s.x, d.y - s.y) > 60), d = (far.length ? far : s.arena.doors)[Math.floor(r() * (far.length || s.arena.doors.length))], a = s.arena.area, x = clamp(d.x + (d.dy ? j : 0), a.x + 10, a.x + a.w - 10), y = d.y + (d.dx ? j : 0);
    s.zeds.push({ ...z, x, y, px: x, py: y, ox: d.dx * 22, oy: d.dy * 22 });
  }
  const z1 = s.zeds[s.zeds.length - 1];
  if (r() < 0.3) s.cues.push(there("groan", z1.x - s.x, z1.y - s.y));
}
export const facing = (x: number, y: number): Face => (Math.abs(x) > Math.abs(y) * 0.9 ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down");
function slide(s: Horde, o: { x: number; y: number }, dx: number, dy: number, r: number): number {
  const x = o.x, y = o.y;
  if (!solid(s.arena, x + dx, y + dy, r)) { o.x += dx; o.y += dy; }
  else if (!solid(s.arena, x + dx, y, r)) o.x += dx;
  else if (!solid(s.arena, x, y + dy, r)) o.y += dy;
  return Math.hypot(o.x - x, o.y - y);
}

// ---------------------------------------------------------------------------------------------------------------------
// Hurting them

function kill(s: Horde, z: Zed, dir: number, by: "shot" | "knife" | "blast" | "scram"): void {
  z.hp = 0; s.kills += 1;
  s.falls.push({ x: z.x, y: z.y, t: 0, kind: z.kind, dir, crawl: z.crawl });
  s.cues.push(there(z.kind === "dog" ? "yelp" : "drop", z.x - s.x, z.y - s.y, 420));
  if (by !== "scram") pay(s, by === "knife" ? 130 : 60);
  if (s.kills % 25 === 0) pop(s, z.x, z.y - 44, String(s.kills));
  const last = s.due <= 0 && !s.zeds.some((q) => q.hp > 0);
  // The last dog has your ammo.
  if (s.dogs && last) { s.drops.push({ x: z.x, y: z.y, kind: "mags", t: -20 }); say(s, "dogsdone"); return; }
  if (z.kind === "dog" || by === "scram" || solid(s.arena, z.x, z.y, 4)) return;
  const luck = s.rnd();
  if (s.mode === "endless") { if (luck < 0.026 && s.drops.length < 2) s.drops.push({ x: z.x, y: z.y, kind: (["mags", "oneshot", "double", "scram", "boards"] as const)[Math.floor(s.rnd() * 5)], t: 0 }); return; }
  if (luck < 0.04) s.drops.push({ x: z.x, y: z.y, kind: "coffee", t: 0 });
  else if (luck < 0.085 && s.hp < s.most) s.drops.push({ x: z.x, y: z.y, kind: "heart", t: 0 });
  else if (luck < 0.1) s.drops.push({ x: z.x, y: z.y, kind: s.rnd() < 0.5 ? "oneshot" : "scram", t: 0 });
}
export function hurt(s: Horde, z: Zed, dmg: number, vx: number, vy: number, by: "shot" | "knife" | "blast"): void {
  if (z.hp <= 0) return;
  z.hp -= s.one > 0 ? 999 : dmg; z.hurt = 0.12;
  if (by === "shot") { s.hitKill = z.hp <= 0 || (s.hitKill && s.hitT < 0.05); s.hitT = 0; } z.kx += vx; z.ky += vy;
  puff(s.bits, s.rnd, 3, z.x, z.y - (z.crawl || z.kind === "dog" ? 8 : 18), z.kind === "dog" ? ["#8a3a30", "#c8584a"] : ["#a8d070", "#6e9a48"], { v: 50, life: 0.35, g: 120 });
  if (z.hp <= 0) kill(s, z, vx < 0 ? -1 : 1, by);
  else { if (by === "shot") pay(s, 10); s.cues.push(there("thud", z.x - s.x, z.y - s.y, 420)); }
}
/** One of them makes a noise, from wherever it is. The more there are the oftener, and it changes when it's close. */
function voices(s: Horde, dt: number): void {
  s.throat -= dt;
  if (s.throat > 0) return;
  // Off the clock and not the dice, so what you hear never changes what they do.
  const luck = Math.abs(Math.sin(s.t * 91.7)), z = s.zeds[Math.floor(luck * 0.999 * s.zeds.length)];
  s.throat = (z?.kind === "dog" ? 0.35 : 0.8) + luck * (z?.kind === "dog" ? 0.7 : 2.6 / (1 + s.zeds.length * 0.12));
  if (!z || z.hp <= 0) return;
  const dx = z.x - s.x, dy = z.y - s.y, d = Math.hypot(dx, dy);
  if (d < 250) s.cues.push(there(z.kind === "dog" ? "bark" : d < 62 ? "snarl" : "groan", dx, dy));
}
/** What the music goes by: how many are near, and what they are. */
export function heat(s: Horde): number {
  if (s.won || s.dead) return 0;
  if (s.calm) return 0;
  const near = s.zeds.filter((z) => z.hp > 0 && Math.hypot(z.x - s.x, z.y - s.y) < 170).length;
  return near ? clamp((s.dogs ? 0.7 : 0.3) + near * 0.12 + s.round * 0.015, 0, 1) : 0.15;
}
function legs(s: Horde, z: Zed): void { if (z.crawl || z.kind === "dog" || z.gap >= 0) return; z.crawl = true; z.v *= 0.5; puff(s.bits, s.rnd, 8, z.x, z.y - 6, ["#6e9a48", "#4a3a2c"], { v: 50, life: 0.4, g: 140, up: 20 }); say(s, "crawler", true); }
function shoot(s: Horde): void {
  const h = gunOf(s), g = GUNS[h.id], b = h.bench ? BENCH.dmg : 1;
  if (h.id === "steam") {
    // A cone of it. Whatever's in the way goes backwards.
    s.steam = 0.3;
    for (const z of s.zeds) { const dx = z.x - s.x, dy = z.y - s.y, d = Math.hypot(dx, dy) || 1; if (d > 96 || z.enter > 0.3 || Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.aim), Math.cos(Math.atan2(dy, dx) - s.aim))) > 0.62 || !clear(s.arena, s.x, s.y, z.x, z.y, 1)) continue; if (h.bench) z.glow = 0.9; hurt(s, z, g.dmg * b * (1.2 - d / 140), (dx / d) * 260, (dy / d) * 260, "shot"); }
  } else for (let i = 0; i < g.pellets; i++) {
    const a = s.aim + (s.rnd() + s.rnd() - 1) * g.spread, v = 380 * (0.94 + s.rnd() * 0.12);
    const x = s.x + Math.cos(s.aim) * 4, y = s.y + Math.sin(s.aim) * 4;
    s.shots.push({ x0: x, y0: y, size: g.pellets > 1 ? 0.7 : h.id === "bolt" ? 1.35 : 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: g.dmg * b, life: g.reach ?? 0.62, left: g.through + (h.bench ? BENCH.through : 0), hit: [], bench: h.bench });
  }
  h.ammo -= 1; s.slide = Math.min(2, s.slide + 1); s.spent.push({ t: 0, gun: h.id, bench: h.bench, vx: 46 + s.rnd() * 44, spin: 9 + s.rnd() * 12 }); if (s.spent.length > 12) s.spent.shift(); s.cool = every(s); s.kick = 1; s.flash = 0.06; s.shake = Math.max(s.shake, g.kick * 0.5); s.cues.push(g.sound); if (h.bench) s.cues.push("blue");
  if (g.burst) { s.left = (s.left || g.burst) - 1; if (s.left <= 0) { s.cool = 0.24 * (perk(s, "redeye") ? 0.7 : 1); s.left = 0; } }
  if (h.id === "pump" || h.id === "bolt") s.cues.push("pump");
  if (h.id !== "steam") s.bits.push({ x: s.x + Math.cos(s.aim) * 5, y: s.y - 18, vx: -Math.sin(s.aim) * 30 + (s.rnd() - 0.5) * 20, vy: -50 - s.rnd() * 30, g: 260, life: 0.45, max: 0.45, c: "#e8c450", s: 2 });
}
function boom(s: Horde, x: number, y: number): void {
  const R = 50;
  s.blasts.push({ x, y, t: 0, r: R }); s.shake = 9; s.flash = 0.14; s.cues.push(there("boom", x - s.x, y - s.y, 700));
  puff(s.bits, s.rnd, 26, x, y - 6, ["#ffe080", "#f0985a", "#6a5a50", "#3a302c"], { v: 120, life: 0.7, g: 160, up: 40 });
  for (const z of s.zeds) { const d = Math.hypot(z.x - x, z.y - y); if (d > R || z.hp <= 0 || z.enter > 0.3) continue; const k = 1 - (d / R) * 0.65; hurt(s, z, (7 + s.round * 0.75) * k, ((z.x - x) / (d || 1)) * 160, ((z.y - y) / (d || 1)) * 160, "blast"); if (z.hp > 0) legs(s, z); }
  if (Math.hypot(s.x - x, s.y - y) < 20 && s.safe <= 0) bitten(s, (s.x - x) / 20, (s.y - y) / 20);
}
function bitten(s: Horde, dx: number, dy: number): void {
  s.hp -= 1; s.safe = 0.9; s.rest = 0; s.shake = 5; s.cues.push("hurt"); s.hold = 0;
  slide(s, s, dx * 10, dy * 10, 6);
  puff(s.bits, s.rnd, 8, s.x, s.y - 18, ["#e0483a", "#f08070"], { v: 60, life: 0.4, g: 160 });
  if (s.hp === 1) say(s, "low");
  if (s.hp > 0) return;
  if (perk(s, "decaf")) {
    // You'd only had the decaf. You get up.
    s.drunk.decaf = false; s.hp = Math.min(2, s.most); s.safe = 2.6; s.cues.push("great"); say(s, "getup"); s.blasts.push({ x: s.x, y: s.y, t: 0, r: 60 });
    for (const z of s.zeds) { const ex = z.x - s.x, ey = z.y - s.y, d = Math.hypot(ex, ey) || 1; if (d < 90) { z.kx += (ex / d) * 320; z.ky += (ey / d) * 320; } }
    pop(s, s.x, s.y - 50, "Up you get"); return;
  }
  s.dead = 0.001; s.cues.push("lose");
}

// ---------------------------------------------------------------------------------------------------------------------
// Spending it

export function openDoor(s: Horde, d: Door): void {
  d.open = true; d.t = 0; s.opened += 1; s.arena = plant(s.doors); s.nav = navOf(s.arena); s.flood = 0; s.cues.push("doorway"); s.shake = 4;
  puff(s.bits, s.rnd, 26, d.pile.x + d.pile.w / 2, d.pile.y + d.pile.h / 2, ["#c89a5a", "#8a5a34", "#d8c8a8"], { v: 70, life: 0.7, g: 90, up: 30 });
  say(s, d.id === "gallery" || d.id === "stair" || d.id === "reactor-break" ? "hall" : `open-${d.id}`);
}
export function throwBomb(s: Horde, tx: number, ty: number): void {
  if (s.bombs <= 0) { s.cues.push("empty"); return; }
  const dx = tx - s.x, dy = ty - s.y, d = Math.min(120, Math.hypot(dx, dy) || 1), a = Math.atan2(dy, dx), T = 0.62;
  s.bombs -= 1; s.thrown.push({ x: s.x, y: s.y, z: 18, vx: (Math.cos(a) * d) / T, vy: (Math.sin(a) * d) / T, vz: 95, t: 1.15 }); s.cues.push("throw");
}
/** Pick up a gun. Endless has two hands' worth: a third one goes over the one you're holding. */
export function give(s: Horde, id: GunId): void {
  const have = s.guns.findIndex((h) => h.id === id);
  if (have >= 0) { s.guns[have] = take(id, s.guns[have].bench); s.at = have; }
  else if (s.guns.length < 2) { s.guns.push(take(id)); s.at = s.guns.length - 1; }
  else s.guns[s.at] = take(id);
  s.reload = 0; s.left = 0; s.cues.push("ready"); s.news = nameOf(gunOf(s));
}
interface Offer { p: Prompt; go: () => void; hold: number }
/** What E does from here, if anything. */
export function offer(s: Horde): Offer | null {
  if (s.mode !== "endless") return null;
  const x = s.x, y = s.y, near = (px: number, py: number, r: number) => Math.hypot(px - x, py - y) < r;
  const buy = (text: string, cost: number, px: number, py: number, go: () => void, hold = 0, why?: string): Offer => ({ p: { text, cost, can: s.points >= cost && !why, why, x: px, y: py }, hold, go: () => { if (why || s.points < cost) { s.cues.push("no"); if (!why) say(s, "poor"); return; } s.points -= cost; if (cost) { s.cues.push("till"); pop(s, x, y - 52, `-${cost}`, "#ff9a88"); } go(); } });
  for (const d of s.doors) if (!d.open) { const p = d.pile; if (x > p.x - 18 && x < p.x + p.w + 18 && y > p.y - 18 && y < p.y + p.h + 18) return buy(`Open ${d.to}`, d.cost, p.x + p.w / 2, p.y - 6, () => openDoor(s, d), 0, d.power && !s.power ? "Sealed until the power's on" : undefined); }
  if (s.bench.gun && s.bench.t <= 0) { const b = SPOTS.find((q) => q.id === "bench") as Spot; if (near(b.x, b.y, 34)) return buy(`Take the uranium ${midName(s.bench.gun.id)}`, 0, b.x, b.y - 30, () => { const g = s.bench.gun as Held; if (s.guns.length < 2) { s.guns.push(g); s.at = s.guns.length - 1; } else s.guns[s.at] = g; s.bench.gun = null; s.reload = 0; s.cues.push("great"); }); }
  if (s.raffle.gun && s.raffle.spin <= 0) { const b = SPOTS.find((q) => q.id === "raffle") as Spot, g = s.raffle.gun; if (near(b.x, b.y, 30)) return buy(`Take the ${midName(g)}`, 0, b.x, b.y - 40, () => { give(s, g); s.raffle.gun = null; }); }
  for (const w of WALL_GUNS) if (near(w.at[0], w.at[1], 22)) {
    const id = w.gun as GunId, h = s.guns.find((q) => q.id === id), name = GUNS[id].name;
    if (!h) return buy(name, w.cost, w.x, w.y, () => { give(s, id); say(s, `gun-${id}`); });
    const cost = h.bench ? 4500 : Math.round(w.cost / 20) * 10, full = h.ammo >= magOf(h) && h.spare >= spareOf(h);
    return buy(`${name} ammo`, full ? 0 : cost, w.x, w.y, () => { h.ammo = magOf(h); h.spare = spareOf(h); s.reload = 0; s.cues.push("reload"); }, 0, full ? "It's full" : undefined);
  }
  for (const q of SPOTS) {
    if (!near(q.x, q.y + 4, q.id === "bench" || q.id === "raffle" ? 32 : 24)) continue;
    if (q.id === "power") { if (s.power) continue; return buy("Take the locks off. Power on", 0, q.x, q.y - 62, () => { s.power = true; s.powerT = 0.001; s.cues.push("power"); say(s, "power"); s.shake = 6; }, 1.1); }
    if (q.id === "raffle") { if (s.raffle.gun || s.raffle.spin > 0) continue; return buy("Mabel's raffle", q.cost, q.x, q.y - 30, () => { const held = new Set(s.guns.map((h) => h.id)), list = RAFFLE.filter((g) => !held.has(g)), odds = list.flatMap((g) => (g === "lmg" ? [g] : g === "steam" ? [g] : [g, g, g])); s.raffle = { t: 0, spin: 2.4, gun: odds[Math.floor(s.rnd() * odds.length)] }; s.cues.push("spin"); }); }
    if (q.id === "bench") { const h = gunOf(s); if (s.bench.gun) continue; return buy(h.bench ? "Already uranium" : `Uranium for the ${midName(h.id)}`, h.bench ? 0 : q.cost, q.x, q.y - 40, () => { s.bench = { t: 2.6, gun: { ...take(h.id, true) } }; s.guns.splice(s.at, 1); if (!s.guns.length) s.guns.push(take("pistol")); s.at = 0; s.reload = 0; s.cues.push("bench"); say(s, "bench"); }, 0, h.bench ? "Already uranium" : undefined); }
    if (perk(s, q.id)) continue;
    const gone = q.id === "decaf" && s.decafs >= 3;
    return buy(PERK_LINE[q.id] ?? q.name, q.cost, q.x, q.y - 46, () => { s.drunk[q.id] = true; if (q.id === "decaf") s.decafs += 1; if (q.id === "dark") { s.most = 7; s.hp = 7; } s.cues.push("sip"); s.cues.push("great"); say(s, `cup-${q.id}`); }, 0, gone ? "The decaf's run out" : q.id !== "decaf" && !s.power ? "No power, no coffee" : undefined);
  }
  const g = s.gaps.find((k) => k.boards < BOARDS && Math.hypot(k.x - x, k.y - y) < 26 && !s.zeds.some((z) => z.hp > 0 && s.gaps[z.gap] === k && z.enter <= 0.35));
  if (g) return { p: { text: "Hold to board it up", cost: 0, can: true, x: g.x - g.dx * 10, y: g.y - 26 }, hold: 0.55, go: () => { g.boards += 1; g.shake = 0.25; s.cues.push("hammer"); if (s.boardsPaid < 9 + s.round) { s.boardsPaid += 1; pay(s, 10); pop(s, g.x - g.dx * 14, g.y - 30, "+10"); } } };
  return null;
}
export const PERK_LINE: Partial<Record<Thing, string>> = { decaf: "Decaf. Get up once", dark: "Dark roast. Seven hearts", espresso: "Espresso. Reload twice as fast", redeye: "Red eye. Fire faster", coldbrew: "Cold brew. Walk faster" };

// ---------------------------------------------------------------------------------------------------------------------
// One sixtieth of a second

export function make(o: { level: 1 | 2 | 3; rnd: Rnd; mode: "basic" | "endless"; room?: string }): Horde {
  const { rnd, mode, level } = o, doors = makeDoors(), from = mode === "endless" ? 1 : TUNE.hordeStartRound[level - 1], pool = ARENAS.filter((a) => !o.room || a.room === o.room);
  const arena = mode === "endless" ? plant(doors) : pool[Math.floor(rnd() * pool.length)], hearts = mode === "endless" ? 4 : HEARTS;
  const s: Horde = {
    ...base(), mode, level, arena, nav: navOf(arena), rnd, x: arena.start.x, y: arena.start.y, hp: hearts, most: hearts, safe: 0, rest: 9, walk: 0, face: "down", aim: Math.PI / 2, kick: 0, cam: [arena.start.x, arena.start.y],
    guns: mode === "endless" ? [take("pistol")] : ORDER.slice(0, Math.max(1, from - 1)).map((g) => take(g)), at: 0, reload: 0, cool: 0, left: 0, trigger: false, buzz: 0, knife: 0, stab: 0,
    bombs: 2, thrown: [], blasts: [], round: from, first: from, due: 0, wait: 0, quiet: 0, kills: 0, banner: 0, news: "", dogs: false, calm: 0, throat: 1,
    zeds: [], shots: [], falls: [], drops: [], bits: [], pops: [], flash: 0, flood: 0, dead: 0, won: 0, steam: 0, sight: null, mark: null, hitT: 9, hitKill: false, struck: [], spent: [], slide: 0, swap: 0, held: "", loadOf: 1,
    points: START_POINTS, earned: 0, doors, gaps: mode === "endless" ? makeGaps() : [], power: mode === "basic", powerT: 0, drunk: {}, decafs: 0, boardsPaid: 0, one: 0, double: 0,
    raffle: { t: 0, gun: null, spin: 0 }, bench: { t: 0, gun: null }, prompt: null, used: 0, hold: 0, saved: 0, opened: 0, told: {}, fog: 0,
  };
  s.at = s.guns.length - 1; flood(arena, s.nav, s.x, s.y); begin(s, from); say(s, mode === "endless" ? "endless" : "basic");
  return s;
}
export function step(s: Horde, i: In, dt: number, view: { cx: number; cy: number }): void {
  const r = s.rnd;
  s.t += dt; s.shake = Math.max(0, s.shake - dt * 14); s.flash = Math.max(0, s.flash - dt); s.kick = Math.max(0, s.kick - dt * 9); s.steam = Math.max(0, s.steam - dt);
  { const now = `${s.at}${gunOf(s).id}${gunOf(s).bench}`; if (now !== s.held) { s.held = now; s.swap = 0; s.slide = 0; s.spent = []; } s.swap += dt; s.slide = Math.max(0, s.slide - dt * (6 + s.slide * 16)); for (const q of s.spent) q.t += dt; s.spent = s.spent.filter((q) => q.t < 0.75); }
  stepBits(s.bits, dt); stepPops(s.pops, dt);
  for (const f of s.falls) f.t += dt;
  s.falls = s.falls.filter((f) => f.t < 1.6);
  for (const b of s.blasts) b.t += dt;
  s.blasts = s.blasts.filter((b) => b.t < 0.5);
  for (const d of s.doors) if (d.open) d.t += dt;
  if (s.powerT > 0) s.powerT += dt;
  s.fog += ((s.dogs ? 1 : 0) - s.fog) * Math.min(1, dt * 1.2);
  if (s.dead > 0) { s.dead += dt; if (s.dead > 2.2 && !s.over) s.over = ending(s); return; }
  if (s.won > 0) { s.won += dt; if (s.won > 3 && !s.over) s.over = ending(s); return; }
  s.safe = Math.max(0, s.safe - dt); s.cool = Math.max(0, s.cool - dt); s.buzz = Math.max(0, s.buzz - dt); s.banner = Math.max(0, s.banner - dt); s.knife = Math.max(0, s.knife - dt); s.stab = Math.max(0, s.stab - dt); s.one = Math.max(0, s.one - dt); s.double = Math.max(0, s.double - dt);
  // In endless you mend if you're left alone.
  s.rest += dt;
  if (s.mode === "endless" && s.hp < s.most && s.rest > 4.5) { s.hp += 1; s.rest = 3.5; s.cues.push("heart"); }
  if (s.raffle.spin > 0) { const was = Math.floor(s.raffle.spin * 9); s.raffle.spin -= dt; if (Math.floor(s.raffle.spin * 9) !== was) s.cues.push("tick"); if (s.raffle.spin <= 0) { s.raffle.t = 8; s.cues.push("good"); say(s, s.raffle.gun === "steam" ? "steamgun" : "raffle"); } } else if (s.raffle.gun) { s.raffle.t -= dt; if (s.raffle.t <= 0) { s.raffle.gun = null; s.cues.push("no"); } }
  if (s.bench.t > 0) { s.bench.t -= dt; if (s.bench.t <= 0) s.cues.push("great"); }

  // Guns.
  const h = gunOf(s), g = GUNS[h.id];
  if (s.reload > 0) { s.reload -= dt; if (s.reload <= 0) { const want = magOf(h) - h.ammo, got = h.id === "pistol" ? want : Math.min(want, h.spare); h.ammo += got; if (h.id !== "pistol") h.spare -= got; s.cues.push("ready"); } }
  const load = () => { if (s.reload > 0 || h.ammo >= magOf(h)) return; if (h.id !== "pistol" && h.spare <= 0) { if (h.ammo <= 0) { const o = s.guns.findIndex((q) => q.ammo > 0 || q.spare > 0 || q.id === "pistol"); if (o >= 0 && o !== s.at) { s.at = o; s.cool = 0.3; s.cues.push("ready"); say(s, "dry"); } else if (s.mode === "endless" && !s.guns.some((q) => q.id === "pistol")) { say(s, "dry", true); } } return; } s.reload = s.loadOf = reloadOf(s); s.left = 0; s.cues.push("reload"); };
  if (i.key) {
    const n = /^Digit([1-7])$/.exec(i.key), to = n ? Number(n[1]) - 1 : i.key === "KeyQ" ? (s.at + 1) % s.guns.length : -1;
    if (to >= 0 && to < s.guns.length && to !== s.at) { s.at = to; s.reload = 0; s.left = 0; s.cool = 0.25; s.cues.push("ready"); return; }
    if (i.key === "KeyR") load();
  }
  let near: Zed | null = null, nd = 190;
  for (const z of s.zeds) { const d = Math.hypot(z.x - s.x, z.y - s.y); if (d < nd && z.enter <= 0.3 && clear(s.arena, s.x, s.y, z.x, z.y, 1)) { near = z; nd = d; } }
  const byHand = i.pointer && i.on;
  let on = false;
  s.sight = byHand ? { x: i.mx, y: i.my } : null; s.mark = !byHand ? near : null; s.hitT += dt;
  for (const q of s.struck) q.t += dt;
  s.struck = s.struck.filter((q) => q.t < 0.16);
  if (byHand) {
    // Point at any of it, head or boots, and that's what you're shooting at.
    const tx = i.mx + view.cx, ty = i.my + view.cy;
    let over: Zed | null = null, best = 99;
    for (const z of s.zeds) { const low = z.crawl || z.kind === "dog", dx = Math.abs(tx - z.x), dy = Math.abs(ty - (z.y - (low ? 9 : 20))); if (z.hp > 0 && z.enter <= 0.3 && dx < (z.kind === "dog" ? 24 : low ? 17 : 12) && dy < (low ? 16 : 27) && dx + dy * 0.4 < best) { best = dx + dy * 0.4; over = z; } }
    s.aim = over ? Math.atan2(over.y - s.y, over.x - s.x) : Math.atan2(ty - (s.y - 17), tx - s.x);
  }
  else if (near) { const to = Math.atan2(near.y - s.y, near.x - s.x), q = Math.atan2(Math.sin(to - s.aim), Math.cos(to - s.aim)); s.aim += clamp(q, -5.5 * dt, 5.5 * dt); on = Math.abs(q) < 0.22; }
  const v = 84 * g.slow * (s.buzz > 0 ? 1.18 : 1) * (perk(s, "coldbrew") ? 1.2 : 1), len = Math.hypot(i.ax, i.ay);
  if (len > 0.15) { const k = Math.min(1, len) / len, went = slide(s, s, i.ax * k * v * dt, i.ay * k * v * dt, 6); s.walk += went / 3; if (Math.floor(s.walk / 4) !== Math.floor((s.walk - went / 3) / 4) && r() < 0.5) puff(s.bits, r, 1, s.x, s.y, ["#c8b898"], { v: 8, life: 0.3, up: 6 }); }
  s.face = byHand || near ? facing(Math.cos(s.aim), Math.sin(s.aim)) : len > 0.15 ? facing(i.ax, i.ay) : s.face;
  if (!byHand && !near && len > 0.15) s.aim = Math.atan2(i.ay, i.ax);
  // Hands: the knife if one's on you, or V. A grenade. Then the trigger.
  const auto = !byHand && i.pointer, close = near && nd < 19 ? near : null;
  if (s.knife <= 0 && (i.key === "KeyV" || (close && auto) || (close && (i.held || i.hit) && (h.ammo <= 0 || s.reload > 0)))) { s.knife = 0.62; s.stab = 0.16; s.cues.push("knife"); if (close) { const d = nd || 1; hurt(s, close, s.mode === "endless" ? 3.4 + s.round * 0.25 : 3.4, ((close.x - s.x) / d) * 120, ((close.y - s.y) / d) * 120, "knife"); } }
  if (i.key === "KeyG") throwBomb(s, byHand ? i.mx + view.cx : s.x + Math.cos(s.aim) * (near ? Math.min(110, nd) : 80), byHand ? i.my + view.cy : s.y + Math.sin(s.aim) * (near ? Math.min(110, nd) : 80));
  if ((byHand ? i.held || s.left > 0 : i.held || s.left > 0 || (near && on && nd < 150 && auto)) && s.cool <= 0 && s.reload <= 0) { if (h.ammo > 0) shoot(s); if (h.ammo <= 0) load(); }
  if (i.hit && h.ammo <= 0 && h.spare <= 0 && h.id !== "pistol") s.cues.push("empty");

  // E.
  const o = offer(s);
  s.prompt = o ? o.p : null;
  if (o && i.use) { if (o.hold) { s.hold += dt; if (s.hold >= o.hold) { s.hold = 0; o.go(); } } else if (!s.used) o.go(); s.used = 1; } else { s.hold = 0; if (!i.use) s.used = 0; }

  // Grenades in the air, and on the floor.
  for (const b of s.thrown) { b.t -= dt; if (b.z > 0 || b.vz > 0) { b.vz -= 330 * dt; b.z = Math.max(0, b.z + b.vz * dt); const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (solid(s.arena, nx, b.y, 2)) b.vx *= -0.4; else b.x = nx; if (solid(s.arena, b.x, ny, 2)) b.vy *= -0.4; else b.y = ny; if (b.z === 0) { if (Math.abs(b.vz) > 60) { b.vz *= -0.35; s.cues.push("clink"); } else b.vz = 0; b.vx *= 0.4; b.vy *= 0.4; } } if (b.t <= 0) boom(s, b.x, b.y); }
  s.thrown = s.thrown.filter((b) => b.t > 0);

  voices(s, dt);

  // They come in ones and twos.
  if (s.wait > 0) s.wait -= dt;
  else if (s.due > 0) { const up = s.zeds.length; if (up < (s.dogs ? 7 : MOST_UP)) { const n = Math.min(s.due, 1 + Math.floor(r() * (1 + s.round / 4)), MOST_UP - up); for (let k = 0; k < n; k++) send(s); s.due -= n; s.wait = s.dogs ? 0.9 : Math.max(0.3, (s.mode === "endless" ? 1.25 : 0.92) - s.round * 0.06); } else s.wait = 0.4; }
  else if (!s.zeds.length) {
    if (!s.calm) { s.calm = 0.001; s.cues.push("roundend"); if (s.mode === "basic" && s.hp < s.most) { s.hp += 1; s.cues.push("heart"); } }
    s.calm += dt;
    if (s.mode === "basic" && s.round - s.first >= NIGHT - 1) { s.won = 0.001; s.cues.push("win"); say(s, "morning"); return; }
    if (s.calm > (s.mode === "endless" ? 5.5 : 1.4)) begin(s, s.round + 1);
  }
  s.flood -= dt;
  if (s.flood <= 0) { flood(s.arena, s.nav, s.x, s.y); s.flood = 0.14; }
  if (s.due <= 0 && s.zeds.length <= 3 && s.zeds.length) s.quiet += dt; else s.quiet = 0;
  // The last few don't dawdle. A crawler can't help it, and it doesn't last for ever.
  if (s.quiet > 7) for (const z of s.zeds) z.mad = true;
  if (s.quiet > 45) for (const z of s.zeds) if (z.crawl) { hurt(s, z, 999, 0, 0, "blast"); break; }
  for (const z of s.zeds) walk(s, z, dt);
  if (s.dead) return;
  for (let a = 0; a < s.zeds.length; a++) for (let b = a + 1; b < s.zeds.length; b++) { const p = s.zeds[a], q = s.zeds[b], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d > 0.1 && d < 12 && p.enter <= 0 && q.enter <= 0) {
    // Whoever's nearer you gets the right of way. If they gave way to each other the same, two of them could stand in a gap for ever.
    const m = ((12 - d) / d) * 0.44, first = s.nav.dist[cellOf(s.arena, s.nav, p.x, p.y)] <= s.nav.dist[cellOf(s.arena, s.nav, q.x, q.y)] ? 0.2 : 0.8;
    slide(s, p, dx * m * first, dy * m * first, 4); slide(s, q, -dx * m * (1 - first), -dy * m * (1 - first), 4);
  } }
  for (const b of s.shots) {
    for (let k = 0; k < 2 && b.life > 0; k++) {
      b.x += (b.vx * dt) / 2; b.y += (b.vy * dt) / 2;
      if (solid(s.arena, b.x, b.y, 1)) { b.life = 0; s.struck.push({ x: b.x, y: b.y - 17, t: 0, hit: false, a: Math.atan2(b.vy, b.vx), blue: b.bench }); puff(s.bits, r, 3, b.x, b.y - 16, ["#ffe6a8", "#c8b898"], { v: 40, life: 0.25 }); break; }
      for (const z of s.zeds) {
        if (z.hp <= 0 || z.enter > 0.3 || Math.abs(b.x - z.x) > 9 || Math.abs(b.y - z.y) > 9 || b.hit.includes(z)) continue;
        b.hit.push(z); s.struck.push({ x: b.x, y: b.y - 17, t: 0, hit: true, a: Math.atan2(b.vy, b.vx), blue: b.bench }); if (b.bench) z.glow = 0.9; hurt(s, z, b.dmg, b.vx * 0.12, b.vy * 0.12, "shot");
        if (z.hp > 0 && z.hp < z.full * 0.5 && r() < 0.035) legs(s, z);
        b.left -= 1; b.dmg *= 0.75; if (b.left <= 0) { b.life = 0; break; }
      }
    }
    b.life -= dt;
  }
  s.shots = s.shots.filter((b) => b.life > 0);
  s.zeds = s.zeds.filter((z) => z.hp > 0);
  for (const d of s.drops) { d.t += dt; if (Math.hypot(d.x - s.x, d.y - s.y) < 17) { d.t = 99; pick(s, d); } }
  s.drops = s.drops.filter((d) => d.t < 14);
  s.saved = s.points;
}
function pick(s: Horde, d: Drop): void {
  const up = (t: string, c = "#ffe080") => pop(s, s.x, s.y - 48, t, c);
  s.cues.push(d.kind === "heart" ? "heart" : d.kind === "coffee" ? "sip" : "powerup");
  if (d.kind === "coffee") { s.buzz = 9; up("Coffee"); }
  else if (d.kind === "heart") { s.hp = Math.min(s.most, s.hp + 1); up("+1", "#ff9a88"); }
  else if (d.kind === "mags") { for (const h of s.guns) { h.ammo = magOf(h); h.spare = spareOf(h); } s.reload = 0; s.bombs = MOST_BOMBS; up("Full mags"); say(s, "mags"); }
  else if (d.kind === "oneshot") { s.one = 18; up("One shot"); say(s, "oneshot"); }
  else if (d.kind === "double") { s.double = 25; up("Double time"); say(s, "double"); }
  else if (d.kind === "boards") { for (const g of s.gaps) { g.boards = BOARDS; g.shake = 0.3; } pay(s, 200); s.cues.push("hammer"); up("Boarded up"); }
  else { s.flash = 0.3; s.shake = 10; s.cues.push("alarm"); up("Scram", "#8fd0ff"); say(s, "scram"); for (const z of s.zeds) if (z.hp > 0) kill(s, z, s.rnd() < 0.5 ? -1 : 1, "scram"); pay(s, 400); s.blasts.push({ x: s.x, y: s.y, t: 0, r: 220 }); }
}
function walk(s: Horde, z: Zed, dt: number): void {
  if (z.hp <= 0) return;
  z.hurt = Math.max(0, z.hurt - dt); z.glow = Math.max(0, z.glow - dt); z.bite = Math.max(0, z.bite - dt);
  const g = z.gap >= 0 ? s.gaps[z.gap] : null;
  if (g && g.boards > 0) {
    // Behind the boards, pulling them off one at a time.
    z.enter = 0.6; z.tear += dt; z.walk += dt * 5; g.shake = Math.max(g.shake, 0.05);
    if (z.tear > 1.25) { z.tear = 0; g.boards -= 1; g.shake = 0.3; s.cues.push(there("crack", g.x - s.x, g.y - s.y)); puff(s.bits, s.rnd, 6, g.x, g.y - 12, ["#c89a5a", "#8a5a34"], { v: 50, life: 0.4, g: 160, up: 20 }); }
    return;
  }
  if (z.enter > 0) { z.enter -= dt; z.walk += dt * 9; if (z.enter <= 0) { z.gap = -1; z.px = z.x; z.py = z.y; } return; }
  const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 1, dog = z.kind === "dog";
  let tx = dx / d, ty = dy / d;
  if (d > 14 && !clear(s.arena, z.x, z.y, s.x, s.y, 4)) { const to = downhill(s.arena, s.nav, z.x, z.y); if (to) { const q = Math.hypot(to[0] - z.x, to[1] - z.y) || 1; tx = (to[0] - z.x) / q; ty = (to[1] - z.y) / q; } }
  else if (d > 40 && z.kind === "flank") { const px = -ty * z.side * 0.8, py = tx * z.side * 0.8; if (!solid(s.arena, z.x + (tx + px) * 8, z.y + (ty + py) * 8, 5)) { tx += px; ty += py; } else z.side = z.side === 1 ? -1 : 1; }
  else if (d > 40 && z.kind === "wander") { const w = Math.sin(s.t * 1.7 + z.full * 9) * 0.7; tx -= ty * w; ty += tx * w; }
  else if (dog && d > 30) { const w = Math.sin(s.t * 3 + z.full * 40) * 0.5; tx -= ty * w; ty += tx * w; }
  const l = Math.hypot(tx, ty) || 1, sp = (z.mad ? Math.max(z.v, z.crawl ? 40 : 66) : z.v) * (z.hurt > 0 ? 0.35 : 1);
  let gone: number;
  if (z.climb > 0) {
    // Over the furniture. There's nowhere it can't get to you, so there's no round that waits for ever.
    z.climb -= dt; gone = sp * dt;
    const floor = (x: number, y: number) => s.arena.walk.some((w) => x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h);
    // Straight at you, if it's floor all the way with only furniture on it. Round by the door if there's a wall.
    let over = true;
    for (let q = 8; q < d && over; q += 8) over = floor(z.x + (dx / d) * q, z.y + (dy / d) * q);
    const to = over ? null : (downhill(s.arena, s.nav, z.x, z.y) ?? firm(s.arena, s.nav, z.x, z.y)), hd = to ? Math.hypot(to[0] - z.x, to[1] - z.y) || 1 : d;
    // Every one of those is somewhere it can stand, so it's allowed to clip the corner getting there.
    const go = to || over ? Math.min(gone, to ? hd : gone) / hd : 0;
    z.x += (to ? to[0] - z.x : dx) * go; z.y += (to ? to[1] - z.y : dy) * go;
    if (z.climb <= 0 && solid(s.arena, z.x, z.y, 4)) z.climb = 0.1;
  } else {
    gone = slide(s, z, (tx / l) * sp * dt + z.kx * dt, (ty / l) * sp * dt + z.ky * dt, 4);
    z.stuck += dt;
    if (z.stuck > 1.4) { if (d > 14 && Math.hypot(z.x - z.px, z.y - z.py) < 7) { z.climb = 0.8; s.cues.push(there("groan", z.x - s.x, z.y - s.y)); } z.stuck = 0; z.px = z.x; z.py = z.y; }
  }
  z.kx *= Math.exp(-9 * dt); z.ky *= Math.exp(-9 * dt); z.walk += gone / (dog ? 5 : 2.7); z.face = facing(tx, ty);
  if (d < 14 && s.safe <= 0) { z.bite = 0.3; z.kx = -tx * 90; z.ky = -ty * 90; bitten(s, tx, ty); }
}
export function ending(s: Horde): Over {
  if (s.mode === "basic") { const where = s.arena.room === "gate" ? "the lot" : s.arena.room === "cafe" ? "the cafe" : s.arena.room === "corridor" ? "the main hall" : s.arena.room === "engineering" ? "Engineering" : s.arena.room === "maintenance" ? "Maintenance" : `the ${s.arena.name.toLowerCase()}`; return s.won ? { score: s.kills + 20, head: "Morning", line: `Six o'clock. You held ${where} all night and put ${s.kills} back to bed. Twenty more for seeing the sun.` } : { score: s.kills, head: `Until ${hourOf(s)}`, line: `You held ${where} for ${s.round - s.first + 1} of the ${NIGHT} hours, and put ${s.kills} back to bed.` }; }
  const lmg = s.guns.some((q) => q.id === "lmg"), hall = s.doors.some((d) => d.open && d.power), next = !s.opened ? "Doors cost 750. Start with Engineering or the break room." : !s.power ? "Next time, get to the lock board in Maintenance and put the power on." : !hall ? "The power's on, so the reactor hall opens for 2000. The LMG is in there." : !lmg ? "The LMG is on the crane in the reactor hall, for 3500." : !s.guns.some((q) => q.bench) ? "The bench in the reactor hall loads any gun with uranium, for 5000." : "You had the lot open. It only gets worse from there.";
  return { score: s.kills, head: `Round ${s.round}`, line: `${s.kills} down, ${s.opened} door${s.opened === 1 ? "" : "s"} opened, ${s.earned.toLocaleString("en-US")} points earned. ${next}`, best: { id: "horde:endless", n: s.round, what: "round" } };
}
export const roomOf = (s: Horde) => roomAt(s.x, s.y);
