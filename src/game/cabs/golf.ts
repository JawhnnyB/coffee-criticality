/**
 * GOLF.CAB. Five holes round Mabel's: a straight one, two kettles, a van that won't park, a bridge and a cooling fan.
 * Point, hold, let go. The holes are in golf-holes.json, which the painter (tools/roomkit/cabs.py) reads too, so what
 * the ball hits is what's painted.
 */
import { TUNE } from "../cabLevels";
import { GOLF, SRC } from "./art";
import HOLES_JSON from "./golf-holes.json";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, ease, pic, puff, put, stepBits, stepPops, words } from "./kit";

export interface Hole {
  name: string; par: number; tee: number[]; cup: number[]; walls: number[][];
  sand?: number[][]; water?: number[][]; kettles?: number[][];
  van?: { y: number; from: number; to: number; w: number; h: number; v: number };
  fan?: { x: number; y: number; r: number; v: number };
}
export const HOLES = HOLES_JSON as Hole[];
export const PAR = HOLES.reduce((a, h) => a + h.par, 0);
const R = 3, MOST = 8;
/** As hard as you can hit it. */
export const HIT = 360;
export interface Golf extends Base {
  rnd: Rnd; damp: number; at: number; card: number[]; strokes: number;
  x: number; y: number; vx: number; vy: number; fromX: number; fromY: number; roll: number;
  phase: "aim" | "roll" | "splash" | "sunk"; wait: number; aim: number; power: number; rising: boolean; charging: boolean; swing: number; struck: number;
  kettle: number[]; bits: Bit[]; pops: Pop[]; intro: number; still: number; clock: number; inSand: boolean;
}
const vanX = (h: Hole, t: number) => { const v = h.van; if (!v) return 0; const span = v.to - v.from, q = (t * v.v) % (span * 2); return v.from + (q < span ? q : span * 2 - q); };
const vanV = (h: Hole, t: number) => { const v = h.van; if (!v) return 0; const span = v.to - v.from; return (t * v.v) % (span * 2) < span ? v.v : -v.v; };

/** A round ball against a square thing. Returns true if they touched. */
function off(s: Golf, x: number, y: number, w: number, h: number, bounce: number, mx = 0): boolean {
  const nx = clamp(s.x, x, x + w), ny = clamp(s.y, y, y + h), dx = s.x - nx, dy = s.y - ny, d = Math.hypot(dx, dy);
  if (d >= R) return false;
  let ux: number, uy: number, out: number;
  if (d > 0.001) { ux = dx / d; uy = dy / d; out = R - d; }
  else {
    // Right inside it: out by the nearest side.
    const l = s.x - x, r = x + w - s.x, t = s.y - y, b = y + h - s.y, m = Math.min(l, r, t, b);
    [ux, uy, out] = m === l ? [-1, 0, l + R] : m === r ? [1, 0, r + R] : m === t ? [0, -1, t + R] : [0, 1, b + R];
  }
  s.x += ux * out;
  s.y += uy * out;
  const v = (s.vx - mx) * ux + s.vy * uy;
  if (v < 0) { s.vx -= (1 + bounce) * v * ux; s.vy -= (1 + bounce) * v * uy; }
  return v < -18;
}
/** One small step of the ball. The bots in scripts/cabs.test.mjs use the same one. */
export function rollBall(s: Golf, dt: number): void {
  const h = HOLES[s.at], n = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy) * dt) / 1.5));
  for (let k = 0; k < n; k++) {
    const q = dt / n;
    s.x += s.vx * q;
    s.y += s.vy * q;
    s.inSand = !!h.sand?.some(([x, y, rx, ry]) => ((s.x - x) / rx) ** 2 + ((s.y - y) / ry) ** 2 < 1);
    const f = Math.exp(-(s.damp + (s.inSand ? 6 : 0)) * q), v = Math.hypot(s.vx, s.vy), slow = Math.max(0, v * f - 7 * q) / (v || 1);
    s.vx *= slow;
    s.vy *= slow;
    let hit = false;
    for (const [x, y, w, g] of h.walls) hit = off(s, x, y, w, g, 0.74) || hit;
    if (hit) { s.cues.push("knock"); puff(s.bits, s.rnd, 3, s.x, s.y, ["#e8d8a8", "#c8a868"], { v: 26, life: 0.3 }); }
    h.kettles?.forEach(([x, y, r], i) => {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d >= r + R) return;
      const ux = (s.x - x) / (d || 1), uy = (s.y - y) / (d || 1), into = s.vx * ux + s.vy * uy;
      s.x = x + ux * (r + R);
      s.y = y + uy * (r + R);
      if (into < 0) { s.vx -= 1.9 * into * ux; s.vy -= 1.9 * into * uy; s.vx += ux * 34; s.vy += uy * 34; s.kettle[i] = 0.5; s.cues.push("kettle"); s.says.push("kettle"); }
    });
    if (h.van && off(s, vanX(h, s.clock) - h.van.w / 2, h.van.y - h.van.h / 2, h.van.w, h.van.h, 0.5, vanV(h, s.clock))) { s.cues.push("knock"); s.says.push("van"); }
    if (h.fan) for (let b = 0; b < 3; b++) {
      const a = s.clock * h.fan.v + (b * Math.PI * 2) / 3, ax = Math.cos(a), ay = Math.sin(a), rx = s.x - h.fan.x, ry = s.y - h.fan.y, along = rx * ax + ry * ay, side = -rx * ay + ry * ax;
      if (along < 0 || along > h.fan.r || Math.abs(side) > R + 2.5) continue;
      const sg = side >= 0 ? 1 : -1, nx = -ay * sg, ny = ax * sg, push = h.fan.v * along * sg, into = s.vx * nx + s.vy * ny - push;
      s.x += nx * (R + 2.5 - Math.abs(side));
      s.y += ny * (R + 2.5 - Math.abs(side));
      if (into < 0) { s.vx -= 1.5 * into * nx; s.vy -= 1.5 * into * ny; if (into < -20) s.cues.push("knock"); }
    }
    if (h.fan && Math.hypot(s.x - h.fan.x, s.y - h.fan.y) < 8 + R) { const d = Math.hypot(s.x - h.fan.x, s.y - h.fan.y) || 1, ux = (s.x - h.fan.x) / d, uy = (s.y - h.fan.y) / d, into = s.vx * ux + s.vy * uy; s.x = h.fan.x + ux * (8 + R); s.y = h.fan.y + uy * (8 + R); if (into < 0) { s.vx -= 1.6 * into * ux; s.vy -= 1.6 * into * uy; s.cues.push("knock"); } }
    if (h.water?.some(([x, y, w, g]) => s.x > x + 1 && s.x < x + w - 1 && s.y > y + 1 && s.y < y + g - 1)) { s.phase = "splash"; s.wait = 1; return; }
    const cx = h.cup[0] - s.x, cy = h.cup[1] - s.y, d = Math.hypot(cx, cy), now = Math.hypot(s.vx, s.vy);
    if (d < 5.5 && now < 130) { s.phase = "sunk"; s.wait = 0; s.vx = 0; s.vy = 0; return; }
    // The rim of the cup leans on a ball that's nearly there.
    if (d < 10 && now < 170) { s.vx += (cx / d) * 420 * q; s.vy += (cy / d) * 420 * q; }
  }
}
function tee(s: Golf, at: number): void {
  s.at = at;
  const h = HOLES[at];
  [s.x, s.y] = h.tee;
  s.fromX = s.x; s.fromY = s.y; s.vx = 0; s.vy = 0; s.strokes = 0; s.phase = "aim"; s.power = 0; s.charging = false; s.intro = 1.7; s.kettle = (h.kettles ?? []).map(() => 0); s.bits = [];
  s.aim = Math.atan2(h.cup[1] - s.y, h.cup[0] - s.x);
}
export function putt(s: Golf, aim: number, power: number): void {
  s.fromX = s.x; s.fromY = s.y;
  const v = 34 + (HIT - 34) * clamp(power, 0, 1);
  s.vx = Math.cos(aim) * v; s.vy = Math.sin(aim) * v;
  s.strokes += 1; s.phase = "roll"; s.still = 0; s.struck = 0.25; s.cues.push("putt");
}
export const scoreOf = (card: number[]) => Math.max(0, 10 - (card.reduce((a, b) => a + b, 0) - PAR));

export const golf: Cab<Golf> = {
  id: "golf", title: "Mabel's golf", w: 320, h: 180,
  how: [["Aim", "point where you want it to go, or left and right"], ["Hit", "hold, and let go. It fills up, then it empties"], ["Score", "10 for par, and one off for every stroke over"]],
  art: [SRC("golf"), ...HOLES.map((_, i) => SRC(`golf-${i + 1}`))],
  fresh({ level, rnd }) {
    const s: Golf = { ...base(), rnd, damp: TUNE.golfDamp[level - 1], at: 0, card: [], strokes: 0, x: 0, y: 0, vx: 0, vy: 0, fromX: 0, fromY: 0, roll: 0, phase: "aim", wait: 0, aim: 0, power: 0, rising: true, charging: false, swing: 0, struck: 0, kettle: [], bits: [], pops: [], intro: 0, still: 0, clock: 0, inSand: false };
    tee(s, 0);
    return s;
  },
  step(s, i, dt) {
    const h = HOLES[s.at];
    s.t += dt; s.clock += dt;
    s.intro = Math.max(0, s.intro - dt);
    s.struck = Math.max(0, s.struck - dt);
    s.kettle = s.kettle.map((k) => Math.max(0, k - dt));
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    if (s.phase === "aim") {
      // A thing that moves can still knock a ball that's waiting.
      if (h.van || h.fan) { rollBall(s, dt); if (s.phase !== "aim") return; if (Math.hypot(s.vx, s.vy) > 3) return; }
      if (i.pointer && i.on && Math.hypot(i.mx - s.x, i.my - s.y) > 4) s.aim = Math.atan2(i.my - s.y, i.mx - s.x);
      if (i.ax) { s.aim += i.ax * dt * (s.charging ? 0.5 : 1.5); i.pointer = false; }
      if (i.hit) { s.charging = true; s.power = 0; s.rising = true; }
      if (s.charging && i.held) { s.power += (s.rising ? 1 : -1) * dt * 0.95; if (s.power >= 1) { s.power = 1; s.rising = false; } if (s.power <= 0) { s.power = 0; s.rising = true; } }
      if (s.charging && !i.held) { s.charging = false; if (s.power > 0.02) putt(s, s.aim, s.power); }
      return;
    }
    if (s.phase === "roll") {
      const sand = s.inSand;
      rollBall(s, dt);
      s.roll += Math.hypot(s.vx, s.vy) * dt;
      if (s.inSand && !sand) { s.cues.push("sand"); puff(s.bits, s.rnd, 6, s.x, s.y, ["#ecd8a0", "#d8bc78"], { v: 30, life: 0.4, g: 120, up: 20 }); }
      if ((s.phase as string) === "splash") { s.cues.push("splash"); s.says.push("water"); puff(s.bits, s.rnd, 16, s.x, s.y, ["#c8ecf4", "#7fc0d8", "#ffffff"], { v: 46, life: 0.7, g: 150, up: 46 }); return; }
      if ((s.phase as string) === "sunk") { s.cues.push("cup"); return; }
      s.still = Math.hypot(s.vx, s.vy) < 5 ? s.still + dt : 0;
      if (s.still > 0.12) { s.vx = 0; s.vy = 0; if (s.strokes >= MOST) { s.phase = "sunk"; s.wait = 0; } else { s.phase = "aim"; s.power = 0; if (!i.pointer) s.aim = Math.atan2(h.cup[1] - s.y, h.cup[0] - s.x); } }
      return;
    }
    s.wait += dt;
    if (s.phase === "splash") {
      if (s.wait > 2) { s.x = s.fromX; s.y = s.fromY; s.vx = 0; s.vy = 0; s.strokes += 1; s.phase = s.strokes >= MOST ? "sunk" : "aim"; s.wait = 0; s.pops.push({ x: s.x, y: s.y - 12, t: 0, text: "+1", c: "#ff9a88", k: 2 }); }
      return;
    }
    if (s.wait - dt <= 0.35 && s.wait > 0.35) {
      const d = s.strokes - h.par, w = s.strokes >= MOST ? "Pick it up" : s.strokes === 1 ? "In one" : d <= -2 ? "Two under" : d === -1 ? "One under" : d === 0 ? "Par" : d === 1 ? "One over" : `${d} over`;
      s.pops.push({ x: clamp(h.cup[0], 60, 260), y: h.cup[1] + 22, t: 0, text: w, c: d <= 0 ? "#ffe080" : "#fff6dc", k: 2 });
      s.says.push(s.strokes === 1 ? "ace" : d < 0 ? "under" : d === 0 ? "par" : "over");
      if (d <= 0) { s.cues.push(d < 0 ? "great" : "good"); puff(s.bits, s.rnd, d < 0 ? 26 : 12, h.cup[0], h.cup[1] - 6, ["#ffe080", "#f08070", "#7fc0d8", "#a8d870"], { v: 70, life: 0.9, g: 120, up: 40 }); }
    }
    if (s.wait > 1.7) {
      s.card.push(s.strokes);
      if (s.at + 1 >= HOLES.length) { const tot = s.card.reduce((a, b) => a + b, 0), d = tot - PAR; s.over = { score: scoreOf(s.card), head: d === 0 ? "Even par" : d < 0 ? `${-d} under par` : `${d} over par`, line: `${tot} strokes. ${HOLES.map((q, k) => `${q.name} ${s.card[k]}`).join(", ")}.` }; }
      else tee(s, s.at + 1);
    }
  },
  hud: (s) => { const tot = s.card.reduce((a, b) => a + b, 0) - HOLES.slice(0, s.card.length).reduce((a, h) => a + h.par, 0); return [`Hole ${s.at + 1} of ${HOLES.length}`, `Par ${HOLES[s.at].par}`, `Stroke ${s.phase === "aim" ? s.strokes + 1 : s.strokes}`, tot === 0 ? "Even" : tot > 0 ? `${tot} over` : `${-tot} under`]; },
  draw,
};

function draw(g: G, s: Golf, o: { now: number; calm: boolean }): void {
  const h = HOLES[s.at], kit = pic(SRC("golf")), ground = pic(SRC(`golf-${s.at + 1}`)), t = o.calm ? 0 : s.clock;
  if (ground) g.drawImage(ground, 0, 0); else box(g, 0, 0, 320, 180, "#6fa84c");
  if (!o.calm) for (const [x, y, w, k] of h.water ?? []) for (let i = 0; i < 9; i++) { const q = (t * 0.4 + i * 0.37) % 1; if (q < 0.5) box(g, Math.round(x + 6 + ((i * 29) % (w - 18)) + q * 6), Math.round(y + 8 + ((i * 17) % (k - 16))), 5 + (i % 3) * 2, 1, q < 0.25 ? "#d8f0f4" : "#a8d8e4"); }
  // The flag's shadow, the cup, and then the flag.
  const [cx, cy] = h.cup, wave = o.calm ? 0 : Math.floor(s.t * 6) % 4;
  g.globalAlpha = 0.25; g.fillStyle = "#10240c"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 20, cy + 7); g.lineTo(cx + 20, cy + 5); g.closePath(); g.fill(); g.globalAlpha = 1;
  put(g, kit, GOLF.cup, cx - 7, cy - 5);
  const flag = () => { const up = s.phase === "sunk" ? ease(s.wait * 2.4) * 9 : 0; box(g, cx - 1, cy - 32 - up, 3, 31, "#3b2318"); box(g, cx, cy - 31 - up, 1, 29, "#f6ecd6"); put(g, kit, GOLF[`flag${wave}`], cx + 1, cy - 32 - up); };
  h.kettles?.forEach(([x, y], i) => { const k = s.kettle[i] ?? 0, j = k > 0 && !o.calm ? Math.sin(k * 60) * 2 * k : 0; disc(g, x + 2, y + 5, 13, 8, "rgba(20,30,10,0.3)"); put(g, kit, GOLF.kettle, x - 15 + j, y - 15); if (!o.calm) for (let q = 0; q < 3; q++) { const u = (s.t * (k > 0 ? 1.6 : 0.6) + q / 3) % 1; g.globalAlpha = (1 - u) * 0.6; disc(g, x + 13 + Math.sin(u * 6 + q) * 3, y - 12 - u * 20, 2 + u * 3, 2 + u * 3, "#ffffff"); } g.globalAlpha = 1; });
  const ball = () => {
    if (s.phase === "splash") return;
    const k = s.phase === "sunk" ? 1 - ease(s.wait * 5) : 1, x = s.phase === "sunk" ? cx : s.x, y = s.phase === "sunk" ? cy : s.y;
    if (k <= 0.02) return;
    disc(g, x + 1.6, y + 1.8, 3.4 * k, 2.4 * k, "rgba(16,36,12,0.4)");
    disc(g, x, y, 3.6 * k, 3.6 * k, "#3b2318");
    disc(g, x, y, 2.9 * k, 2.9 * k, "#fffaf0");
    const a = s.roll * 0.4;
    if (k > 0.8) { disc(g, x + Math.cos(a) * 1.3, y + Math.sin(a * 0.9) * 1.1, 0.7, 0.7, "#c8bca8"); disc(g, x - 1, y - 1.1, 0.9, 0.9, "#ffffff"); }
  };
  if (h.fan) { put(g, kit, GOLF.fanbase, h.fan.x - 13, h.fan.y - 13); for (let b = 0; b < 3; b++) { g.save(); g.translate(h.fan.x + 2, h.fan.y + 4); g.rotate(s.clock * h.fan.v + (b * Math.PI * 2) / 3); box(g, 6, -3, h.fan.r - 6, 6, "rgba(16,30,12,0.28)"); g.restore(); } for (let b = 0; b < 3; b++) { g.save(); g.translate(h.fan.x, h.fan.y); g.rotate(s.clock * h.fan.v + (b * Math.PI * 2) / 3); put(g, kit, GOLF.blade, 4, -5); g.restore(); } put(g, kit, GOLF.hub, h.fan.x - 8, h.fan.y - 8); }
  if (h.van) { const x = Math.round(vanX(h, s.clock)), right = vanV(h, s.clock) > 0; disc(g, x + 3, h.van.y + 13, 27, 6, "rgba(16,30,12,0.32)"); put(g, kit, GOLF[`van${o.calm ? 0 : Math.floor(s.t * 6) % 2}`], x - 27, h.van.y - 23, { flip: !right }); }
  if (cy <= s.y) flag();
  if (s.phase === "aim" && s.intro < 1.4) {
    // Which way, and how hard.
    const len = s.charging ? 14 + s.power * 62 : 34, ux = Math.cos(s.aim), uy = Math.sin(s.aim);
    for (let d = 9 + ((s.t * 14) % 6); d < len; d += 6) { const x = s.x + ux * d, y = s.y + uy * d; disc(g, x, y, 1.8, 1.8, "#2a3a18"); disc(g, x, y, 1.1, 1.1, "#fff6dc"); }
    if (s.charging) { g.lineWidth = 3; g.strokeStyle = "#2a1610"; g.beginPath(); g.arc(s.x, s.y, 8, -Math.PI / 2, Math.PI * 1.5); g.stroke(); g.strokeStyle = s.power > 0.85 ? "#e0483a" : s.power > 0.5 ? "#e8a03c" : "#ffe080"; g.beginPath(); g.arc(s.x, s.y, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.power); g.stroke(); }
  }
  ball();
  if (s.phase === "aim" || s.struck > 0) {
    // The putter goes back as you hold, and through when you let go.
    const k = s.struck > 0 ? 1 - s.struck / 0.25 : 0, away = s.struck > 0 ? 7 - ease(k) * 12 : 7 + s.power * 10, bx = s.struck > 0 ? s.fromX : s.x, by = s.struck > 0 ? s.fromY : s.y, ux = Math.cos(s.aim), uy = Math.sin(s.aim);
    g.save(); g.globalAlpha = s.struck > 0 ? clamp(s.struck * 8, 0, 1) : 1; g.translate(bx - ux * away, by - uy * away); g.rotate(s.aim); box(g, -3, -6, 5, 12, "#3b2318"); box(g, -2, -5, 3, 10, "#c8d0d0"); box(g, -2, -5, 1, 10, "#ffffff"); g.restore();
  }
  if (cy > s.y) flag();
  drawBits(g, s.bits);
  if (s.phase === "splash") for (let q = 0; q < 2; q++) { const u = clamp((s.wait - 1 - q * 0.18) / 0.7, 0, 1); if (u > 0 && u < 1) { g.globalAlpha = 1 - u; g.strokeStyle = "#e8f8fa"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(s.x, s.y, 3 + u * 14, 2 + u * 8, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; } }
  drawPops(g, s.pops);
  if (s.intro > 0) { const k = clamp(Math.min((1.7 - s.intro) * 5, s.intro * 4), 0, 1); g.globalAlpha = k; words(g, HOLES[s.at].name, 160, 74 - (1 - k) * 8, "#ffe080", { k: 3 }); words(g, `Par ${HOLES[s.at].par}`, 160, 98, "#fff6dc"); g.globalAlpha = 1; }
}
