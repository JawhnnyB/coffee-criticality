/**
 * PLOT.CAB. Mabel's vegetable patch: nine beds, a can that runs out, and beetles who think it's for them. One tap does
 * whatever that bed needs next, and your glove has to get there first.
 */
import { TUNE } from "../cabLevels";
import { PLOT, SRC } from "./art";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, disc, drawBits, drawPops, ease, lerp, pic, puff, put, spring, stepBits, stepPops, words } from "./kit";

export const CROPS = ["carrot", "tomato", "cabbage", "corn"] as const;
export interface Bed { stage: "bare" | "sown" | "growing" | "ripe" | "gone"; crop: number; grow: number; wet: number; ripe: number; bug: number; jig: number }
export interface Plot extends Base {
  rnd: Rnd; clock: number; pests: number; beds: Bed[]; cut: number; can: number; hand: { x: number; y: number }; pick: number;
  todo: { at: number; what: string } | null; doing: number; did: string; bits: Bit[]; pops: Pop[]; basket: number[]; fly: { x: number; y: number; t: number; crop: number }[]; warned: number;
}
export const CAN = 6;
/** Where bed n is, by its middle. Nine beds, then the water barrel. */
export const spot = (n: number): [number, number] => (n === 9 ? [42, 116] : [112 + (n % 3) * 52, 52 + Math.floor(n / 3) * 46]);
/** What a tap on this bed would do now. */
export function need(s: Plot, n: number): string | null {
  if (n === 9) return s.can < CAN ? "fill" : null;
  const b = s.beds[n];
  if (b.bug > 0) return "shoo";
  if (b.stage === "bare") return "sow";
  if (b.stage === "gone") return "clear";
  if (b.stage === "ripe") return "cut";
  return b.wet < 0.45 ? "water" : null;
}
const TAKES: Record<string, number> = { sow: 0.16, water: 0.22, cut: 0.16, shoo: 0.12, clear: 0.2, fill: 0.7 };

function act(s: Plot, n: number, what: string): void {
  const [x, y] = spot(n), r = s.rnd;
  if (what === "fill") { s.can = CAN; s.cues.push("fill"); puff(s.bits, r, 10, x, y - 14, ["#a8d8e8", "#e8f8fc"], { v: 34, life: 0.5, g: 140, up: 30 }); return; }
  const b = s.beds[n];
  b.jig = 1;
  if (what === "shoo") { b.bug = 0; s.cues.push("shoo"); puff(s.bits, r, 6, x, y, ["#c8503e", "#3b2318", "#e8a090"], { v: 60, life: 0.4, up: 20 }); s.pops.push({ x, y: y - 20, t: 0, text: "Off", c: "#fff6dc", k: 2 }); }
  else if (what === "sow") { b.stage = "sown"; b.crop = Math.floor(r() * CROPS.length); b.grow = 0; b.wet = 0; s.cues.push("dig"); puff(s.bits, r, 7, x, y + 4, ["#6e4526", "#8a5a34"], { v: 30, life: 0.4, g: 150, up: 30 }); }
  else if (what === "water") {
    if (s.can <= 0) { s.cues.push("no"); s.says.push("dry"); s.warned = 1; s.pops.push({ x, y: y - 20, t: 0, text: "Empty", c: "#ff9a88", k: 2 }); return; }
    s.can -= 1; b.wet = 1; if (b.stage === "sown") b.stage = "growing"; s.cues.push("water"); puff(s.bits, r, 12, x, y - 16, ["#8fc8dc", "#d8f0f4"], { v: 22, life: 0.45, g: 190 });
  } else if (what === "cut") {
    s.cut += 1; s.basket.push(b.crop); s.fly.push({ x, y: y - 8, t: 0, crop: b.crop }); s.cues.push("cut"); if (s.cut % 4 === 1) s.says.push("ripe"); puff(s.bits, r, 8, x, y - 6, ["#7fb050", "#ffe080"], { v: 40, life: 0.5, up: 20, g: 80 }); s.beds[n] = bare();
  } else if (what === "clear") { s.cues.push("dig"); puff(s.bits, r, 6, x, y, ["#8a7a4a", "#6e4526"], { v: 30, life: 0.4, g: 120, up: 24 }); s.beds[n] = bare(); }
}
export const bare = (): Bed => ({ stage: "bare", crop: 0, grow: 0, wet: 0, ripe: 0, bug: 0, jig: 0 });

export const plot: Cab<Plot> = {
  id: "plot", title: "Mabel's patch", w: 320, h: 180,
  how: [["Tap a bed", "it sows, waters, picks or shoos, whichever it needs"], ["The can", "holds six. The barrel on the left fills it"], ["Pick them ripe", "leave one too long and it's compost"]],
  art: [SRC("plot"), SRC("plot-back")],
  fresh({ level, rnd }) {
    return { ...base(), rnd, clock: TUNE.plotClock[level - 1], pests: TUNE.plotPest[level - 1], beds: Array.from({ length: 9 }, bare), cut: 0, can: CAN, hand: { x: 160, y: 98 }, pick: 4, todo: null, doing: 0, did: "", bits: [], pops: [], basket: [], fly: [], warned: 0 };
  },
  step(s, i, dt) {
    s.t += dt; s.clock = Math.max(0, s.clock - dt); s.warned = Math.max(0, s.warned - dt);
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    for (const f of s.fly) f.t += dt;
    s.fly = s.fly.filter((f) => f.t < 0.6);
    // The keyboard moves from bed to bed. A pointer picks whichever it's over.
    if (i.key && /Arrow|Key[WASD]/.test(i.key)) {
      const [dx, dy] = /Left|KeyA/.test(i.key) ? [-1, 0] : /Right|KeyD/.test(i.key) ? [1, 0] : /Up|KeyW/.test(i.key) ? [0, -1] : [0, 1];
      if (s.pick === 9) { if (dx > 0) s.pick = 3; }
      else if (dx < 0 && s.pick % 3 === 0) s.pick = 9;
      else { const c = clamp((s.pick % 3) + dx, 0, 2), w = clamp(Math.floor(s.pick / 3) + dy, 0, 2); s.pick = w * 3 + c; }
    }
    if (i.pointer && i.on) { let at = -1, d = 30; for (let n = 0; n < 10; n++) { const [x, y] = spot(n), q = Math.max(Math.abs(i.mx - x), Math.abs(i.my - y) * 1.1) * (n === 9 ? 0.8 : 1); if (q < d) { d = q; at = n; } } if (at >= 0) s.pick = at; if (i.hit && at < 0) i.hit = false; }
    if (i.hit) { const w = need(s, s.pick); if (w) s.todo = { at: s.pick, what: w }; else { s.cues.push("empty"); if (s.pick < 9) s.beds[s.pick].jig = 0.5; } }
    if (s.doing > 0) { s.doing -= dt; if (s.doing <= 0 && s.todo) { const w = need(s, s.todo.at); if (w) act(s, s.todo.at, w); s.todo = null; } }
    else if (s.todo) {
      const [x, y] = spot(s.todo.at), dx = x - s.hand.x, dy = y - s.hand.y, d = Math.hypot(dx, dy), v = 330 * dt;
      if (d > v) { s.hand.x += (dx / d) * v; s.hand.y += (dy / d) * v; } else { s.hand.x = x; s.hand.y = y; s.did = need(s, s.todo.at) ?? ""; s.doing = TAKES[s.did] ?? 0.05; }
    }
    s.beds.forEach((b, n) => {
      b.jig = Math.max(0, b.jig - dt * 4);
      if (b.stage === "growing") {
        b.wet = Math.max(0, b.wet - dt * 0.24);
        if (b.wet > 0 && !b.bug) b.grow += dt / 6.6;
        if (b.grow >= 1) { b.stage = "ripe"; b.ripe = 0; b.jig = 1; s.cues.push("tick"); }
      } else if (b.stage === "ripe") { b.ripe += dt; if (b.ripe > 7) { b.stage = "gone"; s.says.push("wilt"); } }
      if (b.bug > 0) {
        const was = b.bug;
        b.bug += dt;
        if (Math.floor(was * 1.6) !== Math.floor(b.bug * 1.6)) s.cues.push("munch");
        if (b.bug > 4.2) { s.says.push("eaten"); s.beds[n] = bare(); s.pops.push({ x: spot(n)[0], y: spot(n)[1] - 14, t: 0, text: "Eaten", c: "#ff9a88", k: 2 }); s.cues.push("no"); }
      } else if ((b.stage === "ripe" || (b.stage === "growing" && b.grow > 0.35)) && s.rnd() < dt * 0.04 * s.pests) { b.bug = 0.01; s.says.push("beetle"); }
    });
    if (s.clock <= 0 && !s.over) s.over = { score: s.cut, head: `${s.cut} for the kitchen`, line: s.cut ? `${CROPS.map((c, k) => { const n = s.basket.filter((q) => q === k).length; return n ? `${n} ${c === "tomato" ? (n > 1 ? "tomatoes" : c) : c === "cabbage" ? (n > 1 ? "cabbages" : c) : c === "corn" ? "corn" : n > 1 ? "carrots" : c}` : ""; }).filter(Boolean).join(", ")}.` : "Nothing this time. The beetles did well." };
  },
  hud: (s) => [`${Math.ceil(s.clock)} s`, `${s.cut} picked`, `Water ${s.can}/${CAN}`],
  draw,
};

function draw(g: G, s: Plot, o: { calm: boolean }): void {
  const kit = pic(SRC("plot")), back = pic(SRC("plot-back")), t = o.calm ? 0 : s.t;
  if (back) g.drawImage(back, 0, 0); else box(g, 0, 0, 320, 180, "#7fb050");
  for (let n = 0; n < 9; n++) {
    const b = s.beds[n], [x, y] = spot(n), wob = b.jig && !o.calm ? Math.sin(b.jig * 14) * b.jig * 2 : 0;
    put(g, kit, b.wet > 0.02 ? PLOT.wet : PLOT.bed, x - 22, y - 13);
    if (s.pick === n) { const c = need(s, n) ? "#ffe080" : "#fff6dc"; g.globalAlpha = need(s, n) ? 1 : 0.5; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(g, x + a * 23 - (a > 0 ? 5 : 0), y + d * 15 - (d > 0 ? 1 : 0), 6, 2, c); box(g, x + a * 23 - (a > 0 ? 1 : 0), y + d * 15 - (d > 0 ? 5 : 0), 2, 6, c); } g.globalAlpha = 1; }
    if (b.stage === "sown") put(g, kit, PLOT.seed, x - 8, y - 5);
    if (b.stage === "growing" || b.stage === "ripe" || b.stage === "gone") {
      const k = b.stage === "growing" ? (b.grow < 0.34 ? 0 : b.grow < 0.68 ? 1 : 2) : 3, f = PLOT[b.stage === "gone" ? "wilt" : k === 0 ? "sprout" : `${CROPS[b.crop]}${k}`], up = b.stage === "growing" ? spring(((b.grow % 0.34) / 0.34) * 5) * 0.12 + 0.88 : 1, sway = o.calm ? 0 : Math.sin(t * 2 + n) * 0.03;
      g.save(); g.translate(x + wob, y + 7); g.rotate(b.stage === "growing" && b.wet <= 0 ? 0.16 : sway); g.scale(1 / Math.sqrt(up), up); put(g, kit, f, -f[2] / 2, -f[3]); g.restore();
      if (b.stage === "growing" && b.wet < 0.45) { const q = o.calm ? 0 : Math.sin(t * 5) * 1.5; put(g, kit, PLOT.drop, x + 12, y - 22 + q, { a: b.wet <= 0 ? 1 : 0.65 }); }
      if (b.stage === "ripe") { const q = b.ripe > 4.8 && Math.floor(t * 6) % 2; if (!q) for (let k2 = 0; k2 < 2; k2++) { const u = (t * 0.8 + k2 * 0.5 + n * 0.13) % 1; g.globalAlpha = 1 - u; box(g, x - 12 + k2 * 22, y - 16 - u * 9, 1, 3, "#fff6b0"); box(g, x - 13 + k2 * 22, y - 15 - u * 9, 3, 1, "#fff6b0"); g.globalAlpha = 1; } }
    }
    if (b.bug > 0) { const k = clamp(b.bug / 0.6, 0, 1), side = n % 2 ? 1 : -1, bx = lerp(x + side * 34, x + side * 5, ease(k)), f = Math.floor(t * 9) % 2; disc(g, bx, y + 8, 7, 2, "rgba(20,10,6,0.35)"); put(g, kit, PLOT[`beetle${f}`], bx - 9, y - 4 + (k >= 1 && !o.calm ? Math.sin(t * 16) : 0), { flip: side > 0 }); }
  }
  // The barrel, and how much is in the can.
  if (s.pick === 9) { g.globalAlpha = s.can < CAN ? 1 : 0.5; g.strokeStyle = "#ffe080"; g.lineWidth = 2; g.strokeRect(20, 84, 44, 54); g.globalAlpha = 1; }
  if (s.can === 0 && Math.floor(s.t * 4) % 2) words(g, "Fill", 42, 70, "#ffe080");
  s.basket.slice(-15).forEach((c, k) => put(g, kit, PLOT[`pick${c}`], 262 + (k % 4) * 8 + (Math.floor(k / 4) % 2) * 3, 107 - Math.floor(k / 4) * 6));
  put(g, kit, PLOT.basket, 258, 108);
  for (const f of s.fly) { const k = f.t / 0.6; put(g, kit, PLOT[`pick${f.crop}`], lerp(f.x, 278, ease(k)) - 6, lerp(f.y, 104, k) - Math.sin(k * Math.PI) * 44, { turn: k * 6 }); }
  // Your glove, and what's in it.
  const rest = !s.todo && s.pick >= 0, [px, py] = spot(s.pick), hx = s.todo || !rest ? s.hand.x : s.hand.x + (px - s.hand.x) * 0.2, hy = s.todo ? s.hand.y : s.hand.y + (py - s.hand.y) * 0.2, busy = s.doing > 0;
  if (!s.todo) { s.hand.x = hx; s.hand.y = hy; }
  const what = busy ? s.did : s.pick < 10 ? need(s, s.todo?.at ?? s.pick) ?? "" : "", bob = busy ? Math.sin((TAKES[s.did] - s.doing) * 26) * 4 : o.calm ? 0 : Math.sin(t * 3) * 1;
  if (what === "water" || what === "fill") { g.save(); g.translate(hx + 14, hy - 24 + bob); g.rotate(busy ? -0.5 : 0); put(g, kit, PLOT.can, -14, -10); g.restore(); }
  else put(g, kit, PLOT[what === "cut" ? "shears" : what === "sow" || what === "clear" ? "trowel" : "glove"], hx + 2, hy - 30 + bob);
  drawBits(g, s.bits); drawPops(g, s.pops);
  if (s.clock < 6 && s.clock > 0) words(g, String(Math.ceil(s.clock)), 160, 8, "#ff9a88", { k: 3 });
}
