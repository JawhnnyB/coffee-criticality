export type PlantType = "pwr" | "bwr" | "pebble" | "msr";
export type DesignScale = "rod" | "assembly" | "core";
export type CycleLabel = "F" | "1" | "2";

export interface ShuffleCell {
  i: number;
  j: number;
  cycle: CycleLabel;
}

export interface PlantDesign {
  type: PlantType;
  powerMW: number;
  dT: number;
  flow: number;
  enrich: number;
  fuelTempK: number;
  coolantTempK: number;
  fuelDensity: number;
  coolantDensity: number;
  scale: DesignScale;
  depletion: boolean;
  fullCore: boolean;
  reflector: boolean;
  burnupMWd_kg: number;
  sizeClass: 0 | 1 | 2;
  shuffleMap?: ShuffleCell[];
  /** Where the core's own control was left: ppm of boron, % of blades or rods in, or cm of pebble bed. Always a finished OpenMC run. */
  setting?: number;
  /** A different reactor you signed for on a Friday. Unit 1 changes over to it when the week does (`changeOver`). */
  next?: PlantDesign;
}

/** The reactor the next week runs: the one you signed for if that's a different one, or the same one again. */
export function changeOver(p: PlantDesign): PlantDesign {
  if (!p.next) return p;
  const { next: _, ...unit } = p.next;
  return unit;
}

/** One source for the Builder and the Trainer. ΔT at power/flow = 1 (°C), the hold band, cold leg at flow 100. */
export const DT_AT_UNIT: Record<PlantType, number> = { pwr: 32, bwr: 12, pebble: 475, msr: 58 };
export const DT_BAND: Record<PlantType, { lo: number; hi: number }> = {
  pwr: { lo: 28, hi: 36 },
  bwr: { lo: 8, hi: 14 },
  pebble: { lo: 450, hi: 500 },
  msr: { lo: 40, hi: 80 },
};
export const T_COLD_AT_FLOW100: Record<PlantType, number> = { pwr: 292, bwr: 275, pebble: 260, msr: 620 };

/** Teaching proxy: how far the fuel runs above the coolant at full power, in °C. Not a measurement. */
export const T_FUEL_RISE_AT_FULL: Record<PlantType, number> = { pwr: 600, bwr: 550, pebble: 900, msr: 250 };
/** Teaching proxy: cold-leg temperature change per flow point away from 100%. Not a measurement. */
export const T_COLD_SLOPE: Record<PlantType, number> = { pwr: 0.05, bwr: 0.03, pebble: 0.2, msr: 0.1 };

/**
 * Every teaching proxy in one place. None of these is a measurement.
 * fuelMassKg stays empty until someone cites an inventory. Do not invent a kilogram.
 */
export const TEACHING = {
  /** °C the fuel sits above the hot leg at full power. thermalState grows it with power. */
  fuelRiseAtFullC: T_FUEL_RISE_AT_FULL,
  /** °C on the cold leg per flow point away from 100. */
  coldSlopePerFlow: T_COLD_SLOPE,
  /** kg of fuel for the burnup proxy. Null means "pending", not zero. */
  fuelMassKg: { pwr: null, bwr: null, pebble: null, msr: null } as Record<PlantType, number | null>,
};

export const RUN_HISTORY_CAP = 600;

export interface RunSample {
  t: number;
  dT: number;
  inBand: boolean;
  k: number;
}

/** The shared run. Only Reactor Control writes power, flow, rods, and scram. */
export interface RunState {
  powerPct: number;
  flowPct: number;
  rodsWithdrawnPct: number;
  scram: boolean;
  history: RunSample[];
}

export function emptyRun(): RunState {
  return { powerPct: 0, flowPct: 0, rodsWithdrawnPct: 0, scram: false, history: [] };
}

/** Owner decision: the bench opens on the drill, short of the ΔT band. Not full power. */
export const SEED_POWER_PCT = 62;

/**
 * The drill, not the finished plant. Power and rods start at SEED_POWER_PCT so power
 * does not climb on its own. Flow stays the plant's own.
 */
export function seedRun(plant: PlantDesign): RunState {
  const powerPct = SEED_POWER_PCT;
  const flowPct = plant.flow;
  return {
    powerPct,
    flowPct,
    rodsWithdrawnPct: powerPct,
    scram: false,
    history: [],
  };
}

/** Open control room: one sample per in-game minute. Otherwise: one per in-game hour. */
export function shouldSample(history: RunSample[], t: number, open: boolean): boolean {
  const last = history[history.length - 1];
  if (!last) return true;
  if (open) return Math.floor(t) !== Math.floor(last.t);
  return Math.floor(t / 60) !== Math.floor(last.t / 60);
}

export function pushSample(run: RunState, sample: RunSample) {
  run.history.push(sample);
  const extra = run.history.length - RUN_HISTORY_CAP;
  if (extra > 0) run.history.splice(0, extra);
}

export interface RunPoint {
  /** Share of design power, 0–100. */
  powerPct: number;
  /** Share of design flow. Scaled with a floor of 40 when computing ΔT. */
  flowPct: number;
}

export interface ThermalState {
  dT: number;
  tCold: number;
  tHot: number;
  tFuel: number;
  inBand: boolean;
}

/**
 * The one thermal model for the trainer, the control room, CORE CAM, and Results.
 * Teaching proxy: ΔT scales with power over flow; the fuel sits above the hot leg by a
 * per-type rise that grows with power. Not a license, not a design basis.
 */
export function thermalState(plant: PlantType | PlantDesign, run: RunPoint): ThermalState {
  const type: PlantType = typeof plant === "string" ? plant : plant.type;
  const power = Math.max(0, run.powerPct);
  const flow = run.flowPct;
  const dT = (power / Math.max(40, flow)) * DT_AT_UNIT[type];
  const tCold = T_COLD_AT_FLOW100[type] - (flow - 100) * T_COLD_SLOPE[type];
  const tHot = tCold + dT;
  const tFuel = tHot + T_FUEL_RISE_AT_FULL[type] * (power / 100);
  const band = DT_BAND[type];
  return { dT, tCold, tHot, tFuel, inBand: dT >= band.lo && dT <= band.hi };
}

export const DEFAULT_PLANT: PlantDesign = {
  type: "pwr",
  powerMW: 1100,
  dT: 32,
  flow: 100,
  enrich: 4.5,
  fuelTempK: 900,
  coolantTempK: 580,
  fuelDensity: 10.97,
  coolantDensity: 0.7,
  scale: "rod",
  depletion: false,
  fullCore: false,
  reflector: false,
  burnupMWd_kg: 0,
  sizeClass: 1,
};

export function withTypeDefaults(p: PlantDesign, type: PlantType): PlantDesign {
  const next = { ...p, type };
  if (type === "bwr") {
    next.coolantDensity = 0.45;
    next.coolantTempK = 560;
    next.fuelTempK = 900;
    next.fuelDensity = 10.97;
    next.dT = 10;
    next.enrich = 4.5;
    next.reflector = true;
    next.sizeClass = 2;
    next.burnupMWd_kg = 0;
  } else if (type === "pebble") {
    next.coolantDensity = 0.004;
    next.coolantTempK = 900;
    next.fuelTempK = 1200;
    next.fuelDensity = 10.97;
    next.dT = DT_AT_UNIT.pebble;
    next.enrich = 8.5;
    next.reflector = true;
    next.sizeClass = 1;
    next.burnupMWd_kg = 58;
  } else if (type === "msr") {
    next.coolantDensity = 1.95;
    next.coolantTempK = 900;
    next.fuelTempK = 900;
    next.fuelDensity = 1.94;
    next.dT = 55;
    next.enrich = 4.5;
    next.reflector = true;
    next.sizeClass = 1;
    next.burnupMWd_kg = 7;
  } else {
    next.coolantDensity = 0.7;
    next.coolantTempK = 580;
    next.fuelTempK = 900;
    next.fuelDensity = 10.97;
    next.dT = 32;
    next.enrich = 4.5;
    next.reflector = true;
    next.sizeClass = 1;
    next.burnupMWd_kg = 0;
  }
  return next;
}

export function pressureMPa(p: PlantDesign) {
  if (p.type === "bwr") return 7.0; // near 1,000 psi, same as the night board
  if (p.type === "pebble") return 7.0; // HTR-PM helium, same as the night board
  if (p.type === "msr") return 0.1;
  return 15.5;
}

/**
 * Average linear heat rate, kW/m: power over total fuel length, so it scales with power and core size, not with
 * enrichment (enrichment sets cycle length and local peaking). A 4-loop PWR runs about 17.8 kW/m (5.44 kW/ft).
 */
export function linearHeat(p: PlantDesign) {
  if (p.type === "pebble") return Math.round(p.powerMW * 0.004 * 10) / 10;
  if (p.type === "msr") return Math.round(p.powerMW * 0.012 * 10) / 10;
  return Math.round(p.powerMW * 0.018 * 10) / 10;
}

export function courierName(p: PlantDesign) {
  if (p.type === "bwr") return "steam/water";
  if (p.type === "pebble") return "helium";
  if (p.type === "msr") return "fuel salt";
  return "liquid water";
}

export function plantTitle(p: PlantDesign) {
  const t =
    p.type === "pwr"
      ? "PWR"
      : p.type === "bwr"
        ? "BWR"
        : p.type === "pebble"
          ? "Pebble / TRISO"
          : "MSR / salt";
  return `${t}  ·  ${p.powerMW} MWe  ·  ΔT ${p.dT} °C  ·  ${pressureMPa(p).toFixed(1)} MPa  ·  ${courierName(p)}`;
}
