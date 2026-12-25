/**
 * PEBBLE.CAB. Seven pebbles down through a bed of them. A real pebble goes round about six times: out at the bottom,
 * looked at, and back up to the top until it's used up. Here a pebble that lands beside the core goes up the lift for
 * another pass, three at most. The middle of the bed is where the neutrons are.
 *
 * You get a bit of helium to push it with on the way down. Nobody does that to a real one, and it says so at the end:
 * they fall where they fall, and the helium only carries them back up.
 *
 * It's the plant's own screen, so it keeps the plant's own colours (docs/STYLE-RULES.md).
 */
import { ARC, arcFade } from "../arcadePalette";
import { TUNE } from "../cabLevels";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, ease, puff, stepBits, stepPops, words } from "./kit";

const W = 320, H = 180, L = 26, RT = 268, FLOOR = 150;
export const BINS = [0, 2, 4, 8, 4, 2, 0];
export const DROPS = 7, PASSES = 3;
/** Seconds of helium for each pebble each time down, by level, and how hard it pushes. */
export const PUFF = [0.42, 0.34, 0.27], PUSH = 200;
const BIN = (RT - L) / 7;
export const PER = 5.5;
export interface Ball { x: number; y: number; vx: number; vy: number; pass: number; spin: number; lift: number; hot: number; trail: [number, number][]; gas: number }
export interface Pebble extends Base {
  /** Waiting at the top, with how many passes each has had. */
  hand: { pass: number; hot: number }[];
  rnd: Rnd; gateX: number; gateV: number; gateW: number; aim: number; left: number; score: number; balls: Ball[]; finished: number; passes: number; core: number; pegs: { x: number; y: number; lit: number }[]; bins: number[]; bits: Bit[]; pops: Pop[]; ready: number; stay: number;
  /** Which way the helium's blowing, and on what. */
  blow: number; at: Ball | null; most: number;
}
export function pegs(): { x: number; y: number; lit: number }[] {
  const p: { x: number; y: number; lit: number }[] = [];
  for (let r = 0; r < 7; r++) { const n = r % 2 ? 6 : 7; for (let i = 0; i < n; i++) p.push({ x: L + BIN / 2 + i * BIN + (r % 2 ? BIN / 2 : 0), y: 44 + r * 14, lit: 0 }); }
  return p;
}
export const pebble: Cab<Pebble> = {
  id: "pebble", title: "Pebble bed", tag: "Teaching only", w: W, h: H,
  how: [["Drop", "point, or left and right, and press when the gate's open under you"], ["Steer", "hold, and helium blows it the way you point. There isn't much"], ["The core", "is the middle, and pays 8. Near it goes round again, up to three times"]],
  art: [],
  fresh({ level, rnd }) {
    return { ...base(), rnd, gateX: 60, gateV: 52 * TUNE.pebbleGateSpeed[level - 1], gateW: TUNE.pebbleGate[level - 1], aim: (L + RT) / 2, left: DROPS, hand: Array.from({ length: DROPS }, () => ({ pass: 0, hot: 0 })), score: 0, balls: [], finished: 0, passes: 0, core: 0, pegs: pegs(), bins: BINS.map(() => 0), bits: [], pops: [], ready: 0, stay: 0, blow: 0, at: null, most: PUFF[level - 1] };
  },
  step(s, i, dt) {
    const r = s.rnd;
    s.t += dt; s.ready = Math.max(0, s.ready - dt); s.shake = Math.max(0, s.shake - dt * 10);
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    for (const p of s.pegs) p.lit = Math.max(0, p.lit - dt * 4);
    s.bins = s.bins.map((b) => Math.max(0, b - dt * 1.6));
    s.gateX += s.gateV * dt;
    if (s.gateX < L + 4 || s.gateX > RT - 4 - s.gateW) { s.gateV *= -1; s.gateX = clamp(s.gateX, L + 4, RT - 4 - s.gateW); }
    if (i.pointer && i.on) s.aim += (clamp(i.mx, L + 8, RT - 8) - s.aim) * (1 - Math.exp(-20 * dt));
    if (i.ax) s.aim = clamp(s.aim + i.ax * dt * 150, L + 8, RT - 8);
    // One at a time. While it's falling, the button's the helium.
    s.at = s.balls.find((b) => b.lift < 0) ?? null; s.blow = 0;
    if (s.at && i.held && !i.hit && s.at.gas > 0 && s.at.y > 27) {
      const b = s.at, to = i.pointer && i.on ? (Math.abs(i.mx - b.x) < 4 ? 0 : Math.sign(i.mx - b.x)) : Math.sign(i.ax);
      if (to) { s.blow = to; b.gas = Math.max(0, b.gas - dt); b.vx += to * PUSH * dt; if (Math.floor(b.gas * 9) !== Math.floor((b.gas + dt) * 9)) s.cues.push("puff"); puff(s.bits, r, 1, b.x - to * 9, b.y, ["#c8d8ff", "#ffffff"], { v: 16, life: 0.3 }); if (b.gas <= 0) s.says.push("gas"); }
    }
    if (i.hit && s.hand.length && s.ready <= 0 && !s.at) { const p = s.hand.shift() as { pass: number; hot: number }; s.ready = 0.5; s.balls.push({ x: s.aim, y: 12, vx: (r() - 0.5) * 6, vy: 20, pass: p.pass, spin: 0, lift: -1, hot: p.hot, trail: [], gas: s.most }); s.cues.push("tick"); }
    s.left = s.hand.length;
    for (const b of s.balls) {
      if (b.lift >= 0) {
        // Up the tube at the side, and back to you. It goes next, because it's the one that's part used.
        const was = b.lift;
        b.lift += dt * 0.9;
        if (was < 0.02) s.cues.push("lift");
        if (b.lift >= 1) { b.lift = -2; s.hand.unshift({ pass: b.pass, hot: b.hot }); }
        continue;
      }
      for (let k = 0; k < 2; k++) {
        const q = dt / 2, y0 = b.y;
        b.vy += 230 * q; b.x += b.vx * q; b.y += b.vy * q; b.spin += b.vx * q * 0.2;
        if (b.x < L + 6 || b.x > RT - 6) { b.vx *= -0.7; b.x = clamp(b.x, L + 6, RT - 6); }
        // The gate. It's open where it's open.
        if (y0 < 25 && b.y >= 25 && (b.x < s.gateX || b.x > s.gateX + s.gateW)) { b.vx += b.x < s.gateX ? -46 : 46; b.vy = 26; b.y = 27; s.cues.push("gate"); s.says.push("gate"); puff(s.bits, r, 6, b.x, 25, [ARC.light, ARC.outline], { v: 40, life: 0.3 }); }
        for (const p of s.pegs) {
          const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
          if (d >= 8.5 || d === 0) continue;
          const ux = dx / d, uy = dy / d, into = b.vx * ux + b.vy * uy;
          b.x = p.x + ux * 8.5; b.y = p.y + uy * 8.5;
          if (into < 0) { b.vx = (b.vx - 1.5 * into * ux) * 0.7 + (r() - 0.5) * 16; b.vy = (b.vy - 1.5 * into * uy) * 0.74; if (p.lit < 0.4) s.cues.push("peg"); p.lit = 1; b.hot = Math.min(1, b.hot + 0.05); }
        }
      }
      b.trail.push([b.x, b.y]); if (b.trail.length > 7) b.trail.shift();
      if (b.y < FLOOR) continue;
      const n = clamp(Math.floor((b.x - L) / BIN), 0, 6), edge = n === 0 || n === 6, core = n === 3;
      b.pass += 1; s.passes += 1; s.bins[n] = 1; b.hot = clamp(b.hot + (core ? 0.4 : edge ? 0.05 : 0.2), 0, 1);
      if (!edge && !core && b.pass < PASSES) { b.lift = 0; b.y = FLOOR; s.cues.push("bin"); s.says.push("round"); s.pops.push({ x: b.x, y: FLOOR - 16, t: 0, text: "Again", c: "#8ab0ff", k: 2 }); continue; }
      b.lift = -2; s.finished += 1; s.score += BINS[n]; s.pops.push({ x: b.x, y: FLOOR - 16, t: 0, text: BINS[n] ? `+${BINS[n]}` : "Out", c: core ? "#7cff96" : BINS[n] ? "#d0a0ff" : "#ff8a90", k: core ? 3 : 2 });
      s.cues.push(core ? "core" : edge ? "no" : "bin");
      if (core) { s.core += 1; s.says.push("core"); s.shake = 2; puff(s.bits, r, 22, b.x, FLOOR + 6, [ARC.green, "#ffffff", ARC.blue], { v: 80, life: 0.7, up: 30, g: 60 }); } else if (edge) s.says.push("out");
    }
    s.balls = s.balls.filter((b) => b.lift !== -2);
    if (!s.hand.length && !s.balls.length) { s.stay += dt; if (s.stay > 0.9 && !s.over) s.over = { score: Math.min(10, Math.floor(s.score / PER)), head: `${s.score} points`, line: `${s.core} of ${s.finished} finished in the core, after ${(s.passes / Math.max(1, s.finished)).toFixed(1)} passes each. Nobody steers a real one. They fall where they fall, and the helium carries them back up. It scores one for every five and a half points.` }; }
  },
  hud: (s) => [`${s.left} left`, `${s.score} points`, `${s.passes} pass${s.passes === 1 ? "" : "es"}`],
  draw,
};
/** Heat runs green, blue, purple, red. */
const heat = (k: number) => (k < 0.25 ? ARC.green : k < 0.5 ? ARC.blue : k < 0.78 ? ARC.purple : ARC.red);
function ball(g: G, x: number, y: number, r: number, hot: number, spin: number): void {
  g.globalAlpha = 0.28; disc(g, x, y, r + 3, r + 3, heat(hot)); g.globalAlpha = 1;
  disc(g, x, y, r + 0.8, r + 0.8, ARC.light); disc(g, x, y, r, r, ARC.graphite); disc(g, x - r * 0.25, y - r * 0.25, r * 0.55, r * 0.55, "#7a7480");
  // The grains in it.
  for (let k = 0; k < 6; k++) { const a = spin + k * 1.05, d = r * (0.35 + (k % 2) * 0.28); box(g, x + Math.cos(a) * d - 0.6, y + Math.sin(a) * d - 0.6, 1.3, 1.3, heat(hot)); }
}
function draw(g: G, s: Pebble, o: { calm: boolean }): void {
  const t = o.calm ? 0 : s.t;
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(0, Math.sin(s.t * 80) * s.shake * 0.5);
  box(g, 0, -4, W, H + 8, ARC.ground);
  for (let x = 0; x < W; x += 20) box(g, x, 0, 1, H, ARC.grid);
  for (let y = 0; y < H; y += 20) box(g, 0, y, W, 1, ARC.grid);
  // The vessel. Hot in the middle of the bed, cooler out at the reflector.
  box(g, L - 7, 28, RT - L + 14, 146, ARC.outline); box(g, L - 6, 29, RT - L + 12, 144, ARC.graphiteMid); box(g, L - 1, 29, RT - L + 2, 144, ARC.ground);
  const cx = (L + RT) / 2, beat = o.calm ? 1 : 0.9 + 0.1 * Math.sin(t * 2.2), q = g.createRadialGradient(cx, 118, 6, cx, 118, 118); q.addColorStop(0, arcFade(ARC.red, 0.34 * beat)); q.addColorStop(0.3, arcFade(ARC.purple, 0.28 * beat)); q.addColorStop(0.62, arcFade(ARC.blue, 0.2)); q.addColorStop(1, arcFade(ARC.green, 0.05)); g.fillStyle = q; g.fillRect(L - 1, 29, RT - L + 2, 144);
  // Helium coming down through it.
  if (!o.calm) for (let k = 0; k < 34; k++) { const u = (t * (0.28 + (k % 4) * 0.06) + k * 0.271) % 1; g.globalAlpha = 0.3 * Math.sin(u * Math.PI); box(g, L + 4 + ((k * 67) % (RT - L - 8)), 32 + u * 116, 1, 4, "#c8d8ff"); g.globalAlpha = 1; }
  for (const p of s.pegs) { const k = p.lit; if (k > 0) { g.globalAlpha = k * 0.5; disc(g, p.x, p.y, 4 + k * 4, 4 + k * 4, ARC.light); g.globalAlpha = 1; } disc(g, p.x, p.y, 3.4, 3.4, ARC.outline); disc(g, p.x, p.y, 2.5, 2.5, k > 0.1 ? "#ffffff" : ARC.graphite); }
  for (let n = 0; n < 7; n++) {
    const x = L + n * BIN, core = n === 3, c = core ? ARC.green : n === 0 || n === 6 ? ARC.graphite : n === 2 || n === 4 ? ARC.purple : ARC.blue, lit = s.bins[n];
    box(g, x, FLOOR + 2, 1, 22, ARC.outline); g.globalAlpha = 0.35 + lit * 0.65; box(g, x + 2, FLOOR + 6 - lit * 3, BIN - 3, 17 + lit * 3, c); g.globalAlpha = 1;
    words(g, core ? "8" : BINS[n] ? String(BINS[n]) : "0", x + BIN / 2 + 1, FLOOR + 10, "#ffffff", { k: 2, edge: ARC.ground });
  }
  box(g, RT, FLOOR + 2, 1, 22, ARC.outline);
  // The gate, and the lift.
  box(g, L - 7, 22, RT - L + 14, 7, ARC.outline); box(g, L - 6, 23, RT - L + 12, 5, ARC.graphite); box(g, s.gateX, 21, s.gateW, 9, ARC.ground); box(g, s.gateX - 4, 19, 5, 13, ARC.light); box(g, s.gateX + s.gateW - 1, 19, 5, 13, ARC.light); const open = s.aim > s.gateX + 3 && s.aim < s.gateX + s.gateW - 3; box(g, s.gateX - 3, 20, 3, 11, open ? ARC.green : ARC.outline); box(g, s.gateX + s.gateW, 20, 3, 11, open ? ARC.green : ARC.outline);
  g.strokeStyle = ARC.outline; g.lineWidth = 15; g.lineJoin = "round"; const tube = () => { g.beginPath(); g.moveTo(RT + 6, 166); g.lineTo(294, 166); g.lineTo(294, 14); g.lineTo(RT - 6, 14); }; tube(); g.stroke(); g.strokeStyle = ARC.graphiteDeep; g.lineWidth = 12.5; tube(); g.stroke();
  if (!o.calm) for (let k = 0; k < 7; k++) { const u = (t * 0.5 + k / 7) % 1, y = 160 - u * 140; g.fillStyle = arcFade(ARC.blue, 0.6); g.beginPath(); g.moveTo(294, y - 4); g.lineTo(290, y + 2); g.lineTo(298, y + 2); g.closePath(); g.fill(); }
  for (const b of s.balls) {
    if (b.lift >= 0) { const u = b.lift, p: [number, number] = u < 0.18 ? [b.x + (294 - b.x) * ease(u / 0.18), 166] : u < 0.86 ? [294, 166 - ((u - 0.18) / 0.68) * 152] : [294 - ((u - 0.86) / 0.14) * 40, 14]; ball(g, p[0], p[1], 5, b.hot, t * 5); continue; }
    b.trail.forEach(([x, y], k) => { g.globalAlpha = (k / b.trail.length) * 0.3; disc(g, x, y, 4, 4, heat(b.hot)); }); g.globalAlpha = 1;
    ball(g, b.x, b.y, 5.5, b.hot, b.spin);
  }
  // What helium it's got left, round it, and which way it's going.
  if (s.at && s.at.y > 27) { const b = s.at, k = b.gas / s.most; g.strokeStyle = "rgba(20,24,40,0.8)"; g.lineWidth = 3.4; g.beginPath(); g.arc(b.x, b.y, 10.5, -Math.PI / 2, Math.PI * 1.5); g.stroke(); if (k > 0) { g.strokeStyle = k < 0.3 ? "#ff8a90" : "#a8c4ff"; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, 10.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke(); } if (s.blow) for (let q = 0; q < 4; q++) { const u = (s.t * 5 + q / 4) % 1; g.globalAlpha = 1 - u; box(g, b.x - s.blow * (30 - u * 18) - 4, b.y - 5 + q * 3, 8, 1, "#ffffff"); g.globalAlpha = 1; } }
  // The next one, waiting to go, and the rest of them.
  if (s.hand.length && s.ready <= 0.2 && !s.at) { ball(g, s.aim, 12 + (o.calm ? 0 : Math.sin(t * 4)), 5.5, s.hand[0].hot, t); if (s.hand[0].pass) words(g, s.hand[0].pass === 1 ? "2nd pass" : "3rd pass", s.aim > 200 ? s.aim - 74 : s.aim + 12, 6, "#a8c4ff", { k: 2, mid: false }); g.globalAlpha = 0.35; for (let y = 34; y < 60; y += 6) box(g, s.aim - 0.5, y, 1, 3, ARC.light); g.globalAlpha = 1; }
  s.hand.slice(1).forEach((p, k) => ball(g, 9, 40 + k * 15, 4.5, p.hot, k));
  drawBits(g, s.bits); drawPops(g, s.pops);
  g.restore();
}
