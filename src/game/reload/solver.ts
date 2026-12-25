/**
 * A small core solver: two neutron groups, a quarter of the core, four cells across each assembly. It answers in a
 * fraction of a second what a layout does, and burns it month by month until the boron runs out.
 *
 * Its data come from the owner's OpenMC burn runs (burnData.ts, made by tools/openmc/burn/to_game.py, which also holds the
 * same solver in Python and explains every number). Two of OpenMC's four burnt cores set its three tuned factors. The other
 * two were never shown to it. scripts/reload.test.mjs holds it to all four.
 *
 * Teaching model, not a license. No React here.
 */

/** Enrichment %, burn-up in MWd/kg, and the boron it burned under (a fading sum, for the plutonium it bred). */
export type Fuel = readonly [e: number, B: number, h: number];
/** Position ("5-2": five along, two across from the middle; its mirror spots share the name) -> the fuel there. */
export type State = Record<string, Fuel>;

export interface BurnTable {
  B: number[];
  k: number[][];
  [name: string]: number[] | number[][];
}
export interface RunStep {
  burnup: number;
  days: number;
  boron: number;
  hottest: number;
  power: number[];
  who: Record<string, number>;
}
export interface BurnRun {
  days: number;
  end: number;
  /** position -> [enrichment, the first-core position it came from, or null if it was fresh] */
  layout: Record<string, [number, string | null]>;
  steps: RunStep[];
}
export interface BurnData {
  groups: string[];
  /** MWd/kg made in one day at full power. */
  perDay: number;
  library: string;
  tables: Record<string, BurnTable>;
  corrections: Record<string, number[]>;
  xenon: number;
  memory: number;
  edge: Record<string, number[]>;
  tune: number[];
  /** The first core at the end of its cycle: what every position holds. */
  after: Record<string, [number, number, number]>;
  runs: Record<"core1" | "core2_low" | "core2_outer" | "core2_middle", BurnRun>;
  /** enrichment -> [burn-up, share of the power from U-235, U-238, Pu-239, Pu-240, Pu-241] */
  who: Record<string, number[][]>;
}

const CELLS = 4;
const N = 34; // eight and a half assemblies, from the middle outwards
const N2 = N * N;
const H = 21.5 / CELLS;
const WALL = 0.5;
/** Which assembly a cell belongs to, counted from the middle. The middle assembly is cut in half by each mirror. */
const AT = Array.from({ length: N }, (_, i) => Math.floor((i + CELLS / 2) / CELLS));
export const nameOf = (a: number, b: number) => `${Math.max(a, b)}-${Math.min(a, b)}`;
/** How many assemblies in the whole core share this position's name. */
export function twins(g: string): number {
  const [a, b] = g.split("-").map(Number);
  return a === 0 ? 1 : b === 0 || b === a ? 4 : 8;
}
export const ASSEMBLIES = 193;

/** Straight line between table points; past the last one, on along the last two. */
function read(x: readonly number[], y: readonly number[], at: number): number {
  let i = 1;
  while (i < x.length - 1 && x[i] < at) i += 1;
  return y[i - 1] + ((y[i] - y[i - 1]) * (at - x[i - 1])) / (x[i] - x[i - 1]);
}

const NAMES = ["D1", "D2", "Sa1", "Sa2", "S12", "nSf1", "nSf2", "kSf1", "kSf2"] as const;

/** D1 D2 Sa1 Sa2 S12 nSf1 nSf2 kSf1 kSf2 for every position, fuel and edge. */
function constants(d: BurnData, state: State, ppm: number, power: Record<string, number>, xenon: boolean): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  const p = (ppm - 600) / 1000;
  for (const g of Object.keys(state)) {
    const [e, B, h] = state[g];
    const t = d.tables[e.toFixed(1)];
    const at = (n: string) => read(t.B, t[n] as number[], B);
    const q = power[g] ?? 1;
    const x = at("Xe") > 1e-10 ? (xenon ? (q * (1 + d.xenon)) / (1 + d.xenon * q) : 0) - 1 : 0;
    const f = NAMES.map((n) => {
      const c = d.corrections[n];
      return at(n) * (1 + c[0] + c[1] * p + c[2] * x + c[3] * h);
    });
    for (const [i, n] of [[2, "b1"], [3, "b2"]] as const) {
      const c = d.corrections[n];
      f[i] += at(n) * ppm * (1 + c[0] + c[1] * p);
    }
    f[0] *= d.tune[0];
    out[g] = f;
  }
  for (const g of Object.keys(d.edge)) {
    const v = d.edge[g];
    out[g] = [v[0] * d.tune[1], v[1], v[2] + v[5] * ppm, v[3] + v[6] * ppm, v[4] * d.tune[2], 0, 0, 0, 0];
  }
  return out;
}

/** The leak-and-lose matrix of one group, factored in place (banded Cholesky). Row i holds columns i−N … i. */
const W = N + 1;
function factor(D: Float64Array, lose: Float64Array, L: Float64Array): void {
  L.fill(0);
  const link = (a: number, b: number) => (2 * D[a] * D[b]) / (D[a] + D[b]) / H / H;
  for (let i = 0; i < N2; i += 1) L[i * W + N] = lose[i];
  for (let r = 0; r < N; r += 1)
    for (let c = 0; c < N; c += 1) {
      const i = r * N + c;
      if (c > 0) {
        const v = link(i, i - 1);
        L[i * W + N - 1] -= v;
        L[i * W + N] += v;
        L[(i - 1) * W + N] += v;
      }
      if (r > 0) {
        const v = link(i, i - N);
        L[i * W] -= v;
        L[i * W + N] += v;
        L[(i - N) * W + N] += v;
      }
      const out = 1 / (1 / WALL + H / 2 / D[i]) / H;
      if (c === N - 1) L[i * W + N] += out;
      if (r === N - 1) L[i * W + N] += out;
    }
  for (let i = 0; i < N2; i += 1) {
    const ri = i * W + N - i; // L[ri + j] is column j of row i
    const j0 = Math.max(0, i - N);
    for (let j = j0; j <= i; j += 1) {
      const rj = j * W + N - j;
      let v = L[ri + j];
      for (let k = Math.max(j0, j - N); k < j; k += 1) v -= L[ri + k] * L[rj + k];
      L[ri + j] = j === i ? Math.sqrt(v) : v / L[rj + j];
    }
  }
}
function back(L: Float64Array, b: Float64Array, x: Float64Array): void {
  for (let i = 0; i < N2; i += 1) {
    const ri = i * W + N - i;
    let v = b[i];
    for (let k = Math.max(0, i - N); k < i; k += 1) v -= L[ri + k] * x[k];
    x[i] = v / L[ri + i];
  }
  for (let i = N2 - 1; i >= 0; i -= 1) {
    const ri = i * W + N - i;
    const v = (x[i] /= L[ri + i]);
    for (let k = Math.max(0, i - N); k < i; k += 1) x[k] -= L[ri + k] * v;
  }
}

/** The solver's workspace: kept between solves, so the next one starts from the last one's neutrons. */
export class Core {
  private f = Array.from({ length: 9 }, () => new Float64Array(N2));
  private lose = new Float64Array(N2);
  private L1 = new Float64Array(N2 * W);
  private L2 = new Float64Array(N2 * W);
  private src = new Float64Array(N2);
  private rhs = new Float64Array(N2);
  private p1 = new Float64Array(N2);
  private p2 = new Float64Array(N2);
  private k = 1;
  constructor(private d: BurnData) {}

  /** One solve at fixed boron and xenon. Returns k and each position's power over the core's average. */
  solve(state: State, ppm: number, power: Record<string, number>, xenon: boolean, tol = 1e-6, most = 500): { k: number; power: Record<string, number> } {
    const X = constants(this.d, state, ppm, power, xenon);
    const pad = X["8-7"] ?? X["8-6"];
    const { f, lose, src, rhs, p1, p2 } = this;
    for (let r = 0; r < N; r += 1)
      for (let c = 0; c < N; c += 1) {
        const v = X[nameOf(AT[r], AT[c])] ?? pad;
        for (let m = 0; m < 9; m += 1) f[m][r * N + c] = v[m];
      }
    for (let i = 0; i < N2; i += 1) lose[i] = f[2][i] + f[4][i];
    factor(f[0], lose, this.L1);
    factor(f[1], f[3], this.L2);
    let sum = 0;
    for (let i = 0; i < N2; i += 1) {
      if (!(f[6][i] > 0)) src[i] = 0;
      else if (!(src[i] > 0)) src[i] = f[6][i];
      sum += src[i];
    }
    for (let i = 0; i < N2; i += 1) src[i] /= sum;
    let k = this.k;
    for (let n = 0; n < most; n += 1) {
      back(this.L1, src, p1);
      for (let i = 0; i < N2; i += 1) rhs[i] = f[4][i] * p1[i];
      back(this.L2, rhs, p2);
      let kn = 0;
      for (let i = 0; i < N2; i += 1) kn += rhs[i] = f[5][i] * p1[i] + f[6][i] * p2[i];
      let worst = 0;
      for (let i = 0; i < N2; i += 1) {
        const v = rhs[i] / kn;
        const e = Math.abs(v - src[i]) * N2;
        if (e > worst) worst = e;
        src[i] = v;
      }
      const done = Math.abs(kn - k) < tol / 10 && worst < tol * 100;
      k = kn;
      if (done) break;
    }
    this.k = k;
    const got: Record<string, number> = {};
    const cells: Record<string, number> = {};
    for (let r = 0; r < N; r += 1)
      for (let c = 0; c < N; c += 1) {
        const i = r * N + c;
        if (!(f[8][i] > 0)) continue;
        const g = nameOf(AT[r], AT[c]);
        got[g] = (got[g] ?? 0) + f[7][i] * p1[i] + f[8][i] * p2[i];
        cells[g] = (cells[g] ?? 0) + 1;
      }
    let all = 0;
    for (const g of Object.keys(got)) all += (got[g] /= cells[g]) * twins(g);
    for (const g of Object.keys(got)) got[g] *= ASSEMBLIES / all;
    return { k, power: got };
  }

  /** The boron that holds k at 1, with the xenon each assembly's own power makes. Below zero, the fuel can't hold the core. */
  hold(state: State, from: { boron: number; power: Record<string, number> }, xenon = true): Moment {
    let ppm = from.boron;
    let power = from.power;
    let worth = 9e-5;
    let last: [number, number] | null = null;
    for (let n = 0; n < 14; n += 1) {
      const s = this.solve(state, ppm, power, xenon, 1e-5, 40);
      const rho = 1 - 1 / s.k;
      let moved = 0;
      const next: Record<string, number> = {};
      for (const g of Object.keys(s.power)) {
        const was = power[g] ?? s.power[g];
        moved = Math.max(moved, Math.abs(s.power[g] - was));
        next[g] = (s.power[g] + was) / 2;
      }
      power = next;
      if (n > 1 && Math.abs(rho) < 2e-5 && moved < 0.004) {
        power = s.power;
        break;
      }
      if (last && Math.abs(ppm - last[0]) > 5) worth = Math.max(4e-5, Math.min(16e-5, (last[1] - rho) / (ppm - last[0])));
      last = [ppm, rho];
      ppm += rho / worth;
    }
    return { boron: ppm, power };
  }
}

export interface Moment {
  boron: number;
  power: Record<string, number>;
}
export interface Step extends Moment {
  burnup: number;
  days: number;
  hottest: number;
}
export const hottest = (power: Record<string, number>) => Math.max(...Object.values(power));

const STEPS = [0, 0.15, 0.5, 1, 2, 3];
const nextStep = (i: number) => (i < STEPS.length ? STEPS[i] : 3 + 1.5 * (i - STEPS.length + 1));

/** Burn every assembly on the power it has now. */
export function burn(d: BurnData, state: State, at: Moment, by: number): State {
  const out: Record<string, Fuel> = {};
  for (const g of Object.keys(state)) {
    const [e, B, h] = state[g];
    const q = by * at.power[g];
    const w = Math.exp(-q / d.memory);
    out[g] = [e, B + q, h * w + ((at.boron - 600) / 1000) * d.memory * (1 - w)];
  }
  return out;
}

/**
 * Run a core from start-up until it needs no more boron, one step at a time, so a screen can draw each one. The same steps
 * OpenMC took. The first (no xenon yet) is worked out but not handed over; the last lands exactly where the boron ends.
 */
export function* cycle(d: BurnData, start: State): Generator<Step, { days: number; burnup: number; after: State; steps: Step[] }> {
  const core = new Core(d);
  let state = start;
  let before = start;
  let at: Moment = { boron: 1200, power: {} };
  const steps: Step[] = [];
  const step = (B: number, m: Moment): Step => ({ ...m, burnup: B, days: B / d.perDay, hottest: hottest(m.power) });
  for (let i = 0; ; i += 1) {
    const B = nextStep(i);
    const was = at;
    at = core.hold(state, at, i > 0);
    if (at.boron <= 0 || B > 26) {
      const B0 = nextStep(i - 1);
      const part = B > 26 ? 1 : was.boron / (was.boron - at.boron);
      const end = B0 + part * (B - B0);
      // Undo the step just burned and take only the part of it that had boron left.
      const mix: Record<string, number> = {};
      for (const g of Object.keys(at.power)) mix[g] = was.power[g] + part * (at.power[g] - was.power[g]);
      const last = step(end, { boron: 0, power: mix });
      steps.push(last);
      yield last;
      return { days: end / d.perDay, burnup: end, after: burn(d, before, was, end - B0), steps };
    }
    if (i > 0) {
      const s = step(B, at);
      steps.push(s);
      yield s;
    }
    before = state;
    state = burn(d, state, at, nextStep(i + 1) - B);
  }
}

/** All of it at once, for tests and for a week that has already gone by. */
export function runCycle(d: BurnData, start: State) {
  const it = cycle(d, start);
  for (;;) {
    const n = it.next();
    if (n.done) return n.value;
  }
}
