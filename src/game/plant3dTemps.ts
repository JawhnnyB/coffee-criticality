/**
 * What the 3D plant shows, taken from the live plant models (plantModel/): the temperature in each kind of pipe, and
 * how fast each part of the flow moves. No drawing here. The part roles are the ones in tools/plant3d/kit.py.
 */
import type { CoreKind } from "./core3dModel";
import { bwrPresetFull, bwrReadings, ROD_TOTAL, SETPOINT, type BwrState } from "./plantModel/bwr";
import { presetHfp, readings } from "./plantModel/model";
import { msrPresetFull, msrReadings } from "./plantModel/msr";
import { htrPresetFull, htrReadings } from "./plantModel/pebble";
import { tsat } from "./plantModel/steam";
import { tLiquid } from "./plantModel/water";

/** Celsius by role. A pair is a range, in and out. A role that is missing shows bare metal. */
export type PlantTemps = Partial<Record<string, number | [number, number]>>;
/** Share of the full-power speed: the pumped loops, the steam leaving, the feedwater coming back. */
export type PlantFlow = { loop: number; steam: number; feed: number };
export type PlantNow = {
  temps: PlantTemps;
  flow: PlantFlow;
  /** How a part warms from its bottom to its top: [share of its height, Celsius]. For color only, never for a number. */
  rise?: Partial<Record<string, [number, number][]>>;
  /** The ends of the color ramp, Celsius. */
  range: [number, number];
  /** Core power, 1 is full, and how far the rods are in. */
  power: number;
  rods: number;
  /** Vessel water above or below its normal level, metres (BWR). */
  level: number;
};

const r0 = Math.round;
/** Share of the full-power speed, never backward and never a blur. */
const share = (pct: number) => Math.max(0, Math.min(1.5, pct / 100));

export function bwrNow(s: BwrState, range: [number, number] = [186, 286]): PlantNow {
  const r = bwrReadings(s);
  const boil = r0(r.tSat);
  return {
    // The recirculation lines carry the water outside the core, which is what goes into the core.
    temps: { steam: boil, tubes: boil, cold: r0(Math.min(r.tSat, tLiquid(s.hl))), feed: r0(r.fwTempC) },
    flow: { loop: share(r.pumpSpeedPct), steam: share(r.steamPct), feed: share(r.feedPct) },
    range,
    power: r.aprm / 100,
    rods: s.scram ? 1 : 1 - Math.max(0, Math.min(1, s.rodDemand / ROD_TOTAL)),
    level: Math.max(-4, Math.min(1.2, (r.level - SETPOINT.levelNormal) * 0.0254)),
  };
}

function pwrFull(): PlantNow {
  const r = readings(presetHfp());
  const hot = r0(r.tHot);
  const cold = r0(r.tCold);
  // Steam and the pressurizer are both boiling, so their pressure sets their temperature. No feedwater in that model.
  const steam = r0(tsat(r.steamMPa));
  const pzr = r0(tsat(r.pzrMPa));
  return { temps: { hot, cross: cold, cold, steam, pzr, tubes: [hot, cold] }, flow: { loop: 1, steam: 1, feed: 1 }, range: [steam - 5, pzr], power: 1, rods: 0, level: 0 };
}

function pebbleFull(): PlantNow {
  const r = htrReadings(htrPresetFull());
  // The live model stops at the helium. Steam and feedwater are the design's: IAEA-TECDOC-1382 part 2, table 4-1.
  const [feed, steam] = [104, 440];
  const flow = r.flowPct / 100;
  // Water warms, boils at one temperature (250 °C at the design's 4.0 MPa), and only then gets hotter. Where along the
  // tube each part begins is by eye.
  const boil = 250;
  const rise: PlantNow["rise"] = { tubes: [[0, feed], [0.3, boil], [0.8, boil], [1, steam]] };
  return { rise, temps: { hot: r0(r.tOut), cold: r0(r.tIn), steam, feed, tubes: [feed, steam] }, flow: { loop: flow, steam: flow, feed: flow }, range: [100, 700], power: 1, rods: 0, level: 0 };
}

function msrFull(): PlantNow {
  const r = msrReadings(msrPresetFull());
  const c = (f: number) => r0((f - 32) / 1.8);
  const [salt, cross] = [c(r.coolHot), c(r.coolCold)];
  return { temps: { hot: c(r.tOut), cold: c(r.tIn), salt, cross, tubes: [cross, salt] }, flow: { loop: r.flowPct / 100, steam: 0, feed: 0 }, range: [cross - 5, c(r.tOut)], power: 1, rods: 0, level: 0 };
}

/** Every plant that has a model in public/models, at full power in its live model. */
export const FULL: Partial<Record<CoreKind, () => PlantNow>> = {
  pwr: pwrFull,
  bwr: () => bwrNow(bwrPresetFull()),
  pebble: pebbleFull,
  msr: msrFull,
};
