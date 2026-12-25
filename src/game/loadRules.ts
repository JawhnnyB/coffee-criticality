/**
 * LOAD.CAB's rules, with no picture attached (cabs/load.ts draws it). A core from above, four by four. The grid asks for
 * more and a row or a column answers; you get one move a turn, a line of rods or a leak, and then it asks again.
 *
 * It used to be five turns with one line each, and catching two leaks won it whatever else you did. Now it's eight, the
 * grid asks for two or three at once, and a leak gives you three turns wherever it is.
 */
export const N = 4;
export const TURNS = 8;
/** An assembly at this has gone too far. */
export const HOT = 4;
/** How many turns a leak waits. */
export const FUSE = 3;

export type Line = { axis: "row" | "col"; i: number };
/** `leak` is how many turns it has left, or 0 for none. */
export type Cell = { p: number; xe: number; leak: number };
export type Action = { kind: "rod"; line: Line } | { kind: "catch"; r: number; c: number };

export const lineName = (l: Line) => (l.axis === "row" ? `Row ${l.i + 1}` : `Column ${"ABCD"[l.i]}`);
export const onLine = (r: number, c: number, l: Line) => (l.axis === "row" ? r === l.i : c === l.i);
export const clone = (cells: Cell[]) => cells.map((c) => ({ ...c }));
export const powerOf = (cells: Cell[]) => cells.reduce((a, c) => a + c.p, 0);
export const peakOf = (cells: Cell[]) => Math.max(...cells.map((c) => c.p));

/** What the grid will ask for, every turn of it, dealt before you start. Never the same line twice running. */
export function askFor(rnd: () => number): Line[][] {
  const out: Line[][] = [], same = (a: Line, b: Line) => a.axis === b.axis && a.i === b.i;
  for (let t = 0; t < TURNS; t++) {
    const now: Line[] = [], want = t >= 5 && t % 2 === 1 ? 3 : t >= 1 ? 2 : 1;
    while (now.length < want) { const l: Line = { axis: rnd() < 0.5 ? "row" : "col", i: Math.floor(rnd() * N) }; if (!now.some((q) => same(q, l)) && !(out[t - 1] ?? []).some((q) => same(q, l))) now.push(l); }
    out.push(now);
  }
  return out;
}
/** Where the leaks start, and when. Three in a run, never two at once. */
export const LEAKS = [0, 3, 5];
export function fresh(rnd: () => number): Cell[] {
  const cells: Cell[] = Array.from({ length: N * N }, () => ({ p: 0, xe: 0, leak: 0 }));
  for (const k of [5, 6, 9, 10]) cells[k].p = 1;
  spring(cells, rnd);
  return cells;
}
function spring(cells: Cell[], rnd: () => number): void {
  const dry = cells.map((c, k) => [c, k] as const).filter(([c]) => !c.leak);
  if (dry.length) cells[dry[Math.floor(rnd() * dry.length)][1]].leak = FUSE;
}

export interface Out { cells: Cell[]; fail: "hot" | "leak" | null; caught: boolean }
/** One turn: xenon, then your move, then the grid, then the leaks. */
export function resolve(cells: Cell[], ask: Line[], act: Action | null, turn: number, rnd: () => number): Out {
  const next = clone(cells), rod = act?.kind === "rod" ? act.line : null;
  let fail: Out["fail"] = null, caught = false;
  if (act?.kind === "catch") { const c = next[act.r * N + act.c]; if (c.leak) { c.leak = 0; caught = true; } }
  next.forEach((c, k) => {
    const r = Math.floor(k / N), q = k % N, rodded = !!rod && onLine(r, q, rod);
    // Xenon from last turn's power holds this turn's down.
    if (c.xe > 0) { c.p = Math.max(0, c.p - 1); c.xe -= 1; }
    if (rodded) c.p = Math.max(0, c.p - 1);
    else for (const l of ask) if (onLine(r, q, l)) c.p += 1;
    if (c.p >= 3) c.xe = Math.min(2, c.xe + 1);
    if (c.p >= HOT) fail = "hot";
  });
  for (const c of next) if (c.leak > 0) { c.leak -= 1; if (!c.leak) fail = fail ?? "leak"; }
  if (!fail && LEAKS.includes(turn + 1)) spring(next, rnd);
  return { cells: next, fail, caught };
}
/** Everything you could do from here. */
export function moves(cells: Cell[]): Action[] {
  const out: Action[] = [];
  for (let i = 0; i < N; i++) out.push({ kind: "rod", line: { axis: "row", i } }, { kind: "rod", line: { axis: "col", i } });
  cells.forEach((c, k) => { if (c.leak) out.push({ kind: "catch", r: Math.floor(k / N), c: k % N }); });
  return out;
}
/** 7 for getting to the end, and up to 3 more for how cool you kept it. */
export const scoreOf = (held: boolean, turns: number, warm: number) => (held ? 10 - Math.min(3, Math.floor(warm / 2)) : Math.min(6, turns));
