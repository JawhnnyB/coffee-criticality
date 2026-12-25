/**
 * HORDE.CAB. The other night shift: zombies come through the plant's own doors, and you hold the floor.
 *
 * It's played in the real rooms (roomAtlas.ts for the picture, content.ts for what stops you), so everything you can
 * see you can hide behind, and there's nowhere you can be stood that you can't walk out of. They find their way on a
 * grid laid over the same furniture, which is why one of them can't be stuck behind a cabinet while the round waits.
 */
import { TUNE } from "../cabLevels";
import { ROOMS, type Rect, type RoomId } from "../content";
import { DEFAULT_PLAYER_LOOK, type PlayerLook } from "../artSpec";
import { PAL } from "../palette";
import { drawHallReactor, drawLaggedPipe, type HallState } from "../hallPlant";
import { tintA6 } from "../pixel";
import { ROOM_ATLAS } from "../roomAtlas";
import { HORDE, SRC } from "./art";
import { type Base, type Bit, type Cab, type G, type In, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, pic, puff, put, stepBits, stepPops, wash, words } from "./kit";

export type GunId = "pistol" | "pump" | "db" | "ak" | "m16" | "lmg";
export type ZedKind = "chase" | "flank" | "rush" | "wander";
interface Gun { name: string; dmg: number; pellets: number; every: number; spread: number; mag: number; reload: number; slow: number; kick: number; sound: string; len: number }
export const GUNS: Record<GunId, Gun> = {
  pistol: { name: "Pistol", dmg: 1.1, pellets: 1, every: 0.22, spread: 0.04, mag: 12, reload: 0.85, slow: 1, kick: 1, sound: "pistol", len: 14 },
  pump: { name: "Pump", dmg: 0.8, pellets: 6, every: 0.78, spread: 0.24, mag: 6, reload: 1.5, slow: 0.95, kick: 3, sound: "shotgun", len: 26 },
  db: { name: "Double", dmg: 1, pellets: 9, every: 0.34, spread: 0.32, mag: 2, reload: 1.15, slow: 0.95, kick: 4, sound: "shotgun", len: 24 },
  ak: { name: "Rifle", dmg: 1.25, pellets: 1, every: 0.118, spread: 0.1, mag: 30, reload: 1.45, slow: 0.92, kick: 1.4, sound: "rifle", len: 28 },
  m16: { name: "Carbine", dmg: 1.4, pellets: 1, every: 0.13, spread: 0.05, mag: 30, reload: 1.35, slow: 0.95, kick: 1.2, sound: "rifle", len: 28 },
  lmg: { name: "Heavy", dmg: 1.25, pellets: 1, every: 0.095, spread: 0.13, mag: 80, reload: 2.8, slow: 0.78, kick: 1.6, sound: "rifle", len: 32 },
};
export const ORDER: GunId[] = ["pistol", "pump", "db", "ak", "m16", "lmg"];

// ---------------------------------------------------------------------------------------------------------------------
// Where it's played

export interface Arena {
  room: RoomId;
  name: string;
  /** The floor you can use. */
  area: Rect;
  start: { x: number; y: number };
  /** Where they come in, and from which side. */
  doors: { x: number; y: number; dx: number; dy: number }[];
  boxes: Rect[];
}
const PLACES: { room: RoomId; name: string; start: [number, number]; area?: Rect; doors?: [number, number, number, number][] }[] = [
  { room: "gate", name: "The lot", start: [420, 236], area: { x: 206, y: 140, w: 430, h: 212 }, doors: [[212, 176, -1, 0], [630, 176, 1, 0], [384, 346, 0, 1], [420, 146, 0, -1], [214, 310, -1, 0], [628, 316, 1, 0]] },
  { room: "cafe", name: "The cafe", start: [170, 172] },
  { room: "corridor", name: "Main hall", start: [192, 150] },
  { room: "control", name: "Control room", start: [200, 180] },
  { room: "engineering", name: "Engineering", start: [200, 206] },
  { room: "breakroom", name: "Break room", start: [130, 186] },
  { room: "reactor", name: "Reactor hall", start: [180, 206] },
  { room: "maintenance", name: "Maintenance", start: [200, 184] },
];
const WALL = 70;
export const ARENAS: Arena[] = PLACES.map((p) => {
  const room = ROOMS[p.room], area = p.area ?? { x: 8, y: WALL, w: room.w - 16, h: room.h - WALL - 12 };
  const boxes: Rect[] = room.props.filter((q) => q.block !== false).flatMap((q) => q.hit ?? [q.rect]).filter((b) => b.x < area.x + area.w && b.x + b.w > area.x && b.y < area.y + area.h && b.y + b.h > area.y);
  const doors = (p.doors ?? room.doors.map((d): [number, number, number, number] => {
    const cx = d.rect.x + d.rect.w / 2, cy = d.rect.y + d.rect.h / 2;
    if (d.rect.w > d.rect.h) return cy < 40 ? [cx, area.y + 9, 0, -1] : [cx, area.y + area.h - 9, 0, 1];
    return cx < 40 ? [area.x + 10, cy, -1, 0] : [area.x + area.w - 10, cy, 1, 0];
  })).map(([x, y, dx, dy]) => ({ x, y, dx, dy }));
  return { room: p.room, name: p.name, area, start: { x: p.start[0], y: p.start[1] }, doors, boxes };
});

const CELL = 8;
export interface Nav { cols: number; rows: number; free: Uint8Array; dist: Int16Array }
/** Is there furniture within r of here, or a wall? */
export function solid(a: Arena, x: number, y: number, r: number): boolean {
  if (x < a.area.x + r || x > a.area.x + a.area.w - r || y < a.area.y + r * 0.6 || y > a.area.y + a.area.h - r * 0.6) return true;
  for (const b of a.boxes) if (x + r > b.x && x - r < b.x + b.w && y + r * 0.7 > b.y && y - r * 0.7 < b.y + b.h) return true;
  return false;
}
export function navOf(a: Arena): Nav {
  const cols = Math.ceil(a.area.w / CELL), rows = Math.ceil(a.area.h / CELL), free = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) free[j * cols + i] = solid(a, a.area.x + i * CELL + 4, a.area.y + j * CELL + 4, 5) ? 0 : 1;
  return { cols, rows, free, dist: new Int16Array(cols * rows) };
}
const cellOf = (a: Arena, n: Nav, x: number, y: number) => clamp(Math.floor((y - a.area.y) / CELL), 0, n.rows - 1) * n.cols + clamp(Math.floor((x - a.area.x) / CELL), 0, n.cols - 1);
/** How far everywhere is from you, going round things. */
export function flood(a: Arena, n: Nav, x: number, y: number): void {
  n.dist.fill(32000);
  const q: number[] = [], at = cellOf(a, n, x, y), sx = at % n.cols, sy = Math.floor(at / n.cols);
  for (let r = 0; r < 4 && !q.length; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const cx = sx + i, cy = sy + j;
    if (cx >= 0 && cy >= 0 && cx < n.cols && cy < n.rows && n.free[cy * n.cols + cx]) { n.dist[cy * n.cols + cx] = 0; q.push(cy * n.cols + cx); }
  }
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % n.cols, cy = Math.floor(c / n.cols);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const nx = cx + i, ny = cy + j;
      if ((!i && !j) || nx < 0 || ny < 0 || nx >= n.cols || ny >= n.rows || !n.free[ny * n.cols + nx]) continue;
      if (i && j && (!n.free[cy * n.cols + nx] || !n.free[ny * n.cols + cx])) continue;
      const d = n.dist[c] + (i && j ? 14 : 10);
      if (d < n.dist[ny * n.cols + nx]) { n.dist[ny * n.cols + nx] = d; q.push(ny * n.cols + nx); }
    }
  }
}
/** The next square on the way to you. */
function downhill(a: Arena, n: Nav, x: number, y: number): [number, number] | null {
  let c = cellOf(a, n, x, y), cx = c % n.cols, cy = Math.floor(c / n.cols), best = n.free[c] ? n.dist[c] : 32001, to = -1;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const nx = cx + i, ny = cy + j;
    if ((!i && !j) || nx < 0 || ny < 0 || nx >= n.cols || ny >= n.rows || !n.free[ny * n.cols + nx]) continue;
    if (i && j && n.free[c] && (!n.free[cy * n.cols + nx] || !n.free[ny * n.cols + cx])) continue;
    if (n.dist[ny * n.cols + nx] < best) { best = n.dist[ny * n.cols + nx]; to = ny * n.cols + nx; }
  }
  if (to < 0) return null;
  c = to; cx = c % n.cols; cy = Math.floor(c / n.cols);
  return [a.area.x + cx * CELL + 4, a.area.y + cy * CELL + 4];
}
export function clear(a: Arena, x0: number, y0: number, x1: number, y1: number, r: number): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
  for (let i = 1; i < n; i++) if (solid(a, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r)) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------
// The shift

export interface Zed { x: number; y: number; hp: number; full: number; v: number; kind: ZedKind; hurt: number; walk: number; side: 1 | -1; enter: number; ox: number; oy: number; bite: number; face: "left" | "right" | "up" | "down"; kx: number; ky: number; mad: boolean; /** How long it's been getting nowhere, and how long it's climbing for because of that. */ stuck: number; climb: number; /** Where it was when it last looked. */ px: number; py: number }
interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; life: number }
interface Fall { x: number; y: number; t: number; kind: ZedKind; dir: number }
interface Drop { x: number; y: number; kind: "coffee" | "heart"; t: number }
export interface Horde extends Base {
  arena: Arena; nav: Nav; rnd: Rnd;
  x: number; y: number; hp: number; safe: number; walk: number; face: "left" | "right" | "up" | "down"; aim: number; kick: number;
  gun: GunId; owned: GunId[]; ammo: number; reload: number; cool: number; buzz: number;
  round: number; due: number; wait: number; next: number; quiet: number; kills: number; banner: number; news: string;
  zeds: Zed[]; shots: Shot[]; falls: Fall[]; drops: Drop[]; bits: Bit[]; pops: Pop[]; flash: number; flood: number; dead: number; saw: number;
}
export const HEARTS = 6;
const W = 320, H = 192;
const KINDS: ZedKind[] = ["chase", "flank", "rush", "wander"];
export const crowd = (round: number) => 4 + round * 3;

function open(s: Horde, round: number): void {
  s.round = round;
  s.due = crowd(round);
  s.wait = 1.7;
  s.quiet = 0;
  s.banner = 2.1;
  s.cues.push("round");
  const g = ORDER[Math.min(ORDER.length, round) - 1];
  s.news = "";
  if (!s.owned.includes(g)) {
    s.owned.push(g);
    s.gun = g;
    s.ammo = GUNS[g].mag;
    s.reload = 0;
    s.news = GUNS[g].name;
  }
}
function send(s: Horde): void {
  const r = s.rnd, far = s.arena.doors.filter((d) => Math.hypot(d.x - s.x, d.y - s.y) > 60), d = (far.length ? far : s.arena.doors)[Math.floor(r() * (far.length || s.arena.doors.length))];
  const kind = KINDS[Math.min(3, Math.floor(r() * (1 + s.round / 2.4)))], q = s.round;
  const hp = kind === "rush" ? 0.9 + q * 0.34 : kind === "wander" ? 2 + q * 0.85 : 1.1 + q * 0.5;
  const v = kind === "rush" ? 46 + q * 4.6 : kind === "wander" ? 21 + q * 2 : 28 + q * 3.4;
  const j = (r() - 0.5) * 22;
  s.zeds.push({ x: clamp(d.x + (d.dy ? j : 0), s.arena.area.x + 10, s.arena.area.x + s.arena.area.w - 10), y: d.y + (d.dx ? j : 0), hp, full: hp, v: v * (0.92 + r() * 0.16), kind, hurt: 0, walk: r() * 8, side: r() < 0.5 ? 1 : -1, enter: 0.55, ox: d.dx * 22, oy: d.dy * 22, bite: 0, face: "down", kx: 0, ky: 0, mad: false, stuck: 0, climb: 0, px: d.x, py: d.y });
  if (r() < 0.3) s.cues.push("groan");
}
const facing = (x: number, y: number): "left" | "right" | "up" | "down" => (Math.abs(x) > Math.abs(y) * 0.9 ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down");
function slide(s: Horde, o: { x: number; y: number }, dx: number, dy: number, r: number): number {
  const x = o.x, y = o.y;
  if (!solid(s.arena, x + dx, y + dy, r)) { o.x += dx; o.y += dy; }
  else if (!solid(s.arena, x + dx, y, r)) o.x += dx;
  else if (!solid(s.arena, x, y + dy, r)) o.y += dy;
  return Math.hypot(o.x - x, o.y - y);
}
function shoot(s: Horde): void {
  const g = GUNS[s.gun], tip = 13;
  for (let i = 0; i < g.pellets; i++) {
    const a = s.aim + (s.rnd() + s.rnd() - 1) * g.spread, v = 360 * (0.94 + s.rnd() * 0.12);
    s.shots.push({ x: s.x + Math.cos(s.aim) * 4, y: s.y + Math.sin(s.aim) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: g.dmg, life: g.pellets > 1 ? 0.36 : 0.62 });
  }
  s.ammo -= 1;
  s.cool = g.every * (s.buzz > 0 ? 0.72 : 1);
  s.kick = 1;
  s.flash = 0.06;
  s.shake = Math.max(s.shake, g.kick * 0.5);
  s.cues.push(g.sound);
  if (s.gun === "pump") s.cues.push("pump");
  // A spent case.
  s.bits.push({ x: s.x + Math.cos(s.aim) * tip * 0.4, y: s.y - 18, vx: -Math.sin(s.aim) * 30 + (s.rnd() - 0.5) * 20, vy: -50 - s.rnd() * 30, g: 260, life: 0.45, max: 0.45, c: "#e8c450", s: 2 });
}

export const horde: Cab<Horde> = {
  id: "horde",
  title: "Horde",
  w: W,
  h: H,
  how: [["Walk", "WASD, the arrows, or the pad"], ["Aim and fire", "point and hold. On the pad it aims for you"], ["Hold the floor", "they only come through the doors"]],
  pad: true,
  // Every room it can be in, so the next one is never a black screen with something walking about in it.
  art: [SRC("horde"), SRC("zeds"), "/art/gen/sprites/player_move.png", ...ARENAS.map((a) => ROOM_ATLAS[a.room]?.src).filter((q): q is string => !!q)],
  fresh({ level, rnd, day }) {
    const arena = ARENAS[Math.floor(rnd() * ARENAS.length)], from = TUNE.hordeStartRound[level - 1];
    void day;
    const s: Horde = {
      ...base(), arena, nav: navOf(arena), rnd, x: arena.start.x, y: arena.start.y, hp: HEARTS, safe: 0, walk: 0, face: "down", aim: Math.PI / 2, kick: 0,
      gun: "pistol", owned: ORDER.slice(0, Math.max(1, from - 1)), ammo: GUNS.pistol.mag, reload: 0, cool: 0, buzz: 0,
      round: from, due: 0, wait: 0, next: 0, quiet: 0, kills: 0, banner: 0, news: "", zeds: [], shots: [], falls: [], drops: [], bits: [], pops: [], flash: 0, flood: 0, dead: 0, saw: 0,
    };
    // A later level starts in a later round, so it starts with what you'd have picked up on the way.
    s.gun = s.owned[s.owned.length - 1];
    s.ammo = GUNS[s.gun].mag;
    open(s, from);
    return s;
  },
  step(s, i, dt) {
    s.t += dt;
    s.shake = Math.max(0, s.shake - dt * 14);
    s.flash = Math.max(0, s.flash - dt);
    s.kick = Math.max(0, s.kick - dt * 9);
    stepBits(s.bits, dt);
    stepPops(s.pops, dt);
    for (const f of s.falls) f.t += dt;
    s.falls = s.falls.filter((f) => f.t < 1.6);
    if (s.dead > 0) {
      s.dead += dt;
      if (s.dead > 1.9 && !s.over) s.over = { score: s.kills, head: `Round ${s.round}`, line: `You put ${s.kills} back to bed in ${s.arena.name === "The lot" || s.arena.name === "The cafe" || s.arena.name === "Main hall" ? s.arena.name.toLowerCase().replace("main", "the main") : `the ${s.arena.name.toLowerCase()}`.replace("the engineering", "Engineering").replace("the maintenance", "Maintenance")}.` };
      return;
    }
    s.safe = Math.max(0, s.safe - dt);
    s.cool = Math.max(0, s.cool - dt);
    s.buzz = Math.max(0, s.buzz - dt);
    s.banner = Math.max(0, s.banner - dt);
    const g = GUNS[s.gun];
    if (s.reload > 0) {
      s.reload -= dt * (s.buzz > 0 ? 1.4 : 1);
      if (s.reload <= 0) { s.ammo = g.mag; s.cues.push("ready"); }
    }
    // Swap, or reload.
    if (i.key) {
      const n = /^Digit([1-6])$/.exec(i.key), at = s.owned.indexOf(s.gun);
      const to = n ? ORDER[Number(n[1]) - 1] : i.key === "KeyQ" ? s.owned[(at + 1) % s.owned.length] : null;
      if (to && s.owned.includes(to) && to !== s.gun) { s.gun = to; s.ammo = GUNS[to].mag; s.reload = 0.25; s.cues.push("ready"); }
      if (i.key === "KeyR" && s.reload <= 0 && s.ammo < GUNS[s.gun].mag) { s.reload = GUNS[s.gun].reload; s.cues.push("reload"); }
    }
    const [cx, cy] = camera(s);
    // Who's nearest that you could hit: what it aims at when you haven't got a pointer.
    let near: Zed | null = null, nd = 190;
    for (const z of s.zeds) {
      const d = Math.hypot(z.x - s.x, z.y - s.y);
      if (d < nd && z.enter <= 0.2 && clear(s.arena, s.x, s.y, z.x, z.y, 1)) { near = z; nd = d; }
    }
    const byHand = i.pointer && i.on;
    let on = false;
    if (byHand) s.aim = Math.atan2(i.my + cy - (s.y - 17), i.mx + cx - s.x);
    else if (near) {
      // It turns your head for you, but it takes a moment. A mouse is quicker than that.
      const to = Math.atan2(near.y - s.y, near.x - s.x), by = Math.atan2(Math.sin(to - s.aim), Math.cos(to - s.aim));
      s.aim += clamp(by, -5 * dt, 5 * dt);
      on = Math.abs(by) < 0.22;
    }
    const v = 84 * g.slow * (s.buzz > 0 ? 1.18 : 1), len = Math.hypot(i.ax, i.ay);
    let went = 0;
    if (len > 0.15) {
      const k = Math.min(1, len) / len;
      went = slide(s, s, i.ax * k * v * dt, i.ay * k * v * dt, 6);
      s.walk += went / 3;
      if (Math.floor(s.walk / 4) !== Math.floor((s.walk - went / 3) / 4) && s.rnd() < 0.5) puff(s.bits, s.rnd, 1, s.x, s.y, ["#c8b898"], { v: 8, life: 0.3, up: 6 });
    }
    s.face = byHand || near ? facing(Math.cos(s.aim), Math.sin(s.aim)) : len > 0.15 ? facing(i.ax, i.ay) : s.face;
    if (!byHand && !near && len > 0.15) s.aim = Math.atan2(i.ay, i.ax);
    // On the pad it fires for you when there's something to fire at.
    if ((byHand ? i.held : i.held || (near && on && nd < 150 && i.pointer)) && s.cool <= 0 && s.reload <= 0) {
      if (s.ammo > 0) shoot(s);
      if (s.ammo <= 0) { s.reload = g.reload; s.cues.push("reload"); }
    }
    // They come in ones and twos.
    if (s.wait > 0) s.wait -= dt;
    else if (s.due > 0) {
      const n = Math.min(s.due, 1 + Math.floor(s.rnd() * (1 + s.round / 4)));
      for (let k = 0; k < n; k++) send(s);
      s.due -= n;
      s.wait = Math.max(0.3, 0.92 - s.round * 0.06);
    } else if (!s.zeds.length) {
      if (s.hp < HEARTS) { s.hp += 1; s.cues.push("heart"); }
      open(s, s.round + 1);
    }
    s.flood -= dt;
    if (s.flood <= 0) { flood(s.arena, s.nav, s.x, s.y); s.flood = 0.12; }
    // The last few don't dawdle.
    if (s.due <= 0 && s.zeds.length <= 3 && s.zeds.length) s.quiet += dt;
    if (s.quiet > 7) for (const z of s.zeds) z.mad = true;
    for (const z of s.zeds) {
      z.hurt = Math.max(0, z.hurt - dt);
      z.bite = Math.max(0, z.bite - dt);
      if (z.enter > 0) { z.enter -= dt; z.walk += dt * 9; continue; }
      const dx = s.x - z.x, dy = s.y - z.y, d = Math.hypot(dx, dy) || 1;
      let tx = dx / d, ty = dy / d;
      if (d > 14 && !clear(s.arena, z.x, z.y, s.x, s.y, 4)) {
        const to = downhill(s.arena, s.nav, z.x, z.y);
        if (to) { const q = Math.hypot(to[0] - z.x, to[1] - z.y) || 1; tx = (to[0] - z.x) / q; ty = (to[1] - z.y) / q; }
      } else if (d > 40 && z.kind === "flank") { const px = -ty * z.side * 0.8, py = tx * z.side * 0.8; if (!solid(s.arena, z.x + (tx + px) * 8, z.y + (ty + py) * 8, 5)) { tx += px; ty += py; } else z.side = z.side === 1 ? -1 : 1; }
      else if (d > 40 && z.kind === "wander") { const w = Math.sin(s.t * 1.7 + z.full * 9) * 0.7; tx -= ty * w; ty += tx * w; }
      const l = Math.hypot(tx, ty) || 1, sp = (z.mad ? Math.max(z.v, 66) : z.v) * (z.hurt > 0 ? 0.35 : 1);
      let gone: number;
      if (z.climb > 0) {
        // Over the furniture. There's nowhere it can't get to you, so there's no round that waits for ever.
        z.climb -= dt; gone = sp * dt;
        z.x = clamp(z.x + (dx / d) * gone, s.arena.area.x + 4, s.arena.area.x + s.arena.area.w - 4); z.y = clamp(z.y + (dy / d) * gone, s.arena.area.y + 3, s.arena.area.y + s.arena.area.h - 3);
        if (z.climb <= 0 && solid(s.arena, z.x, z.y, 4)) z.climb = 0.1;
      } else {
        gone = slide(s, z, (tx / l) * sp * dt + z.kx * dt, (ty / l) * sp * dt + z.ky * dt, 4);
        z.stuck += dt;
        if (z.stuck > 1.4) { if (d > 14 && Math.hypot(z.x - z.px, z.y - z.py) < 7) { z.climb = 0.8; s.cues.push("groan"); } z.stuck = 0; z.px = z.x; z.py = z.y; }
      }
      z.kx *= Math.exp(-9 * dt);
      z.ky *= Math.exp(-9 * dt);
      z.walk += gone / 2.7;
      z.face = facing(tx, ty);
      if (d < 14 && s.safe <= 0) {
        s.hp -= 1;
        s.safe = 0.9;
        z.bite = 0.3;
        s.shake = 5;
        s.cues.push("hurt");
        slide(s, s, tx * 10, ty * 10, 6);
        z.kx = -tx * 90;
        z.ky = -ty * 90;
        puff(s.bits, s.rnd, 8, s.x, s.y - 18, ["#e0483a", "#f08070"], { v: 60, life: 0.4, g: 160 });
        if (s.hp <= 0) { s.dead = dt; s.cues.push("lose"); return; }
      }
    }
    for (let a = 0; a < s.zeds.length; a++) for (let b = a + 1; b < s.zeds.length; b++) {
      const p = s.zeds[a], q = s.zeds[b], dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 12 && p.enter <= 0 && q.enter <= 0) { const m = ((12 - d) / d) * 0.22; slide(s, p, dx * m, dy * m, 4); slide(s, q, -dx * m, -dy * m, 4); }
    }
    for (const b of s.shots) {
      for (let k = 0; k < 2 && b.life > 0; k++) {
        b.x += (b.vx * dt) / 2;
        b.y += (b.vy * dt) / 2;
        if (solid(s.arena, b.x, b.y, 1)) { b.life = 0; puff(s.bits, s.rnd, 3, b.x, b.y - 16, ["#ffe6a8", "#c8b898"], { v: 40, life: 0.25 }); s.saw += 1; break; }
        for (const z of s.zeds) {
          if (z.hp <= 0 || Math.abs(b.x - z.x) > 9 || Math.abs(b.y - z.y) > 9) continue;
          z.hp -= b.dmg;
          z.hurt = 0.12;
          b.life = 0;
          z.kx += b.vx * 0.12;
          z.ky += b.vy * 0.12;
          puff(s.bits, s.rnd, 3, z.x, z.y - 18, ["#a8d070", "#6e9a48"], { v: 50, life: 0.35, g: 120 });
          if (z.hp <= 0) {
            s.kills += 1;
            s.falls.push({ x: z.x, y: z.y, t: 0, kind: z.kind, dir: b.vx < 0 ? -1 : 1 });
            s.cues.push("drop");
            if (s.kills % 10 === 0) s.pops.push({ x: z.x, y: z.y - 44, t: 0, text: String(s.kills), c: "#ffe080", k: 2 });
            const luck = s.rnd();
            if (luck < 0.05) s.drops.push({ x: z.x, y: z.y, kind: "coffee", t: 0 });
            else if (luck < 0.1 && s.hp < HEARTS) s.drops.push({ x: z.x, y: z.y, kind: "heart", t: 0 });
          } else s.cues.push("thud");
          break;
        }
      }
      b.life -= dt;
    }
    s.shots = s.shots.filter((b) => b.life > 0);
    s.zeds = s.zeds.filter((z) => z.hp > 0);
    for (const d of s.drops) {
      d.t += dt;
      if (Math.hypot(d.x - s.x, d.y - s.y) > 15) continue;
      d.t = 99;
      if (d.kind === "coffee") { s.buzz = 9; s.cues.push("sip"); s.pops.push({ x: s.x, y: s.y - 48, t: 0, text: "Coffee", c: "#ffe080", k: 2 }); }
      else { s.hp = Math.min(HEARTS, s.hp + 1); s.cues.push("heart"); s.pops.push({ x: s.x, y: s.y - 48, t: 0, text: "+1", c: "#ff9a88", k: 2 }); }
    }
    s.drops = s.drops.filter((d) => d.t < 12);
  },
  hud: (s) => [`Round ${s.round}`, s.reload > 0 ? `${GUNS[s.gun].name}: loading` : `${GUNS[s.gun].name} ${s.ammo}/${GUNS[s.gun].mag}`, `${s.kills} down`],
  extra: (s) => (s.owned.length > 1 ? [{ id: "gun", label: "Next gun", key: "KeyQ" }] : []),
  draw,
};

export function camera(s: Horde): [number, number] {
  const a = s.arena.area, r = ROOMS[s.arena.room], lot = s.arena.room === "gate";
  const x0 = lot ? a.x - 14 : 0, y0 = lot ? a.y - 50 : 0, x1 = lot ? a.x + a.w + 14 : r.w, y1 = lot ? a.y + a.h + 10 : r.h;
  return [Math.round(x1 - x0 <= W ? (x0 + x1 - W) / 2 : clamp(s.x - W / 2, x0, x1 - W)), Math.round(y1 - y0 <= H ? (y0 + y1 - H) / 2 : clamp(s.y - 16 - H / 2, y0, y1 - H))];
}
const SHEET: Record<ZedKind, number> = { chase: 0, flank: 1, rush: 2, wander: 3 };
const ROW = { down: 0, left: 1, right: 1, up: 2 };
let dark: HTMLCanvasElement | null = null;

function draw(g: G, s: Horde, o: { now: number; calm: boolean; look?: PlayerLook }): void {
  const [cx, cy] = camera(s), room = ROOMS[s.arena.room], spec = ROOM_ATLAS[s.arena.room], atlas = pic(spec.src), kit = pic(SRC("horde")), zeds = pic(SRC("zeds"));
  box(g, 0, 0, W, H, "#170e0a");
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.round(Math.sin(s.t * 91) * s.shake * 0.5), Math.round(Math.cos(s.t * 77) * s.shake * 0.4));
  g.translate(-cx, -cy);
  if (atlas) {
    const x = Math.max(0, cx - 4), y = Math.max(0, cy - 4), w = Math.min(room.w - x, W + 8), h = Math.min(room.h - y, H + 8);
    g.drawImage(atlas, x, y, w, h, x, y, w, h);
  }
  const things: { y: number; f: () => void }[] = [];
  const hall = s.arena.room === "reactor";
  if (atlas) for (const st of spec.stamps) {
    if (st.kind.startsWith("dome-") || st.x > cx + W + 8 || st.x + st.sw < cx - 8 || st.y > cy + H + 8 || st.y + st.sh < cy - 8) continue;
    const f = () => g.drawImage(atlas, st.sx, st.sy, st.sw, st.sh, st.x, st.y, st.sw, st.sh);
    if (st.kind === "rug" || st.kind === "mat") f();
    else things.push({ y: st.foot, f });
  }
  if (hall) {
    const st: HallState = { kind: "pwr", glow: 0.9, flow: 1, hot: true, tubeMark: false };
    things.push({ y: 112, f: () => drawLaggedPipe(g, 224, 99, 62, 10, "hot", 1, 1, s.t) }, { y: 176, f: () => drawLaggedPipe(g, 275, 104, 10, 72, "hot", 1, 1, s.t) }, { y: 128, f: () => drawLaggedPipe(g, 96, 115, 50, 10, "cold", 1, 1, s.t) }, { y: 144, f: () => drawHallReactor(g, { x: 144, y: 64, w: 81, h: 83 }, st, s.t) });
  }
  for (const d of s.drops) things.push({ y: d.y - 6, f: () => { if (d.t > 9 && Math.floor(d.t * 8) % 2) return; const q = HORDE[d.kind]; disc(g, d.x, d.y, 7, 2.5, "rgba(20,10,6,0.35)"); put(g, kit, q, Math.round(d.x - q[2] / 2), Math.round(d.y - q[3] - 2 + (o.calm ? 0 : Math.sin(d.t * 4) * 1.5))); } });
  for (const f of s.falls) things.push({ y: f.y - 2, f: () => {
    if (!zeds) return;
    const k = Math.min(1, f.t / 0.28), sx = SHEET[f.kind] * 256;
    g.save();
    g.globalAlpha = clamp((1.6 - f.t) * 2, 0, 1);
    g.translate(f.x, f.y);
    g.rotate(f.dir * k * k * 1.45);
    g.drawImage(f.t < 0.08 ? (wash(zeds, "#fff6dc") ?? zeds) : zeds, sx + 32, 192, 32, 64, -16, -63, 32, 64);
    g.restore();
  } });
  for (const z of s.zeds) things.push({ y: z.y + (z.climb > 0 ? 24 : 0), f: () => {
    const k = z.enter > 0 ? z.enter / 0.55 : 0, x = Math.round(z.x + z.ox * k), y = Math.round(z.y + z.oy * k), sx = SHEET[z.kind] * 256 + (Math.floor(z.walk) % 8) * 32, sy = ROW[z.face] * 64;
    disc(g, x, y - 1, 7, 2.5, "rgba(20,10,6,0.35)");
    const im = z.hurt > 0.06 ? wash(zeds, "#fff6dc") : zeds;
    if (!im) return;
    g.save();
    if (k > 0) g.globalAlpha = 1 - k * 0.8;
    // Over the top of a desk, it's up on the desk.
    g.translate(x, y + (z.bite > 0 ? -2 : 0) - (z.climb > 0 ? 9 + (o.calm ? 0 : Math.abs(Math.sin(s.t * 13)) * 3) : 0));
    if (z.face === "left") g.scale(-1, 1);
    g.drawImage(im, sx, sy, 32, 64, -16, -63, 32, 64);
    g.restore();
    if (z.hp < z.full && z.full > 2.4) { box(g, x - 8, y - 48, 16, 3, "#2a1610"); box(g, x - 7, y - 47, Math.round(14 * clamp(z.hp / z.full, 0, 1)), 1, "#e0483a"); }
    if (z.mad && Math.floor(s.t * 5) % 2) words(g, "!", x, y - 54, "#ff9a88");
  } });
  things.push({ y: s.y, f: () => you(g, s, o, kit) });
  for (const q of things.sort((a, b) => a.y - b.y)) q.f();
  for (const b of s.shots) { const v = Math.hypot(b.vx, b.vy) || 1; g.strokeStyle = "#ffe6a8"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(b.x - (b.vx / v) * 9, b.y - 17 - (b.vy / v) * 9); g.lineTo(b.x, b.y - 17); g.stroke(); }
  drawBits(g, s.bits);
  night(g, s, cx, cy);
  drawPops(g, s.pops);
  g.restore();
  for (let k = 0; k < HEARTS; k++) put(g, kit, k < s.hp ? HORDE.heart : HORDE.heart_off, 6 + k * 14, 6 + (k === s.hp - 1 && s.hp <= 2 && !o.calm ? Math.round(Math.sin(s.t * 8)) : 0));
  if (s.buzz > 0) { put(g, kit, HORDE.coffee, W - 24, 4); box(g, W - 25, 22, 18, 3, "#2a1610"); box(g, W - 24, 23, Math.round(16 * (s.buzz / 9)), 1, "#ffe080"); }
  if (s.banner > 0) {
    const k = Math.min(1, (2.1 - s.banner) * 5, s.banner * 4);
    g.globalAlpha = clamp(k, 0, 1);
    words(g, `Round ${s.round}`, W / 2, 62, "#ffe080", { k: 4 });
    if (s.news) { const q = HORDE[`gun_${s.gun}`]; put(g, kit, q, W / 2 - q[2], 92, { k: 2 }); words(g, s.news, W / 2, 122, "#fff6dc"); }
    else words(g, s.arena.name, W / 2, 92, "#fff6dc");
    g.globalAlpha = 1;
  }
  if (s.safe > 0.6) { g.globalAlpha = (s.safe - 0.6) * 0.7; box(g, 0, 0, W, H, "#c8302a"); g.globalAlpha = 1; }
  if (s.dead > 0) { g.globalAlpha = clamp(s.dead * 0.55, 0, 0.8); box(g, 0, 0, W, H, "#1a0c10"); g.globalAlpha = 1; words(g, "Shift over", W / 2, 80, "#ff9a88", { k: 4 }); }
}
function you(g: G, s: Horde, o: { look?: PlayerLook }, kit: HTMLImageElement | null): void {
  const sheet = pic("/art/gen/sprites/player_move.png"), x = Math.round(s.x), y = Math.round(s.y), back = s.face === "up", q = HORDE[`gun_${s.gun}`];
  const arm = () => {
    const flip = Math.cos(s.aim) < 0;
    g.save();
    g.translate(x + Math.cos(s.aim) * (5 - s.kick * 3), y - 17 + Math.sin(s.aim) * (4 - s.kick * 2));
    g.rotate(s.aim);
    if (flip) g.scale(1, -1);
    if (kit) g.drawImage(kit, q[0], q[1], q[2], q[3], -5, -6, q[2], q[3]);
    if (s.flash > 0) { disc(g, q[2] - 2, -1, 6, 4, "#ffe080"); disc(g, q[2] - 2, -1, 3, 2, "#ffffff"); }
    g.restore();
  };
  disc(g, x, y - 1, 7, 2.5, "rgba(20,10,6,0.4)");
  if (s.dead > 0) {
    if (!sheet) return;
    g.save(); g.translate(x, y); g.rotate(Math.min(1, s.dead * 3) * 1.45); g.drawImage(tintA6(sheet, o.look ?? DEFAULT_PLAYER_LOOK), 160, 192, 32, 64, -16, -63, 32, 64); g.restore();
    return;
  }
  if (back) arm();
  if (s.safe <= 0 || Math.floor(s.t * 14) % 2) {
    if (sheet) {
      const still = !s.walk, col = still ? 5 : Math.floor(s.walk) % 8;
      g.save();
      g.translate(x, y);
      if (s.face === "left") g.scale(-1, 1);
      g.drawImage(tintA6(sheet, o.look ?? DEFAULT_PLAYER_LOOK), col * 32, (still ? 3 : ROW[s.face]) * 64, 32, 64, -16, -63, 32, 64);
      g.restore();
    } else box(g, x - 6, y - 38, 12, 38, PAL.copper);
  }
  if (!back) arm();
  if (s.reload > 0) { const k = 1 - s.reload / GUNS[s.gun].reload; box(g, x - 9, y - 50, 18, 4, "#2a1610"); box(g, x - 8, y - 49, Math.round(16 * clamp(k, 0, 1)), 2, "#ffe080"); }
}
/** It's dark, and you've a torch. */
function night(g: G, s: Horde, cx: number, cy: number): void {
  if (typeof document === "undefined") return;
  if (!dark) { dark = document.createElement("canvas"); dark.width = W / 2; dark.height = H / 2; }
  const d = dark.getContext("2d");
  if (!d) return;
  d.setTransform(0.5, 0, 0, 0.5, 0, 0);
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, W, H);
  d.fillStyle = "rgba(14,16,44,0.7)";
  d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a: number) => { const q = d.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); q.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = q; d.fillRect(x - r, y - r, r * 2, r * 2); };
  const x = s.x - cx, y = s.y - 16 - cy;
  hole(x, y, 74 + (s.flash > 0 ? 34 : 0), 0.85);
  const cone = d.createRadialGradient(x, y, 8, x, y, 190);
  cone.addColorStop(0, "rgba(0,0,0,0.9)"); cone.addColorStop(0.7, "rgba(0,0,0,0.62)"); cone.addColorStop(1, "rgba(0,0,0,0)");
  for (const [w, a] of [[0.46, 0.5], [0.3, 0.7]]) { d.globalAlpha = a; d.fillStyle = cone; d.beginPath(); d.moveTo(x, y); d.arc(x, y, 190, s.aim - w, s.aim + w); d.closePath(); d.fill(); }
  d.globalAlpha = 1;
  for (const p of ROOMS[s.arena.room].props) if (p.kind === "lamp") hole(p.rect.x + p.rect.w / 2 - cx, p.rect.y + p.rect.h - 8 - cy, 58, 0.6);
  if (s.arena.room === "reactor") hole(184 - cx, 104 - cy, 80, 0.6);
  for (const r of s.arena.doors) hole(r.x - cx, r.y - 14 - cy, 34, 0.35);
  g.save();
  g.translate(cx, cy);
  g.imageSmoothingEnabled = true;
  g.drawImage(dark, 0, 0, W, H);
  g.imageSmoothingEnabled = false;
  g.restore();
  // Their eyes, out past the light.
  for (const z of s.zeds) if (z.face !== "up" && Math.hypot(z.x - s.x, z.y - s.y) > 70) { const k = z.enter > 0 ? z.enter / 0.55 : 0, x0 = Math.round(z.x + z.ox * k), y0 = Math.round(z.y + z.oy * k) - 27, f = z.face === "left" ? [-5] : z.face === "right" ? [4] : [-4, 3]; for (const e of f) box(g, x0 + e, y0, 2, 2, "#ffe860"); }
}
export type { In };
