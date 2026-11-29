/**
 * What the live MSR board shows, as plain functions: the scenarios, the annunciator panel, the chart sample, the
 * screen-reader line and the loop map's cells. The board component only draws.
 */

import { fmtSur } from "./board";
import {
  FUEL_CELLS,
  MSR,
  MSR_GROUPS,
  RADIATOR,
  SERVO,
  TRIP,
  circulationLossPcm,
  msrPresetFull,
  msrPresetLow,
  msrPresetZero,
  msrReadings,
  msrRodBlock,
  type MsrState,
} from "./msr";

export type MsrScenario = "zero" | "low" | "full";

/** The three starting points, each with one line of what to try. Teaching text: owner approval pending. */
export const MSR_SCENARIOS: { id: MsrScenario; label: string; make: () => MsrState; goal: string }[] = [
  {
    id: "zero",
    label: "Zero power",
    make: msrPresetZero,
    goal: "10 W, fuel circulating at 1200 °F, radiator shut. Stop the fuel pump and watch power climb as the delayed neutrons stay in the core; start it and watch it fall. Then pull the regulating rod to a long period, level off near 1 MW and switch to Run.",
  },
  {
    id: "low",
    label: "Run, 1 MW",
    make: msrPresetLow,
    goal: "The servo holds the core outlet at 1210 °F with the regulating rod. Raise the radiator doors and start the blowers: power follows the load. Then switch to Start and do it again, with only the salt's temperature steering.",
  },
  {
    id: "full",
    label: "Full load",
    make: msrPresetFull,
    goal: "About 7.5 MW, doors open, both blowers. Trip the fuel pump and watch natural circulation take over; drop the doors with a load scram; or drain the fuel to the tanks.",
  },
];

/** Power as the linear channel shows it: MW at power, kW and W below. */
export function fmtMW(mw: number) {
  if (mw >= 1) return `${mw.toFixed(2)} MW`;
  if (mw >= 1e-3) return `${(mw * 1e3).toFixed(mw >= 0.1 ? 0 : 1)} kW`;
  if (mw >= 1e-6) return `${(mw * 1e6).toFixed(mw >= 1e-4 ? 0 : 1)} W`;
  return `${(mw * 1e9).toFixed(1)} mW`;
}
export const fToC = (f: number) => ((f - 32) * 5) / 9;
export const fmtTemp = (f: number) => `${Math.round(f)} °F`;

export type MsrLamp = { id: string; label: string; on: boolean; kind: "trip" | "alarm" | "status" };

export function msrAnnunciators(s: MsrState): MsrLamp[] {
  const r = msrReadings(s);
  const block = msrRodBlock(s, "reg");
  return [
    { id: "scram", label: "ROD SCRAM", on: !!s.scram, kind: "trip" },
    { id: "drain", label: s.drained > 0 ? "FUEL DRAINING" : "FREEZE VALVE THAW", on: !!s.drain, kind: "trip" },
    { id: "inhibit", label: "ROD WITHDRAW INHIBIT", on: !s.scram && !!block && /period/.test(block), kind: "alarm" },
    { id: "fluxhi", label: "FLUX HI", on: r.powerMW > SERVO.maxMW, kind: "alarm" },
    { id: "outhi", label: "OUTLET TEMP HI", on: r.tOut > TRIP.outletAlarmF, kind: "alarm" },
    { id: "fuelpump", label: "FUEL PUMP OFF", on: !s.fuelPump, kind: "alarm" },
    { id: "coolpump", label: "COOLANT PUMP OFF", on: !s.coolPump, kind: "alarm" },
    { id: "loadscram", label: "LOAD SCRAM", on: !!s.loadScram, kind: "alarm" },
    { id: "radcold", label: "RADIATOR SALT COLD", on: r.radOut < RADIATOR.loadScramF + 50, kind: "alarm" },
    { id: "radfrozen", label: "RADIATOR FROZEN", on: s.radFrozen, kind: "trip" },
    { id: "natcirc", label: "NATURAL CIRC", on: !s.drain && s.fuelPumpFlow < 0.5 && s.flow > 0.005, kind: "status" },
    { id: "servo", label: "SERVO / RUN", on: s.mode === "run", kind: "status" },
    { id: "blower1", label: "BLOWER 1", on: s.blowers >= 1, kind: "status" },
    { id: "blower2", label: "BLOWER 2", on: s.blowers >= 2, kind: "status" },
  ];
}

export function msrSample(s: MsrState) {
  const r = msrReadings(s);
  return { t: s.t, logN: Math.log10(Math.max(1e-11, s.n)), tOut: r.tOut, tIn: r.tIn, radOut: r.radOut };
}

/** What circulating costs at the present flow, pcm (steady): cached by flow, since it is a full loop solve. */
let lossCache = { flow: -1, pcm: 0 };
export function lossAtFlow(flow: number) {
  const f = Math.round(flow * 200) / 200;
  if (f !== lossCache.flow) lossCache = { flow: f, pcm: circulationLossPcm(f) };
  return lossCache.pcm;
}

/** One line a screen reader (and the audit) can read the whole board from. */
export function msrStatusLine(s: MsrState) {
  const r = msrReadings(s);
  return [
    `power ${fmtMW(r.powerMW)}`,
    `period ${fmtSur(r.sur)}`,
    `mode ${s.mode === "run" ? "Run, servo at " + Math.round(s.tSet) + " °F" : "Start"}`,
    `core outlet ${Math.round(r.tOut)} °F, inlet ${Math.round(r.tIn)} °F`,
    `fuel flow ${r.flowPct.toFixed(0)} %`,
    `radiator ${r.qRad.toFixed(2)} MW, doors ${r.doorsPct.toFixed(0)} %, ${s.blowers} blower${s.blowers === 1 ? "" : "s"}`,
    `rods: regulating ${s.rods[0].toFixed(1)} in, shims ${s.rods[1].toFixed(1)} in`,
    `delayed neutrons lost to the loop ${Math.round(lossAtFlow(s.flow))} pcm`,
    `xenon ${Math.round(r.xenonPcm)} pcm`,
    s.drain ? (s.drained > 0 ? `draining, ${r.drainedPct.toFixed(0)} %` : "freeze valve thawing") : "fuel in the loop",
    s.scram ? `scrammed: ${s.scram.cause}` : "not scrammed",
  ].join("; ");
}

/**
 * The loop map: each fuel cell's share of the loop, its temperature and how many delayed neutrons are being born
 * there (λ·c summed over the groups), and whether it is inside the vessel where they count.
 */
export function loopCells(s: MsrState) {
  const total = FUEL_CELLS.reduce((a, c) => a + c.tau, 0);
  const born = FUEL_CELLS.map((_, k) => MSR_GROUPS.reduce((a, g, i) => a + g.lambda * s.c[i][k], 0));
  const peak = Math.max(1e-30, ...born);
  return FUEL_CELLS.map((c, k) => ({ part: c.part, share: c.tau / total, tF: s.tf[k], born: born[k] / peak, counts: c.shape > 0 }));
}

/** Map colour scale: the salts' working range, with the coolant's freezing point at the bottom. */
export const MAP_T = { lo: MSR.liquidusCoolF, hi: TRIP.outletF } as const;
