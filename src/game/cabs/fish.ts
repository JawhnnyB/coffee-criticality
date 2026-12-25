/**
 * FISH.CAB. Six casts off Elena's end of the dock. Cast it out, wait for it to go right under, then bring it in: pull
 * while it rests, let go while it runs. The line only takes so much.
 */
import { TUNE } from "../cabLevels";
import { DEFAULT_PLAYER_LOOK, type PlayerLook } from "../artSpec";
import { tintA6 } from "../pixel";
import { FISH, SRC } from "./art";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, ease, lerp, pic, puff, put, stepBits, stepPops, words } from "./kit";

export interface Kind { id: string; name: string; pull: number; run: number; inch: [number, number]; deep: number }
/** Nearest the dock first. `pull` is how hard it is to move, `run` how hard it goes. */
export const KINDS: Kind[] = [
  { id: "sun", name: "Sunfish", pull: 0.72, run: 0.55, inch: [4, 8], deep: 20 },
  { id: "blue", name: "Bluegill", pull: 0.76, run: 0.62, inch: [5, 9], deep: 26 },
  { id: "perch", name: "Perch", pull: 0.82, run: 0.7, inch: [7, 12], deep: 34 },
  { id: "crappie", name: "Crappie", pull: 0.86, run: 0.72, inch: [8, 14], deep: 40 },
  { id: "carp", name: "Carp", pull: 1.12, run: 0.74, inch: [15, 27], deep: 70 },
  { id: "bass", name: "Largemouth bass", pull: 1, run: 0.92, inch: [12, 21], deep: 48 },
  { id: "cat", name: "Catfish", pull: 1.2, run: 0.82, inch: [16, 30], deep: 78 },
  { id: "trout", name: "Lake trout", pull: 1.06, run: 1.02, inch: [16, 29], deep: 60 },
  { id: "pike", name: "Pike", pull: 1.16, run: 1.12, inch: [22, 38], deep: 52 },
  { id: "bow", name: "Bowfin", pull: 1.26, run: 1.2, inch: [18, 30], deep: 72 },
];
export const CASTS = 6;
const TOP = 78, DOCK = 84, W = 320, H = 180;
interface Swim { x: number; y: number; v: number; k: number; t: number }
export interface Fish extends Base {
  rnd: Rnd; quick: number; phase: "idle" | "charge" | "fly" | "wait" | "bite" | "reel" | "land" | "lost"; wait: number;
  casts: number; got: { name: string; inch: number; k: number }[]; power: number; rising: boolean;
  bx: number; by: number; kind: number; near: number; nibbles: number[]; dip: number;
  far: number; start: number; tight: number; running: number; rest: number; tired: number; warn: number; click: number;
  shoal: Swim[]; bits: Bit[]; pops: Pop[]; why: string; jump: number; inch: number;
}
const shoal = (r: Rnd): Swim[] => Array.from({ length: 7 }, (_, i) => ({ x: 100 + r() * 210, y: TOP + 18 + r() * 74, v: (r() < 0.5 ? -1 : 1) * (6 + r() * 9), k: i % KINDS.length, t: r() * 9 }));
/** Anything this far down KINDS is a big one, and counts for two. */
export const BIG = 6;
export const worth = (s: Fish) => s.got.reduce((n, f) => n + (f.k >= BIG ? 2 : 1), 0);

function next(s: Fish): void {
  if (s.casts >= CASTS) {
    const big = [...s.got].sort((a, b) => b.inch - a.inch)[0];
    s.over = { score: worth(s), head: s.got.length ? `${s.got.length} in the creel` : "Nothing today", line: big ? `${s.got.map((f) => `${f.name}, ${f.inch} in`).join(". ")}.` : "The lake kept them. It does that." };
    return;
  }
  s.phase = "idle"; s.wait = 0; s.power = 0;
}
function lose(s: Fish, why: string, cue: string): void {
  s.phase = "lost"; s.wait = 0; s.why = why; s.says.push(cue); s.cues.push(cue === "snap" ? "snap" : "no");
}

export const fish: Cab<Fish> = {
  id: "fish", title: "Off the dock", w: W, h: H,
  how: [["Cast", "hold, and let go. Further out they're bigger, and the big ones count for two"], ["Hook", "press when the float goes right under, not before"], ["Bring it in", "hold to pull. Let go when it runs, or the line breaks"]],
  art: [SRC("fish"), SRC("fish-back"), "/art/gen/sprites/player_move.png", "/art/gen/sprites/elena_sit.png"],
  fresh({ level, rnd }) {
    return { ...base(), rnd, quick: TUNE.fishSpeed[level - 1], phase: "idle", wait: 0, casts: 0, got: [], power: 0, rising: true, bx: 0, by: 0, kind: 0, near: 0, nibbles: [], dip: 0, far: 0, start: 0, tight: 0, running: 0, rest: 0, tired: 0, warn: 0, click: 0, shoal: shoal(rnd), bits: [], pops: [], why: "", jump: 0, inch: 0 };
  },
  step(s, i, dt) {
    const r = s.rnd, k = KINDS[s.kind];
    s.t += dt; s.wait += dt; s.dip = Math.max(0, s.dip - dt * 3); s.warn = Math.max(0, s.warn - dt);
    s.shake = Math.max(0, s.shake - dt * 10);
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    for (const f of s.shoal) { f.t += dt; f.x += f.v * dt; f.y += Math.sin(f.t * 1.3) * dt * 3; if (f.x < 96 || f.x > 326) f.v = -f.v; }
    if (s.phase === "idle") { if (i.hit && s.wait > 0.15) { s.phase = "charge"; s.power = 0; s.rising = true; } return; }
    if (s.phase === "charge") {
      s.power += (s.rising ? 1 : -1) * dt * 0.95;
      if (s.power >= 1) { s.power = 1; s.rising = false; }
      if (s.power <= 0) { s.power = 0; s.rising = true; }
      if (!i.held) { s.phase = "fly"; s.wait = 0; s.casts += 1; s.bx = 118 + s.power * 142; s.by = TOP; s.cues.push("cast"); }
      return;
    }
    if (s.phase === "fly") {
      if (s.wait > 0.62) {
        s.phase = "wait"; s.wait = 0; s.cues.push("plop"); s.dip = 1;
        puff(s.bits, r, 7, s.bx, TOP, ["#d8f0f4", "#8fc8dc"], { v: 30, life: 0.5, g: 130, up: 34 });
        // The further out, the bigger, give or take.
        s.kind = clamp(Math.round(s.power * 9 + (r() + r() - 1) * 2.4), 0, 9);
        s.near = 1.5 + r() * 2.4;
        s.nibbles = Array.from({ length: Math.floor(r() * 3) }, () => 0.45 + r() * (s.near - 0.7)).sort((a, b) => a - b);
      }
      return;
    }
    if (s.phase === "wait") {
      if (s.nibbles.length && s.wait > s.nibbles[0]) { s.nibbles.shift(); s.dip = 0.55; s.cues.push("nibble"); puff(s.bits, r, 2, s.bx, TOP, ["#d8f0f4"], { v: 12, life: 0.4 }); }
      if (i.hit) { lose(s, "Too soon", "early"); return; }
      if (s.wait > s.near) { s.phase = "bite"; s.wait = 0; s.cues.push("bite"); puff(s.bits, r, 10, s.bx, TOP, ["#ffffff", "#a8d8e8"], { v: 40, life: 0.5, g: 140, up: 40 }); }
      return;
    }
    if (s.phase === "bite") {
      if (i.hit) {
        s.phase = "reel"; s.wait = 0; s.far = s.bx; s.start = s.bx; s.tight = 0.32; s.running = 0; s.rest = 0.9 + r() * 0.7; s.tired = 0; s.inch = Math.round(lerp(k.inch[0], k.inch[1], r() * 0.7 + s.power * 0.3)); s.cues.push("good"); s.by = TOP + 8;
      } else if (s.wait > 1.05 / Math.sqrt(s.quick)) lose(s, "It let go", "late");
      return;
    }
    if (s.phase === "reel") {
      const run = s.running > 0, hard = k.run * s.quick * (1 - s.tired * 0.4);
      if (run) { s.running -= dt; if (s.running <= 0) { s.rest = (1.1 + r() * 1.1 + s.tired * 0.8) / Math.sqrt(s.quick); s.tired = Math.min(1, s.tired + 0.2); } }
      else { s.rest -= dt; if (s.rest < 0.28 && s.rest + dt >= 0.28) { s.warn = 0.5; s.cues.push("runs"); } if (s.rest <= 0) { s.running = (0.55 + r() * 0.7 * k.run) * (1 - s.tired * 0.4); puff(s.bits, r, 9, s.far, TOP, ["#ffffff", "#a8d8e8"], { v: 46, life: 0.5, g: 150, up: 46 }); s.jump = 0.5; } }
      if (i.held) {
        // Even a fish that's resting is heavy. Ease off now and then, and never hold on through a run.
        s.tight += dt * (run ? 0.6 + 1.5 * hard : 0.36 * k.pull);
        s.far -= dt * (run ? -6 : 50 / k.pull);
        s.click += dt * (run ? 9 : 16);
        if (s.click > 1) { s.click = 0; s.cues.push("reel"); }
      } else {
        s.tight -= dt * (run ? 0.3 : 0.8);
        s.far += dt * (run ? 24 + 30 * hard : 9 * k.pull);
      }
      s.tight = Math.max(0, s.tight);
      s.jump = Math.max(0, s.jump - dt);
      if (s.tight > 0.8) s.shake = Math.max(s.shake, 1.2);
      const deep = TOP + 6 + k.deep * clamp((s.far - DOCK) / 150, 0, 1) * (run ? 1 : 0.85);
      s.by += (deep - s.by) * (1 - Math.exp(-3 * dt));
      if (s.tight >= 1) { lose(s, "It broke", "snap"); return; }
      if (s.far > Math.min(336, s.start + 104)) { lose(s, "It got away", "away"); return; }
      if (s.far <= DOCK + 14) {
        s.phase = "land"; s.wait = 0; s.got.push({ name: k.name, inch: s.inch, k: s.kind }); s.cues.push(s.kind >= BIG ? "great" : "good"); s.cues.push("splash");
        s.says.push(s.kind === 9 ? "bowfin" : s.kind >= BIG ? "big" : "small");
        puff(s.bits, r, 18, s.far, TOP, ["#ffffff", "#a8d8e8", "#d8f0f4"], { v: 60, life: 0.7, g: 170, up: 60 });
      }
      return;
    }
    if (s.wait > (s.phase === "land" ? 1.9 : 1.5)) next(s);
  },
  hud: (s) => [`Cast ${Math.min(CASTS, s.casts + (s.phase === "idle" || s.phase === "charge" ? 1 : 0))} of ${CASTS}`, `${s.got.length} landed`, s.phase === "reel" ? `${KINDS[s.kind].name}` : s.phase === "wait" ? "Wait" : s.phase === "bite" ? "Now" : s.phase === "idle" ? "Hold to cast" : ""].filter(Boolean),
  draw,
};

function draw(g: G, s: Fish, o: { calm: boolean; look?: PlayerLook }): void {
  const back = pic(SRC("fish-back")), kit = pic(SRC("fish")), man = pic("/art/gen/sprites/player_move.png"), sat = pic("/art/gen/sprites/elena_sit.png"), t = o.calm ? 0 : s.t;
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 80) * s.shake * 0.5, 0);
  if (back) g.drawImage(back, 0, 0); else box(g, 0, 0, W, H, "#2f5a78");
  // Light on the water, and light going down through it.
  for (let i = 0; i < 16; i++) { const q = (t * 0.25 + i * 0.31) % 1; if (q < 0.6) { g.globalAlpha = 0.7 - q; box(g, Math.round(92 + ((i * 53) % 224) + q * 7), TOP + 1 + (i % 4) * 3, 7 + (i % 3) * 4, 1, "#ffe8c0"); } }
  for (let i = 0; i < 5; i++) { g.globalAlpha = 0.05 + 0.03 * Math.sin(t * 0.7 + i * 1.9); g.fillStyle = "#fff0c8"; const x = 112 + i * 46 + Math.sin(t * 0.3 + i) * 5; g.beginPath(); g.moveTo(x, TOP + 2); g.lineTo(x + 13, TOP + 2); g.lineTo(x - 10, 174); g.lineTo(x - 34, 174); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
  // Whoever's down there. You can see that there's something, and about how big.
  const swimmer = (k: number, x: number, y: number, left: boolean, a: number, beat: number, turn = 0) => { const q = FISH[`${KINDS[k].id}${Math.floor(beat) % 2}`]; put(g, kit, q, x - q[2] / 2, y - q[3] / 2, { flip: left, a, turn }); };
  for (const f of s.shoal) { const q = FISH[`dim${f.k % 3}`]; put(g, kit, q, f.x - q[2] / 2, f.y - q[3] / 2, { flip: f.v < 0, a: 0.4 }); }
  if (s.phase === "wait") { const k = clamp(1 - (s.near - s.wait) / 1.5, 0, 1); if (k > 0) swimmer(s.kind, lerp(s.bx + 60, s.bx + 9, ease(k)), lerp(TOP + KINDS[s.kind].deep, TOP + 13, ease(k)), true, 0.25 + k * 0.5, t * 6); }
  if (s.phase === "bite") swimmer(s.kind, s.bx + 6, TOP + 15, true, 0.95, t * 14);
  if (s.phase === "reel") { const run = s.running > 0, w = o.calm ? 0 : Math.sin(s.t * (run ? 22 : 9)) * (run ? 0.22 : 0.09); swimmer(s.kind, s.far + 10, s.by, !run, 1, t * (run ? 18 : 8), run ? w : w + 0.12); }
  // The dock's people.
  const tip: [number, number] = s.phase === "charge" ? [30 - s.power * 6, 24 + s.power * 8] : s.phase === "fly" ? [lerp(30, 104, ease(s.wait * 5)), lerp(28, 34, ease(s.wait * 5))] : s.phase === "reel" ? [104 + s.tight * 5, 30 + s.tight * 17 + (s.running > 0 && !o.calm ? Math.sin(s.t * 34) * 1.5 : 0)] : [104, 30 + (s.phase === "bite" ? 7 : 0)];
  if (sat) g.drawImage(sat, 10, 9, 32, 64);
  if (man) { const lean = s.phase === "reel" && i2(s) ? -0.07 : 0; g.save(); g.translate(62, 74); g.rotate(lean); const b = !o.calm && (s.t / 3.2) % 1 < 0.45; g.drawImage(tintA6(man, o.look ?? DEFAULT_PLAYER_LOOK), (b ? 2 : 6) * 32, 192, 32, 64, -16, -63, 32, 64); g.restore(); }
  const hand: [number, number] = [70, 55];
  g.lineCap = "round"; g.strokeStyle = "#3b2318"; g.lineWidth = 3; const mid: [number, number] = [lerp(hand[0], tip[0], 0.55), lerp(hand[1], tip[1], 0.55) - (s.phase === "reel" ? 5 + s.tight * 8 : 3)];
  g.beginPath(); g.moveTo(hand[0] - 5, hand[1] + 4); g.quadraticCurveTo(mid[0], mid[1], tip[0], tip[1]); g.stroke(); g.strokeStyle = "#c48a50"; g.lineWidth = 1.2; g.stroke(); disc(g, hand[0] - 1, hand[1] + 3, 3, 3, "#3b2318"); disc(g, hand[0] - 1, hand[1] + 3, 2, 2, "#c8d0d0");
  const line = (x: number, y: number, sag: number, c = "rgba(255,250,235,0.85)") => { g.strokeStyle = c; g.lineWidth = 0.8; g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo((tip[0] + x) / 2, (tip[1] + y) / 2 + sag, x, y); g.stroke(); };
  const float = (x: number, y: number, turn = 0) => put(g, kit, FISH.float, x - 4, y - 8, { turn });
  if (s.phase === "fly") { const k = clamp(s.wait / 0.62, 0, 1), x = lerp(tip[0], s.bx, k), y = lerp(tip[1], TOP, k) - Math.sin(k * Math.PI) * 42; line(x, y, 6); float(x, y, k * 5); }
  if (s.phase === "wait") { const b = TOP + 2 + (o.calm ? 0 : Math.sin(s.t * 2.2)) + s.dip * 4; line(s.bx, b - 6, 18); g.save(); g.beginPath(); g.rect(0, 0, W, TOP + 3); g.clip(); float(s.bx, b); g.restore(); ring(g, s.bx, TOP + 2, (s.t * 0.7) % 1); }
  if (s.phase === "bite") { line(s.bx, TOP + 2, 4); ring(g, s.bx, TOP + 2, (s.t * 2.4) % 1); ring(g, s.bx, TOP + 2, (s.t * 2.4 + 0.5) % 1); words(g, "!", s.bx, TOP - 26 - Math.abs(Math.sin(s.t * 14)) * 4, "#ffe080", { k: 4 }); }
  if (s.phase === "reel") {
    line(s.far + 2, s.by - 1, s.tight > 0.4 ? 0 : 22 - s.tight * 50, s.tight > 0.75 ? "#ff9a88" : undefined);
    ring(g, s.far, TOP + 2, (s.t * 1.4) % 1);
    if (s.warn > 0 || s.running > 0) words(g, "Let go", clamp(s.far, 130, 280), TOP - 24, "#ff9a88", { k: 2 });
    // The line.
    const x = 146, y = 9, w = 120; box(g, x - 3, y - 3, w + 6, 13, "#2a1610"); box(g, x, y, w, 7, "#5a4030"); box(g, x + w * 0.78, y, w * 0.22, 7, "#8a3a30"); box(g, x, y, w * clamp(s.tight, 0, 1), 7, s.tight > 0.78 ? "#e0483a" : s.tight > 0.5 ? "#e8a03c" : "#8fc06a"); box(g, x, y, w * clamp(s.tight, 0, 1), 2, "rgba(255,255,255,0.35)"); words(g, "Line", x - 22, y + 1, "#fff6dc", { k: 1 });
  }
  drawBits(g, s.bits);
  if (s.phase === "land") {
    const k = clamp(s.wait / 0.6, 0, 1), f = s.got[s.got.length - 1], x = lerp(DOCK + 14, 160, ease(k)), y = lerp(TOP, 46, k) - Math.sin(k * Math.PI) * 26;
    const q = FISH[`${KINDS[f.k].id}${Math.floor(s.t * 9) % 2}`];
    if (k >= 1) { disc(g, 160, 48, 62, 26, "rgba(42,22,16,0.72)"); }
    line(x, y, 0);
    put(g, kit, q, x - q[2] * 0.9, y - q[3] * 0.9, { k: 1.8, turn: o.calm ? 0 : Math.sin(s.t * 14) * 0.1 * (1.9 - s.wait) });
    if (k >= 1) { words(g, f.name, 160, 66, "#ffe080"); words(g, `${f.inch} in${f.k >= BIG ? "  +2" : ""}`, 160, 80, "#fff6dc"); }
  }
  if (s.phase === "lost") { g.globalAlpha = clamp((1.5 - s.wait) * 4, 0, 1); words(g, s.why, 190, 44 - ease(s.wait * 3) * 6, "#ff9a88", { k: 3 }); g.globalAlpha = 1; }
  if (s.phase === "charge") { const x = 104, y = 60, w = 76; box(g, x - 2, y - 2, w + 4, 11, "#2a1610"); box(g, x, y, w, 7, "#5a4030"); box(g, x, y, w * s.power, 7, "#ffe080"); g.globalAlpha = 0.8; ring(g, 118 + s.power * 142, TOP + 2, 0.5); g.globalAlpha = 1; disc(g, 118 + s.power * 142, TOP + 2, 2, 1, "#ffe080"); }
  // What you've had so far, along the bottom of the dock.
  for (let n = 0; n < CASTS; n++) { const x = 8 + n * 12, f = s.got[n]; disc(g, x + 4, 172, 4.6, 4.6, "#2a1610"); disc(g, x + 4, 172, 3.4, 3.4, f ? "#ffe080" : n < s.casts ? "#6a4a40" : "#a88868"); }
  drawPops(g, s.pops);
  g.restore();
}
const i2 = (s: Fish) => s.tight > 0.35;
function ring(g: G, x: number, y: number, k: number): void { g.globalAlpha = 1 - k; g.strokeStyle = "#e8f6f8"; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 3 + k * 13, 1 + k * 4, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
