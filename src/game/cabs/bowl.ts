/**
 * BOWL.CAB. Lane two. Stand, aim, let go. The ball and the pins are real weights knocking into each other, so the ball
 * only ever hits a few of them and the pins do the rest, which is why Jordan likes it.
 */
import { TUNE } from "../cabLevels";
import { BOWL, SRC } from "./art";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, ease, lerp, pic, puff, put, spring, stepBits, stepPops, words } from "./kit";

// Meters, but for the length of the lane, which is short so the pins are close enough to look at.
export const LANE = 7.2, HALF = 0.53;
const BALL = 0.108, PIN = 0.06, HEAVY = 6.4, LIGHT = 1.55, W = 320, H = 180;
export interface Pin { x: number; z: number; vx: number; vz: number; up: boolean; tilt: number; dir: number; gone: boolean; wob: number; home: [number, number] }
export interface Bowl extends Base {
  rnd: Rnd; level: number; phase: "stand" | "aim" | "power" | "roll" | "count" | "sweep";
  x: number; angle: number; power: number; clock: number; wait: number;
  ball: { x: number; z: number; vx: number; vz: number; spin: number; gutter: boolean; hit: number };
  pins: Pin[]; standing: number; frames: number[][]; cam: number; bits: Bit[]; pops: Pop[]; big: string; bigT: number; touched: Set<number>; set: number; crash: number;
}
export function rack(): Pin[] {
  const p: Pin[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const x = (c - r / 2) * 0.305, z = LANE + r * 0.264; p.push({ x, z, vx: 0, vz: 0, up: true, tilt: 0, dir: 0, gone: false, wob: 0, home: [x, z] }); }
  return p;
}
/** Ten-pin scoring over three frames: a strike takes your next two balls, a spare your next one. */
export function tally(frames: number[][]): number {
  let sum = 0;
  frames.forEach((f, i) => {
    const pins = f.reduce((a, b) => a + b, 0), next = frames.slice(i + 1).flat();
    if (i === 2) { sum += pins; return; }
    sum += pins;
    if (f[0] === 10) sum += (next[0] ?? 0) + (next[1] ?? 0);
    else if (pins === 10) sum += next[0] ?? 0;
  });
  return sum;
}
export const done = (f: number[], last: boolean): boolean => (last ? (f[0] === 10 || (f[0] ?? 0) + (f[1] ?? 0) === 10 ? f.length >= 3 : f.length >= 2) : f[0] === 10 || f.length >= 2);
export const pinsFor = (total: number) => Math.floor(total / 6);

export function release(s: Bowl): void {
  const p = s.power, off = p > 0.55 && p < 0.86 ? 0 : (s.rnd() - 0.5) * 0.02, v = 4.5 + p * 2.7, a = s.angle + off;
  s.ball = { x: s.x, z: 0, vx: Math.sin(a) * v, vz: Math.cos(a) * v, spin: 0, gutter: false, hit: 0 };
  s.phase = "roll"; s.wait = 0; s.touched = new Set(); s.crash = 0;
  s.cues.push("roll");
}
export function physics(s: Bowl, dt: number): void {
  const b = s.ball, n = 5, q = dt / n;
  for (let k = 0; k < n; k++) {
    if (b.z < LANE + 1.6) {
      b.x += b.vx * q; b.z += b.vz * q; b.spin += b.vz * q * 9;
      if (!b.gutter) {
        // An oiled lane carries it to the right. You aim against it.
        b.vx += TUNE.bowlDrift[s.level - 1] * 0.0031 * q;
        if (Math.abs(b.x) > HALF + 0.02 && b.z < LANE + 0.1) { b.gutter = true; s.cues.push("gutter"); }
      } else { b.vx *= Math.exp(-14 * q); b.x = lerp(b.x, Math.sign(b.x) * (HALF + 0.13), 1 - Math.exp(-14 * q)); }
      if (!b.gutter) for (let i = 0; i < s.pins.length; i++) {
        const p = s.pins[i];
        if (p.gone) continue;
        const r = BALL + (p.up ? PIN : PIN * 0.8), dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz);
        if (d >= r || d < 1e-6) continue;
        const ux = dx / d, uz = dz / d, into = (b.vx - p.vx) * ux + (b.vz - p.vz) * uz;
        p.x = b.x + ux * r; p.z = b.z + uz * r;
        if (into <= 0) continue;
        const j = (1.62 * into) / (1 / HEAVY + 1 / LIGHT);
        b.vx -= (j / HEAVY) * ux; b.vz -= (j / HEAVY) * uz; p.vx += (j / LIGHT) * ux + (s.rnd() - 0.5) * 0.25; p.vz += (j / LIGHT) * uz;
        knock(s, p); s.touched.add(i); s.crash += 1;
      }
    }
    for (let i = 0; i < s.pins.length; i++) {
      const p = s.pins[i];
      if (p.gone) continue;
      const v = Math.hypot(p.vx, p.vz);
      if (v > 0) { const f = Math.max(0, v - (p.up ? 3 : 1.5) * q) / v; p.vx *= f; p.vz *= f; p.x += p.vx * q; p.z += p.vz * q; }
      if (!p.up) p.tilt = Math.min(1, p.tilt + q * (3.2 + v * 1.4));
      if (p.z > LANE + 1.5 || Math.abs(p.x) > HALF + 0.3) p.gone = true;
      if (v < 0.06) continue;
      for (let m = 0; m < s.pins.length; m++) {
        const o = s.pins[m];
        if (m === i || o.gone) continue;
        // A pin that's going over reaches further than one that's standing.
        const r = (p.up ? PIN : PIN + 0.055 * Math.min(1, p.tilt * 2)) + (o.up ? PIN : PIN * 0.7), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
        if (d >= r || d < 1e-6) continue;
        const ux = dx / d, uz = dz / d, into = (p.vx - o.vx) * ux + (p.vz - o.vz) * uz;
        if (into <= 0.02) continue;
        const j = into * 0.86;
        p.vx -= j * ux; p.vz -= j * uz; o.vx += j * ux; o.vz += j * uz;
        if (o.up && j > 0.32) { knock(s, o); s.crash += 1; } else if (o.up) o.wob = Math.max(o.wob, j);
      }
    }
  }
}
function knock(s: Bowl, p: Pin): void {
  if (!p.up) return;
  p.up = false;
  p.dir = Math.atan2(p.vx, Math.abs(p.vz) + 0.2);
  s.cues.push("pin");
}
const live = (s: Bowl) => s.pins.filter((p) => p.up).length;

export const bowl: Cab<Bowl> = {
  id: "bowl", title: "Lane two", w: W, h: H,
  how: [["Stand", "point along the line, or left and right. Press"], ["Aim", "the arrow swings. Press when it points where you want"], ["Let go", "press in the green. Then it's up to the pins"]],
  art: [SRC("bowl"), SRC("bowl-back")],
  fresh({ level, rnd }) {
    return { ...base(), rnd, level, phase: "stand", x: 0, angle: 0, power: 0, clock: 0, wait: 0, ball: { x: 0, z: 0, vx: 0, vz: 0, spin: 0, gutter: false, hit: 0 }, pins: rack(), standing: 10, frames: [[]], cam: 0, bits: [], pops: [], big: "", bigT: 9, touched: new Set(), set: 1, crash: 0 };
  },
  step(s, i, dt) {
    s.t += dt; s.clock += dt; s.bigT += dt; s.set = Math.min(1, s.set + dt * 1.5);
    s.shake = Math.max(0, s.shake - dt * 12);
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    for (const p of s.pins) p.wob = Math.max(0, p.wob - dt * 0.8);
    const quick = 1 + (s.level - 1) * 0.25;
    if (s.phase === "stand") {
      s.cam += (0 - s.cam) * (1 - Math.exp(-5 * dt));
      if (i.pointer && i.on) s.x += (clamp((i.mx - 160) / 118, -HALF + 0.12, HALF - 0.12) - s.x) * (1 - Math.exp(-16 * dt));
      if (i.ax) s.x = clamp(s.x + i.ax * dt * 0.6, -HALF + 0.12, HALF - 0.12);
      s.ball = { ...s.ball, x: s.x, z: 0, gutter: false };
      if (i.hit && s.set >= 1) { s.phase = "aim"; s.clock = 0; s.cues.push("tick"); }
      return;
    }
    if (s.phase === "aim") {
      s.angle = Math.sin(s.clock * 2.1 * quick) * 0.09;
      if (i.hit) { s.phase = "power"; s.clock = 0; s.cues.push("tock"); }
      return;
    }
    if (s.phase === "power") {
      const q = (s.clock * 0.95 * quick) % 2;
      s.power = q < 1 ? q : 2 - q;
      if (i.hit) release(s);
      return;
    }
    if (s.phase === "roll") {
      const was = live(s), heard = s.crash;
      physics(s, dt);
      if (s.crash - heard > 2) { s.cues.push("crash"); s.shake = 4; }
      if (was > live(s)) puff(s.bits, s.rnd, 3, 160 + s.ball.x * 70, 96, ["#ffffff", "#ffe8c0"], { v: 60, life: 0.3 });
      s.cam += (clamp(s.ball.z - 1.1, 0, 5.75) - s.cam) * (1 - Math.exp(-6 * dt));
      const quiet = s.ball.z > LANE + 1.2 && s.pins.every((p) => p.gone || Math.hypot(p.vx, p.vz) < 0.05);
      s.wait = quiet ? s.wait + dt : 0;
      if (s.wait > 0.35) { s.phase = "count"; s.wait = 0; count(s); }
      return;
    }
    s.wait += dt;
    if (s.phase === "count") {
      if (s.wait > 1.25) { s.phase = "sweep"; s.wait = 0; s.cues.push("sweep"); }
      return;
    }
    if (s.wait > 0.45) for (const p of s.pins) if (!p.up) p.gone = true;
    if (s.wait < 0.95) return;
    const at = s.frames.length - 1, f = s.frames[at], last = at === 2;
    if (done(f, last)) {
      if (last) { const total = tally(s.frames), strikes = s.frames.flat().filter((n, k, a) => n === 10 && (k === 0 || a[k - 1] !== 0)).length; s.over = { score: pinsFor(total), head: `${total} points`, line: `${s.frames.map((q) => show(q).join(" ")).join(", then ")}.${strikes > 1 ? ` ${strikes} strikes.` : ""} It's one for every six points.` }; return; }
      s.frames.push([]); s.pins = rack(); s.set = 0;
    } else if (live(s) === 0) { s.pins = rack(); s.set = 0; }
    s.standing = live(s);
    s.phase = "stand"; s.power = 0; s.x = 0; s.clock = 0;
  },
  hud: (s) => [`Frame ${Math.min(3, s.frames.length)} of 3`, s.frames.filter((f) => f.length).map((f) => show(f).join(" ")).join(",  "), `${tally(s.frames)} points`].filter(Boolean),
  draw,
};
/** How a card shows it: X for all ten, / for the rest of them, - for none. */
export function show(f: number[]): string[] {
  let up = 10;
  return f.map((n, k) => {
    const all = n === up, fresh = up === 10;
    up = all ? 10 : up - n;
    if (!all && k % 2 === 1 && f.length < 3) up = 10;
    return all ? (fresh ? "X" : "/") : n === 0 ? "-" : String(n);
  });
}
function count(s: Bowl): void {
  const now = live(s), n = s.standing - now, f = s.frames[s.frames.length - 1], fresh = s.standing === 10, by = [...s.touched].filter((k) => !s.pins[k].up).length;
  f.push(n);
  s.bigT = 0;
  if (n === 10 && fresh) { s.big = "Strike"; s.cues.push("strike"); s.says.push("strike"); }
  else if (now === 0) { s.big = "Spare"; s.cues.push("great"); s.says.push("spare"); }
  else if (n === 0) { s.big = s.ball.gutter ? "Gutter" : "Missed"; s.cues.push("no"); s.says.push("gutter"); }
  else {
    s.big = `${n}`;
    s.cues.push("good");
    const left = s.pins.filter((p) => p.up).map((p) => p.home[0]);
    s.says.push(f.length === 1 && left.length > 1 && left.length < 5 && Math.max(...left) - Math.min(...left) > 0.55 ? "split" : "few");
  }
  if (n > by && by > 0 && n > 3) s.pops.push({ x: 160, y: 142, t: -0.9, text: `Ball ${by}. Pins ${n - by}`, c: "#fff6dc", k: 2 });
}

// ---------------------------------------------------------------------------------------------------------------------
const F = 304, SKY = 40, EYE = 1.09, BACK = 2.6;
function draw(g: G, s: Bowl, o: { calm: boolean }): void {
  const kit = pic(SRC("bowl")), back = pic(SRC("bowl-back")), cam = s.cam - BACK;
  const at = (x: number, z: number, h = 0): [number, number, number] => { const k = F / Math.max(0.35, z - cam); return [160 + x * k, SKY + (EYE - h) * k, k]; };
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 90) * s.shake * 0.5, Math.cos(s.t * 70) * s.shake * 0.4);
  box(g, -6, -6, W + 12, H + 12, "#2a1a24");
  const quad = (x0: number, x1: number, z0: number, z1: number, c: string) => { const a = at(x0, z0), b = at(x1, z0), d = at(x1, z1), e = at(x0, z1); g.fillStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fill(); };
  const near = Math.max(cam + 0.4, -2.2), end = LANE + 1.35;
  quad(-7, 7, near, end, "#4a3040");
  // Three lanes: the one you're on, and the two either side, where it's quieter.
  for (const lane of [-1.62, 1.62, 0]) {
    const mine = lane === 0;
    quad(lane - HALF - 0.27, lane + HALF + 0.27, 0, end, "#2a1a1c");
    for (const q of [-1, 1]) quad(lane + q * (HALF + 0.05), lane + q * (HALF + 0.21), 0, end, mine ? "#50383a" : "#3e2c30");
    for (let b = 0; b < 13; b++) quad(lane - HALF + (b * HALF * 2) / 13, lane - HALF + ((b + 1) * HALF * 2) / 13 + 0.002, 0, end, mine ? ["#e0a860", "#d89c54", "#e6b26c"][(b * 7) % 3] : ["#a87c50", "#a0744a", "#ae8458"][(b * 7) % 3]);
    if (mine) {
      quad(-HALF, HALF, 0, 0.05, "#3b2318");
      for (let a = -3; a <= 3; a++) { const z = 2.6 - Math.abs(a) * 0.22, x = a * 0.14; g.fillStyle = "#7a3a20"; const p = at(x, z + 0.26), l = at(x - 0.032, z), r = at(x + 0.032, z); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(l[0], l[1]); g.lineTo(r[0], r[1]); g.closePath(); g.fill(); }
      for (let a = -4; a <= 4; a++) if (a) { const p = at(a * 0.115, 0.9); disc(g, p[0], p[1], 0.012 * p[2], 0.006 * p[2], "#7a3a20"); }
      // The shine down the middle.
      g.globalAlpha = 0.16; quad(-0.16, 0.16, 0.05, end, "#fff6dc"); quad(-0.06, 0.06, 0.05, end, "#fff6dc"); g.globalAlpha = 1;
    }
  }
  quad(-7, 7, near, 0, "#8a5a3a");
  for (let a = -6; a <= 6; a++) quad(a * 0.42 - 0.006, a * 0.42 + 0.006, near, 0, "#7a4c30");
  // Where the pins live, and the picture over it.
  const wall = at(0, end), wide = 5.1 * wall[2], tall = (wide * 72) / 320;
  if (back) { const y = wall[1] - 0.62 * wall[2]; box(g, 160 - wide / 2, y, wide, wall[1] - y + 1, "#1a1014"); for (const lane of [-1.62, 1.62]) for (const p of rack()) { const q = at(lane + p.x, p.z), h = 0.38 * q[2]; g.globalAlpha = 0.55; put(g, kit, BOWL.pin, q[0] - (h * 16) / 88, q[1] - h, { k: h / 44 }); g.globalAlpha = 1; } g.drawImage(back, 0, 0, 320, 72, 160 - wide / 2, y - tall, wide, tall); }
  const drawPin = (p: Pin) => {
    const q = at(p.x, p.z), h = 0.38 * q[2], k = h / 44, drop = s.set < 1 ? (1 - ease(s.set)) * 1.1 * q[2] : 0;
    const wob = p.wob > 0 && !o.calm ? Math.sin(s.t * 26) * p.wob * 0.5 : 0, turn = p.up ? wob : Math.sign(p.dir || 0.4) * Math.min(1, p.tilt) * (0.65 + Math.min(0.9, Math.abs(p.dir)));
    if (!drop) disc(g, q[0], q[1], 0.075 * q[2], 0.03 * q[2], "rgba(60,30,16,0.4)");
    if (p.up && !drop) { g.globalAlpha = 0.18; g.save(); g.translate(q[0], q[1]); g.scale(1, -0.7); put(g, kit, BOWL.pin, -8 * k, -h, { k }); g.restore(); g.globalAlpha = 1; }
    g.save(); g.translate(q[0], q[1] - drop); g.rotate(turn); if (!p.up) g.scale(1, 1 - Math.min(1, p.tilt) * 0.22); put(g, kit, BOWL.pin, -8 * k, -h, { k }); g.restore();
  };
  const b = s.ball, ballAt = () => {
    if (b.z > LANE + 1.3) return;
    const lift = s.phase === "stand" || s.phase === "aim" || s.phase === "power" ? 0 : 0, q = at(b.x, b.z, BALL + lift - (b.gutter ? 0.08 : 0)), r = BALL * q[2], f = Math.floor((b.spin * 0.8) % 8 + 8) % 8;
    disc(g, q[0] + r * 0.1, q[1] + r * 0.95, r * 1.05, r * 0.32, "rgba(40,20,12,0.4)");
    put(g, kit, BOWL[`ball${f}`], q[0] - r * 1.05, q[1] - r * 1.05, { k: (r * 2.1) / 40 });
  };
  const order = [...s.pins.filter((p) => !p.gone).map((p) => ({ z: p.z, f: () => drawPin(p) })), { z: b.z, f: ballAt }].sort((a, c) => c.z - a.z);
  if (s.phase === "sweep") { const k = s.wait < 0.45 ? ease(s.wait / 0.3) : 1 - ease((s.wait - 0.5) / 0.4), q = at(0, LANE - 0.12 + (s.wait > 0.2 && s.wait < 0.6 ? (s.wait - 0.2) * 3 : 0), 0.62 - k * 0.62), w = 1.3 * q[2]; order.push({ z: LANE - 0.2, f: () => { box(g, q[0] - w / 2, q[1] - 0.24 * q[2], w, 0.24 * q[2], "#3b2318"); box(g, q[0] - w / 2 + 1, q[1] - 0.24 * q[2] + 1, w - 2, 0.24 * q[2] - 2, "#c8503e"); box(g, q[0] - w / 2 + 1, q[1] - 0.24 * q[2] + 1, w - 2, 1.5, "#f09080"); } }); order.sort((a, c) => c.z - a.z); }
  for (const q of order) q.f();
  if (s.phase === "aim" || s.phase === "power") {
    const a = s.angle, far = 2.9;
    for (let z = 0.35 + ((s.t * 0.9) % 0.3); z < far; z += 0.3) { const q = at(s.x + Math.tan(a) * z, z), r = 0.022 * q[2]; disc(g, q[0], q[1], r * 1.7, r, "#3b2318"); disc(g, q[0], q[1], r * 1.1, r * 0.6, "#ffe080"); }
    const t = at(s.x + Math.tan(a) * (far + 0.3), far + 0.3), l = at(s.x + Math.tan(a) * far - 0.07, far - 0.02), r = at(s.x + Math.tan(a) * far + 0.07, far - 0.02); g.fillStyle = "#ffe080"; g.strokeStyle = "#3b2318"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(t[0], t[1]); g.lineTo(l[0], l[1]); g.lineTo(r[0], r[1]); g.closePath(); g.fill(); g.stroke();
  }
  if (s.phase === "power") { const x = 288, y = 52, h = 100; box(g, x - 2, y - 2, 18, h + 4, "#2a1610"); box(g, x, y, 14, h, "#5a4030"); box(g, x, y + h * 0.14, 14, h * 0.31, "#7fae5a"); const m = y + h * (1 - s.power); box(g, x - 4, m - 2, 22, 5, "#2a1610"); box(g, x - 3, m - 1, 20, 3, "#ffe080"); }
  drawBits(g, s.bits);
  drawPops(g, s.pops.filter((p) => p.t >= 0));
  if (s.bigT < 1.3 && s.big) { const k = spring(s.bigT / 0.25), size = s.big.length > 2 ? 4 : 6; g.globalAlpha = clamp((1.3 - s.bigT) * 4, 0, 1); g.save(); g.translate(160, 96); g.scale(k, k); words(g, s.big, 0, -12, s.big === "Strike" || s.big === "Spare" ? "#ffe080" : "#fff6dc", { k: size }); g.restore(); g.globalAlpha = 1; }
  g.restore();
}
