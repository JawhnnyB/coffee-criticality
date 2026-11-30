/**
 * What the live pebble bed board shows, as plain functions: the scenarios, the annunciator panel, the chart sample,
 * the screen-reader line and the core map's cells. The board component only draws.
 */

import { fmtSur } from "./board";
import { fmtMW } from "./msrBoard";
import { HTR, NB, PROD, RODS, gasTemps, htrPresetFull, htrPresetTest, htrPresetZero, htrReadings, htrRodBlock, type HtrState } from "./pebble";

export type HtrScenario = "zero" | "test" | "full";

/** The three starting points, each with one line of what to try. Teaching text: owner approval pending. */
export const HTR_SCENARIOS: { id: HtrScenario; label: string; make: () => HtrState; goal: string }[] = [
  {
    id: "zero",
    label: "Hot zero power",
    make: htrPresetZero,
    goal: "1 kW, helium circulating at 250 °C, the rod bank about half in. Pull the rods in short taps to a long period and bring the core up toward 1 MW; the period inhibit stops you if you pull too far at once.",
  },
  {
    id: "test",
    label: "3 MW test",
    make: htrPresetTest,
    goal: "Where the 2003 demonstration began: 3 MW on a third of the flow. Turn the test switch on, trip the blower and run the clock at 600×: the core shuts itself down, comes back critical about an hour later, swings and settles on what the cavity panels carry away. Nothing scrams.",
  },
  {
    id: "full",
    label: "Full power",
    make: htrPresetFull,
    goal: "10 MW, 250 °C in and 700 °C out. Turn the blower down and power follows it with no rod moved; turn it back up and power returns. Or trip the blower with the protection in, or take the feedwater away.",
  },
];

export type HtrLamp = { id: string; label: string; on: boolean; kind: "trip" | "alarm" | "status" };

/** Alarm points (estimates, under the trips). */
export const ALARM = { powerFrac: 1.05, outletC: 720, inletC: 300, fuelC: 1100, lowFlow: 0.25 } as const;

export function htrAnnunciators(s: HtrState): HtrLamp[] {
  const r = htrReadings(s);
  const block = htrRodBlock(s);
  const f = r.flowPct / 100;
  return [
    { id: "scram", label: "REACTOR SCRAM", on: !!s.scram, kind: "trip" },
    { id: "bypass", label: "TEST SWITCH: TRIPS BYPASSED", on: s.bypass, kind: "alarm" },
    { id: "inhibit", label: "ROD WITHDRAW INHIBIT", on: !s.scram && !!block && /period/.test(block), kind: "alarm" },
    { id: "powerhi", label: "POWER HI", on: r.powerMW > ALARM.powerFrac * HTR.ratedMW, kind: "alarm" },
    { id: "outhi", label: "CORE OUTLET HI", on: r.tOut > ALARM.outletC, kind: "alarm" },
    { id: "inhi", label: "CORE INLET HI", on: r.tIn > ALARM.inletC, kind: "alarm" },
    { id: "fuelhi", label: "FUEL TEMP HI", on: r.maxFuel > ALARM.fuelC, kind: "alarm" },
    { id: "blower", label: "BLOWER TRIPPED", on: !s.blowerOn, kind: "alarm" },
    { id: "lowflow", label: "HELIUM FLOW LOW", on: f < ALARM.lowFlow, kind: "alarm" },
    { id: "feed", label: "FEEDWATER OFF", on: !s.feedOn, kind: "alarm" },
    { id: "subcrit", label: "SUBCRITICAL", on: r.rho.total < -5, kind: "status" },
    { id: "passive", label: "PASSIVE COOLING ONLY", on: f < 0.05, kind: "status" },
    { id: "pebbles", label: "PEBBLES CIRCULATING", on: f > 0.05, kind: "status" },
    { id: "steam", label: "STEAM GENERATOR ON", on: s.feedOn && f > 0.05, kind: "status" },
  ];
}

export function htrSample(s: HtrState) {
  const r = htrReadings(s);
  return { t: s.t, logN: Math.log10(Math.max(1e-11, r.powerMW / HTR.ratedMW)), tOut: r.tOut, tIn: r.tIn, maxFuel: r.maxFuel, tMod: r.tModNuc, tRefl: r.tRefl };
}

/** One line a screen reader (and the audit) can read the whole board from. */
export function htrStatusLine(s: HtrState) {
  const r = htrReadings(s);
  return [
    `power ${fmtMW(r.powerMW)}${r.decayMW > 0.02 * r.powerMW ? `, ${fmtMW(r.decayMW)} of it decay heat` : ""}`,
    `period ${fmtSur(r.sur)}`,
    `core outlet ${Math.round(r.tOut)} °C, inlet ${Math.round(r.tIn)} °C`,
    `helium ${r.flowPct.toFixed(0)} %, ${r.heliumKgS.toFixed(2)} kg/s, blower ${s.blowerOn ? "running" : "tripped"}`,
    `rods ${r.rodInCm.toFixed(1)} cm in of ${RODS.stroke}`,
    `hottest fuel ${Math.round(r.maxFuel)} °C, pebbles ${Math.round(r.tModNuc)} °C, reflector ${Math.round(r.tRefl)} °C, vessel ${Math.round(r.tVessel)} °C`,
    `cavity panels ${Math.round(r.qRccsKW)} kW`,
    `xenon ${Math.round(r.xenonPcm)} pcm`,
    s.feedOn ? "feedwater on" : "feedwater off",
    s.bypass ? "test switch on" : "protection in",
    s.scram ? `scrammed: ${s.scram.cause}` : "not scrammed",
  ].join("; ");
}

/** The core map: each layer's pebbles, fuel, the helium leaving it and its share of the fission power; the walls. */
export function coreCells(s: HtrState) {
  const gas = gasTemps(s);
  const fis = s.n * HTR.ratedMW;
  return {
    layers: Array.from({ length: NB }, (_, k) => ({ mod: s.tm[k], fuel: s.tf[k], gas: gas[k], powerMW: fis * PROD[k] })),
    tIn: s.tIn,
    refl: s.tr,
    vessel: s.to,
    rodFrac: s.rodIn / RODS.stroke,
    flow: Math.max(0, s.blower),
  };
}

/** Map colour scale: the cold helium at the bottom, the fuel limit at the top. */
export const MAP_T = { lo: 20, hi: HTR.fuelLimitC } as const;
