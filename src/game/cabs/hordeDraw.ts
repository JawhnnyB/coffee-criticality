/** Horde, drawn: the rooms, whoever's in them, and the dark. */
import { DEFAULT_PLAYER_LOOK, type PlayerLook } from "../artSpec";
import { type RoomId, ROOMS } from "../content";
import { type HallState, drawHallReactor, drawLaggedPipe } from "../hallPlant";
import { PAL } from "../palette";
import { tintA6 } from "../pixel";
import { ROOM_ATLAS } from "../roomAtlas";
import { HORDE, SRC, WAYS } from "./art";
import { type GunId, magOf } from "./hordeGuns";
import { ammo } from "./hordeAmmo";
import { type DropKind, type Horde, NIGHT, type Zed, type ZedKind, gunOf, hourOf } from "./hordePlay";
import { type Door, PLANT_AT, PLANT_H, PLANT_W, SPOTS, WALL_GUNS, type Way, originOf, roomAt } from "./hordeWorld";
import { type G, box, clamp, disc, drawBits, drawPops, ease, pic, put, wash, wide, words } from "./kit";

export const W = 320, H = 192;
const SHEET: Record<ZedKind, number> = { chase: 0, flank: 1, rush: 2, wander: 3, dog: 0 }, ROW = { down: 0, left: 1, right: 1, up: 2 } as const;
/** Each way through, and where its picture goes. */
const WAY_AT: Record<Way, [string, number, number]> = { control: ["way_n", 160, 232], engineering: ["way_n", 160, 488], breakroom: ["way_e", 366, 336], "reactor-break": ["way_break", 598, 240], gallery: ["gallery", 360, 56], tunnel: ["tunnel", 360, 568], stair: ["stair", 728, 244] };
/** The rooms you've opened up. The rest is dark, because you haven't seen it. */
export function seen(doors: readonly Door[]): Set<RoomId> {
  const s = new Set<RoomId>(["corridor"]);
  for (let k = 0; k < 6; k++) for (const d of doors) if (d.open && (s.has(d.joins[0]) || s.has(d.joins[1]))) { s.add(d.joins[0]); s.add(d.joins[1]); }
  return s;
}
/** Where the picture wants to be looking. It stays in the room you're in, and lets go of it between two. */
export function lookAt(s: Horde): [number, number] {
  if (s.arena.room) {
    const a = s.arena.area, r = ROOMS[s.arena.room], lot = s.arena.room === "gate", x0 = lot ? a.x - 14 : 0, y0 = lot ? a.y - 50 : 0, x1 = lot ? a.x + a.w + 14 : r.w, y1 = lot ? a.y + a.h + 10 : r.h;
    return [x1 - x0 <= W ? (x0 + x1 - W) / 2 : clamp(s.x - W / 2, x0, x1 - W), y1 - y0 <= H ? (y0 + y1 - H) / 2 : clamp(s.y - 16 - H / 2, y0, y1 - H)];
  }
  const id = roomAt(s.x, s.y), fx = s.x + Math.cos(s.aim) * 14 - W / 2, fy = s.y - 16 + Math.sin(s.aim) * 10 - H / 2;
  if (!id) return [fx, fy];
  const [ox, oy] = originOf(id), r = ROOMS[id];
  return [clamp(fx, ox - 30, ox + r.w + 30 - W), clamp(fy, oy - 6, oy + r.h + 26 - H)];
}
let dark: HTMLCanvasElement | null = null;
const HALL: HallState = { kind: "pwr", glow: 0.9, flow: 1, hot: true, tubeMark: false };

export function draw(g: G, s: Horde, o: { now: number; calm: boolean; look?: PlayerLook; touch?: boolean }): void {
  const cx = Math.round(s.cam[0]), cy = Math.round(s.cam[1]), kit = pic(SRC("horde")), zeds = pic(SRC("zeds")), crawl = pic(SRC("crawl")), dogs = pic(SRC("dogs")), endless = s.mode === "endless", open = endless ? seen(s.doors) : null, t = o.calm ? 0 : s.t;
  const inView = (x: number, y: number, w: number, h: number) => x < cx + W + 8 && x + w > cx - 8 && y < cy + H + 8 && y + h > cy - 8;
  box(g, 0, 0, W, H, "#0c080a");
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.round(Math.sin(s.t * 91) * s.shake * 0.5), Math.round(Math.cos(s.t * 77) * s.shake * 0.4));
  g.translate(-cx, -cy);
  const list: { y: number; f: () => void }[] = [];
  for (const q of s.arena.rooms) {
    const room = ROOMS[q.id], spec = ROOM_ATLAS[q.id];
    if ((open && !open.has(q.id)) || !inView(q.x, q.y, room.w, room.h)) continue;
    const atlas = pic(spec.src);
    if (!atlas) continue;
    const x = Math.max(0, cx - 4 - q.x), y = Math.max(0, cy - 4 - q.y), w = Math.min(room.w - x, W + 8), h = Math.min(room.h - y, H + 8);
    if (w > 0 && h > 0) g.drawImage(atlas, x, y, w, h, q.x + x, q.y + y, w, h);
    for (const st of spec.stamps) {
      if (st.kind.startsWith("dome-") || !inView(q.x + st.x, q.y + st.y, st.sw, st.sh)) continue;
      const f = () => g.drawImage(atlas, st.sx, st.sy, st.sw, st.sh, q.x + st.x, q.y + st.y, st.sw, st.sh);
      if (st.kind === "rug" || st.kind === "mat") f(); else list.push({ y: q.y + st.foot, f });
    }
    if (q.id === "reactor") { const at = (f: () => void) => () => { g.save(); g.translate(q.x, q.y); f(); g.restore(); }; list.push({ y: q.y + 112, f: at(() => drawLaggedPipe(g, 224, 99, 62, 10, "hot", 1, 1, s.t)) }, { y: q.y + 176, f: at(() => drawLaggedPipe(g, 275, 104, 10, 72, "hot", 1, 1, s.t)) }, { y: q.y + 128, f: at(() => drawLaggedPipe(g, 96, 115, 50, 10, "cold", 1, 1, s.t)) }, { y: q.y + 144, f: at(() => drawHallReactor(g, { x: 144, y: 64, w: 81, h: 83 }, HALL, s.t)) }); }
  }
  if (endless && open) plantThings(g, s, open, kit, list, t, inView, o.calm);
  const shade = (x: number, y: number, r = 7) => disc(g, x, y - 1, r, 2.5, "rgba(20,10,6,0.35)");
  for (const d of s.drops) list.push({ y: d.y - 4, f: () => { if (d.t > 10 && Math.floor(d.t * 8) % 2) return; const q = HORDE[d.kind === "coffee" || d.kind === "heart" ? d.kind : `d_${d.kind}`], up = o.calm ? 0 : Math.sin(s.t * 4 + d.x) * 2; g.globalAlpha = 0.35 + 0.15 * Math.sin(s.t * 5); disc(g, d.x, d.y - 1, 11, 4, GLOW[d.kind]); g.globalAlpha = 1; put(g, kit, q, Math.round(d.x - q[2] / 2), Math.round(d.y - q[3] - 5 + up)); } });
  for (const f of s.falls) list.push({ y: f.y - 2, f: () => {
    const k = Math.min(1, f.t / 0.28), sheet = f.kind === "dog" ? dogs : f.crawl ? crawl : zeds;
    if (!sheet) return;
    g.save(); g.globalAlpha = clamp((1.6 - f.t) * 2, 0, 1); g.translate(f.x, f.y);
    const im = f.t < 0.08 ? (wash(sheet, "#fff6dc") ?? sheet) : sheet;
    if (f.kind === "dog") { g.scale(f.dir, 1 - k * 1.7); g.drawImage(im, 0, 0, 56, 40, -28, -38, 56, 40); }
    else if (f.crawl) { g.scale(f.dir, 1 - k * 0.45); g.drawImage(im, SHEET[f.kind] * 320, 40, 40, 40, -20, -38, 40, 40); }
    else { g.rotate(f.dir * k * k * 1.45); g.drawImage(im, SHEET[f.kind] * 256 + 32, 192, 32, 64, -16, -63, 32, 64); }
    g.restore();
  } });
  for (const z of s.zeds) if (inView(z.x - 40, z.y - 70, 80, 90)) list.push({ y: z.y + (z.climb > 0 ? 24 : 0), f: () => zed(g, s, z, z.kind === "dog" ? dogs : z.crawl ? crawl : zeds, shade, o.calm) });
  for (const b of s.thrown) list.push({ y: b.y, f: () => { shade(b.x, b.y, 3); put(g, kit, HORDE.bomb, b.x - 5, b.y - 12 - b.z, { turn: b.z > 0 ? b.t * 14 : 0 }); if (b.z === 0 && Math.floor(b.t * 10) % 2) disc(g, b.x + 1, b.y - 13, 2, 2, "#ff5a4a"); } });
  list.push({ y: s.y, f: () => you(g, s, o, kit) });
  for (const q of list.sort((a, b) => a.y - b.y)) q.f();
  const h0 = gunOf(s);
  if (s.steam > 0) for (let k = 0; k < 26; k++) { const u = (k * 0.137 + s.t * 3) % 1, a = s.aim + ((k * 0.61803) % 1 - 0.5) * 1.15, d = 14 + u * 84; g.globalAlpha = (1 - u) * s.steam * 2.4; disc(g, s.x + Math.cos(a) * d, s.y - 17 + Math.sin(a) * d, 3 + u * 9, 3 + u * 9, h0.bench ? "#7cc8ff" : "#e8f4fa"); g.globalAlpha = 1; }
  drawBits(g, s.bits);
  for (const b of s.blasts) { const k = b.t / 0.5; g.globalAlpha = (1 - k) * 0.7; g.strokeStyle = b.r > 100 ? "#8fd0ff" : "#ffe080"; g.lineWidth = 7 * (1 - k) + 1; g.beginPath(); g.ellipse(b.x, b.y - 8, b.r * ease(k), b.r * ease(k) * 0.72, 0, 0, Math.PI * 2); g.stroke(); if (k < 0.3) { g.globalAlpha = 0.8; disc(g, b.x, b.y - 10, 26 * (1 - k * 2), 20 * (1 - k * 2), "#fff6dc"); } g.globalAlpha = 1; }
  night(g, s, cx, cy, open);
  // These go on top of the dark. They're the brightest thing in the room.
  tracers(g, s);
  if (endless) tags(g, s, kit, t, open);
  drawPops(g, s.pops);
  g.restore();
  top(g, s, kit, o);
}
const GLOW: Record<DropKind, string> = { coffee: "#ffe080", heart: "#ff9a88", mags: "#a8e070", oneshot: "#ff7060", double: "#ffd060", scram: "#70b8ff", boards: "#e0a860" };

const glows: Partial<Record<"hot" | "blue", HTMLCanvasElement>> = {};
/** A soft light, the colour of a flash or the colour of a fuel pool. Painted once each. */
function shine(g: G, x: number, y: number, w: number, a: number, blue: boolean): void {
  const name = blue ? "blue" : "hot";
  let c = glows[name];
  if (!c) {
    if (typeof document === "undefined") return;
    c = document.createElement("canvas"); c.width = c.height = 48; glows[name] = c;
    const q = c.getContext("2d"); if (!q) return;
    const f = q.createRadialGradient(24, 24, 0, 24, 24, 24), [r, m, b] = blue ? [40, 130, 255] : [255, 130, 30]; f.addColorStop(0, blue ? "rgba(120,210,255,0.85)" : "rgba(255,170,60,0.75)"); f.addColorStop(0.4, `rgba(${r},${m},${b},${blue ? 0.42 : 0.3})`); f.addColorStop(1, `rgba(${r},${m},${b},0)`); q.fillStyle = f; q.fillRect(0, 0, 48, 48);
  }
  g.save(); g.imageSmoothingEnabled = true;
  // Blue light on a pale floor would only turn it white, so some of it goes on as colour.
  if (blue) { g.globalAlpha = clamp(a * 0.62, 0, 1); g.drawImage(c, x - w / 2, y - w / 2, w, w); a *= 0.4; }
  g.globalCompositeOperation = "lighter"; g.globalAlpha = clamp(a, 0, 1); g.drawImage(c, x - w / 2, y - w / 2, w, w); g.restore();
}
/** Every round in the air, where they land, and the flash. The brightest things there are, so they read on any floor. */
function tracers(g: G, s: Horde): void {
  g.lineCap = "round";
  // Whatever a uranium round's been through goes on glowing for a bit.
  for (const z of s.zeds) if (z.glow > 0 && z.hp > 0) shine(g, z.x, z.y - (z.crawl || z.kind === "dog" ? 9 : 20), 52, z.glow * 0.75, true);
  for (const b of s.shots) {
    const v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v, far = Math.hypot(b.x - b.x0, b.y - b.y0), len = Math.min((b.bench ? 24 : 18) * b.size, far), x = b.x, y = b.y - 17, line = (back: number, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - ux * back, y - uy * back); g.lineTo(x, y); g.stroke(); };
    shine(g, x - ux * 4, y - uy * 4, (b.bench ? 50 : 34) * b.size, b.bench ? 1 : 0.8, b.bench);
    if (b.bench) {
      // The light comes off it in a cone, the way it does off a beta going faster than light does in water. This is the front of that cone.
      const w = Math.min(13, far * 0.7) * b.size, c = Math.cos(0.855), q = Math.sin(0.855); g.strokeStyle = "rgba(70,165,255,0.75)"; g.lineWidth = 1.3; g.beginPath(); for (const m of [-1, 1]) { g.moveTo(x, y); g.lineTo(x - (ux * c - uy * q * m) * w, y - (uy * c + ux * q * m) * w); } g.stroke();
      line(len, 3.4 * b.size, "#1a78ff"); line(len * 0.66, 2.4 * b.size, "#62d0ff"); line(len * 0.34, 1.7 * b.size, "#ffffff");
    } else { line(len, 3.4 * b.size, "#ff7a10"); line(len * 0.62, 2.3 * b.size, "#ffd23c"); line(len * 0.3, 1.6 * b.size, "#ffffff"); }
  }
  for (const q of s.struck) {
    const k = q.t / 0.16, n = q.hit ? 6 : 5; shine(g, q.x, q.y, (q.blue ? 58 : 40) * (1 - k * 0.5), 1 - k, q.blue);
    g.strokeStyle = q.blue ? "#9fe0ff" : q.hit ? "#fff2c0" : "#ffb040"; g.lineWidth = 1.7; g.globalAlpha = 1 - k; g.beginPath(); for (let m = 0; m < n; m++) { const a = q.a + Math.PI + (m - (n - 1) / 2) * (q.hit ? 1.05 : 0.5), d0 = 2 + k * 5, d1 = 5 + k * 8; g.moveTo(q.x + Math.cos(a) * d0, q.y + Math.sin(a) * d0); g.lineTo(q.x + Math.cos(a) * d1, q.y + Math.sin(a) * d1); } g.stroke(); g.globalAlpha = 1;
  }
  const h = gunOf(s), d = 8 + HORDE[`gun_${h.id}`][2] * 0.75, mx = s.x + Math.cos(s.aim) * d, my = s.y - 17 + Math.sin(s.aim) * d;
  if (s.dead) return;
  if (h.bench) shine(g, s.x + Math.cos(s.aim) * d * 0.55, s.y - 17 + Math.sin(s.aim) * d * 0.55, 40, 0.4 + 0.12 * Math.sin(s.t * 5), true);
  if (s.flash > 0 && s.steam <= 0) shine(g, mx, my, h.bench ? 84 : 66, s.flash * 14, h.bench);
}
/** Four red ticks and a dot. The mouse has its own (redSight), so this is for when the aiming's being done for you. */
function reticle(g: G, x: number, y: number, r: number): void {
  for (const [e, c] of [[1, "#1a0606"], [0, "#ff1f1f"]] as const) for (const [a, b, w, h] of [[-1, -r - 2, 2, 4], [-1, r - 2, 2, 4], [-r - 2, -1, 4, 2], [r - 2, -1, 4, 2]]) box(g, x + a - e, y + b - e, w + e * 2, h + e * 2, c);
}
function zed(g: G, s: Horde, z: Zed, sheet: HTMLImageElement | null, shade: (x: number, y: number, r?: number) => void, calm: boolean): void {
  const gap = z.gap >= 0 ? s.gaps[z.gap] : null, k = z.enter > 0 ? Math.min(1, z.enter / 0.55) : 0, low = gap && gap.dy > 0, x = Math.round(z.x + z.ox * k), y = Math.round(z.y + (low ? 18 : z.oy) * k), im = sheet && (z.hurt > 0.06 ? (wash(sheet, "#fff6dc") ?? sheet) : sheet);
  if (!im) return;
  g.save();
  // Coming up through a hole, you only see the half that's out of it.
  if (low && k > 0) { g.beginPath(); g.rect(x - 40, y - 90, 80, z.y + 7 - (y - 90)); g.clip(); }
  if (!k) shade(x, y, z.kind === "dog" ? 11 : z.crawl ? 10 : 7);
  if (k > 0 && !gap) g.globalAlpha = 1 - k * 0.85;
  g.translate(x, y + (z.bite > 0 ? -2 : 0) - (z.climb > 0 ? 9 + (calm ? 0 : Math.abs(Math.sin(s.t * 13)) * 3) : 0) + (gap && gap.boards > 0 && !calm ? Math.sin(s.t * 11 + z.full * 9) * 1.5 : 0));
  if (z.face === "left") g.scale(-1, 1);
  if (z.kind === "dog") g.drawImage(im, (Math.floor(z.walk) % 6) * 56, ROW[z.face] === 1 ? 0 : ROW[z.face] === 0 ? 40 : 80, 56, 40, -28, -38, 56, 40);
  else if (z.crawl) g.drawImage(im, SHEET[z.kind] * 320 + (Math.floor(z.walk * 0.8) % 8) * 40, ROW[z.face] * 40, 40, 40, -20, -38, 40, 40);
  else g.drawImage(im, SHEET[z.kind] * 256 + (Math.floor(z.walk) % 8) * 32, ROW[z.face] * 64, 32, 64, -16, -63, 32, 64);
  g.restore();
  const top = z.kind === "dog" ? 42 : z.crawl ? 38 : 48;
  if (z.hp < z.full && z.full > 2.4) { box(g, x - 8, y - top, 16, 3, "#2a1610"); box(g, x - 7, y - top + 1, Math.round(14 * clamp(z.hp / z.full, 0, 1)), 1, "#e0483a"); }
  if (z.mad && Math.floor(s.t * 5) % 2) words(g, "!", x, y - top - 6, "#ff9a88");
}

/** What endless adds to the rooms: ways through, boards, guns on the walls, and things that cost money. */
function plantThings(g: G, s: Horde, open: Set<RoomId>, kit: HTMLImageElement | null, list: { y: number; f: () => void }[], t: number, inView: (x: number, y: number, w: number, h: number) => boolean, calm: boolean): void {
  const ways = pic(SRC("ways"));
  for (const d of s.doors) {
    const [name, x, y] = WAY_AT[d.id], q = WAYS[name], p = d.pile;
    if (d.open && inView(x, y, q[2], q[3])) put(g, ways, q, x, y);
    if ((d.open && d.t > 0.7) || !(open.has(d.joins[0]) || open.has(d.joins[1]))) continue;
    const tall = p.h > p.w, a = HORDE[tall ? "pile_v" : "pile_h"], k = d.open ? d.t / 0.7 : 0;
    if (inView(p.x - 20, p.y - 40, 110, 110)) list.push({ y: p.y + p.h, f: () => { g.globalAlpha = 1 - k; put(g, kit, a, p.x + p.w / 2 - a[2] / 2, p.y + p.h - a[3] + 4 + k * k * 30, { turn: k * 0.3 }); g.globalAlpha = 1; } });
  }
  for (const w of WALL_GUNS) if (open.has(w.room) && inView(w.x - 24, w.y - 12, 48, 24)) {
    // Chalked round, the way you would a tool board, so you can see what's missing.
    const q = HORDE[`gun_${w.gun}`], x = Math.round(w.x - q[2] / 2), y = Math.round(w.y - 6);
    if (w.gun === "lmg") { box(g, w.x - 9, w.y - 22, 1, 18, "#3b2318"); box(g, w.x + 8, w.y - 22, 1, 18, "#3b2318"); }
    box(g, x - 4, y - 3, q[2] + 8, 18, "rgba(24,14,10,0.55)"); g.strokeStyle = "rgba(248,237,214,0.8)"; g.lineWidth = 1; g.setLineDash([3, 2]); g.strokeRect(x - 3.5, y - 2.5, q[2] + 7, 17); g.setLineDash([]); put(g, kit, q, x, y);
  }
  s.gaps.forEach((b, n) => {
    if (!open.has(b.room) || !inView(b.x - 40, b.y - 70, 80, 90)) return;
    const j = b.shake > 0 && !calm ? Math.sin(s.t * 60) * b.shake * 5 : 0;
    b.shake = Math.max(0, b.shake - 1 / 60);
    if (b.dy) put(g, kit, HORDE.gap_h, b.x - 22, b.y - 8);
    else if (!b.wide) put(g, kit, HORDE.gap_v, b.dx > 0 ? b.x - 8 : b.x - 12, b.y - 40, { flip: b.dx > 0 });
    for (let k = 0; k < b.boards; k++) {
      const q = HORDE[`plank${(k + n) % 4}`];
      list.push({ y: b.dy ? b.y + 9 : b.y + 12, f: () => { if (b.dy) put(g, kit, q, b.x - 19 + (k % 2) * 3 + j, b.y - 13 + k * 5, { turn: ((k * 7 + n * 3) % 5 - 2) * 0.06 }); else { const h = b.wide ? 62 : 44; put(g, kit, q, b.x - 19 + (b.dx > 0 ? 4 : -4) + j * 0.5, b.y - 40 + (k + 0.4) * (h / 4), { turn: b.wide ? ((k * 5 + n) % 5 - 2) * 0.09 : 1.4 + ((k * 7) % 3) * 0.12 }); } } });
    }
  });
  for (const q of SPOTS) {
    if (!open.has(q.room) || !inView(q.x - 34, q.y - 60, 68, 70)) continue;
    if (q.id === "power") { list.push({ y: q.y + 2, f: () => { const on = s.power || Math.floor(t * 2) % 2; disc(g, q.x + 14, q.y - 60, 4, 4, "#2a1610"); disc(g, q.x + 14, q.y - 60, 3, 3, on ? (s.power ? "#7fe08a" : "#ff5a4a") : "#5a2a24"); } }); continue; }
    if (q.id === "decaf") continue;
    list.push({ y: q.y, f: () => {
      if (q.id === "raffle") {
        const jig = s.raffle.spin > 0 && !calm ? Math.sin(s.t * 50) * 1.2 : 0, a = HORDE.raffle; put(g, kit, a, q.x - 24 + jig, q.y - 50);
        if (s.raffle.spin > 0 || s.raffle.gun) { const ids = ["bolt", "pump", "mp40", "carbine", "ak", "m16", "db", "steam", "lmg"], id = s.raffle.spin > 0 ? ids[Math.floor(s.raffle.spin * 9) % ids.length] : s.raffle.gun, r = HORDE[`gun_${id}`], up = 58 + (calm ? 0 : Math.sin(s.t * 4) * 2); g.globalAlpha = s.raffle.spin <= 0 && s.raffle.t < 2.5 && Math.floor(s.t * 7) % 2 ? 0.3 : 1; disc(g, q.x, q.y - up + 6, 24, 11, "rgba(255,224,128,0.28)"); put(g, kit, r, q.x - r[2] / 2, q.y - up); g.globalAlpha = 1; }
      } else if (q.id === "bench") { put(g, kit, HORDE[s.power ? "bench1" : "bench0"], q.x - 29, q.y - 47); element(g, q.x + 33, q.y - 34, s.power, calm ? 0 : s.t); if (s.bench.gun) { const r = HORDE[`gun_${s.bench.gun.id}`], busy = s.bench.t > 0; if (busy && !calm) { g.globalAlpha = 0.5 + 0.4 * Math.sin(s.t * 30); disc(g, q.x, q.y - 28, 22, 10, "#8fd0ff"); g.globalAlpha = 1; } put(g, kit, r, q.x - r[2] / 2, q.y - 34 - (busy ? 0 : 4 + (calm ? 0 : Math.sin(s.t * 4) * 2))); } }
      else { const a = HORDE[`${q.id}${s.power ? 1 : 0}`]; put(g, kit, a, q.x - 15, q.y - 50); if (s.power && !calm) for (let k = 0; k < 2; k++) { const u = (s.t * 0.6 + k * 0.5) % 1; g.globalAlpha = (1 - u) * 0.4; disc(g, q.x - 2 + Math.sin(u * 7 + k) * 2, q.y - 30 - u * 12, 1.5 + u * 2, 1.5 + u * 2, "#ffffff"); g.globalAlpha = 1; } }
    } });
  }
}
/** What's in the bench: its square off the wall chart. */
function element(g: G, x: number, y: number, on: boolean, t: number): void {
  box(g, x - 1, y - 1, 19, 23, "#1a0f0c"); box(g, x, y, 17, 21, on ? "#143a78" : "#3a4048"); box(g, x, y, 17, 1, on ? "#62b8ff" : "#6a7078"); box(g, x, y, 1, 21, on ? "#62b8ff" : "#6a7078");
  words(g, "92", x + 3, y + 3, on ? "#a8dcff" : "#9aa0a8", { k: 1, mid: false, edge: null }); words(g, "U", x + 9, y + 9, on ? (Math.sin(t * 3) > -0.6 ? "#ffffff" : "#c8e8ff") : "#c0c4c8", { k: 2, edge: null }); box(g, x + 7, y + 21, 3, 13, "#1a0f0c");
}
/** Said over the dark, so you can always read them. */
function tags(g: G, s: Horde, kit: HTMLImageElement | null, t: number, open: Set<RoomId> | null): void {
  for (const w of WALL_GUNS) if (open?.has(w.room)) { const near = Math.hypot(w.at[0] - s.x, w.at[1] - s.y); if (near < 130 && near > 26) { g.globalAlpha = clamp((130 - near) / 50, 0, 1); words(g, String(w.cost), w.x, w.y - 18, "#ffe080", { k: 2 }); g.globalAlpha = 1; } }
  for (const d of s.doors) if (!d.open && open && (open.has(d.joins[0]) || open.has(d.joins[1]))) { const p = d.pile, x = p.x + p.w / 2, y = p.y + p.h / 2, near = Math.hypot(x - s.x, y - s.y), side = open.has(d.joins[0]) || d.id === "reactor-break" ? 1 : 1; if (near < 150) { g.globalAlpha = clamp((150 - near) / 50, 0, 1) * side; const shut = d.power && !s.power; words(g, shut ? "Sealed" : String(d.cost), x, p.y - (p.h > p.w ? 24 : 40), shut ? "#ff9a88" : "#ffe080", { k: 2 }); g.globalAlpha = 1; } }
  for (const q of SPOTS) if (open?.has(q.room) && q.id !== "power" && q.cost && Math.hypot(q.x - s.x, q.y - s.y) < 90 && Math.hypot(q.x - s.x, q.y - s.y) > 32 && !s.drunk[q.id] && !(q.id === "raffle" && (s.raffle.gun || s.raffle.spin > 0)) && !(q.id === "bench" && s.bench.gun)) words(g, String(q.cost), q.x, q.y - (q.id === "raffle" ? 64 : q.id === "decaf" ? 78 : 62), s.power || q.id === "decaf" || q.id === "raffle" ? "#ffe080" : "#8a7a70", { k: 2 });
  if (!s.power && open?.has("maintenance")) { const q = SPOTS.find((k) => k.id === "power"); if (q) { const b = Math.abs(Math.sin(t * 3)) * 4; g.fillStyle = "#ffe080"; g.beginPath(); g.moveTo(q.x, q.y - 66 - b); g.lineTo(q.x - 6, q.y - 75 - b); g.lineTo(q.x + 6, q.y - 75 - b); g.closePath(); g.fill(); } }
  void kit;
}
function you(g: G, s: Horde, o: { look?: PlayerLook }, kit: HTMLImageElement | null): void {
  const sheet = pic("/art/gen/sprites/player_move.png"), x = Math.round(s.x), y = Math.round(s.y), back = s.face === "up", h = gunOf(s), q = HORDE[`gun_${h.id}`];
  const arm = () => {
    g.save(); g.translate(x + Math.cos(s.aim) * (5 - s.kick * 3 + (s.stab > 0 ? 6 : 0)), y - 17 + Math.sin(s.aim) * (4 - s.kick * 2 + (s.stab > 0 ? 5 : 0))); g.rotate(s.aim); if (Math.cos(s.aim) < 0) g.scale(1, -1);
    if (kit) g.drawImage(kit, q[0], q[1], q[2], q[3], -6, -6, q[2], q[3]);
    if (s.stab > 0) { g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.beginPath(); g.arc(4, 0, 17, -0.9, 0.9); g.stroke(); }
    if (s.flash > 0 && s.steam <= 0) { disc(g, q[2] - 3, -1, 6, 4, h.bench ? "#8fd0ff" : "#ffe080"); disc(g, q[2] - 3, -1, 3, 2, "#ffffff"); }
    g.restore();
  };
  disc(g, x, y - 1, 7, 2.5, "rgba(20,10,6,0.4)");
  if (s.dead > 0) { if (sheet) { g.save(); g.translate(x, y); g.rotate(Math.min(1, s.dead * 3) * 1.45); g.drawImage(tintA6(sheet, o.look ?? DEFAULT_PLAYER_LOOK), 160, 192, 32, 64, -16, -63, 32, 64); g.restore(); } return; }
  if (back) arm();
  if (s.safe <= 0 || Math.floor(s.t * 14) % 2) {
    if (sheet) { const still = !s.walk, col = still ? 5 : Math.floor(s.walk) % 8; g.save(); g.translate(x, y); if (s.face === "left") g.scale(-1, 1); g.drawImage(tintA6(sheet, o.look ?? DEFAULT_PLAYER_LOOK), col * 32, (still ? 3 : ROW[s.face]) * 64, 32, 64, -16, -63, 32, 64); g.restore(); }
    else box(g, x - 6, y - 38, 12, 38, PAL.copper);
  }
  if (!back) arm();
  const bar = (k: number, c: string) => { box(g, x - 10, y - 51, 20, 5, "#2a1610"); box(g, x - 9, y - 50, Math.round(18 * clamp(k, 0, 1)), 3, c); };
  if (s.hold > 0) bar(s.hold / (s.prompt?.text.startsWith("Hold") ? 0.55 : 1.1), "#7fd0a0");
  else if (s.reload > 0) bar(1 - s.reload / s.loadOf, "#ffe080");
}
/** It's dark, and you've a torch. */
function night(g: G, s: Horde, cx: number, cy: number, open: Set<RoomId> | null): void {
  if (typeof document === "undefined") return;
  if (!dark) { dark = document.createElement("canvas"); dark.width = W / 2; dark.height = H / 2; }
  const d = dark.getContext("2d");
  if (!d) return;
  // The lights come back the way they do, not all at once. And it gets light at six.
  const lit = s.mode === "endless" && s.power ? (s.powerT < 1.4 && Math.floor(s.powerT * 11) % 3 === 0 ? 0 : 1) : 0, dawn = s.mode === "basic" ? (s.won > 0 ? clamp(s.won / 2, 0, 1) : clamp((s.round - s.first - NIGHT + 2) * 0.16, 0, 0.3)) : 0, a = (0.74 - lit * 0.26) * (1 - dawn), fog = s.fog * 0.5;
  d.setTransform(0.5, 0, 0, 0.5, 0, 0); d.globalCompositeOperation = "source-over"; d.clearRect(0, 0, W, H);
  d.fillStyle = dawn > 0.3 ? `rgba(150,90,60,${a})` : `rgba(${Math.round(14 + fog * 50)},${Math.round(16 + fog * 40)},${Math.round(44 + fog * 40)},${a})`; d.fillRect(0, 0, W, H);
  d.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, k: number) => { if (x < -r || y < -r || x > W + r || y > H + r) return; const q = d.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${k})`); q.addColorStop(0.55, `rgba(0,0,0,${k * 0.6})`); q.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = q; d.fillRect(x - r, y - r, r * 2, r * 2); };
  const x = s.x - cx, y = s.y - 16 - cy, far = 190 - fog * 60;
  hole(x, y, 74 + (s.flash > 0 ? 34 : 0), 0.85);
  const cone = d.createRadialGradient(x, y, 8, x, y, far); cone.addColorStop(0, "rgba(0,0,0,0.9)"); cone.addColorStop(0.7, "rgba(0,0,0,0.62)"); cone.addColorStop(1, "rgba(0,0,0,0)");
  for (const [w, k] of [[0.46, 0.5], [0.3, 0.7]]) { d.globalAlpha = k; d.fillStyle = cone; d.beginPath(); d.moveTo(x, y); d.arc(x, y, far, s.aim - w, s.aim + w); d.closePath(); d.fill(); }
  d.globalAlpha = 1;
  for (const q of s.arena.rooms) { if (open && !open.has(q.id)) continue; for (const p of ROOMS[q.id].props) if (p.kind === "lamp") hole(q.x + p.rect.x + p.rect.w / 2 - cx, q.y + p.rect.y + p.rect.h - 8 - cy, 58, 0.6); if (q.id === "reactor") hole(q.x + 184 - cx, q.y + 104 - cy, 80, 0.6); }
  for (const r of s.arena.doors) hole(r.x - cx, r.y - 14 - cy, 34, 0.35);
  if (s.mode === "endless") { for (const q of SPOTS) if (open?.has(q.room) && (s.power || q.id === "decaf" || q.id === "power" || q.id === "raffle")) hole(q.x - cx, q.y - 24 - cy, q.id === "bench" ? 58 : 40, 0.6); for (const w of WALL_GUNS) if (open?.has(w.room)) hole(w.x - cx, w.y + 4 - cy, 36, 0.55); }
  // Each one lights its own way.
  for (const b of s.shots) hole(b.x - cx, b.y - 14 - cy, 30 * b.size, b.bench ? 0.4 : 0.55);
  if (s.flash > 0) hole(x + Math.cos(s.aim) * 26, y + Math.sin(s.aim) * 26, 92, 0.8);
  for (const b of s.blasts) hole(b.x - cx, b.y - 10 - cy, 120 * (1 - b.t), 0.9);
  for (const b of s.drops) hole(b.x - cx, b.y - 10 - cy, 32, 0.6);
  g.save(); g.translate(cx, cy); g.imageSmoothingEnabled = true; g.drawImage(dark, 0, 0, W, H); g.imageSmoothingEnabled = false; g.restore();
  if (fog > 0.02) { for (let k = 0; k < 9; k++) { const u = (s.t * 9 + k * 61) % (W + 160), v = 40 + ((k * 47) % 150); g.globalAlpha = fog * 0.14; disc(g, cx + u - 80, cy + v, 74, 15, "#c8d8f0"); } g.globalAlpha = 1; }
  // Their eyes, out past the light.
  for (const z of s.zeds) if (z.face !== "up" && Math.hypot(z.x - s.x, z.y - s.y) > 70) { const k = z.enter > 0 ? Math.min(1, z.enter / 0.55) : 0, low = z.gap >= 0 && s.gaps[z.gap].dy > 0, x0 = Math.round(z.x + z.ox * k), y0 = Math.round(z.y + (low ? 18 : z.oy) * k) - (z.kind === "dog" ? 28 : z.crawl ? 12 : 27), f = z.kind === "dog" ? (z.face === "left" ? [-21] : z.face === "right" ? [20] : [-3, 4]) : z.face === "left" ? [-5] : z.face === "right" ? [4] : [-4, 3]; for (const e of f) box(g, x0 + e, y0, 2, 2, z.kind === "dog" ? "#ffb040" : "#ffe860"); }
}
const icon = (g: G, kit: HTMLImageElement | null, name: string, x: number, y: number, k: number) => { const q = HORDE[name]; if (kit) g.drawImage(kit, q[0], q[1], q[2], q[3], x, y, q[2] * k, q[3] * k); };
/** What's always in front of you: hearts, what you're carrying, what's running out, and the map. */
function top(g: G, s: Horde, kit: HTMLImageElement | null, o: { calm: boolean; touch?: boolean }): void {
  const calm = o.calm;
  for (let k = 0; k < s.most; k++) put(g, kit, k < s.hp ? HORDE.heart : HORDE.heart_off, 6 + k * 14, 6 + (k === s.hp - 1 && s.hp <= 1 && !calm ? Math.round(Math.sin(s.t * 8)) : 0));
  for (let k = 0; k < s.bombs; k++) put(g, kit, HORDE.bomb, W - 17 - k * 11, 5);
  const cups = (["decaf", "dark", "espresso", "redeye", "coldbrew"] as const).filter((c) => s.drunk[c]), CUP = { decaf: "#e8dcc0", dark: "#5a3a28", espresso: "#c8503e", redeye: "#a83a7a", coldbrew: "#5fa8d8" };
  cups.forEach((c, k) => { const x = 6 + k * 14; box(g, x, 22, 11, 10, "#2a1610"); box(g, x + 1, 23, 8, 8, CUP[c]); box(g, x + 1, 23, 8, 2, "#fff6dc"); box(g, x + 9, 25, 2, 4, "#2a1610"); });
  const left: [string, number, number][] = []; if (s.one > 0) left.push(["d_oneshot", s.one, 18]); if (s.double > 0) left.push(["d_double", s.double, 25]); if (s.buzz > 0) left.push(["coffee", s.buzz, 9]);
  left.forEach(([n, v, of], k) => { const x = W / 2 - left.length * 14 + k * 28; if (v < 4 && Math.floor(s.t * 6) % 2) return; icon(g, kit, n, x + 2, 4, 1); box(g, x, 27, 25, 4, "#2a1610"); box(g, x + 1, 28, Math.round(23 * (v / of)), 2, "#ffe080"); });
  if (s.mode === "endless") map(g, s);
  // What's in the gun, and beside it whatever E does.
  const from = s.dead || s.won ? 0 : ammo(g, s, calm);
  const p = s.prompt;
  // A thumb's got a button with the same words on it.
  if (p && !s.dead && (!o.touch || p.why)) {
    const room = W - from - 10, key = p.why ? 0 : 18, lines: string[] = []; let l = "";
    for (const q of `${p.why ?? p.text}${p.cost && !p.why ? ` ${p.cost}` : ""}`.split(" ")) { const next = l ? `${l} ${q}` : q; if (l && wide(next, 2) + key + 14 > room) { lines.push(l); l = q; } else l = next; }
    lines.push(l);
    const w = Math.max(...lines.map((q) => wide(q, 2))) + key + 14, ht = lines.length * 13 + 7, x = Math.round(from + 5 + (room - w) / 2), y = H - 4 - ht; g.globalAlpha = 0.86; box(g, x, y, w, ht, "#2a1610"); g.globalAlpha = 1;
    if (key) { box(g, x + 5, y + Math.floor(ht / 2) - 7, 14, 14, "#f8edd6"); words(g, "E", x + 12, y + Math.floor(ht / 2) - 5, "#2a1610", { k: 2, edge: null }); }
    lines.forEach((q, n) => words(g, q, x + key + (w - key) / 2, y + 5 + n * 13, p.why || !p.can ? "#ff9a88" : "#ffe080", { k: 2 }));
  }
  // Who it's aiming at, if it's not you doing it, and a tick when you hit one.
  const m = s.mark, ax = s.sight ? s.sight.x : m ? Math.round(m.x - s.cam[0]) : 0, ay = s.sight ? s.sight.y : m ? Math.round(m.y - s.cam[1]) - (m.crawl || m.kind === "dog" ? 9 : 20) : 0;
  if (m && m.hp > 0 && !s.dead && !s.won) reticle(g, ax, ay, 9 + (calm ? 0 : Math.round(s.kick * 3)));
  if ((s.sight || m) && s.hitT < (s.hitKill ? 0.2 : 0.11) && !s.dead) { const k = s.hitT / 0.2, a = 6 + k * 5, b = a + (s.hitKill ? 5 : 3); g.lineCap = "butt"; for (const [w, c] of [[3.4, "#1a0606"], [1.6, s.hitKill ? "#ff4a3a" : "#ffffff"]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(ax + dx * a, ay + dy * a); g.lineTo(ax + dx * b, ay + dy * b); } g.stroke(); } }
  const h = gunOf(s);
  if (h.ammo <= 0 && s.reload <= 0 && h.id !== "pistol" && h.spare <= 0 && !s.dead && Math.floor(s.t * 3) % 2) words(g, "No ammo", W / 2, 132, "#ff9a88", { k: 2 });
  else if (h.ammo <= magOf(h) * 0.2 && s.reload <= 0 && h.ammo > 0 && h.spare > 0 && !o.touch && Math.floor(s.t * 3) % 2) words(g, "R", W / 2, 132, "#fff6dc", { k: 2 });
  if (s.banner > 0) {
    const k = clamp(Math.min(1, (2.6 - s.banner) * 5, s.banner * 3), 0, 1);
    g.globalAlpha = k; const title = s.dogs ? "Dogs" : s.mode === "basic" ? hourOf(s) : `Round ${s.round}`; words(g, title, W / 2, 60, s.dogs ? "#ff9a88" : "#ffe080", { k: 4 });
    if (s.news) { const id = h.id as GunId, q = HORDE[`gun_${id}`]; put(g, kit, q, W / 2 - q[2], 90, { k: 2 }); words(g, s.news, W / 2, 120, "#fff6dc"); }
    else words(g, s.dogs ? (s.mode === "basic" ? hourOf(s) : `Round ${s.round}`) : s.mode === "basic" ? (s.round === s.first ? s.arena.name : `Round ${s.round}`) : s.round === 1 ? "The power's out" : "", W / 2, 90, "#fff6dc");
    g.globalAlpha = 1;
  }
  if (s.safe > 0.6 && !s.dead) { g.globalAlpha = (Math.min(0.9, s.safe) - 0.6) * 0.7; box(g, 0, 0, W, H, "#c8302a"); g.globalAlpha = 1; }
  if (s.hp === 1 && !s.dead) { g.globalAlpha = 0.2 + (calm ? 0 : 0.1 * Math.sin(s.t * 6)); for (const [x, y, w, q] of [[0, 0, W, 5], [0, H - 5, W, 5], [0, 0, 5, H], [W - 5, 0, 5, H]]) box(g, x, y, w, q, "#e0302a"); g.globalAlpha = 1; }
  if (s.dead > 0) { g.globalAlpha = clamp(s.dead * 0.55, 0, 0.8); box(g, 0, 0, W, H, "#1a0c10"); g.globalAlpha = 1; words(g, "Shift over", W / 2, 80, "#ff9a88", { k: 4 }); }
  if (s.won > 0) { g.globalAlpha = clamp(s.won * 0.5, 0, 0.5); box(g, 0, 0, W, H, "#ffd890"); g.globalAlpha = 1; words(g, "06:00", W / 2, 66, "#ffe080", { k: 5 }); words(g, "Morning", W / 2, 104, "#fff6dc", { k: 3 }); }
}
function map(g: G, s: Horde): void {
  const k = 0.062, mw = PLANT_W * k, mh = PLANT_H * k, x0 = W - mw - 6, y0 = 22, open = seen(s.doors);
  g.globalAlpha = 0.72; box(g, x0 - 3, y0 - 3, mw + 6, mh + 6, "#1a0f0c"); g.globalAlpha = 0.95;
  for (const r of PLANT_AT) { const w = ROOMS[r.id].w * k, h = ROOMS[r.id].h * k, x = x0 + r.x * k, y = y0 + r.y * k; if (open.has(r.id)) box(g, x, y, w, h, r.id === "reactor" ? "#4a7ab8" : "#8a7a68"); else { g.strokeStyle = "#5a4c44"; g.lineWidth = 0.8; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } }
  for (const d of s.doors) { const w = d.walk; if (d.open) box(g, x0 + w.x * k, y0 + w.y * k, Math.max(1.5, w.w * k), Math.max(1.5, w.h * k), "#b8a890"); else if (open.has(d.joins[0]) || open.has(d.joins[1])) disc(g, x0 + (d.pile.x + d.pile.w / 2) * k, y0 + (d.pile.y + d.pile.h / 2) * k, 1.6, 1.6, d.power && !s.power ? "#c84a3a" : "#ffe080"); }
  if (!s.power) { const q = SPOTS.find((p) => p.id === "power"); if (q && Math.floor(s.t * 2) % 2) disc(g, x0 + q.x * k, y0 + (q.y - 20) * k, 2, 2, "#7fe08a"); }
  for (const d of s.drops) disc(g, x0 + d.x * k, y0 + d.y * k, 1.6, 1.6, "#70b8ff");
  disc(g, x0 + s.x * k, y0 + s.y * k, 2.2, 2.2, "#ffffff"); g.globalAlpha = 1;
}
