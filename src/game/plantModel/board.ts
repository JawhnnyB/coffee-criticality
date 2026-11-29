/**
 * What the live plant board shows, as plain functions: the scenarios, the clock and speed, formatted readouts, the
 * strip chart's scales, and where reactivity has gone since the scenario began. The board component only draws.
 */

import { cToF } from "./steam";
import { presetHfp, presetHzp, presetShutdown, readings, type PlantState, type Readings } from "./model";

export type Scenario = "shutdown" | "hzp" | "hfp";

/** The three starting points, each with one line of what to try. Teaching text: owner approval pending. */
export const SCENARIOS: { id: Scenario; label: string; make: () => PlantState; goal: string }[] = [
  {
    id: "shutdown",
    label: "Hot standby",
    make: presetShutdown,
    goal: "Banks in at 557 °F and 2235 psig. Pull rods, watch the counts climb, block the source range at P-6, and settle the startup rate near 0.5 DPM.",
  },
  {
    id: "hzp",
    label: "Critical",
    make: presetHzp,
    goal: "Just critical at 10⁻⁵ of full power. Find the point of adding heat, then load the turbine and pull rods to keep Tavg on Tref.",
  },
  {
    id: "hfp",
    label: "Full power",
    make: presetHfp,
    goal: "3411 MWt with equilibrium xenon. Cut the turbine, hold Tavg on the program, then run the clock and watch xenon move.",
  },
];

/** Sim seconds per real second. 0 is paused. */
export const SPEEDS = [0, 1, 10, 60, 600] as const;
export type Speed = (typeof SPEEDS)[number];
export const speedLabel = (s: Speed) => (s === 0 ? "Pause" : `${s}×`);

export function clock(t: number) {
  const s = Math.floor(t);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `T+${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** 1.0×10⁻³, the way a log meter's scale is printed. */
export function sci(x: number, digits = 1) {
  const [m, e] = x.toExponential(digits).split("e");
  return `${m}×10${String(Number(e)).split("").map((ch) => SUP[ch] ?? ch).join("")}`;
}

/** Power the way the power range shows it: percent, with enough digits low down to see it move. */
export function fmtPower(pct: number) {
  if (pct >= 10) return `${pct.toFixed(1)} %`;
  if (pct >= 0.1) return `${pct.toFixed(2)} %`;
  return `${sci(pct)} %`;
}
export const fmtAmps = (a: number) => `${sci(a)} A`;
export const fmtCps = (c: number | null) => (c === null ? "blocked" : c >= 1e4 ? `${sci(c)} cps` : `${Math.round(c)} cps`);
export const fmtSur = (dpm: number) => `${dpm >= 0 ? "+" : "−"}${Math.abs(dpm).toFixed(2)} DPM`;
export const fmtF = (c: number) => `${cToF(c).toFixed(1)} °F`;
export const fmtPcm = (p: number) => {
  const r = Math.round(p);
  return r === 0 ? "0" : `${r > 0 ? "+" : "−"}${Math.abs(r).toLocaleString("en-US")}`;
};

/** Where reactivity has gone since the scenario began, pcm, largest movers first. */
export function rhoSince(now: Readings["rho"], base: Readings["rho"]) {
  const rows = [
    { k: "Rods", v: now.rods + now.shutdown - (base.rods + base.shutdown) },
    { k: "Boron", v: now.boron - base.boron },
    { k: "Doppler", v: now.doppler - base.doppler },
    { k: "Moderator", v: now.moderator - base.moderator },
    { k: "Xenon", v: now.xenon - base.xenon },
    { k: "Samarium", v: now.samarium - base.samarium },
  ];
  return rows;
}

/* ------------------------------------------------------------ strip chart */

export type Sample = { t: number; logN: number; tavgF: number; trefF: number };

export function sample(s: PlantState): Sample {
  const r = readings(s);
  return { t: s.t, logN: Math.log10(Math.max(1e-11, s.n)), tavgF: cToF(r.tavg), trefF: cToF(r.tref) };
}

/** Power axis: ten decades, 10⁻¹⁰ to above full power. */
export const LOG_MIN = -10;
/** Decade labels for the power axis. */
export const decadeLabel = (d: number) => (d === 0 ? "100%" : `${sci(Math.pow(10, d), 0).replace("1×", "")}`);
export const LOG_MAX = 0.3;
export const yLog = (logN: number, top: number, height: number) => top + height * (1 - (Math.max(LOG_MIN, Math.min(LOG_MAX, logN)) - LOG_MIN) / (LOG_MAX - LOG_MIN));

/** Temperature axis: at least 10 °F tall, centred on what the window holds. */
export function tempRange(samples: readonly Sample[]) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of samples) {
    lo = Math.min(lo, x.tavgF, x.trefF);
    hi = Math.max(hi, x.tavgF, x.trefF);
  }
  if (!Number.isFinite(lo)) return { lo: 550, hi: 590 };
  const mid = (lo + hi) / 2;
  const half = Math.max(5, (hi - lo) / 2 + 1);
  return { lo: mid - half, hi: mid + half };
}

/** One line a screen reader (and the audit) can read the whole board from. */
export function statusLine(s: PlantState) {
  const r = readings(s);
  return [
    `power ${fmtPower(r.pr)}`,
    `thermal ${Math.round(r.thermalMW)} MW`,
    `SUR ${fmtSur(r.sur)}`,
    `source range ${fmtCps(r.srCps)}`,
    `Tavg ${fmtF(r.tavg)}`,
    `Tref ${fmtF(r.tref)}`,
    `pressurizer ${Math.round(r.pzrPsig)} psig`,
    `level ${r.pzrLevel.toFixed(1)} %`,
    `steam ${Math.round(r.steamPsig)} psig`,
    `turbine ${r.loadPct.toFixed(1)} %`,
    `banks ${r.banks.map((b) => Math.round(b)).join("/")}`,
    `boron ${Math.round(r.boronPpm)} ppm`,
    `xenon ${Math.round(r.xenonPcm)} pcm`,
    s.trip ? `tripped: ${s.trip.cause}` : "not tripped",
  ].join("; ");
}
