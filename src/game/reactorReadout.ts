/**
 * Read-only numbers for CORE CAM, Results, and Core Map.
 * Nothing here writes the run. The run keeps no fuel mass, so a day's burnup is not stored.
 */
import type { Cite } from "./academy/refs";
import type { Residue } from "./content";
import {
  DT_BAND,
  thermalState,
  type PlantDesign,
  type PlantType,
  type RunPoint,
} from "./plant";

/**
 * Fuel used, in words. The PWR's fuel mass and heat are the BEAVRS core's own (Table 1, p. 3): 81.8 tonnes and
 * 3,411 MW, so a full-power day is 3411 / 81.8 = 41.7 MWd a tonne. The others get a reason, not a made-up number.
 */
export const PWR_CORE = { tonnes: 81.8, megawatts: 3411 } as const;
export const pwrDayMWdPerKg = PWR_CORE.megawatts / PWR_CORE.tonnes / 1000;

export function fuelUseLine(plant: PlantDesign): { text: string; cites: Cite[] } {
  if (plant.type === "pwr")
    return {
      text: `A core this size holds ${PWR_CORE.tonnes} tonnes of uranium and makes ${PWR_CORE.megawatts.toLocaleString("en-US")} MW of heat. One day at full power uses ${pwrDayMWdPerKg.toFixed(3)} MWd for every kilogram. A whole year is about ${Math.round(pwrDayMWdPerKg * 365)}, so a five-day week barely shows.`,
      cites: [{ ref: "BEAVRS", page: "Table 1, p. 3" }],
    };
  if (plant.type === "bwr") return { text: "No number here: the game has no sourced fuel mass for a boiling water core this size.", cites: [] };
  return { text: plant.type === "msr" ? "The fuel is in the salt, and fresh uranium can go in while it runs. One number for the whole core would not mean much." : "Each pebble goes through the bed more than once and leaves when it is spent. One number for the whole core would not mean much.", cites: [] };
}

export function particleCount(frameCount: number, reduced: boolean): number {
  return reduced ? 0 : frameCount;
}

export interface HealthPart {
  id: "band" | "incident" | "residue" | "k";
  label: string;
  weight: number;
  /** 0 to 1. */
  value: number;
}

export interface Health {
  /** 0 to 100. A readout. It does not change culture, trust, or the ending. */
  score: number;
  parts: HealthPart[];
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

/** 1 inside 0.98–1.04. It falls off in a straight line outside that band. */
export function kScore(k: number): number {
  if (!Number.isFinite(k)) return 0;
  if (k >= 0.98 && k <= 1.04) return 1;
  if (k < 0.98) return clamp01(1 - (0.98 - k) / 0.98);
  return clamp01(1 - (k - 1.04) / 1.04);
}

const RESIDUE_KEYS = ["valve", "tag", "dose", "log"] as const;

/** 1 when nothing was hid. A caught field counts as clean. */
export function residueClean(residue: Residue): number {
  const hid = RESIDUE_KEYS.filter((k) => residue[k] === "hid").length;
  return 1 - hid / RESIDUE_KEYS.length;
}

export function inBandFraction(history: readonly { inBand: boolean; t?: number }[]): number {
  const rows =
    history.length > 0 && history.every((s) => typeof s.t === "number")
      ? lastDaySlice(history as readonly { t: number; inBand: boolean }[])
      : history;
  if (!rows.length) return 0;
  let n = 0;
  for (const s of rows) if (s.inBand) n += 1;
  return n / rows.length;
}

/** Samples after the last clock reset. A new day starts the minutes over, so t drops. */
export function lastDaySlice<T extends { t: number }>(history: readonly T[]): readonly T[] {
  let start = 0;
  for (let i = 1; i < history.length; i++) {
    if (history[i].t < history[i - 1].t) start = i;
  }
  return history.slice(start);
}

/**
 * A part as printed in Results. Only a full part (1) prints 100. Anything else is truncated toward zero
 * to one decimal, so a part just under full never reads as full: kScore(0.978) is 0.997959 and prints 99.7.
 */
export function partPercent(value: number): string {
  if (value === 1) return "100";
  const tenths = Math.trunc(value * 1000 + 1e-9) / 10;
  return tenths.toFixed(1);
}

export function coreHealth(input: {
  inBandFrac: number;
  incidentOpen: boolean;
  residue: Residue;
  k: number;
}): Health {
  const parts: HealthPart[] = [
    { id: "band", label: "Time in band", weight: 0.4, value: clamp01(input.inBandFrac) },
    { id: "incident", label: "No open incident", weight: 0.2, value: input.incidentOpen ? 0 : 1 },
    { id: "residue", label: "Residue clean", weight: 0.2, value: residueClean(input.residue) },
    { id: "k", label: "k from OpenMC", weight: 0.2, value: kScore(input.k) },
  ];
  const score = Math.round(parts.reduce((n, p) => n + p.weight * p.value, 0) * 100);
  return { score, parts };
}

/** One line. Not a grade. The worst part wins. Stance only speaks when every part is full. */
export function lookLine(stance: string | null | undefined, parts: readonly HealthPart[]): string {
  const worst = [...parts].reduce((a, b) => (b.value < a.value ? b : a));
  if (worst.value < 1) {
    if (worst.id === "band") return "Time in band is low. Watch the hold band in Reactor Control.";
    if (worst.id === "incident") return "An incident is open. Close it before the board is read as clean.";
    if (worst.id === "residue") return "A hide is still on the board. That is not a grade. It is still there.";
    return "The core was signed away from k = 1. Rebuild it at the setting that holds.";
  }
  if (stance === "cautious") return "Nothing is loud. Keep the hold band, and keep the board honest.";
  if (stance === "bold") return "The band is held. Output is the next thing to watch. This is not a grade.";
  return "The four parts are even. Watch the one that moves first.";
}

export interface DailyRow {
  day: number;
  coreHealth: number;
  /** Always null: burnup is explained (fuelUseLine), not tracked. */
  burnup: null;
  incidentCount: number;
}

export function makeDaily(input: {
  day: number;
  inBandFrac: number;
  incidentOpen: boolean;
  residue: Residue;
  k: number;
}): DailyRow {
  return {
    day: input.day,
    coreHealth: coreHealth(input).score,
    burnup: null,
    incidentCount: input.incidentOpen ? 1 : 0,
  };
}

/** Teaching ranges for the fuel glow. Not measurements. */
export const T_FUEL_RANGE: Record<PlantType, { lo: number; hi: number }> = {
  pwr: { lo: 300, hi: 1200 },
  bwr: { lo: 280, hi: 1100 },
  pebble: { lo: 250, hi: 1600 },
  msr: { lo: 600, hi: 1400 },
};

export interface CamFrame {
  dT: number;
  tHot: number;
  tCold: number;
  tFuel: number;
  glow: number;
  /** Particle count before reduced motion. Capped at 256. */
  count: number;
  speed: number;
  /** BWR boiling proxy, 0 to 1. */
  voidFrac: number;
  band: "low" | "in" | "high";
  scram: boolean;
}

export function camFrame(
  plant: PlantDesign,
  run: RunPoint & { scram?: boolean },
  scramFactor?: number,
): CamFrame {
  const th = thermalState(plant, run);
  const type = plant.type;
  const P = clamp01(run.powerPct / 100);
  const F = Math.max(0.4, Math.min(1.6, run.flowPct / 100));
  const base = 0.6 * clamp01((plant.enrich - 2) / 3) + 0.4 * (1 - clamp01(plant.burnupMWd_kg / 60));
  const range = T_FUEL_RANGE[type];
  const tt = clamp01((th.tFuel - range.lo) / (range.hi - range.lo));
  const scram = !!run.scram;
  const factor = scramFactor ?? (scram ? 0.15 : 1);
  const glow = (0.4 * base + 0.6 * tt) * factor;
  const count = Math.min(256, Math.round(24 + 96 * P));
  const speed = 20 + 120 * F;
  const band = DT_BAND[type];
  const mark: CamFrame["band"] = th.dT < band.lo ? "low" : th.dT > band.hi ? "high" : "in";
  return {
    dT: th.dT,
    tHot: th.tHot,
    tCold: th.tCold,
    tFuel: th.tFuel,
    glow,
    count,
    speed,
    voidFrac: clamp01((0.5 * P) / F),
    band: mark,
    scram,
  };
}

/** How many cells the teaching view draws. A full core is always more than the 3×3 window. */
export function cellCount(scale: PlantDesign["scale"], sizeClass: 0 | 1 | 2, fullCore: boolean): number {
  if (scale === "rod") return 1;
  if (scale === "assembly") return [16, 36, 64][sizeClass];
  if (!fullCore) return 9;
  return [16, 25, 36][sizeClass];
}

const GLOW_STOPS: { at: number; hex: string }[] = [
  { at: 0, hex: "#1eff46" },
  { at: 0.4, hex: "#245cff" },
  { at: 0.7, hex: "#a032ff" },
  { at: 1, hex: "#ff1e2d" },
];

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Green, blue, purple, red: the core's own heat colours (docs/STYLE-RULES.md). */
export function glowColor(glow: number): string {
  const g = clamp01(glow);
  let i = 0;
  while (i < GLOW_STOPS.length - 2 && g > GLOW_STOPS[i + 1].at) i += 1;
  const a = GLOW_STOPS[i];
  const b = GLOW_STOPS[i + 1];
  const t = (g - a.at) / (b.at - a.at || 1);
  const [ar, ag, ab] = hexToRgb(a.hex);
  const [br, bg, bb] = hexToRgb(b.hex);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `#${[c(ar, br), c(ag, bg), c(ab, bb)].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/** Scram falls to 0.15 over about 3 seconds. Reset climbs back over about 6. */
export function easeScram(factor: number, scram: boolean, dt: number): number {
  const target = scram ? 0.15 : 1;
  const dur = scram ? 3 : 6;
  const max = (0.85 * Math.max(0, dt)) / dur;
  const d = target - factor;
  if (Math.abs(d) <= max) return target;
  return factor + Math.sign(d) * max;
}

export interface FlowDot {
  x: number;
  y: number;
  /** 0 is the downcomer. 1 is the core. */
  lane: 0 | 1;
}

/** Moves the flow pool. Scram or a zero count clears it. Speed is native pixels per second. */
export function stepFlow(
  dots: FlowDot[],
  count: number,
  speed: number,
  type: PlantType,
  dt: number,
  stop: boolean,
): void {
  if (stop || count <= 0) {
    dots.length = 0;
    return;
  }
  const cap = Math.min(256, count);
  while (dots.length < cap) {
    const i = dots.length;
    dots.push({
      x: 20 + ((i * 17) % 120),
      y: 18 + ((i * 13) % 58),
      lane: (i % 2) as 0 | 1,
    });
  }
  if (dots.length > cap) dots.length = cap;
  const v = speed * dt;
  for (const p of dots) {
    if (type === "bwr") {
      p.y -= v;
      if (p.y < 16) p.y = 76;
    } else if (type === "pebble") {
      p.x += v * 0.35;
      p.y += (p.lane ? 0.25 : -0.25) * v;
      if (p.x > 138) p.x = 20;
      if (p.y < 16) p.y = 76;
      if (p.y > 76) p.y = 16;
    } else if (p.lane === 0) {
      p.y += v;
      if (p.y > 76) p.y = 16;
    } else {
      p.y -= v;
      if (p.y < 16) p.y = 76;
    }
  }
}

/** BWR steam bubbles. Count follows the boiling proxy. Reduced motion draws none. */
export const BUBBLE_MAX = 14;

export function bubbleCount(voidFrac: number, reduced: boolean): number {
  if (reduced) return 0;
  return Math.round(clamp01(voidFrac) * BUBBLE_MAX);
}

/** Native pixels per second. Faster boiling, faster rise. */
export function bubbleSpeed(voidFrac: number): number {
  return 6 + 24 * clamp01(voidFrac);
}

/** Moves the bubble pool up the boiling channels. Scram or a zero count clears it. */
export function stepBubbles(
  bubbles: FlowDot[],
  count: number,
  speed: number,
  dt: number,
  stop: boolean,
): void {
  if (stop || count <= 0) {
    bubbles.length = 0;
    return;
  }
  while (bubbles.length < count) {
    const i = bubbles.length;
    bubbles.push({ x: 30 + ((i * 23) % 100), y: 74 - ((i * 11) % 56), lane: 0 });
  }
  if (bubbles.length > count) bubbles.length = count;
  const v = speed * dt;
  for (const b of bubbles) {
    b.y -= v;
    if (b.y < 16) b.y = 74;
  }
}

/**
 * Whether the drawn glow should move. Normal motion: always. Reduced motion: only past a 5 % change.
 * The first frame always draws.
 */
export function glowMoved(next: number, shown: number, reduced: boolean, first: boolean): boolean {
  if (first || !reduced) return true;
  return Math.abs(next - shown) / Math.max(shown, 0.05) > 0.05;
}
