/**
 * The 3D cores, without any drawing: OpenMC data in, a list of pieces with their power out. Power is relative to the
 * core average. Each piece is the top-down map times the height profile, since the 20 December runs saved those two
 * separately. The data comes from tools/openmc/core3d.py.
 */
import raw from "./core3dData.json";

export type CoreKind = "pwr" | "bwr" | "msr" | "pebble";
/** r: power by column. p: power by radius (pebble bed). a: power by height, bottom first. rod: fraction inserted. */
export type CoreState = { label: string; k: number; s: number; rod: number; a: number[]; r?: number[]; p?: number[]; h?: number };
export type CorePlant = { h: number; states: CoreState[]; xy?: number[][]; rods?: number[][]; w?: number; tag?: number[] };
export type Piece = { x: number; y: number; z: number; v: number; fuel: boolean; col: number; lev: number; rad: number; edge: boolean };

/** The reactors with a 3D model of the whole plant in public/models (built by tools/plant3d). */
export const PLANTS_3D: readonly CoreKind[] = ["pwr", "bwr", "pebble", "msr"];

export const CORES = raw as unknown as Record<CoreKind, CorePlant>;

/** Terminal green (coldest), blue, purple, red (twice the average or more). */
export const RAMP: [number, [number, number, number]][] = [
  [0, [30, 255, 70]],
  [0.35, [24, 225, 80]],
  [0.8, [36, 92, 255]],
  [1.35, [160, 50, 255]],
  [2, [255, 30, 45]],
];
export const RAMP_CSS = `linear-gradient(90deg, ${RAMP.map(([v, c]) => `rgb(${c.join(" ")}) ${v * 50}%`).join(", ")})`;

function mix(stops: typeof RAMP, v: number): [number, number, number] {
  const x = Math.max(0, Math.min(2, v));
  let i = 1;
  while (x > stops[i][0]) i += 1;
  const [a, p] = stops[i - 1];
  const [b, q] = stops[i];
  const t = (x - a) / (b - a);
  return [0, 1, 2].map((j) => (p[j] + (q[j] - p[j]) * t) / 255) as [number, number, number];
}

/**
 * Flat maps, seen from above: gray is average, blue is less, red is more, and a square gets brighter the further it is from
 * average. The 3D ramp above runs through four colours of much the same brightness where most of a core sits (0.8 to 1.35),
 * which looks fine lit and turning, and like one blue on a flat map.
 */
export const FLAT: [number, [number, number, number]][] = [
  [0, [96, 150, 255]],
  [0.5, [40, 88, 235]],
  [1, [74, 67, 80]],
  [1.5, [226, 30, 46]],
  [2, [255, 88, 60]],
];
export const FLAT_CSS = `linear-gradient(90deg, ${FLAT.map(([v, c]) => `rgb(${c.join(" ")}) ${v * 50}%`).join(", ")})`;

export const flat = (v: number) => mix(FLAT, v);
export const heat = (v: number) => mix(RAMP, v);

function lin(a: number[], t: number) {
  const u = Math.max(0, Math.min(a.length - 1, t));
  const i = Math.min(a.length - 2, Math.floor(u));
  return a[i] + (a[i + 1] - a[i]) * (u - i);
}

export function power(c: Piece, s: CoreState) {
  if (!c.fuel) return 0;
  if (s.p) return lin(s.p, c.rad / 10 - 0.5) * lin(s.a, (c.z / (s.h ?? 1)) * s.a.length - 0.5);
  return (s.r?.[c.col] ?? 0) * s.a[c.lev];
}

/** Every piece of a core, in centimetres, z up from the bottom of the fuel. */
export function pieces(kind: CoreKind, si: number): Piece[] {
  const plant = CORES[kind];
  const s = plant.states[si];
  const out: Piece[] = [];
  if (kind === "pebble") {
    // Fuel and graphite pebbles on a body-centred grid, turned 20 degrees so a cut never lands on one flat layer.
    const A = 7.1836;
    const h = s.h ?? plant.h;
    for (let L = 0; L < 2; L += 1)
      for (let i = -14; i < 14; i += 1)
        for (let j = -14; j < 14; j += 1)
          for (let k = 0; k < 30; k += 1) {
            const o = L ? 0 : A / 2;
            const X = i * A + o;
            const Y = j * A + o;
            const x = X * 0.94 - Y * 0.342;
            const y = X * 0.342 + Y * 0.94;
            const z = k * A + (L ? A / 2 + 3 : 3);
            const rad = Math.hypot(x, y);
            if (rad < 87 && z < h - 2) out.push({ x, y, z, v: 0, fuel: !L, col: 0, lev: 0, rad, edge: rad > 79 || z > h - 9 || z < 8 });
          }
  } else {
    const n = s.a.length;
    plant.xy?.forEach(([x, y], col) => {
      for (let lev = 0; lev < n; lev += 1) out.push({ x, y, z: ((lev + 0.5) * plant.h) / n, v: 0, fuel: true, col, lev, rad: 0, edge: true });
    });
  }
  for (const c of out) c.v = power(c, s);
  return out;
}

export function kWord(k: number) {
  if (Math.abs(k - 1) < 0.0015) return "Critical: the chain reaction holds steady.";
  return k > 1 ? "Above 1: the chain reaction would grow." : "Below 1: the chain reaction dies out.";
}
