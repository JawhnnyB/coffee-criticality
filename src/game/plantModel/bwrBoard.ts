/**
 * What the live BWR board shows, as plain functions: the scenarios, the annunciator panel, the chart sample, the
 * screen-reader line and the power–flow map's lines. The board component only draws.
 */

import {
  BWR,
  NM,
  RECIRC,
  SETPOINT,
  bwrPresetFull,
  bwrPresetHeating,
  bwrPresetShutdown,
  bwrReadings,
  bwrRodBlock,
  inStabilityRegion,
  rodCursor,
  type BwrState,
} from "./bwr";
import { fmtPower, fmtSur } from "./board";

export type BwrScenario = "shutdown" | "heating" | "full";

/** The three starting points, each with one line of what to try. Teaching text: owner approval pending. */
export const BWR_SCENARIOS: { id: BwrScenario; label: string; make: () => BwrState; goal: string }[] = [
  {
    id: "shutdown",
    label: "Hot standby",
    make: bwrPresetShutdown,
    goal: "Every rod in at 920 psig, pumps at minimum. Pull the startup groups notch by notch and range the IRMs up as the needle climbs: they block rods at 108/125 and scram at 120/125. Critical comes in group 3.",
  },
  {
    id: "heating",
    label: "Heating, 1 %",
    make: bwrPresetHeating,
    goal: "Critical at 1 % with the bypass valves carrying the steam. Pull rods toward 10 %, roll and sync the turbine, and turn the mode switch to Run before the APRMs reach the 15 % setdown.",
  },
  {
    id: "full",
    label: "Full power",
    make: bwrPresetFull,
    goal: "3293 MWt at 100 % flow. Lower recirculation flow and watch power slide down the rod line; raise the pressure setpoint and watch the voids collapse; then trip the turbine.",
  },
];

export type BwrLamp = { id: string; label: string; on: boolean; kind: "trip" | "alarm" | "status" };

export function bwrAnnunciators(s: BwrState): BwrLamp[] {
  const r = bwrReadings(s);
  const block = bwrRodBlock(s);
  return [
    { id: "scram", label: "SCRAM", on: !!s.scram, kind: "trip" },
    { id: "rodblock", label: "ROD BLOCK", on: !s.scram && !!block && block !== "All rods out", kind: "alarm" },
    { id: "irmup", label: "IRM UPSCALE", on: s.mode === "startup" && r.irm > NM.irmBlock, kind: "alarm" },
    { id: "irmdn", label: "IRM DOWNSCALE", on: s.mode === "startup" && s.irmRange > 1 && r.irm < NM.irmDown, kind: "alarm" },
    { id: "aprmup", label: "APRM UPSCALE", on: s.mode === "run" && r.aprm > r.aprmBlockPct, kind: "alarm" },
    { id: "presshi", label: "RX PRESS HI", on: r.domePsig > SETPOINT.pressAlarmPsig, kind: "alarm" },
    { id: "lvlhi", label: "RX LEVEL HI", on: r.level > SETPOINT.L7, kind: "alarm" },
    { id: "lvllo", label: "RX LEVEL LO", on: r.level < SETPOINT.L4, kind: "alarm" },
    { id: "srv", label: "SRV OPEN", on: s.srvOpen, kind: "alarm" },
    { id: "turbtrip", label: "TURBINE TRIP", on: s.turbineTripped, kind: "alarm" },
    { id: "rfp", label: "RFP TRIP", on: s.fwTripped, kind: "alarm" },
    { id: "hpci", label: "HPCI / RCIC", on: s.injecting, kind: "alarm" },
    { id: "rpt", label: "RECIRC TRIP", on: s.pumpsTripped, kind: "alarm" },
    { id: "msiv", label: "MSIV CLOSED", on: s.msiv < 1, kind: "alarm" },
    { id: "stab", label: "STABILITY REGION", on: inStabilityRegion(r.aprm, r.coreFlowPct), kind: "alarm" },
    { id: "bypass", label: "BYPASS OPEN", on: r.bypassPct > 1, kind: "status" },
    { id: "online", label: "TURBINE ONLINE", on: s.turbineOnline && !s.turbineTripped, kind: "status" },
    { id: "run", label: "MODE: RUN", on: s.mode === "run", kind: "status" },
  ];
}

export function bwrSample(s: BwrState) {
  const r = bwrReadings(s);
  return { t: s.t, logN: Math.log10(Math.max(1e-11, s.n)), dome: r.domePsig, level: r.level };
}

/** One line a screen reader (and the audit) can read the whole board from. */
export function bwrStatusLine(s: BwrState) {
  const r = bwrReadings(s);
  const c = rodCursor(s.rodDemand);
  return [
    `power ${fmtPower(r.aprm)}`,
    `thermal ${Math.round(r.thermalMW)} MW`,
    `period ${fmtSur(r.sur)}`,
    s.mode === "startup" ? `IRM ${r.irm.toFixed(0)}/125 on range ${s.irmRange}` : "mode Run",
    `dome ${Math.round(r.domePsig)} psig`,
    `level ${r.level.toFixed(0)} in`,
    `core flow ${r.coreFlowPct.toFixed(0)} %`,
    `voids ${r.voidPct.toFixed(1)} %`,
    `rods group ${c.group} position ${String(c.position).padStart(2, "0")}`,
    `turbine ${Math.round(r.mwe)} MWe`,
    `xenon ${Math.round(r.xenonPcm)} pcm`,
    s.scram ? `scrammed: ${s.scram.cause}` : "not scrammed",
  ].join("; ");
}

/** Lines for the power–flow map, in percent: flow-biased APRM scram and rod block, minimum pump speed, natural circulation. */
export function mapLines() {
  const flows = Array.from({ length: 23 }, (_, i) => i * 5);
  return {
    scram: flows.map((w) => ({ flow: w, power: Math.min(NM.scramMax, NM.scramSlope * w + NM.scramOffset) })),
    block: flows.map((w) => ({ flow: w, power: NM.scramSlope * w + NM.blockOffset })),
    minPump: RECIRC.minSpeed * 100,
    natural: Array.from({ length: 13 }, (_, i) => {
      const p = i * 5;
      const nat = RECIRC.natural * Math.cbrt(p / 100 / RECIRC.naturalAtPower);
      return { flow: Math.max(5, Math.min(40, nat * 100)), power: p };
    }),
    rated: { flow: 100, power: 100 },
    mwt: BWR.coreMW,
  };
}
