/**
 * Where Horde is played. One room for the basic game, or the whole plant for the endless one.
 *
 * It's the real rooms (roomAtlas.ts for the picture, content.ts for what stops you). The endless map is six of them laid
 * down where their doors say they are: the main hall in the middle, Control over it, Engineering under it, the break room
 * to the right, and past a gallery on each floor, the reactor hall and maintenance. Nothing was moved to make it fit.
 */
import { ROOMS, type Rect, type RoomId } from "../content";
import { clamp } from "./kit";

export type Way = "control" | "engineering" | "breakroom" | "reactor-break" | "gallery" | "tunnel" | "stair";
export interface Door {
  id: Way;
  /** What it says when you're close enough to open it. */
  to: string;
  cost: number;
  /** The floor it opens, and the pile that's in it until you do. */
  walk: Rect;
  pile: Rect;
  /** A hall door's interlock lets go when the power's back. */
  power: boolean;
  open: boolean;
  /** Counts up from the moment it's opened, for the pile coming down. */
  t: number;
  /** The rooms either side of it. */
  joins: [RoomId, RoomId];
}
/** A gap in an outside wall, and the boards over it. */
export interface Gap { room: RoomId; x: number; y: number; dx: number; dy: number; boards: number; wide: boolean; tear: number; shake: number }
export interface WallGun { gun: string; cost: number; x: number; y: number; at: [number, number]; room: RoomId }
export type Thing = "decaf" | "dark" | "espresso" | "redeye" | "coldbrew" | "power" | "raffle" | "bench";
export interface Spot { id: Thing; name: string; cost: number; x: number; y: number; at: Rect; room: RoomId }
export interface Arena {
  /** The one room it's in, or null for the plant. */
  room: RoomId | null;
  name: string;
  area: Rect;
  rooms: { id: RoomId; x: number; y: number }[];
  /** The floor you can stand on. Doors add to it. */
  walk: Rect[];
  start: { x: number; y: number };
  /** Where they come in from, and from which side, in the basic game. */
  doors: { x: number; y: number; dx: number; dy: number }[];
  boxes: Rect[];
}
const WALL = 70;
const inside = (id: RoomId): Rect => ({ x: 8, y: WALL, w: ROOMS[id].w - 16, h: ROOMS[id].h - WALL - 12 });
const things = (id: RoomId): Rect[] => ROOMS[id].props.filter((q) => q.block !== false).flatMap((q) => q.hit ?? [q.rect]);
const meets = (b: Rect, a: Rect) => b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y;
const by = (r: Rect, x: number, y: number): Rect => ({ x: r.x + x, y: r.y + y, w: r.w, h: r.h });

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
export const ARENAS: Arena[] = PLACES.map((p) => {
  const room = ROOMS[p.room], area = p.area ?? inside(p.room);
  const doors = (p.doors ?? room.doors.map((d): [number, number, number, number] => {
    const cx = d.rect.x + d.rect.w / 2, cy = d.rect.y + d.rect.h / 2;
    if (d.rect.w > d.rect.h) return cy < 40 ? [cx, area.y + 9, 0, -1] : [cx, area.y + area.h - 9, 0, 1];
    return cx < 40 ? [area.x + 10, cy, -1, 0] : [area.x + area.w - 10, cy, 1, 0];
  })).map(([x, y, dx, dy]) => ({ x, y, dx, dy }));
  return { room: p.room, name: p.name, area, rooms: [{ id: p.room, x: 0, y: 0 }], walk: [area], start: { x: p.start[0], y: p.start[1] }, doors, boxes: things(p.room).filter((b) => meets(b, area)) };
});

// ---------------------------------------------------------------------------------------------------------------------
// The plant

export const PLANT_AT: { id: RoomId; x: number; y: number }[] = [
  { id: "control", x: 16, y: 0 }, { id: "reactor", x: 584, y: 0 }, { id: "corridor", x: 0, y: 256 }, { id: "breakroom", x: 384, y: 272 }, { id: "engineering", x: 16, y: 512 }, { id: "maintenance", x: 584, y: 512 },
];
export const PLANT_W = 936, PLANT_H = 768;
export const originOf = (id: RoomId): [number, number] => { const q = PLANT_AT.find((r) => r.id === id); return q ? [q.x, q.y] : [0, 0]; };
export const ROOM_NAME: Partial<Record<RoomId, string>> = { corridor: "Main hall", control: "Control", engineering: "Engineering", breakroom: "Break room", reactor: "Reactor hall", maintenance: "Maintenance" };
export const makeDoors = (): Door[] => ([
  { id: "breakroom", to: "the break room", cost: 750, walk: { x: 366, y: 356, w: 36, h: 56 }, pile: { x: 372, y: 350, w: 18, h: 68 }, power: false, joins: ["corridor", "breakroom"] },
  { id: "engineering", to: "Engineering", cost: 750, walk: { x: 166, y: 490, w: 52, h: 100 }, pile: { x: 160, y: 496, w: 64, h: 22 }, power: false, joins: ["corridor", "engineering"] },
  { id: "control", to: "the control room", cost: 1000, walk: { x: 166, y: 234, w: 52, h: 100 }, pile: { x: 160, y: 312, w: 64, h: 18 }, power: false, joins: ["corridor", "control"] },
  { id: "tunnel", to: "Maintenance", cost: 1250, walk: { x: 350, y: 614, w: 252, h: 52 }, pile: { x: 356, y: 606, w: 18, h: 68 }, power: false, joins: ["engineering", "maintenance"] },
  { id: "gallery", to: "the reactor hall", cost: 2000, walk: { x: 350, y: 102, w: 252, h: 52 }, pile: { x: 356, y: 94, w: 18, h: 68 }, power: true, joins: ["control", "reactor"] },
  { id: "reactor-break", to: "the reactor hall", cost: 2000, walk: { x: 604, y: 234, w: 42, h: 116 }, pile: { x: 596, y: 326, w: 58, h: 18 }, power: true, joins: ["breakroom", "reactor"] },
  { id: "stair", to: "the reactor hall", cost: 2000, walk: { x: 734, y: 234, w: 52, h: 356 }, pile: { x: 728, y: 566, w: 64, h: 18 }, power: true, joins: ["maintenance", "reactor"] },
] as Omit<Door, "open" | "t">[]).map((d) => ({ ...d, open: false, t: 0 }));
const gap = (room: RoomId, x: number, y: number, dx: number, dy: number, wide = false): Gap => { const [ox, oy] = originOf(room); return { room, x: ox + x, y: oy + y, dx, dy, boards: BOARDS, wide, tear: 0, shake: 0 }; };
export const BOARDS = 4;
export const makeGaps = (): Gap[] => [
  gap("corridor", 12, 128, -1, 0, true), gap("corridor", 104, 242, 0, 1), gap("corridor", 300, 242, 0, 1),
  gap("control", 12, 212, -1, 0), gap("control", 268, 242, 0, 1),
  gap("breakroom", 60, 210, 0, 1), gap("breakroom", 276, 116, 1, 0),
  gap("engineering", 12, 214, -1, 0), gap("engineering", 250, 242, 0, 1),
  gap("maintenance", 340, 220, 1, 0), gap("maintenance", 190, 242, 0, 1),
  gap("reactor", 340, 218, 1, 0), gap("reactor", 260, 242, 0, 1),
];
const hung = (room: RoomId, gun: string, cost: number, x: number, y: number): WallGun => { const [ox, oy] = originOf(room); return { gun, cost, x: ox + x, y: oy + y, at: [ox + x, oy + 80], room }; };
/** x and y are the middle of the gun on the wall. You stand under it. */
export const WALL_GUNS: WallGun[] = [
  hung("corridor", "bolt", 200, 118, 55), hung("corridor", "carbine", 600, 264, 55),
  hung("breakroom", "pump", 1000, 30, 54), hung("control", "mp40", 1200, 34, 53),
  hung("maintenance", "m16", 1800, 230, 55), hung("reactor", "lmg", 3500, 112, 56),
];
const spot = (room: RoomId, id: Thing, name: string, cost: number, x: number, y: number, w = 30, h = 26): Spot => { const [ox, oy] = originOf(room); return { id, name, cost, x: ox + x, y: oy + y, at: { x: ox + x - w / 2, y: oy + y - 6, w, h }, room }; };
/** x and y are the middle of its feet. */
export const SPOTS: Spot[] = [
  spot("corridor", "decaf", "Decaf", 500, 305, 206), spot("breakroom", "coldbrew", "Cold brew", 2000, 164, 100), spot("control", "espresso", "Espresso", 2500, 318, 226),
  spot("engineering", "redeye", "Red eye", 2500, 320, 226), spot("maintenance", "dark", "Dark roast", 2500, 40, 226), spot("maintenance", "power", "Power", 0, 272, 132, 40, 26),
  spot("engineering", "raffle", "The raffle", 950, 130, 224, 46, 26), spot("reactor", "bench", "The bench", 5000, 214, 226, 54, 26),
];
/** What stands on the floor because of the list above. The coffee machine and the lock board are already there. */
const stands = (): Rect[] => SPOTS.filter((q) => q.id !== "power" && q.id !== "decaf").map((q) => { const w = q.id === "raffle" ? 40 : q.id === "bench" ? 50 : 22; return { x: q.x - w / 2, y: q.y - 12, w, h: 12 }; });
export function plant(doors: Door[]): Arena {
  const area = { x: 0, y: 0, w: PLANT_W, h: PLANT_H }, [sx, sy] = originOf("corridor");
  return {
    room: null, name: "The plant", area, rooms: PLANT_AT, start: { x: sx + 192, y: sy + 150 }, doors: [],
    walk: [...PLANT_AT.map((r) => by(inside(r.id), r.x, r.y)), ...doors.filter((d) => d.open).map((d) => d.walk)],
    boxes: [...PLANT_AT.flatMap((r) => things(r.id).filter((b) => meets(b, inside(r.id))).map((b) => by(b, r.x, r.y))), ...stands()],
  };
}
/** Which room this is in, or nothing if it's between two. */
export function roomAt(x: number, y: number): RoomId | null {
  for (const r of PLANT_AT) if (x >= r.x && x < r.x + ROOMS[r.id].w && y >= r.y && y < r.y + ROOMS[r.id].h) return r.id;
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Getting about

export const CELL = 8;
export interface Nav { cols: number; rows: number; free: Uint8Array; dist: Int16Array }
const on = (a: Arena, x: number, y: number) => { for (const w of a.walk) if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return true; return false; };
/** Is there furniture within r of here, or a wall? */
export function solid(a: Arena, x: number, y: number, r: number): boolean {
  const u = r * 0.6;
  if (!on(a, x - r, y - u) || !on(a, x + r, y - u) || !on(a, x - r, y + u) || !on(a, x + r, y + u)) return true;
  for (const b of a.boxes) if (x + r > b.x && x - r < b.x + b.w && y + r * 0.7 > b.y && y - r * 0.7 < b.y + b.h) return true;
  return false;
}
export function navOf(a: Arena): Nav {
  const cols = Math.ceil(a.area.w / CELL), rows = Math.ceil(a.area.h / CELL), free = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) free[j * cols + i] = solid(a, a.area.x + i * CELL + 4, a.area.y + j * CELL + 4, 5) ? 0 : 1;
  return { cols, rows, free, dist: new Int16Array(cols * rows) };
}
export const cellOf = (a: Arena, n: Nav, x: number, y: number) => clamp(Math.floor((y - a.area.y) / CELL), 0, n.rows - 1) * n.cols + clamp(Math.floor((x - a.area.x) / CELL), 0, n.cols - 1);
/** How far everywhere is from here, going round things. */
export function flood(a: Arena, n: Nav, x: number, y: number): void {
  n.dist.fill(32000);
  const q: number[] = [], at = cellOf(a, n, x, y), sx = at % n.cols, sy = Math.floor(at / n.cols);
  for (let r = 0; r < 4 && !q.length; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const cx = sx + i, cy = sy + j;
    if (cx >= 0 && cy >= 0 && cx < n.cols && cy < n.rows && n.free[cy * n.cols + cx] && n.dist[cy * n.cols + cx]) { n.dist[cy * n.cols + cx] = 0; q.push(cy * n.cols + cx); }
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
/** The next square on the way there. */
export function downhill(a: Arena, n: Nav, x: number, y: number): [number, number] | null {
  let c = cellOf(a, n, x, y), cx = c % n.cols, cy = Math.floor(c / n.cols), best = n.free[c] ? n.dist[c] : 32000, to = -1;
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
/** The nearest bit of floor you could get to the player from, for something that's ended up where there isn't any. */
export function firm(a: Arena, n: Nav, x: number, y: number): [number, number] | null {
  const c = cellOf(a, n, x, y), cx = c % n.cols, cy = Math.floor(c / n.cols);
  let best = 1e9, to: [number, number] | null = null;
  for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
    const nx = cx + i, ny = cy + j;
    if (nx < 0 || ny < 0 || nx >= n.cols || ny >= n.rows || n.dist[ny * n.cols + nx] >= 32000) continue;
    const px = a.area.x + nx * CELL + 4, py = a.area.y + ny * CELL + 4, d = Math.hypot(px - x, py - y);
    if (d < best) { best = d; to = [px, py]; }
  }
  return to;
}
export function clear(a: Arena, x0: number, y0: number, x1: number, y1: number, r: number): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
  for (let i = 1; i < n; i++) if (solid(a, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r)) return false;
  return true;
}
