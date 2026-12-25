/**
 * LOAD.CAB. A core from above, and a town that keeps wanting more. You can see what it'll ask for this turn and the
 * next, you get one move, and then it asks. The rules are in loadRules.ts, on their own.
 *
 * It's the plant's own screen, so it keeps the plant's own colours (docs/STYLE-RULES.md).
 */
import { ARC, arcFade } from "../arcadePalette";
import { type Action, type Cell, FUSE, HOT, type Line, N, type Out, TURNS, askFor, clone, fresh, lineName, moves, onLine, peakOf, powerOf, resolve, scoreOf } from "../loadRules";
import { type Base, type Bit, type Cab, type G, type Rnd, base, box, clamp, disc, drawBits, ease, puff, spring, stepBits, words } from "./kit";

const OX = 40, OY = 30, CW = 40, CH = 33;
export interface Load extends Base {
  rnd: Rnd; cells: Cell[]; ask: Line[][]; turn: number; phase: "choose" | "act" | "ask" | "rest" | "lost" | "held"; wait: number;
  act: Action | null; out: Out | null; sel: Action | null; warm: number; caught: number; undo: number; was: { cells: Cell[]; warm: number; caught: number } | null; bits: Bit[]; buzz: number; from: number;
}
const same = (a: Action | null, b: Action) => !!a && a.kind === b.kind && (a.kind === "rod" && b.kind === "rod" ? a.line.axis === b.line.axis && a.line.i === b.line.i : a.kind === "catch" && b.kind === "catch" && a.r === b.r && a.c === b.c);
/** What's under the pointer: a row's handle, a column's, or a leak. */
export function under(s: Load, x: number, y: number): Action | null {
  const c = Math.floor((x - OX) / CW), r = Math.floor((y - OY) / CH), inC = c >= 0 && c < N, inR = r >= 0 && r < N;
  if (inC && y >= OY - 24 && y < OY) return { kind: "rod", line: { axis: "col", i: c } };
  if (inR && x >= OX - 32 && x < OX) return { kind: "rod", line: { axis: "row", i: r } };
  if (inC && inR && s.cells[r * N + c].leak) return { kind: "catch", r, c };
  return null;
}
export function commit(s: Load, a: Action): void {
  if (s.phase !== "choose" || !moves(s.cells).some((m) => same(m, a))) return;
  s.was = { cells: clone(s.cells), warm: s.warm, caught: s.caught };
  s.act = a; s.out = resolve(s.cells, s.ask[s.turn], a, s.turn, s.rnd); s.phase = "act"; s.wait = 0; s.from = powerOf(s.cells);
  s.cues.push(a.kind === "rod" ? "drop" : "reel");
}
function back(s: Load): void {
  if (!s.undo || !s.was || (s.phase !== "choose" && s.phase !== "lost")) return;
  if (s.phase === "choose") s.turn -= 1;
  s.cells = s.was.cells; s.warm = s.was.warm; s.caught = s.was.caught; s.was = null; s.undo -= 1; s.act = null; s.out = null; s.phase = "choose"; s.wait = 0; s.cues.push("slide");
}

export const load: Cab<Load> = {
  id: "load", title: "Load", tag: "Teaching only", clear: 7, w: 320, h: 180,
  how: [["The town", "asks for a row or a column, and it gets hotter. You can see what's next"], ["Your move", "one a turn: rods down a row or a column, or fix a leak"], ["Hold it", "for eight turns. Four on one assembly is too hot, and a leak waits three turns"]],
  art: [],
  fresh({ rnd }) {
    return { ...base(), rnd, cells: fresh(rnd), ask: askFor(rnd), turn: 0, phase: "choose", wait: 0, act: null, out: null, sel: null, warm: 0, caught: 0, undo: 1, was: null, bits: [], buzz: 0, from: 4 };
  },
  extra: (s) => (s.undo && s.was && (s.phase === "choose" || s.phase === "lost") && !s.over ? [{ id: "undo", label: "Take that back", key: "KeyZ" }] : []),
  step(s, i, dt) {
    s.t += dt; s.wait += dt; s.shake = Math.max(0, s.shake - dt * 10); s.buzz = Math.max(0, s.buzz - dt); stepBits(s.bits, dt);
    if (i.key === "KeyZ" || i.key === "Backspace") { back(s); return; }
    if (s.phase === "choose") {
      if (i.pointer && i.on) s.sel = under(s, i.mx, i.my);
      if (i.key) {
        const row = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(i.key), col = ["KeyA", "KeyB", "KeyC", "KeyD"].indexOf(i.key);
        if (row >= 0) { commit(s, { kind: "rod", line: { axis: "row", i: row } }); return; }
        if (col >= 0) { commit(s, { kind: "rod", line: { axis: "col", i: col } }); return; }
        const d = /Up|Left/.test(i.key) ? -1 : /Down|Right/.test(i.key) ? 1 : 0, axis = /Left|Right/.test(i.key) ? "col" : "row";
        if (d && i.key.startsWith("Arrow")) { const at = s.sel?.kind === "rod" && s.sel.line.axis === axis ? (s.sel.line.i + d + N) % N : 0; s.sel = { kind: "rod", line: { axis, i: at } }; s.cues.push("tick"); }
        if (i.key === "KeyL") { const m = moves(s.cells).find((q) => q.kind === "catch"); if (m) { s.sel = m; s.cues.push("tick"); } }
      }
      if (i.hit) { if (i.pointer && i.on) s.sel = under(s, i.mx, i.my); if (s.sel) commit(s, s.sel); else if (i.pointer) { s.buzz = 0.5; s.cues.push("empty"); } }
      return;
    }
    if (s.phase === "act") {
      if (s.wait > 0.5 && s.out) {
        if (s.out.caught && s.act?.kind === "catch") { s.caught += 1; s.cues.push("good"); s.says.push("fixed"); puff(s.bits, s.rnd, 14, OX + s.act.c * CW + 18, OY + s.act.r * CH + 15, [ARC.pipe, "#ffffff", ARC.green], { v: 50, life: 0.5 }); }
        s.phase = "ask"; s.wait = 0; s.cues.push("runs");
      }
      return;
    }
    if (s.phase === "ask") {
      if (s.wait > 0.75 && s.out) {
        s.cells = s.out.cells;
        const peak = peakOf(s.cells);
        if (s.out.fail) { s.phase = "lost"; s.wait = 0; s.shake = 5; s.cues.push("alarm"); s.says.push(s.out.fail); return; }
        if (peak >= HOT - 1) { s.warm += 1; s.says.push("warm"); s.cues.push("tock"); }
        s.turn += 1; s.phase = s.turn >= TURNS ? "held" : "rest"; s.wait = 0;
        if (s.phase === "held") { s.cues.push("great"); s.says.push("held"); puff(s.bits, s.rnd, 30, OX + 80, OY + 66, [ARC.green, ARC.blue, ARC.purple, "#ffffff"], { v: 90, life: 1 }); }
        else if (s.cells.some((c) => c.leak === FUSE)) { s.cues.push("plop"); s.says.push("leak"); }
      }
      return;
    }
    if (s.phase === "rest") { if (s.wait > 0.18) { s.phase = "choose"; s.act = null; s.out = null; s.wait = 0; } return; }
    if (s.phase === "held" && s.wait > 1.3 && !s.over) s.over = { score: scoreOf(true, s.turn, s.warm), head: "Held the load", line: `Eight turns, ${s.caught} leak${s.caught === 1 ? "" : "s"} fixed. ${s.warm ? `It got to three on ${s.warm} of them, and every one of those costs a point, up to three.` : "It never got warmer than two anywhere."}` };
    if (s.phase === "lost" && s.wait > (s.undo && s.was ? 4 : 1.6) && !s.over) s.over = { score: scoreOf(false, s.turn, s.warm), head: s.out?.fail === "leak" ? "The leak got away" : "Too hot", line: s.out?.fail === "leak" ? "A leak waits three turns. It's cheaper to stop and fix one early than to go looking for it after." : "One assembly got to four. Look at where this turn's line crosses the next one, and put the rods there first." };
  },
  hud: (s) => [`Turn ${Math.min(TURNS, s.turn + 1)} of ${TURNS}`, `Power ${powerOf(s.cells)}`, `Hottest ${peakOf(s.cells)} of ${HOT}`],
  draw,
};
const HEAT = [ARC.graphite, ARC.green, ARC.blue, ARC.purple, ARC.red, ARC.red];
function draw(g: G, s: Load, o: { calm: boolean }): void {
  const t = o.calm ? 0 : s.t, asks = s.ask[Math.min(TURNS - 1, s.turn)], choosing = s.phase === "choose", k = s.phase === "ask" ? clamp(s.wait / 0.6, 0, 1) : 0, sel = choosing ? s.sel : s.phase === "act" || s.phase === "ask" ? s.act : null;
  const guess = choosing && s.sel ? resolve(s.cells, asks, s.sel, s.turn, () => 0.5).cells : null;
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 95) * s.shake * 0.5, 0);
  box(g, -6, 0, 332, 180, ARC.ground);
  for (let x = 0; x < 320; x += 20) box(g, x, 0, 1, 180, ARC.grid);
  for (let y = 0; y < 180; y += 20) box(g, 0, y, 320, 1, ARC.grid);
  box(g, OX - 4, OY - 3, N * CW + 6, N * CH + 5, ARC.outline); box(g, OX - 3, OY - 2, N * CW + 4, N * CH + 3, ARC.graphiteDeep);
  // The handles, one for every row and column. The town's are lit, and next turn's have a mark on them.
  const handle = (l: Line, x: number, y: number, w: number, h: number) => {
    const asked = s.phase !== "held" && s.phase !== "lost" && asks.some((q) => q.axis === l.axis && q.i === l.i), next = (s.ask[s.turn + 1] ?? []).some((q) => q.axis === l.axis && q.i === l.i), on = sel?.kind === "rod" && sel.line.axis === l.axis && sel.line.i === l.i, push = asked && !o.calm ? Math.abs(Math.sin(t * 4)) * 2 : 0;
    box(g, x, y, w, h, on ? "#ffffff" : s.buzz > 0 ? ARC.light : ARC.outline); box(g, x + 1, y + 1, w - 2, h - 2, on ? ARC.blue : ARC.graphiteMid);
    const col = l.axis === "col", cx = x + w / 2, cy = y + h / 2;
    words(g, col ? "ABCD"[l.i] : String(l.i + 1), col ? cx - (asked ? 7 : 0) : cx, col ? cy - 5 : cy - (asked ? 11 : 5), "#ffffff", { k: 2, edge: null });
    if (asked) { g.fillStyle = "#ffe080"; g.beginPath(); if (col) { g.moveTo(cx + 9, cy + 5 + push); g.lineTo(cx + 3, cy - 3 + push); g.lineTo(cx + 15, cy - 3 + push); } else { g.moveTo(cx + 6 + push, cy + 7); g.lineTo(cx - 3 + push, cy + 1); g.lineTo(cx - 3 + push, cy + 13); } g.closePath(); g.fill(); }
    if (next) for (let q = 0; q < 3; q++) box(g, col ? cx - 5 + q * 4 : x + w - 4, col ? y + h - 4 : cy - 5 + q * 4, 2, 2, "#ffe080");
  };
  for (let n = 0; n < N; n++) { handle({ axis: "col", i: n }, OX + n * CW, OY - 24, CW - 3, 19); handle({ axis: "row", i: n }, OX - 32, OY + n * CH, 26, CH - 3); }
  s.cells.forEach((c0, n) => {
    const r = Math.floor(n / N), q = n % N, x = OX + q * CW, y = OY + r * CH, w = CW - 3, h = CH - 3, hitBy = asks.filter((l) => onLine(r, q, l));
    // The asking goes across the core, and each one answers as it's reached.
    const at = hitBy.length ? Math.min(...hitBy.map((l) => (l.axis === "row" ? q : r) / N)) : 0.3, passed = s.phase === "ask" && k > at + 0.12, c = passed && s.out ? s.out.cells[n] : c0, fixed = s.phase === "ask" && s.act?.kind === "catch" && s.act.r === r && s.act.c === q, p = c.p, glow = p >= 3 ? 0.75 + 0.25 * Math.sin(t * 9 + n) : 0.85;
    box(g, x, y, w, h, p >= HOT ? "#ffffff" : p >= 3 ? ARC.red : ARC.outline); box(g, x + 1, y + 1, w - 2, h - 2, ARC.ground);
    for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const px = x + 3 + a * 6.6, py = y + 3 + b * 6.6; box(g, px, py, 5, 5, ARC.graphiteDeep); g.globalAlpha = p ? glow : 0.5; box(g, px + 1, py + 1, 3, 3, HEAT[p]); if (p) { g.globalAlpha = glow * 0.6; box(g, px + 1, py + 1, 1, 1, "#ffffff"); } g.globalAlpha = 1; }
    if (hitBy.length && (choosing || s.phase === "act")) { g.globalAlpha = 0.1 + 0.07 * Math.sin(t * 5 - (hitBy[0].axis === "row" ? q : r)); box(g, x + 1, y + 1, w - 2, h - 2, "#ffe080"); g.globalAlpha = 1; }
    if (passed && k < at + 0.45) { g.globalAlpha = clamp((at + 0.45 - k) * 2.4, 0, 0.7); box(g, x + 1, y + 1, w - 2, h - 2, hitBy.length ? "#ffe080" : ARC.graphite); g.globalAlpha = 1; }
    if (c.xe > 0) { for (let d = 0; d < 7; d++) { const u = (t * 0.35 + d * 0.31 + n * 0.17) % 1; g.globalAlpha = 0.55 * Math.sin(u * Math.PI); disc(g, x + 4 + ((d * 11 + n * 5) % (w - 8)), y + h - 3 - u * (h - 8), 3, 3, ARC.steelDim); } g.globalAlpha = 1; words(g, "Xe", x + 9, y + 2, "#ffffff", { k: 1 }); }
    // Rods, down through whichever line you chose, or the one you're thinking about.
    if (sel?.kind === "rod" && onLine(r, q, sel.line)) { const down = choosing ? 0.28 : s.phase === "act" ? ease(clamp(s.wait / 0.34 - (sel.line.axis === "row" ? q : r) * 0.12, 0, 1)) : 1; g.globalAlpha = choosing ? 0.6 : 1; for (let a = 0; a < 4; a++) { const px = x + 8 + a * 6.6; box(g, px - 1, y + 1, 4, (h - 2) * down, ARC.ground); box(g, px, y + 1, 2, (h - 2) * down, ARC.steel); } g.globalAlpha = 1; }
    const v = guess ? guess[n].p : null, two = v !== null && v !== p;
    g.globalAlpha = 0.72; box(g, x + w / 2 - (two ? 14 : 6), y + h / 2 - 7, two ? 29 : 12, 14, ARC.ground); g.globalAlpha = 1;
    words(g, String(p), x + w / 2 - (two ? 7 : 0), y + h / 2 - 5, p >= 3 ? "#ffd0d0" : "#ffffff", { k: 2 });
    if (two && v !== null) words(g, String(v), x + w / 2 + 9, y + h / 2 - 5, v >= HOT ? "#ff6a70" : v > p ? "#ffe080" : ARC.green, { k: 2 });
    if (c0.leak && !fixed && !(s.phase === "ask" && k >= 1)) { const f = clamp(c0.leak, 1, FUSE), b = Math.abs(Math.sin(t * (f === 1 ? 9 : 4))) * 2, lx = x + w - 8, ly = y + 4 - b; g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(lx, ly - 2); g.lineTo(lx + 5, ly + 6); g.lineTo(lx - 5, ly + 6); g.closePath(); g.fill(); disc(g, lx, ly + 7, 5, 5, "#ffffff"); disc(g, lx, ly + 7, 4, 4, ARC.pipe); for (let d = 0; d < FUSE; d++) box(g, x + w - 4, y + h - 5 - d * 4, 2, 3, d < f ? (f === 1 ? ARC.red : "#ffffff") : ARC.graphite); }
    if (sel?.kind === "catch" && sel.r === r && sel.c === q) { g.strokeStyle = ARC.green; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); if (s.phase === "act") { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(o.calm ? 0 : Math.sin(s.wait * 24) * 0.5); box(g, -2, -11, 4, 18, ARC.steel); box(g, -6, -14, 12, 5, ARC.steel); box(g, -2, -15, 4, 4, ARC.ground); g.restore(); } }
  });
  // The town it's all for.
  const bx = 212, lit = clamp((s.phase === "ask" && s.out ? s.from + (powerOf(s.out.cells) - s.from) * ease(k) : powerOf(s.cells)) / 26, 0.1, 1);
  box(g, bx, 6, 102, 62, ARC.outline); box(g, bx + 1, 7, 100, 60, ARC.graphiteDeep);
  [16, 30, 22, 38, 26, 44, 20, 34, 28, 18].forEach((h, n) => { const x = bx + 3 + n * 10; box(g, x, 66 - h, 9, h, ARC.ground); for (let a = 0; a < 2; a++) for (let b = 0; b * 5 < h - 5; b++) { const on = ((n * 37 + a * 17 + b * 29) % 100) / 100 < lit; box(g, x + 2 + a * 4, 66 - h + 3 + b * 5, 2, 3, on ? "#ffe080" : ARC.graphiteMid); } });
  if (s.phase === "ask") { g.globalAlpha = 1 - k; box(g, bx + 1, 7, 100, 60, "#ffe080"); g.globalAlpha = 1; }
  words(g, "Town", bx + 26, 11, ARC.light, { k: 2, edge: null });
  const list = (title: string, ls: Line[] | undefined, y: number, c: string) => { words(g, title, bx, y - 4, ARC.light, { k: 2, edge: null, mid: false }); if (!ls?.length) words(g, "Done", bx, y + 8, ARC.steelDim, { k: 2, edge: null, mid: false }); ls?.forEach((l, n) => { words(g, lineName(l), bx, y + 8 + n * 12, c, { k: 2, edge: null, mid: false }); }); };
  if (s.phase !== "held" && s.phase !== "lost") { list("It wants", asks, 76, "#ffe080"); list("After that", s.ask[s.turn + 1], 132, ARC.steelDim); }
  for (let n = 0; n < TURNS; n++) box(g, OX + n * 20, 170, 16, 5, n < s.turn ? ARC.green : n === s.turn ? "#ffffff" : ARC.graphiteMid);
  drawBits(g, s.bits);
  if (s.phase === "lost" || s.phase === "held") { const q = spring(s.wait / 0.25), bad = s.phase === "lost"; g.globalAlpha = bad ? 0.2 : 0; box(g, -6, 0, 332, 180, ARC.red); g.globalAlpha = 1; box(g, 0, 78, 206, 34, arcFade(ARC.ground, 0.9)); g.save(); g.translate(OX + 78, 88); g.scale(q, q); words(g, bad ? (s.out?.fail === "leak" ? "Leak" : "Too hot") : "Held", 0, 0, bad ? "#ff8a90" : ARC.green, { k: 3 }); g.restore(); }
  g.restore();
}
