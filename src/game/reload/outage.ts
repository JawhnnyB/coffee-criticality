/**
 * What happens to the fuel at each outage (the Fridays of weeks 3, 7, 9 and 15: OUTAGES in refuel/byType.ts), and which core a flux map Friday measures.
 *
 * The first core is the owner's OpenMC run, start to end. At the week-3 outage its 72 weakest assemblies leave,
 * 72 new 3.5 % ones arrive, and the player lays them out. From then on every core is the player's own, burned by solver.ts from
 * the same runs' data. Pure: no React, no saving. The save keeps a Reload in the campaign (campaign.ts, lastDesk.reload).
 */
import type { ShuffleCell } from "../plant";
import { BURN } from "./burnData";
import { burn, Core, cycle, hottest, nameOf, runCycle, twins, type Fuel, type Moment, type State, type Step } from "./solver";

export const FRESH = 3.5;
/** Assemblies replaced at each outage, as in the OpenMC second cores. */
export const RELOADED = 72;
export const GROUPS = BURN.groups;

/** A signed core: what stood where at start-up, how many cycles each had already run, and how it did. */
export interface Reload {
  outage: number;
  fuel: Record<string, [number, number, number]>;
  trips: Record<string, number>;
  days: number;
  hot: number;
  /** Percent of full power it may run at. Missing means all of it. */
  held?: number;
}

/**
 * Priya's limit on the hottest assembly at the start, times the average. The same number at every outage, so a bad core can't be
 * signed for being less bad than a worse one. It is as tight as this fuel allows: in 32 outages played by script it was reached
 * in 30 on her hints alone (docs/audit/2026-12-24-real-core). A real plant's limit is stricter. Its new fuel carries burnable
 * absorbers, which these runs don't have yet (tools/openmc/burn/absorber.py).
 */
export const LIMIT = 1.75;
/** A core has to outlast the lazy one by this many days. */
export const MARGIN = 0.5;
/** Under this much power nobody would start it up. */
const LEAST = 75;
/**
 * The power a core over the limit may run at: one percent less for each percent the peak is over, as in the standard tech specs
 * for a Westinghouse plant (NUREG-1431, LCO 3.2.1). 100 is full power. Null when it is too hot to run at all.
 */
export function heldTo(hot: number): number | null {
  if (hot <= LIMIT) return 100;
  const p = Math.floor(100 - (hot / LIMIT - 1) * 100 + 1e-9);
  return p >= LEAST ? p : null;
}

const round = (f: Fuel): [number, number, number] => [f[0], Math.round(f[1] * 1000) / 1000, Math.round(f[2] * 1000) / 1000];

/** How much life is left in an assembly: its k with mirrors all round, from the one-assembly runs. */
export function strength([e, B]: Fuel): number {
  const t = BURN.tables[e.toFixed(1)];
  let i = 1;
  while (i < t.B.length - 1 && t.B[i] < B) i += 1;
  return t.k[i - 1][0] + ((t.k[i][0] - t.k[i - 1][0]) * (B - t.B[i - 1])) / (t.B[i] - t.B[i - 1]);
}

/** A fuel assembly in the core at the start of a cycle. `trips`: cycles already run. 0 is new. */
export interface Loading {
  fuel: State;
  trips: Record<string, number>;
}

/** The fuel as the last core left it. */
export function leftOver(outage: number, last: Reload | null): Loading {
  if (outage === 1) return { fuel: BURN.after, trips: Object.fromEntries(GROUPS.map((g) => [g, 1])) };
  const from = last && last.outage === outage - 1 ? last : standIn(outage - 1);
  return { fuel: runCycle(BURN, from.fuel).after, trips: Object.fromEntries(GROUPS.map((g) => [g, from.trips[g] + 1])) };
}

/**
 * Which positions give up their fuel: anything that has run three cycles, then the weakest, 72 assemblies in all. So by the last
 * outage nothing from the first core is left. The one in the middle has no twins, so it waits its turn (holes).
 */
export function leaving({ fuel, trips }: Loading): string[] {
  const out: string[] = [];
  let n = 0;
  for (const g of GROUPS.filter((x) => twins(x) > 1).sort((a, b) => Number(trips[b] > 2) - Number(trips[a] > 2) || strength(fuel[a]) - strength(fuel[b])))
    if (n + twins(g) <= RELOADED) {
      out.push(g);
      n += twins(g);
    }
  return out;
}

/**
 * New fuel standing in the holes the old fuel left. Nobody has moved anything yet: this is the core to beat.
 * The middle keeps its fuel at the first outage, as in the OpenMC runs. Later it takes the strongest assembly that is leaving.
 */
export function holes(outage: number, old: Loading): Loading {
  const out = leaving(old);
  const fuel: Record<string, Fuel> = { ...old.fuel };
  const trips = { ...old.trips };
  if (outage > 1) {
    const best = [...out].sort((a, b) => Number(old.trips[a] > 2) - Number(old.trips[b] > 2) || strength(old.fuel[b]) - strength(old.fuel[a]))[0];
    fuel["0-0"] = old.fuel[best];
    trips["0-0"] = old.trips[best];
  }
  for (const g of out) {
    fuel[g] = [FRESH, 0, 0];
    trips[g] = 0;
  }
  return { fuel, trips };
}

/** Two sets trade places. Only sets of the same size can. */
export function swap(l: Loading, a: string, b: string): Loading {
  if (a === b || twins(a) !== twins(b)) return l;
  return { fuel: { ...l.fuel, [a]: l.fuel[b], [b]: l.fuel[a] }, trips: { ...l.trips, [a]: l.trips[b], [b]: l.trips[a] } };
}

/** Four days in, when xenon has built up: the moment a new core's power map is first worth reading. */
export function early(core: Core, l: Loading, from: Moment = { boron: 1450, power: {} }): Moment & { hot: number } {
  const fuel = Object.fromEntries(GROUPS.map((g) => [g, [l.fuel[g][0], Math.max(0.15, l.fuel[g][1]), l.fuel[g][2]] as Fuel]));
  const m = core.hold(fuel, from);
  return { ...m, hot: hottest(m.power) };
}

export function sign(outage: number, l: Loading, days: number, hot: number, held = 100): Reload {
  return { ...(held < 100 ? { held } : {}), outage, fuel: Object.fromEntries(GROUPS.map((g) => [g, round(l.fuel[g])])), trips: { ...l.trips }, days: Math.round(days), hot: Math.round(hot * 1000) / 1000 };
}

/**
 * The same plan on the 6x6 map the Refuelling Outage app reads (outage/fridayPlan.ts): twelve squares each of new, once and twice
 * burned, new where most of the new fuel stands.
 */
export function toPlan(r: Reload): ShuffleCell[] {
  const cells = Array.from({ length: 36 }, (_, n) => ({ i: Math.floor(n / 6), j: n % 6, age: 0 }));
  for (const c of cells) {
    let n = 0;
    for (let y = 0; y < 15; y += 1)
      for (let x = 0; x < 15; x += 1) {
        const g = nameOf(Math.abs(y - 7), Math.abs(x - 7));
        // How much of this assembly lies in the square: each square is two and a half assemblies wide.
        const over = (a: number, k: number) => Math.max(0, Math.min(a + 1, (k + 1) * 2.5) - Math.max(a, k * 2.5));
        const share = over(y, c.i) * over(x, c.j);
        if (r.trips[g] === undefined || !share) continue;
        c.age += share * r.trips[g];
        n += share;
      }
    c.age /= n;
  }
  const rank = [...cells].sort((a, b) => a.age - b.age);
  return cells.map((c) => ({ i: c.i, j: c.j, cycle: (["F", "1", "2"] as const)[Math.floor(rank.indexOf(c) / 12)] }));
}

/** For a save that never signed an outage: the low-leakage layout of the OpenMC run, and after that new fuel in the holes. */
function standIn(outage: number): Reload {
  if (outage === 1) {
    const l = BURN.runs.core2_low.layout;
    const pick = <T,>(fresh: T, used: (from: string) => T) => Object.fromEntries(GROUPS.map((g) => [g, l[g][1] === null ? fresh : used(l[g][1]!)]));
    return { outage, fuel: pick<[number, number, number]>([FRESH, 0, 0], (s) => BURN.after[s]), trips: pick(0, () => 1), days: Math.round(BURN.runs.core2_low.days), hot: BURN.runs.core2_low.steps[1].hottest };
  }
  const h = holes(outage, leftOver(outage, null));
  return sign(outage, h, 0, 0);
}

/** The percent of full power a signed core is held to. Undefined when it may run at all of it, or the save holds nonsense. */
export const heldPercent = (r: Reload | null): number | undefined => (r && typeof r.held === "number" && r.held >= LEAST && r.held < 100 ? r.held : undefined);

/** A reload read back from a save. Null if it is not one. */
export function validReload(o: unknown): Reload | null {
  const r = o as Reload | null | undefined;
  if (!r || typeof r !== "object" || !(r.outage >= 1) || !r.fuel || !r.trips) return null;
  const ok = GROUPS.every((g) => Array.isArray(r.fuel[g]) && r.fuel[g].length === 3 && r.fuel[g].every((v) => Number.isFinite(v)) && BURN.tables[Number(r.fuel[g][0]).toFixed(1)] && Number.isFinite(r.trips[g]));
  // The same object back, never a copy: the desks work the core out again whenever it changes.
  return ok ? r : null;
}

/* ------------------------------------------------------------------ flux map Fridays */

export interface Measured {
  /** True when the map is OpenMC's own, false when it is the game's solver on the player's layout. */
  openmc: boolean;
  days: number;
  power: Record<string, number>;
  loading: Loading;
  boron: number;
}

/** The core on a flux map Friday. `part` is how far through its cycle it is, 0 to 1. */
export function measure(cycleNo: number, part: number, last: Reload | null): Measured {
  if (cycleNo <= 1) {
    const run = BURN.runs.core1;
    const at = [...run.steps].slice(1, -1).sort((a, b) => Math.abs(a.days - part * run.days) - Math.abs(b.days - part * run.days))[0];
    const fuel = Object.fromEntries(GROUPS.map((g) => [g, [run.layout[g][0], at.burnup, 0] as Fuel]));
    return { openmc: true, days: at.days, boron: at.boron, power: Object.fromEntries(GROUPS.map((g, i) => [g, at.power[i]])), loading: { fuel, trips: Object.fromEntries(GROUPS.map((g) => [g, 0])) } };
  }
  const from = last && last.outage === cycleNo - 1 ? last : standIn(cycleNo - 1);
  const r = runCycle(BURN, from.fuel);
  const at = r.steps.reduce((b: Step, s: Step) => (Math.abs(s.days - part * r.days) < Math.abs(b.days - part * r.days) ? s : b));
  let fuel: State = from.fuel;
  for (let i = 0; r.steps[i] !== at; i += 1) fuel = burn(BURN, fuel, r.steps[i], r.steps[i + 1].burnup - r.steps[i].burnup);
  return { openmc: false, days: at.days, boron: at.boron, power: at.power, loading: { fuel, trips: from.trips } };
}

/* ------------------------------------------------------------------ Priya's eye */

/** One solve with the boron held still: what a move does to the peak, and to the boron the core could hold. */
export function glance(core: Core, l: Loading, now: Moment): { hot: number; boron: number } {
  const fuel = Object.fromEntries(GROUPS.map((g) => [g, [l.fuel[g][0], Math.max(0.15, l.fuel[g][1]), l.fuel[g][2]] as Fuel]));
  const s = core.solve(fuel, now.boron, {}, true, 1e-4, 80);
  return { hot: hottest(s.power), boron: now.boron + (1 - 1 / s.k) / 9e-5 };
}

/** Every trade worth a look: two sets of the same size that are not both new. */
export function trades(l: Loading): [string, string][] {
  const out: [string, string][] = [];
  for (let i = 0; i < GROUPS.length; i += 1)
    for (let j = i + 1; j < GROUPS.length; j += 1) {
      const [a, b] = [GROUPS[i], GROUPS[j]];
      if (twins(a) === 1 || twins(a) !== twins(b) || (l.trips[a] === 0 && l.trips[b] === 0)) continue;
      out.push([a, b]);
    }
  return out;
}

/**
 * What Priya points at. A quick look at every trade, then the best few run properly before she says a word, because a quick look
 * misses by enough to send you in circles. More boron at the start means a longer run: about 79 days for each 1,000 ppm, and 5
 * days lost for each step of 1.00 in the peak, fitted to 83 single trades run to the end.
 *
 * It stops once for each piece of work, so a screen can stay alive between them. `been` holds the layouts already stood on the
 * desk (layoutKey): she never sends you back to one.
 */
const TRIED = 4;
export const layoutKey = (l: Loading) => GROUPS.map((g) => l.fuel[g].map((v) => v.toFixed(2)).join()).join("|");
/** How far a core is from her signature, and past that, how good it is. Less is better. */
const owes = (hot: number, days: number, need: number) => 600 * Math.max(0, hot - LIMIT + 0.01) + 12 * Math.max(0, need + 0.5 - days) - 0.2 * days + 3 * hot;
export function* hint(core: Core, l: Loading, look: Moment & { hot: number }, days: number, need: number, been: ReadonlySet<string>): Generator<void, [string, string] | null> {
  const b = glance(core, l, look);
  const quick: { a: string; b: string; owed: number }[] = [];
  for (const [x, y] of trades(l)) {
    const n = glance(core, swap(l, x, y), look);
    quick.push({ a: x, b: y, owed: owes(look.hot + n.hot - b.hot, days + 0.079 * (n.boron - b.boron) - 5 * (n.hot - b.hot), need) });
    yield;
  }
  quick.sort((p, q) => p.owed - q.owed);
  let best: { owed: number; pair: [string, string] } | null = null;
  let tried = 0;
  for (const q of quick) {
    const next = swap(l, q.a, q.b);
    if (been.has(layoutKey(next))) continue;
    const e = early(core, next, look);
    yield;
    const it = cycle(BURN, next.fuel);
    let r = it.next();
    for (; !r.done; r = it.next()) yield;
    const owed = owes(e.hot, r.value.days, need);
    if (!best || owed < best.owed) best = { owed, pair: [q.a, q.b] };
    tried += 1;
    if (tried >= TRIED) break;
  }
  // Already good enough to sign, and nothing better: say so.
  if (look.hot <= LIMIT && days >= need && best && best.owed >= owes(look.hot, days, need)) return null;
  return best?.pair ?? null;
}
