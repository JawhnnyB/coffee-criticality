/**
 * Where a core's neutrons go, counted by OpenMC. Every number here comes from a finished run:
 *   life.json                 the neutron count inside the fuelled core (tools/openmc/neutron_life)
 *   ../academy/openmcCurves   k against each plant's own control, one point per run
 *   ../academy/openmcResults  power by height
 * Nothing is estimated between runs except the critical setting, which is a straight line between two of them and says so.
 */
import { CURVES, type CurvePoint } from "../academy/openmcCurves";
import { OPENMC } from "../academy/openmcResults";

export type Kind = "pwr" | "bwr" | "msr" | "pebble";
/** [value, one sigma] */
export type Num = readonly [number, number];

/** One recorded neutron from the side: where it was at each bump, and whether it was fast (f), slowing (m) or slow (s). */
export type Path = { hits: number; us: number; end: string; xz: number[][]; speed: string; thinned: boolean };
export type Life = {
  deck: string;
  k: Num;
  histories: number;
  library: string;
  factors: Record<string, Num>;
  /** Share of all new neutrons born inside the core. Below 1 only where fuel also sits outside it: the salt in the plenums. */
  bornInCore: number;
  /** Half the core's width and its height, cm; the width of one assembly where there are any. */
  dims: { half: number; H: number; pitch?: number };
  paths: Path[];
};

/* ------------------------------------------------------------------ the one control that holds each plant */

export type Knob = { name: string; unit: string; pts: readonly CurvePoint[]; more: string; less: string; deck: (x: number) => string };

export const KNOB: Record<Kind, Knob> = {
  pwr: { name: "Boron in the water", unit: "ppm", pts: CURVES.pwr.boron, more: "Boron swallows slow neutrons before the fuel can.", less: "Less boron, more neutrons left for the fuel.", deck: (x) => (x === 975 ? "pwr_core_hzp_aro" : `pwr_core_hzp_b${String(x).padStart(4, "0")}`) },
  bwr: { name: "Control blades in", unit: "%", pts: CURVES.bwr.blades, more: "The blades come up between the bundles and swallow neutrons.", less: "Pull the blades and the core speeds up.", deck: (x) => (x === 0 ? "bwr_core_hot_aro" : `bwr_core_hot_blades_${String(x).padStart(3, "0")}`) },
  msr: { name: "Control rods in", unit: "%", pts: CURVES.msr.rods, more: "Three rods near the middle, where the neutrons are.", less: "Rods out, the loaded salt sits right at critical.", deck: (x) => (x === 0 ? "msr_core_base" : `msr_core_rods_${String(x).padStart(3, "0")}`) },
  pebble: { name: "Height of the pebble bed", unit: "cm", pts: CURVES.pebble.height, more: "A taller bed keeps more of its neutrons in.", less: "A short bed is mostly edge.", deck: (x) => `pebble_core_h${String(x).padStart(3, "0")}` },
};

/** Where a straight line between the two runs either side of k = 1 crosses it. Null if no two runs straddle 1. */
export type Critical = { at: number; between: [number, number]; /** the run itself is critical within two sigma */ exact: boolean; /** the two runs are far apart in k, so a line is only a rough guide */ rough: boolean };
export function criticalSetting(pts: readonly CurvePoint[]): Critical | null {
  const on = pts.find(([, k, s]) => Math.abs(k - 1) <= 2 * s);
  if (on) return { at: on[0], between: [on[0], on[0]], exact: true, rough: false };
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, k0] = pts[i - 1];
    const [x1, k1] = pts[i];
    if ((k0 - 1) * (k1 - 1) <= 0 && k0 !== k1) return { at: x0 + ((1 - k0) * (x1 - x0)) / (k1 - k0), between: [x0, x1], exact: false, rough: Math.abs(k1 - k0) > 0.12 };
  }
  return null;
}

/** The finished run whose k is closest to 1. Priya signs a core here. */
export function holdIndex(kind: Kind): number {
  const pts = KNOB[kind].pts;
  return pts.reduce((best, p, i) => (Math.abs(p[1] - 1) < Math.abs(pts[best][1] - 1) ? i : best), 0);
}
/** Where the builder's slider starts: well away from holding, so there is something to find. */
export const START: Record<Kind, number> = { pwr: 0, bwr: 0, msr: 2, pebble: 0 };

/** The run a signed plant sits on: its own setting, or the one that holds if none was saved. */
export function runOf(plant: { type: Kind; setting?: number }): { x: number; k: number; s: number } {
  const pts = KNOB[plant.type].pts;
  const [x, k, s] = pts.find(([v]) => v === plant.setting) ?? pts[holdIndex(plant.type)];
  return { x, k, s };
}

/** What the crowd of neutrons does at this k. Within half a percent counts as holding. */
export function verdict(k: number): { word: string; line: string; tone: "good" | "warn" | "bad" } {
  const next = Math.round(k * 1000).toLocaleString("en-US");
  if (k > 1.005) return { word: "Growing", line: `1,000 neutrons make ${next}. The power climbs until something takes the extra.`, tone: "warn" };
  if (k >= 0.995) return { word: "Holding", line: `1,000 neutrons make ${next}. The power sits still.`, tone: "good" };
  return { word: "Dying out", line: `1,000 neutrons make ${next}. The chain fades.`, tone: "bad" };
}

/* ------------------------------------------------------------------ follow 1,000 neutrons */

export type FateId = "split" | "edge" | "fuel" | "other";
export type Fate = { id: FateId; n: number; s: number };

/**
 * Where each neutron of one generation ends up, per 1,000 born. Every neutron has one fate, so the four add up to 1,000
 * plus the handful of extra ones knocked loose by (n,2n). "edge" is net: neutrons that come back are not counted as lost.
 */
export function fates(l: Life): Fate[] {
  const f = (k: string) => l.factors[k]?.[0] ?? 0;
  const s = (...k: string[]) => 1000 * Math.hypot(...k.map((x) => l.factors[x]?.[1] ?? 0));
  const splits = f("fis_fast") + f("fis_th");
  const fuel = f("absfuel_fast") + f("absfuel_th");
  return [
    { id: "split", n: 1000 * splits, s: s("fis_fast", "fis_th") },
    { id: "edge", n: 1000 * (f("L1") + f("L2")), s: s("L1", "L2") },
    { id: "fuel", n: 1000 * (fuel - splits), s: s("absfuel_fast", "absfuel_th") },
    { id: "other", n: 1000 * (f("absfast") + f("absth") - fuel), s: s("absfast", "absth") },
  ];
}

export function summary(l: Life) {
  const all = fates(l);
  const split = all[0].n;
  const made = 1000 * l.factors.nufis[0];
  return {
    total: all.reduce((n, x) => n + x.n, 0),
    split,
    made,
    perSplit: made / split,
    edge: all[1].n,
    /** Left while fast, and how many more slow ones drifted back in than out. Zero where the edge only takes. */
    outFast: 1000 * l.factors.L1[0],
    back: Math.max(0, -1000 * l.factors.L2[0]),
  };
}

/** The six factors in the order a neutron meets them. They multiply back to k (with the small (n,2n) extra). */
export const SIX = [
  { key: "eps", sym: "ε", name: "Early splits" },
  { key: "PFNL", sym: "P fast", name: "Stayed in while fast" },
  { key: "p", sym: "p", name: "Slowed down without being caught" },
  { key: "PTNL", sym: "P slow", name: "Stayed in while slow" },
  { key: "f", sym: "f", name: "Caught by fuel, not by anything else" },
  { key: "eta", sym: "η", name: "New neutrons for each one the fuel caught" },
] as const;

/* ------------------------------------------------------------------ the hill, and what "buckling" means */

export type Hill = { z: number[]; p: number[]; H: number; B: number; peakAt: number; amp: number; rms: number };

/** The best cosine through the middle of the core's power by height: p = A cos(B (z − z₀)). B² is the axial buckling. */
export function fitHill(z: number[], p: number[], H: number, trim = 0.12): Hill {
  const use = z.map((v, i) => [v, p[i]] as const).filter(([v]) => v > trim * H && v < (1 - trim) * H);
  let best = { q: Infinity, B: 0, a: 0, b: 0 };
  for (let B = 0.002; B <= 0.05; B += 0.00001) {
    let cc = 0, ss = 0, cs = 0, yc = 0, ys = 0;
    for (const [v, y] of use) {
      const c = Math.cos(B * v), s = Math.sin(B * v);
      cc += c * c; ss += s * s; cs += c * s; yc += y * c; ys += y * s;
    }
    const det = cc * ss - cs * cs;
    if (Math.abs(det) < 1e-12) continue;
    const a = (yc * ss - ys * cs) / det;
    const b = (ys * cc - yc * cs) / det;
    let q = 0;
    for (const [v, y] of use) q += (a * Math.cos(B * v) + b * Math.sin(B * v) - y) ** 2;
    if (q < best.q) best = { q, B, a, b };
  }
  const amp = Math.hypot(best.a, best.b);
  return { z, p, H, B: best.B, peakAt: Math.atan2(best.b, best.a) / best.B, amp, rms: Math.sqrt(best.q / use.length) / amp };
}

const HEIGHT: Record<Kind, number> = { pwr: 365.76, bwr: 365.76, msr: 162.56, pebble: 175 };

/** Fuelled part of a pebble (2.5 cm radius) between two heights. The bed is layers 7.1843 cm apart, so each slice holds a different amount. */
function fuelBetween(lo: number, hi: number): number {
  const F = (z: number) => Math.PI * (6.25 * z - (z * z * z) / 3);
  let v = 0;
  for (let c = 0; c < 200; c += 7.1843) v += F(Math.max(-2.5, Math.min(2.5, hi - c))) - F(Math.max(-2.5, Math.min(2.5, lo - c)));
  return v;
}

/** Power by height from the full-core run, as power per piece of fuel, with its best cosine. */
export function hillOf(kind: Kind): Hill {
  const { zCm, power } = OPENMC.axialPower[kind];
  const z: number[] = [], p: number[] = [];
  for (let i = 0; i < power.length; i += 1) {
    const [lo, hi] = [zCm[i], zCm[i + 1]];
    if (lo < -0.01 || hi > HEIGHT[kind] + 0.1) continue; // only slices that are fuel from edge to edge
    z.push((lo + hi) / 2);
    p.push(kind === "pebble" ? power[i] / fuelBetween(lo, hi) : power[i]);
  }
  const h = fitHill(z, p, HEIGHT[kind]);
  const top = kind === "bwr" || kind === "pebble" ? Math.max(...p) : h.amp;
  return { ...h, p: p.map((v) => v / top), amp: h.amp / top };
}

/** Does the textbook cosine describe this core? Judged on the run, not on hope. */
export const hillFits = (h: Hill) => h.rms < 0.012 && Math.abs(h.peakAt / h.H - 0.5) < 0.05;
