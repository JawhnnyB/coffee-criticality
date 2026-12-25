/**
 * CATCH.CAB. Five boards of ordinary plant things. One thing on a board is wrong, or nothing is, and Tommy doesn't say
 * which. Tap the wrong one, or sign the board as clean.
 *
 * It used to tell you the answer under the picture, and a "clean" board kept its unsigned line and asked you to sign it.
 */
import { TUNE } from "../cabLevels";
import { CATCH, SRC } from "./art";
import { type Base, type Bit, type Cab, type G, type Pop, type Rnd, base, box, clamp, drawBits, drawPops, ease, pic, puff, put, spring, stepBits, stepPops, words } from "./kit";

export type CatchKind = "valve" | "tag" | "dose" | "log" | "gauge" | "breaker" | "seal" | "lamp";
export interface Item { x: number; y: number; w: number; h: number; odd: boolean; n: number; ph: number }
export interface Board { kind: CatchKind; items: Item[]; clean: boolean; rule: string }
/** What each board should look like. It never says whether this one does. */
export const RULES: Record<CatchKind, { rule: string; cols: number; rows: number; w: number; h: number }> = {
  valve: { rule: "Every valve should be shut", cols: 4, rows: 2, w: 58, h: 54 },
  tag: { rule: "Every tag needs a name on it", cols: 4, rows: 2, w: 58, h: 54 },
  dose: { rule: "Every badge should read 0.04", cols: 4, rows: 2, w: 58, h: 54 },
  log: { rule: "Every line needs initials", cols: 1, rows: 6, w: 246, h: 18 },
  gauge: { rule: "Every needle belongs in the green", cols: 4, rows: 2, w: 58, h: 54 },
  breaker: { rule: "Every breaker should be off", cols: 5, rows: 2, w: 46, h: 54 },
  seal: { rule: "Every seal should be whole", cols: 4, rows: 2, w: 58, h: 54 },
  lamp: { rule: "No alarm should be lit", cols: 4, rows: 3, w: 58, h: 34 },
};
const TODAY: Record<number, CatchKind> = { 1: "valve", 2: "tag", 3: "dose", 4: "log", 5: "gauge" };
export const BOARDS = 5;
export interface Catch extends Base {
  rnd: Rnd; level: number; deck: Board[]; at: number; clock: number; left: number; caught: number; slide: number; away: Board | null; stamp: { x: number; y: number; t: number; ok: boolean; text: string } | null; bad: number; cur: number; bits: Bit[]; pops: Pop[]; busy: number;
}
export function makeBoard(kind: CatchKind, clean: boolean, r: Rnd): Board {
  const q = RULES[kind], gx = kind === "log" ? 0 : 8, gy = kind === "log" ? 2 : 8, my = kind === "log" ? 104 : 101, W0 = q.cols * q.w + (q.cols - 1) * gx, H0 = q.rows * q.h + (q.rows - 1) * gy, n = q.cols * q.rows, odd = clean ? -1 : Math.floor(r() * n);
  return { kind, clean, rule: q.rule, items: Array.from({ length: n }, (_, i) => ({ x: Math.round(160 - W0 / 2 + (i % q.cols) * (q.w + gx)), y: Math.round(my - H0 / 2 + Math.floor(i / q.cols) * (q.h + gy)), w: q.w, h: q.h, odd: i === odd, n: i, ph: r() * 6 })) };
}
export function deal(day: number, r: Rnd): Board[] {
  const first = TODAY[day] ?? "valve", rest = (Object.keys(RULES) as CatchKind[]).filter((k) => k !== first);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  // One or two of the last four have nothing wrong with them.
  const clean = new Set<number>(), n = r() < 0.5 ? 1 : 2;
  while (clean.size < n) clean.add(1 + Math.floor(r() * (BOARDS - 1)));
  return [first, ...rest.slice(0, BOARDS - 1)].map((k, i) => makeBoard(k, clean.has(i), r));
}
function turn(s: Catch): void {
  s.away = s.deck[s.at]; s.at += 1; s.slide = 0; s.cur = s.cur < 0 ? -1 : 0; s.cues.push("slide");
  if (s.at >= BOARDS) end(s);
}
function end(s: Catch): void {
  s.left = Math.max(0, s.clock);
  s.over = { score: s.caught, head: `${s.caught} of ${BOARDS}`, line: s.caught >= 4 ? "You read what was there, not what the board was called." : s.clock <= 0 ? "The clock had it. Go by the rule along the top: check each one against it, then move on." : "Some got by. Check each one against the rule along the top, and don't be shy of a clean board." };
}
/** Say which one it is, or -1 for none of them. */
export function call(s: Catch, n: number): void {
  const b = s.deck[s.at];
  if (!b || s.busy > 0 || s.slide < 0.9) return;
  const it = b.items[n], right = n < 0 ? b.clean : !!it?.odd;
  if (n < 0 || right) {
    s.busy = right ? 0.62 : 0.95;
    s.stamp = { x: n < 0 ? 160 : it.x + it.w / 2, y: n < 0 ? 100 : it.y + it.h / 2, t: 0, ok: right, text: right ? (n < 0 ? "Clean" : "Caught") : "Not clean" };
    s.cues.push("stamp", right ? "good" : "no");
    s.says.push(right ? (n < 0 ? "clean" : "hit") : "missed");
    if (right) { s.caught += 1; s.clock += 1.4; puff(s.bits, s.rnd, 14, s.stamp.x, s.stamp.y, ["#ffe080", "#a8d870", "#fff6dc"], { v: 60, life: 0.5 }); } else { s.clock -= 4; s.bad = 0.4; }
    return;
  }
  s.clock -= 4; s.bad = 0.4; s.shake = 4; s.cues.push("no"); s.says.push("wrong");
  s.pops.push({ x: it.x + it.w / 2, y: it.y + 6, t: 0, text: "-4 s", c: "#ff9a88", k: 2 });
}

export const catchIt: Cab<Catch> = {
  id: "catch", title: "Catch", tag: "Teaching only", w: 320, h: 180,
  how: [["Read", "the rule is along the top. Check each one against it"], ["Call it", "tap the one that's wrong"], ["Or don't", "some boards are fine. Press Space, or the button, to sign it clean"]],
  art: [SRC("catch"), SRC("catch-back")],
  fresh({ level, rnd, day }) {
    return { ...base(), rnd, level, deck: deal(day, rnd), at: 0, clock: TUNE.catchClock[level - 1], left: 0, caught: 0, slide: 0, away: null, stamp: null, bad: 0, cur: -1, bits: [], pops: [], busy: 0 };
  },
  extra: (s) => (s.over ? [] : [{ id: "clean", label: "Nothing wrong here", key: "Space" }]),
  step(s, i, dt) {
    s.t += dt; s.slide = Math.min(1, s.slide + dt * 3.2); s.bad = Math.max(0, s.bad - dt); s.shake = Math.max(0, s.shake - dt * 14);
    stepBits(s.bits, dt); stepPops(s.pops, dt);
    if (s.stamp) { s.stamp.t += dt; }
    if (s.busy > 0) { s.busy -= dt; if (s.busy <= 0) { s.stamp = null; turn(s); } return; }
    s.clock -= dt;
    if (s.clock <= 0) { s.clock = 0; end(s); return; }
    const b = s.deck[s.at], cols = RULES[b.kind].cols;
    if (i.key === "Space") { call(s, -1); return; }
    if (i.key && /Arrow|Key[WASD]/.test(i.key)) { const d = /Left|KeyA/.test(i.key) ? -1 : /Right|KeyD/.test(i.key) ? 1 : /Up|KeyW/.test(i.key) ? -cols : cols; s.cur = s.cur < 0 ? 0 : clamp(s.cur + d, 0, b.items.length - 1); s.cues.push("tick"); return; }
    if (i.key === "Enter" || i.key === "KeyE") { if (s.cur >= 0) call(s, s.cur); return; }
    if (i.pointer && i.on) { const n = b.items.findIndex((q) => i.mx >= q.x - 3 && i.mx < q.x + q.w + 3 && i.my >= q.y - 2 && i.my < q.y + q.h + 2); if (n >= 0) s.cur = n; if (i.hit && n >= 0) call(s, n); }
  },
  hud: (s) => [`Board ${Math.min(BOARDS, s.at + 1)} of ${BOARDS}`, `${Math.max(0, s.clock).toFixed(0)} s`, `${s.caught} right`],
  draw,
};

function draw(g: G, s: Catch, o: { now: number; calm: boolean }): void {
  const back = pic(SRC("catch-back")), kit = pic(SRC("catch"));
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 95) * s.shake * 0.6, 0);
  if (back) g.drawImage(back, 0, 0); else box(g, 0, 0, 320, 180, "#5c7486");
  const k = o.calm ? 1 : ease(s.slide);
  if (s.away && k < 1) board(g, kit, s.away, -340 * k, s, false, o.calm);
  const b = s.deck[s.at];
  if (b) board(g, kit, b, 340 * (1 - k), s, true, o.calm);
  drawBits(g, s.bits);
  if (s.stamp) { const q = spring(s.stamp.t / 0.18), c = s.stamp.ok ? "#2f7a3c" : "#b8302a"; g.save(); g.translate(clamp(s.stamp.x, 60, 260), s.stamp.y); g.rotate(-0.16); g.scale(2.2 - q * 1.2, 2.2 - q * 1.2); const w = s.stamp.text.length * 8 + 14; box(g, -w / 2 - 2, -13, w + 4, 26, c); box(g, -w / 2, -11, w, 22, "#f8edd6"); box(g, -w / 2 + 2, -9, w - 4, 18, c); box(g, -w / 2 + 3, -8, w - 6, 16, "#f8edd6"); words(g, s.stamp.text, 0, -5, c, { k: 2, edge: null }); g.restore(); }
  drawPops(g, s.pops);
  if (s.bad > 0) { g.globalAlpha = s.bad * 0.5; box(g, 0, 0, 320, 180, "#c8302a"); g.globalAlpha = 1; }
  if (s.clock < 8 && s.clock > 0 && !s.over) { g.globalAlpha = 0.25 + 0.2 * Math.sin(s.t * 9); box(g, 0, 0, 320, 4, "#e0483a"); box(g, 0, 176, 320, 4, "#e0483a"); g.globalAlpha = 1; }
  g.restore();
}
function board(g: G, kit: HTMLImageElement | null, b: Board, dx: number, s: Catch, on: boolean, calm: boolean): void {
  g.save(); g.translate(Math.round(dx), 0);
  put(g, kit, CATCH.panel, 22, 18);
  words(g, b.rule, 160, 26, "#fff6dc", { k: 2 });
  const plain = s.level >= 2;
  for (const it of b.items) {
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2, t = calm ? it.ph : s.t + it.ph;
    if (on && s.cur === it.n && !s.stamp) { g.globalAlpha = 0.9; g.strokeStyle = "#ffe080"; g.lineWidth = 1.5; g.strokeRect(it.x - 2, it.y - 1, it.w + 4, it.h + 2); g.globalAlpha = 1; }
    if (b.kind === "log") {
      put(g, kit, CATCH.line, it.x, it.y);
      words(g, `0${6 + Math.floor(it.n / 2)}:${it.n % 2 ? "30" : "00"}`, it.x + 8, it.y + 4, "#4a3828", { mid: false, edge: null });
      words(g, `14-B shut  ${(291 + ((it.n * 7) % 5)).toString()} C`, it.x + 66, it.y + 4, "#4a3828", { mid: false, edge: null });
      if (!it.odd) words(g, ["EV", "TR", "MH", "PS", "JP", "EV"][it.n], it.x + 214, it.y + 4, "#2f5a86", { mid: false, edge: null }); else box(g, it.x + 212, it.y + 13, 20, 1, plain ? "#a89878" : "#c8503e");
      continue;
    }
    if (b.kind === "gauge") {
      put(g, kit, CATCH.gauge, cx - 23, cy - 25);
      const jit = Math.sin(t * 2.3) * 0.06 + Math.sin(t * 7) * 0.02, a = (it.odd ? 0.62 : -0.75 + ((it.n * 0.31) % 0.8)) + jit; g.save(); g.translate(cx, cy + 3); g.rotate(a); box(g, -1.5, -17, 3, 18, "#2a1610"); box(g, -0.7, -16, 1.4, 16, "#d8402e"); g.restore(); put(g, kit, CATCH.hub, cx - 3, cy);
      continue;
    }
    const f = b.kind === "tag" ? (it.odd ? "tag_no" : `tag${it.n % 3}`) : b.kind === "dose" ? (it.odd ? "dose_hot" : "dose") : b.kind === "seal" ? (it.odd ? "seal_cut" : "seal") : b.kind === "breaker" ? (it.odd ? "breaker_on" : "breaker") : b.kind === "lamp" ? (it.odd ? (Math.sin(t * 5) > -0.3 || calm ? "lamp_on" : "lamp_dim") : `lamp${it.n % 3}`) : it.odd ? "valve_open" : "valve", q = CATCH[f];
    const sway = b.kind === "tag" || b.kind === "dose" || b.kind === "seal" ? Math.sin(t * 1.6) * (calm ? 0 : 0.05) : 0;
    g.save(); g.translate(cx, cy - q[3] / 2); g.rotate(sway); put(g, kit, q, -q[2] / 2, 0); g.restore();
    if (b.kind === "valve" && it.odd && !calm) { const u = (t * 0.9) % 1; g.globalAlpha = 1 - u; box(g, cx + 20, cy + 8 + u * 16, 2, 3, "#a8d8e8"); g.globalAlpha = 1; }
    if (b.kind === "breaker" && it.odd && !plain) { g.globalAlpha = 0.3 + 0.2 * Math.sin(t * 6); box(g, cx - 12, cy - 24, 24, 8, "#a8f090"); g.globalAlpha = 1; }
  }
  g.restore();
}
