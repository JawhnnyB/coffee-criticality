/**
 * The BWR bundle bench: one 10×10 bundle, drawn as three stacked layers, in one boiling channel.
 *
 * The owner, 26 November 2026, approved the BWR plan in docs/reactor-refuelling-by-type.md. A BWR's Friday at an
 * outage is not a radial shuffle; it's designing the reload bundle. What makes a BWR bundle a design problem:
 *
 *   - The coolant boils on the way up. Water moderates and steam doesn't, so the bottom of the core is the better
 *     moderator and power leans toward the bottom.
 *   - So bundles are built in layers. Gadolinia (a burnable absorber) holds every fresh layer down early in the cycle, the
 *     bottom a little more, and
 *     part-length rods stop short of the top, leaving room for water and steam where moderation is thinnest.
 *     GNF2's fact sheet: the vacated volume above part-length rods improves cold shutdown margin, and its water rods
 *     carry unboiled water to the upper bundle for moderation.
 *   - Within a layer, pins next to the water gap between channels (the edges and corners) see more thermal flux,
 *     so they run hot unless their enrichment is lower. Corners touch the water on two sides and need the least.
 *
 * The model: 12 axial nodes (four per layer) in one channel. Void comes from a simple energy balance up the channel
 * (subcooled at the bottom, then quality rising with the power below, void from a slip relation). Each node's k∞
 * depends on its layer's pins and its void; solveAxial gives the shape; void and power are iterated together.
 *
 * k∞, pin powers and how the gadolinia burns away come from this game's own OpenMC runs of this bundle (fridayRuns.ts, made by
 * tools/openmc/friday; January 2027), with 3% gadolinia, our choice. The channel's steam and the limits are teaching
 * numbers, typical of a modern 10×10 bundle, not any vendor's design. Teaching model, not a license.
 */
import { solveAxial } from "./axial";
import { FRIDAY } from "./fridayRuns";

export const SIZE = 10;
export const LAYERS = 3;
export const NODES_PER_LAYER = 4;
export const NODES = LAYERS * NODES_PER_LAYER;
/** Active fuel height, cm. */
export const HEIGHT_CM = 366;

export type Pin = "C" | "L" | "H" | "G";
export const PIN_ENRICH: Record<Pin, number> = { C: 2.0, L: 3.4, H: 4.8, G: 3.8 };
export const PIN_NAME: Record<Pin, string> = { C: "Lowest enrichment (2.0%)", L: "Low enrichment (3.4%)", H: "High enrichment (4.8%)", G: "Gadolinia (3.8% + Gd)" };

const idx = (r: number, c: number) => r * SIZE + c;

/** Two large water rods near the middle, each taking a 2×2 block: 8 positions, 92 fuel pins. */
export const WATER_RODS: ReadonlySet<number> = new Set([idx(3, 5), idx(3, 6), idx(4, 5), idx(4, 6), idx(5, 3), idx(5, 4), idx(6, 3), idx(6, 4)]);

/** Part-length rods: around the water rods and along the outer rows. They stop below the top layer. */
export const PART_LENGTH: ReadonlySet<number> = new Set([
  idx(2, 5), idx(2, 6), idx(4, 7), idx(5, 2), idx(7, 3), idx(7, 4),
  idx(0, 3), idx(0, 6), idx(3, 0), idx(6, 0), idx(9, 3), idx(9, 6), idx(3, 9), idx(6, 9),
]);

export const FUEL_PINS = SIZE * SIZE - WATER_RODS.size;

/** Is there a fuel pin here in this layer (0 bottom, 2 top)? */
export function hasPin(layer: number, i: number): boolean {
  if (WATER_RODS.has(i)) return false;
  if (layer === LAYERS - 1 && PART_LENGTH.has(i)) return false;
  return true;
}

/** A bundle: one pin map per layer, bottom first. Positions with no pin are ignored. */
export type Bundle = Pin[][];

export function uniformBundle(pin: Pin): Bundle {
  return Array.from({ length: LAYERS }, () => new Array<Pin>(SIZE * SIZE).fill(pin));
}

/** One row in from each corner, and one more row in: where the reference bundle keeps its gadolinia, in every layer. */
const GAD_ALL: readonly (readonly [number, number])[] = [[1, 1], [1, 8], [8, 1], [8, 8], [2, 2], [2, 7], [7, 2], [7, 7]];
/** And two between the water rods, in the bottom and middle only: the top, short of 14 rods, needs fewer. */
const GAD_LOW: readonly (readonly [number, number])[] = [[4, 4], [5, 5]];

/** A bundle that passes, for tests and for the TIP trace before any outage. Its layers were checked in OpenMC (fresh_new_*). */
export function referenceBundle(): Bundle {
  const b = uniformBundle("H");
  for (let layer = 0; layer < LAYERS; layer++) {
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++) {
        const rim = Number(r === 0 || r === SIZE - 1) + Number(c === 0 || c === SIZE - 1);
        if (rim) b[layer][idx(r, c)] = rim === 2 ? "C" : "L";
      }
  }
  for (const [r, c] of GAD_ALL) for (const l of b) l[idx(r, c)] = "G";
  for (const [r, c] of GAD_LOW) b[0][idx(r, c)] = b[1][idx(r, c)] = "G";
  return b;
}

// --- Pins within a layer ---------------------------------------------------------------------------------------

/** Pin power in a layer of nothing but 4.8% rods: what a position does on its own. High by the water gap and the water rods. */
export const positionWeight = (layer: number, i: number): number => (layer === LAYERS - 1 ? FRIDAY.pins.top : FRIDAY.pins.low)[i];

/** How much a gadolinia rod shades another rod, by distance squared in rows and columns: 1, 2, 4 and 5. */
const SHADE = new Map([1, 2, 4, 5].map((d, n) => [d, FRIDAY.pins.shade[n]]));
const apart = (a: number, b: number) => (Math.floor(a / SIZE) - Math.floor(b / SIZE)) ** 2 + ((a % SIZE) - (b % SIZE)) ** 2;

export interface LayerResult {
  pins: number;
  avgEnrich: number;
  gad: number;
  /** The same, counted by what they're worth: more where the neutrons are, less two places from another one. */
  gadWorth: number;
  /** k∞ with no steam and no gadolinia: the fuel and its water on their own. */
  kFuel: number;
  /** Relative pin power, average 1 over the layer's pins (NaN where no pin). */
  pinPower: number[];
  /** Hottest pin's relative power in the layer: the local peaking factor. */
  localPeak: number;
  hotPin: number;
}

/** Gadolinia still in the pins: 1 at the start of the cycle, 0 once it's burned out. */
export function layerOf(b: Bundle, layer: number, gadLeft = 1): LayerResult {
  const map = b[layer];
  let n = 0;
  let e = 0;
  const gads: number[] = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (!hasPin(layer, i)) continue;
    n++;
    e += PIN_ENRICH[map[i]];
    if (map[i] === "G") gads.push(i);
  }
  const avgEnrich = e / Math.max(1, n);
  const raw: number[] = [];
  let sum = 0;
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (!hasPin(layer, i)) {
      raw.push(Number.NaN);
      continue;
    }
    const p = map[i];
    let v = positionWeight(layer, i) ** (1 - FRIDAY.pins.flat * (PIN_ENRICH.H - avgEnrich)) * (PIN_ENRICH[p] / PIN_ENRICH.H) ** FRIDAY.pins.power;
    let shade = 0;
    for (const g of gads) shade += SHADE.get(apart(g, i)) ?? 0;
    v *= Math.exp(-shade * gadLeft);
    // A weak rod eats fewer neutrons, and its neighbors get them.
    let spare = 0;
    for (const j of [i - 11, i - 10, i - 9, i - 1, i + 1, i + 9, i + 10, i + 11]) {
      const d = apart(i, j);
      if (j >= 0 && j < SIZE * SIZE && d <= 2 && hasPin(layer, j)) spare += (PIN_ENRICH.H - PIN_ENRICH[map[j]]) / d;
    }
    v *= Math.exp(FRIDAY.pins.spare * spare);
    if (p === "G") v *= 1 - (1 - FRIDAY.pins.own) * gadLeft;
    raw.push(v);
    sum += v;
  }
  const avg = sum / Math.max(1, n);
  const pinPower = raw.map((v) => v / avg);
  let localPeak = 0;
  let hotPin = -1;
  pinPower.forEach((v, i) => {
    if (Number.isFinite(v) && v > localPeak) {
      localPeak = v;
      hotPin = i;
    }
  });
  const gadWorth = gads.reduce((s, g) => s + positionWeight(layer, g) ** FRIDAY.k.gadPlace * Math.exp(-FRIDAY.k.gadShade * gads.filter((q) => apart(g, q) > 2 && apart(g, q) < 6).length), 0);
  return { pins: n, avgEnrich, gad: gads.length, gadWorth, kFuel: FRIDAY.k.at48 + FRIDAY.k.perLnE * Math.log(avgEnrich / PIN_ENRICH.H), pinPower, localPeak, hotPin };
}

// --- The channel --------------------------------------------------------------------------------------------------

/** Steam-to-water density ratio near 7 MPa, and a simple slip ratio. */
const RHO_RATIO = 0.05;
const SLIP = 1.4;
/** Fraction of the channel's power that goes into heating the water up to boiling. */
const SUBCOOLED = 0.12;
/** Bundle exit quality at rated flow. */
const EXIT_QUALITY = 0.16;
/**
 * The top layer has lost its part-length rods, and the water in their places lifts its k∞ by this share, more where there's steam.
 * m2 is the one number here no run gave: an effective migration area, cm². This channel stands in for a whole core with its blades,
 * so it is set, above the 60 to 100 of the fuel itself, to lean a plain bundle to the bottom the way a BWR core does (peak about 1.5).
 */
export const TUNE = { vacatedGain: FRIDAY.k.topGain, m2: 170 };

/** k∞ of a layer with this much steam, before anything has burned. */
export function layerK(L: Pick<LayerResult, "kFuel" | "gadWorth" | "pins">, top: boolean, steam: number, gadLeft = 1): number {
  const F = FRIDAY.k;
  const water = 1 - F.steam * steam - F.steam2 * steam * steam;
  const room = top ? 1 + TUNE.vacatedGain * (1 + F.topSteam * steam) : 1;
  return L.kFuel * water * room - F.gad * (1 - F.gadSteam * steam) * L.gadWorth * (FUEL_PINS / Math.max(1, L.pins)) * gadLeft;
}

export interface BundleResult {
  /** Node power, bottom to top, average 1. */
  power: number[];
  /** Void fraction per node. */
  voidFrac: number[];
  layers: LayerResult[];
  /** Axial peaking: the hottest node over the average. */
  fz: number;
  /** Hottest pin anywhere: node power × the layer's local peak, scaled for the layer's pin count. */
  hottestPin: number;
  hotNode: number;
  /** Bundle k∞ at the start of the cycle, power-weighted: what blades and gadolinia must hold down. */
  kBoc: number;
  /** Enrichment averaged over every pellet in the bundle. */
  avgEnrich: number;
  gadPins: number;
}

export interface CycleState {
  /** Share of the gadolinia left in each layer, bottom first (1 start of cycle, 0 burned out). */
  gadLeft: [number, number, number];
  /** k∞ already burned out of each layer, bottom first. */
  burned: [number, number, number];
}

export const BOC: CycleState = { gadLeft: [1, 1, 1], burned: [0, 0, 0] };

export function evaluate(b: Bundle, state: CycleState = BOC): BundleResult {
  const layers = [0, 1, 2].map((l) => layerOf(b, l, state.gadLeft[l]));
  const h = HEIGHT_CM / NODES;
  let power = new Array(NODES).fill(1);
  let voidFrac = new Array(NODES).fill(0);
  let kInf: number[] = [];
  for (let it = 0; it < 40; it++) {
    // Quality up the channel from the power below each node's middle.
    const total = power.reduce((x, y) => x + y, 0);
    let below = 0;
    const nextVoid = power.map((p) => {
      const mid = (below + p / 2) / total;
      below += p;
      const x = EXIT_QUALITY * Math.max(0, (mid - SUBCOOLED) / (1 - SUBCOOLED));
      return x / (x + SLIP * (1 - x) * RHO_RATIO);
    });
    voidFrac = voidFrac.map((v, i) => 0.5 * v + 0.5 * nextVoid[i]);
    kInf = voidFrac.map((a, node) => {
      const layer = Math.floor(node / NODES_PER_LAYER);
      return layerK(layers[layer], layer === LAYERS - 1, a, state.gadLeft[layer]) - state.burned[layer];
    });
    const m2 = voidFrac.map((a) => TUNE.m2 / Math.pow(1 - 0.3 * a, 2));
    const r = solveAxial(kInf, m2, h, 0.35, power);
    power = power.map((p, i) => 0.5 * p + 0.5 * r.power[i]);
  }
  const avg = power.reduce((x, y) => x + y, 0) / NODES;
  power = power.map((p) => p / avg);
  let fz = 0;
  let hottestPin = 0;
  let hotNode = 0;
  power.forEach((p, node) => {
    fz = Math.max(fz, p);
    const L = layers[Math.floor(node / NODES_PER_LAYER)];
    const perPin = p * (FUEL_PINS / L.pins) * L.localPeak;
    if (perPin > hottestPin) {
      hottestPin = perPin;
      hotNode = node;
    }
  });
  const kBoc = kInf.reduce((s, k, i) => s + k * power[i], 0) / NODES;
  const pellets = layers.reduce((s, L) => s + L.pins, 0);
  const avgEnrich = layers.reduce((s, L) => s + L.avgEnrich * L.pins, 0) / pellets;
  const gadPins = layers.reduce((s, L) => s + L.gad, 0);
  return { power, voidFrac, layers, fz, hottestPin, hotNode, kBoc, avgEnrich, gadPins };
}

// --- The limits --------------------------------------------------------------------------------------------------

export const LIMITS = {
  /** Axial peaking. */
  fz: 1.45,
  /** Local (pin) peaking in any layer. */
  local: 1.3,
  /** Hottest pin over the bundle-average pin: a teaching stand-in for the linear heat rate limit. */
  hottestPin: 1.8,
  /** Start-of-cycle k∞ the blades and gadolinia can hold. */
  kBoc: 1.16,
  /** Enrichment window: enough energy for the cycle, and no more than the fuel budget buys. */
  enrichMin: 3.9,
  enrichMax: 4.4,
};

export interface Check {
  id: "fz" | "local" | "hot" | "kboc" | "enrich";
  label: string;
  value: string;
  ok: boolean;
  why: string;
}

export function checks(r: BundleResult): Check[] {
  const local = Math.max(...r.layers.map((L) => L.localPeak));
  return [
    {
      id: "enrich",
      label: "Average enrichment",
      value: `${r.avgEnrich.toFixed(2)}%`,
      ok: r.avgEnrich >= LIMITS.enrichMin && r.avgEnrich <= LIMITS.enrichMax,
      why: `Between ${LIMITS.enrichMin}% (enough energy to last the cycle) and ${LIMITS.enrichMax}% (what the fuel budget buys).`,
    },
    {
      id: "kboc",
      label: "Start-of-cycle k∞",
      value: r.kBoc.toFixed(3),
      ok: r.kBoc <= LIMITS.kBoc,
      why: `At or under ${LIMITS.kBoc}. Above that, the control blades can't hold the fresh fuel down. Each gadolinia rod takes off about 0.025.`,
    },
    {
      id: "fz",
      label: "Axial peaking",
      value: r.fz.toFixed(2),
      ok: r.fz <= LIMITS.fz,
      why: `At or under ${LIMITS.fz}. Boiling leans power to the bottom. Every layer needs gadolinia, and the bottom needs more of it than the top.`,
    },
    {
      id: "local",
      label: "Pin peaking",
      value: local.toFixed(2),
      ok: local <= LIMITS.local,
      why: `At or under ${LIMITS.local} in every layer. Edges sit by the water gap and run hot, and corners touch it on two sides: lower enrichment on the edges, lowest in the corners.`,
    },
    {
      id: "hot",
      label: "Hottest pin",
      value: r.hottestPin.toFixed(2),
      ok: r.hottestPin <= LIMITS.hottestPin,
      why: `At or under ${LIMITS.hottestPin} times the average pin, a teaching stand-in for the linear heat rate limit.`,
    },
  ];
}

export function passes(r: BundleResult): boolean {
  return checks(r).every((c) => c.ok);
}

/** What is left of the gadolinia, and how much k∞ has gone, in a layer that has burned this far (MWd/kg). */
function burnedTo(x: number): { left: number; loss: number } {
  const { at, loss, gadLeft } = FRIDAY.burn;
  const i = Math.min(at.length - 2, Math.max(0, at.findIndex((b) => b > x) - 1));
  const f = Math.min(1, (x - at[i]) / (at[i + 1] - at[i]));
  return { left: gadLeft[i] + f * (gadLeft[i + 1] - gadLeft[i]), loss: loss[i] + f * (loss[i + 1] - loss[i]) };
}

/** How far the bundle has burned by the middle and the end of a cycle, MWd/kg. Teaching numbers. */
const BURNED = { boc: 0, eq: 0, moc: 7, eoc: 15 } as const;

/** Where the bundle is in the cycle, for the TIP trace on a week without an outage: burned a step at a time, each layer by its own power. */
export function cycleState(phase: "boc" | "moc" | "eoc" | "eq", b: Bundle): CycleState {
  const STEP = 0.5;
  const at: [number, number, number] = [0, 0, 0];
  const state = (): CycleState => {
    const s = at.map(burnedTo);
    return { gadLeft: [s[0].left, s[1].left, s[2].left], burned: [s[0].loss, s[1].loss, s[2].loss] };
  };
  for (let x = 0; x < BURNED[phase]; x += STEP) {
    const { power } = evaluate(b, state());
    for (let l = 0; l < LAYERS; l++) at[l] += STEP * (power.slice(l * NODES_PER_LAYER, (l + 1) * NODES_PER_LAYER).reduce((s, p) => s + p, 0) / NODES_PER_LAYER);
  }
  return state();
}

/** A bundle read back from storage, or null if it isn't one. */
export function validBundle(x: unknown): Bundle | null {
  if (!Array.isArray(x) || x.length !== LAYERS) return null;
  for (const l of x) {
    if (!Array.isArray(l) || l.length !== SIZE * SIZE) return null;
    if (!l.every((p) => p === "C" || p === "L" || p === "H" || p === "G")) return null;
  }
  return x as Bundle;
}
