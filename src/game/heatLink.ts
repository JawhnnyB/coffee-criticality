/**
 * The heat page of the reactor builder: how power, flow and ΔT hang together, and what they do to k.
 *
 * Heat out = flow × heat capacity × ΔT. Fix the power, and flow and ΔT are one choice, not two: turn the flow down and
 * ΔT goes up. The builder used to have a slider for each, and neither did anything to the other or to k (the owner's
 * question, 26 December 2026: "why does Delta T across the core not change K-eff").
 *
 * k does not follow ΔT itself. It follows how warm the coolant is on average, or in a boiling core how much of it is
 * steam. The water comes in at about the same temperature whatever the flow does, so more ΔT is a warmer average.
 *
 * The size of it is the temperature or void coefficient the live plants already use (plantModel/), each with its source.
 * It is a teaching estimate and is shown as a change against full flow at the same power. The k on the core page comes
 * from finished OpenMC runs and nothing here moves it.
 */
import { DT_AT_UNIT, DT_BAND, T_COLD_AT_FLOW100, type PlantDesign, type PlantType } from "./plant";
import { COEFF } from "./plantModel/model";
import { BCOEF, BWR, voidsFor } from "./plantModel/bwr";
import { COEF as PEBBLE } from "./plantModel/pebble";
import { COEF as SALT } from "./plantModel/msr";
import { hLiquid, sat } from "./plantModel/water";

/** The power every design number is quoted at. */
export const MW_DESIGN = 1100;
export const FLOW = { lo: 70, hi: 120 } as const;

type Heat = Pick<PlantDesign, "type" | "powerMW" | "flow">;

/** The ΔT that carries this power away at this flow, °C. */
export const dTAt = ({ type, powerMW, flow }: Heat): number => (DT_AT_UNIT[type] * (powerMW / MW_DESIGN) * 100) / flow;
/** The flow, in percent, that gives this ΔT at this power. Held to what the pumps can do. */
export const flowAt = (type: PlantType, powerMW: number, dT: number): number => Math.max(FLOW.lo, Math.min(FLOW.hi, Math.round((DT_AT_UNIT[type] * (powerMW / MW_DESIGN) * 100) / dT)));
/** The same design with its ΔT made to agree with its power and its flow. */
export const linked = (p: PlantDesign): PlantDesign => ({ ...p, dT: Math.round(dTAt(p)) });
export const inBand = (p: Heat): boolean => { const d = Math.round(dTAt(p)); return d >= DT_BAND[p.type].lo && d <= DT_BAND[p.type].hi; };

/** pcm for each °C the coolant's average moves, with the fuel moving along with it. */
const PCM_PER_C: Record<Exclude<PlantType, "bwr">, number> = {
  pwr: COEFF.modPcmK + COEFF.dopplerPcmK,
  pebble: PEBBLE.modPcmK + PEBBLE.fuelPcmK,
  msr: (SALT.fuelPcmF + SALT.graphitePcmF) * 1.8,
};
export const HEAT_SOURCE: Record<PlantType, string> = {
  pwr: "NRC Westinghouse manual, section 2.1",
  bwr: "operating BWR values in US patent 5,812,621",
  pebble: "HTR-10, IAEA-TECDOC-1694",
  msr: "ORNL's calculated values for the Molten-Salt Reactor Experiment, Kerlin and others, 1971",
};

/** Share of a boiling core's channels that is steam, from the live plant's own boiling model. */
export function steamShare(powerMW: number, flow: number): number {
  const p = (BWR.domeMPa + BWR.coreDpMPa) * 1e6, s = sat(p), heat = BWR.coreMW * 1e6 * (powerMW / MW_DESIGN), w = (BWR.flowKgS * flow) / 100, feed = hLiquid(BWR.fwC);
  // Every kilo of steam that leaves is made up with a kilo of cooler feedwater, so the less flow there is the more of it
  // is feedwater and the colder it comes in.
  const steam = heat / (s.hg - feed);
  return voidsFor(heat, w, s.hf - (steam / w) * (s.hf - feed), p).core;
}

export type HeatEffect = {
  tIn: number; tOut: number; tAvg: number;
  /** What it would be at full flow and the same power. */
  avgFull: number;
  /** A boiling core only: percent of the core's water that is steam, now and at full flow. */
  steam?: number; steamFull?: number;
  /** Change in reactivity against full flow at the same power. */
  pcm: number;
};
export function heatEffect(p: Heat): HeatEffect {
  const tIn = T_COLD_AT_FLOW100[p.type], dT = dTAt(p), full = dTAt({ ...p, flow: 100 });
  const out = { tIn, tOut: tIn + dT, tAvg: tIn + dT / 2, avgFull: tIn + full / 2 };
  if (p.type !== "bwr") return { ...out, pcm: PCM_PER_C[p.type] * (out.tAvg - out.avgFull) };
  const steam = 100 * steamShare(p.powerMW, p.flow), steamFull = 100 * steamShare(p.powerMW, 100);
  return { ...out, steam, steamFull, pcm: BCOEF.voidPcmPct * (steam - steamFull) };
}
