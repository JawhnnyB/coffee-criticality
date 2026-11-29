/**
 * A real-time model of a GE BWR/4, sized to Peach Bottom 2 (3293 MWt), the plant whose 1977 turbine trip tests
 * became the OECD/NEA benchmark. Same kinetics, decay heat and poisons as the PWR (core.ts); everything around the
 * core is the boiling plant's own.
 *
 * - Core: six-group kinetics (Keepin's U-235 shape scaled to Peach Bottom's end-of-cycle β = 0.5526 %, prompt
 *   lifetime 45 µs). Feedback from Doppler and core voids. Voids from the Zuber–Findlay drift-flux model along a
 *   cosine-heated channel, with textbook constants (C₀ = 1.13, V_gj from the Zuber correlation): at the TT2 test
 *   point it gives 0.312 average void against the benchmark's 0.304, without fitting.
 * - Vessel: vapor and liquid kept apart. Steam mass, liquid mass and liquid enthalpy are the states; dome pressure
 *   is where the steam fills the room the liquid leaves. The core makes steam from its heat less what it takes to
 *   bring the inlet water to saturation; the liquid in the boiling region re-saturates as pressure moves, the
 *   bulk liquid does not (it is the core inlet, so pressure and feedwater set the subcooling). That split is what
 *   lets a closed valve pressurize the vessel in a second, as Peach Bottom's did. Steam under the surface sets the
 *   water level: shrink and swell. Feedwater temperature follows turbine extraction steam.
 * - Steam lines: five sections, each with the steam's inertia and compressibility, so a closing valve sends a
 *   pressure wave back to the vessel at the speed of sound, as Peach Bottom's instruments saw.
 * - Controls: the EHC pressure regulator on the turbine control valves and bypass valves; three-element
 *   feedwater; recirculation pump speed setting core flow, down to natural circulation; control rods by notch.
 * - Protection: scrams on IRM and APRM flux (setdown in Startup, flow-biased in Run), high dome pressure, low
 *   level (L3), turbine stop valve closure above 30 %, MSIV closure; SRVs; HPCI and RCIC at L2; recirculation pump
 *   trip at L2 or high pressure; feed pumps and turbine trip at L8; rod blocks.
 *
 * Left out: the thermal-hydraulic instability (density-wave oscillations) at high power and low flow, which the
 * power-flow map only marks; spatial flux; the subcooled downcomer's separate inventory; containment.
 * Teaching model. Not a plant simulator of record and not a procedure.
 *
 * Sources (tags in the comments below; the full list with what each gave is in docs/facts.md):
 *   [PB2], [TT2], [NEA TT]  OECD/NEA BWR Turbine Trip Benchmark, Vol. I: Final Specifications, NEA/NSC/DOC(2001)1
 *                           (Peach Bottom 2 design data, kinetics, SRVs, scram timing, the TT2 test conditions)
 *   [PB2TS]                 Peach Bottom technical specifications, NRC ML20003E147 (APRM, IRM, stop valve, MSIV)
 *   [GE 3.1], [GE 3.2]      NRC GE BWR/4 Technology Manual R-304B: 3.1 Reactor Vessel Instrumentation (ML11258A315),
 *   [GE 5.2]                3.2 Electro-Hydraulic Control (ML11258A317), 5.2 Intermediate Range Monitor (ML11258A331)
 *   [GE A4.3]               NRC GE Advanced Technology Manual 4.3, Power Oscillations (ML14140A074)
 *   [BWRCOEF]               operating-BWR Doppler and void coefficients as quoted in US patent 5,812,621
 *   (typical)               a representative size, not one plant's number; listed in docs/decisions-pending.md
 */

import { KEEPIN_U235, POISON, STEPS_OUT, integralWorthInserted, poisonEquilibrium, type PoisonState } from "../academy/physics";
import { decayFor, decayStep, kineticsStepWith, poisonStep, precursorsWith, scaleGroups } from "./core";
import { DECAY_GROUPS, DECAY_TOTAL } from "./decay";
import { mpaToPsig, psigToMPa } from "./steam";
import { hLiquid, sat, tLiquid } from "./water";

/* ------------------------------------------------------------------ design */

export const BWR = {
  coreMW: 3293, // Peach Bottom 2 rated [PB2]
  flowKgS: 12915, // rated core flow [PB2]
  steamKgS: 1686, // rated steam flow [PB2]
  fwC: 191.2, // rated feedwater temperature [PB2]
  domeMPa: 7.033, // rated dome pressure, 1020 psia [PB2]
  turbineMPa: 6.653, // rated turbine inlet, 965 psia [PB2]
  coreDpMPa: 0.1, // core pressure above the dome at rated, 1035 vs 1020 psia [PB2]
  mwe: 1098, // [PB2]
  directGamma: 0.02, // fission power deposited straight in the coolant [NEA TT]
  pumpMW: 8, // two recirculation pumps' heat at rated speed (typical)
  bypassFlow: 0.12, // core flow through the bypass region, not the channels (typical)
  flowAreaM2: 7.5, // channel flow area, 764 bundles (typical)
  heatedM: 3.66, // active fuel length [PB2]
  C0: 1.13, // Zuber–Findlay distribution parameter
  Vgj: 0.173, // drift velocity, m/s: 1.41 (σgΔρ/ρf²)^¼ at 7 MPa
  voidTau: 0.4, // s, voids growing with power or falling pressure: bubble transit (typical)
  collapseTau: 0.1, // s, voids collapsing in place when pressure rises (typical)
  /** Superheated bulk liquid flashes to steam over about this long, s (typical). */
  flashTau: 2,
  /** Vessel and internals follow the water temperature with this time constant, s (typical). */
  metalTau: 120,
  tFuelFull: 600, // volume-average fuel temperature at rated, °C (typical)
  fuelMJK: 60, // UO₂ (~163 t) and cladding, MJ/K
  vesselM3: 520, // fluid volume, 518 m³ plus jet pumps [NEA TT]
  upperM3: 20, // two-phase volume above the core: plenum, standpipes, separators (typical)
  domeM3: 200, // steam above normal water level (typical)
  levelAreaM2: 22, // free surface area at normal level (typical)
  metalMJK: 450, // vessel and internals in contact with the water (typical)
  lineM: 140, // steam line length to the turbine; TT2's wave took ~0.33 s to come back (typical)
  lineAreaM2: 1.13, // four lines (typical)
  soundMS: 490, // speed of sound in saturated steam near 7 MPa
};
const CORE_M3 = BWR.flowAreaM2 * BWR.heatedM;
const W_RATED = BWR.steamKgS;
const P_LINE_RATED = BWR.turbineMPa * 1e6;
/** Steam line friction, Pa per (kg/s)²: the rated 0.38 MPa drop from dome to turbine at rated steam flow. */
const K_LINE = ((BWR.domeMPa - BWR.turbineMPa) * 1e6) / (W_RATED * W_RATED);
/** The steam line in five sections: each has inertance Δx/A and capacitance A·Δx/c²; friction split evenly. */
export const LINE_NODES = 5;
const SEG_I = BWR.lineM / LINE_NODES / BWR.lineAreaM2;
const SEG_C = ((BWR.lineM / LINE_NODES) * BWR.lineAreaM2) / (BWR.soundMS * BWR.soundMS);
const SEG_K = K_LINE / LINE_NODES;

/** Kinetics: Keepin's U-235 group shape, scaled to Peach Bottom 2's end-of-cycle-2 β_eff; prompt lifetime 45.085 µs. [NEA TT] */
export const BWR_GROUPS = scaleGroups(KEEPIN_U235, 0.005526);
export const BWR_LAMBDA = 4.5085e-5;

/** Reactivity coefficients quoted for operating BWRs: Doppler −1.6×10⁻⁵ Δk/k per °C, voids −7×10⁻⁴ Δk/k per % void. [BWRCOEF] */
export const BCOEF = { dopplerPcmK: -1.6, voidPcmPct: -70 };

/** Control rods: eight groups pulled in sequence, 24 notches (6 in each) per group. Worths typical, pcm. */
export const ROD_GROUPS = [3000, 2500, 2000, 1600, 1200, 900, 700, 600] as const;
export const NOTCHES = 24;
export const ROD_TOTAL = ROD_GROUPS.length * NOTCHES;
/** Rod drive speed while held (about a notch every 2 s), and the scram: rods start 0.12 s after the signal and are full in at ~3.1 s. [NEA TT] */
export const RODS = { notchPerS: 0.5, scramDelay: 0.12, scramFullS: 3.08 };

/** Core reactivity, rods all out, hot, no voids, no xenon, samarium at equilibrium: +6900 pcm (typical). Rods all in: −5600 pcm. */
const RHO_ARO = 6900;
const RHO_CORE0 = RHO_ARO + POISON.smEqPcm;

/** EHC pressure regulator [GE 3.2]: holds turbine inlet pressure at 920 psig plus a droop that reaches rated steam flow at Peach Bottom's 965 psia. */
export const EHC = { setPsig: 920, bandPsi: mpaToPsig(BWR.turbineMPa) - 920, loadLimit: 1.05, bypassCap: 0.25, tcvTau: 0.15, tsvCloseS: 0.1, bypassTau: 0.3 };

/** Safety/relief valves: 11 valves of 49.13 kg/s [NEA TT]; relief lift 1105 psig, reseat 1080 psig (typical). */
export const SRV = { count: 11, kgS: 49.13, openPsig: 1105, closePsig: 1080 };

/** Vessel setpoints [GE 3.1]: levels in inches above instrument zero, pressures in psig. */
export const SETPOINT = {
  levelNormal: 37,
  L8: 56.5,
  L7: 40.5,
  L4: 33.5,
  L3: 12.5,
  L2: -38,
  L1: -132.5,
  scramPsig: 1043,
  pressAlarmPsig: 1025,
  rptPsig: 1120,
  msivLowPsig: 850, // Run mode main steam line low pressure isolation [PB2TS]
};

/** Neutron monitoring: APRM flow-biased scram 0.66W + 54 % and rod block 0.66W + 42 %, Startup setdown scram 15 % [PB2TS]; the 120 % clamp and
 * the 12 % setdown rod block are typical. IRM scram 120/125, rod block 108/125, downscale 5/125, ten ranges half a decade apart [GE 5.2]. */
export const NM = {
  scramSlope: 0.66,
  scramOffset: 54,
  scramMax: 120,
  blockOffset: 42,
  setdownScram: 15,
  setdownBlock: 12,
  irmScram: 120,
  irmBlock: 108,
  irmDown: 5,
  /** IRM range 10 reads 125/125 at 40 % (its 120/125 trip is 38.4 %) and each range is half a decade below the next. */
  irmFull10: 0.4,
  srmCpsPerN: 3.3e10,
  runMinApm: 5,
  tsvBypass: 0.3,
};
export const irmFullScale = (range: number) => NM.irmFull10 / Math.pow(10, (10 - range) / 2);

/** Recirculation: pump speed sets core flow; minimum speed 30 %; 1 %/s; coastdown τ 5 s; natural circulation ~28 % flow near 35 % power. (typical) */
export const RECIRC = { minSpeed: 0.3, maxSpeed: 1.05, ratePerS: 0.01, coastTau: 5, natural: 0.28, naturalAtPower: 0.35 };

/** Feedwater: three-element control on level, steam and feed flow; pumps to 115 % of rated feed; HPCI 5000 gpm and RCIC 600 gpm from the tank at 40 °C. (typical) */
export const FEED = { kpPerIn: 10, kiPerInS: 0.1, maxFrac: 1.15, tau: 2, tempTau: 120, condensateC: 40, hpciKgS: 315 + 38, injectC: 40 };

/** Feedwater temperature with turbine steam fraction x: 40 °C with no extraction, 169.2 °C at TT2's 62 %, 191.2 °C at rated. */
export const fwTempFor = (x: number) => FEED.condensateC + (BWR.fwC - FEED.condensateC) * Math.pow(Math.max(0, Math.min(1.1, x)), 0.326);

/* ------------------------------------------------------------------- state */

const XE_EQ1 = poisonEquilibrium(1).Xe;
const SM_EQ1 = poisonEquilibrium(1).Sm;
/** Neutron source, so the hot core with every rod in sits near 3×10⁻⁹ (about 100 cps on the SRMs). */
export const BWR_SOURCE = (3e-9 * ((ROD_GROUPS.reduce((a, b) => a + b, 0) - RHO_ARO) / 1e5)) / BWR_LAMBDA;

export type BwrScramCause =
  | "manual"
  | "IRM high flux"
  | "APRM setdown (15 %)"
  | "APRM flow-biased high flux"
  | "reactor pressure high"
  | "reactor water level low (L3)"
  | "turbine stop valve closure"
  | "MSIV closure";

export type BwrState = {
  t: number;
  n: number;
  c: number[];
  dh: number[];
  poison: PoisonState;
  tFuel: number;
  /** Core-average and channel-exit void fraction (lagged). */
  voidCore: number;
  voidExit: number;
  /** Vessel: steam mass (kg), liquid mass (kg), liquid enthalpy (J/kg), metal temperature (°C), dome pressure (Pa). */
  mg: number;
  ml: number;
  hl: number;
  tMetal: number;
  p: number;
  /** Steam line: section pressures (Pa, vessel end first) and the flows into each section (kg/s). */
  lineP: number[];
  lineW: number[];
  /** Pressure at the turbine end (Pa) and flow out of the vessel (kg/s): the line's two ends. */
  pLine: number;
  wLine: number;
  tcv: number;
  bpv: number;
  turbineOnline: boolean;
  turbineTripped: boolean;
  tsvClosing: number | null;
  /** Turbine steam flow (fraction of rated) when the stop valves started to close: the stop-valve scram is bypassed under 30 %. */
  tsvPowerAtTrip: number;
  msiv: number;
  msivClosing: boolean;
  srvOpen: boolean;
  pumpSpeed: number;
  pumpSet: number;
  pumpsTripped: boolean;
  fw: number;
  fwI: number;
  fwTripped: boolean;
  fwTempC: number;
  injecting: boolean;
  rodDemand: number;
  mode: "startup" | "run";
  irmRange: number;
  regSetPsig: number;
  sur: number;
  scram: null | { cause: BwrScramCause; t: number; n: number; pos: number[] };
  /** For the tests: everything into and out of the vessel and fuel, J and kg. */
  eIn: number;
  eOut: number;
  mIn: number;
  mOut: number;
  flows: { fission: number; decay: number; coreFlow: number; steam: number; turbine: number; bypass: number; srv: number; feed: number; inject: number; pumpHeat: number; fc: number };
};

export type BwrInputs = { rods: -1 | 0 | 1 };
export type BwrStepOptions = {
  maxStep?: number;
  /** Test setup only: extra reactivity, pcm. */
  extraPcm?: number;
  freezePoisons?: boolean;
  /** Test setup only: TT2 ran with the stop-valve scram held off and a scram at 0.63 s; this reproduces that. */
  scramAt?: number;
  noTsvScram?: boolean;
};

/* ------------------------------------------------------------- functions */

export const groupPositions = (demand: number) => ROD_GROUPS.map((_, g) => Math.max(0, Math.min(NOTCHES, demand - g * NOTCHES)));

function rodWorth(pos: readonly number[]) {
  return -pos.reduce((a, p, g) => a + integralWorthInserted((p / NOTCHES) * STEPS_OUT, ROD_GROUPS[g]), 0);
}

/** Rod positions now: during a scram they drive in together at the measured speed. */
export function rodPositions(s: BwrState) {
  if (!s.scram) return groupPositions(s.rodDemand);
  const tt = s.t - s.scram.t - RODS.scramDelay;
  const f = tt <= 0 ? 0 : Math.min(1, tt / (RODS.scramFullS - RODS.scramDelay));
  return s.scram.pos.map((p) => Math.max(0, p - f * NOTCHES));
}

let T_REF = 0;

export function bwrReactivity(s: BwrState, extraPcm = 0) {
  const rods = rodWorth(rodPositions(s));
  const doppler = BCOEF.dopplerPcmK * (s.tFuel - T_REF);
  const voids = BCOEF.voidPcmPct * 100 * s.voidCore;
  const xenon = -POISON.xeEqPcm * (s.poison.Xe / XE_EQ1);
  const samarium = -POISON.smEqPcm * (s.poison.Sm / SM_EQ1);
  const total = RHO_CORE0 + rods + doppler + voids + xenon + samarium + extraPcm;
  return { core: RHO_CORE0, rods, doppler, voids, xenon, samarium, extra: extraPcm, total };
}

/** Core flow, kg/s: pump speed, or natural circulation if that is more. */
export function coreFlow(speed: number, heatMW: number) {
  const nat = Math.max(0.05, Math.min(0.4, RECIRC.natural * Math.cbrt(Math.max(0, heatMW) / (RECIRC.naturalAtPower * BWR.coreMW))));
  return BWR.flowKgS * Math.max(speed, nat);
}

/**
 * Drift-flux voids along a channel heated in a cosine, from the inlet enthalpy, heat and flow: equilibrium quality
 * x(z), then α = x / (C₀[x + (1 − x)ρg/ρf] + ρg·V_gj/G), averaged over 20 slices. Returns the core average and exit.
 */
export function voidsFor(heatW: number, flowKgS: number, hIn: number, pCore: number) {
  const s = sat(pCore);
  const wa = Math.max(1, (1 - BWR.bypassFlow) * flowKgS);
  const G = wa / BWR.flowAreaM2;
  const dh = Math.max(0, heatW) / wa;
  const hfg = s.hg - s.hf;
  const r = s.rg / s.rf;
  const drift = (s.rg * BWR.Vgj) / G;
  const alpha = (x: number) => (x <= 0 ? 0 : x / (BWR.C0 * (x + (1 - x) * r) + drift));
  let sum = 0;
  const N = 20;
  for (let i = 0; i < N; i++) {
    const F = (1 - Math.cos((Math.PI * (i + 0.5)) / N)) / 2;
    sum += alpha((hIn + dh * F - s.hf) / hfg);
  }
  const xExit = (hIn + dh - s.hf) / hfg;
  return { core: sum / N, exit: alpha(xExit), xExit: Math.max(0, xExit) };
}

/** Dome pressure where the steam mass fills the room the liquid leaves: ρg(p)·(V − m_l/ρf(p)) = m_g (Newton). */
export function solvePressure(mg: number, ml: number, guess: number) {
  let p = guess;
  const f = (x: number) => {
    const t = sat(x);
    return t.rg * (BWR.vesselM3 - ml / t.rf) - mg;
  };
  for (let i = 0; i < 20; i++) {
    const y = f(p);
    const d = (f(p + 50) - f(p - 50)) / 100;
    const dp = -y / d;
    p = Math.max(2e5, Math.min(1.2e7, p + dp));
    if (Math.abs(dp) < 1e-3) break;
  }
  return p;
}

export function steamUnderSurface(s: Pick<BwrState, "voidCore" | "voidExit">) {
  return s.voidCore * CORE_M3 + s.voidExit * BWR.upperM3;
}

/** Liquid held in the boiling region (core channels and separators): the part that re-saturates as pressure moves. */
const twoPhaseLiquidKg = (s: Pick<BwrState, "voidCore" | "voidExit">, rf: number) => rf * ((1 - s.voidCore) * CORE_M3 + (1 - s.voidExit) * BWR.upperM3);

/** Water level, inches above instrument zero: from the steam volume left above the surface. */
export function bwrLevel(s: BwrState) {
  const t = sat(s.p);
  const dome = BWR.vesselM3 - s.ml / t.rf - steamUnderSurface(s);
  return SETPOINT.levelNormal + (BWR.domeM3 - dome) / BWR.levelAreaM2 / 0.0254;
}

/** Energy held in the vessel's water, steam and metal plus the fuel, J (for the energy check). */
export function bwrStoredEnergy(s: BwrState) {
  const t = sat(s.p);
  return s.ml * (s.hl - s.p / t.rf) + s.mg * t.ug + BWR.metalMJK * 1e6 * s.tMetal + BWR.fuelMJK * 1e6 * s.tFuel;
}

/** Valve flow through an opening (fraction of rated flow at rated turbine inlet pressure), proportional to inlet pressure. */
const valveFlow = (open: number, pLine: number) => open * W_RATED * (pLine / P_LINE_RATED);
const ehcDemand = (pLine: number, setPsig: number) => (mpaToPsig(pLine / 1e6) - setPsig) / EHC.bandPsi;

/* ----------------------------------------------------------------- presets */

type SteadyAsk = { n: number; flow: number; online: boolean; regSetPsig: number; xenon: number | null; mode: "startup" | "run"; irmRange: number; poison?: PoisonState };

function blank(): BwrState {
  return {
    t: 0,
    n: 0,
    c: BWR_GROUPS.map(() => 0),
    dh: DECAY_GROUPS.map(() => 0),
    poison: { I: 0, Xe: 0, Pm: 0, Sm: SM_EQ1 },
    tFuel: 280,
    voidCore: 0,
    voidExit: 0,
    mg: 0,
    ml: 0,
    hl: 0,
    tMetal: 280,
    p: 7e6,
    lineP: Array.from({ length: LINE_NODES }, () => P_LINE_RATED),
    lineW: Array.from({ length: LINE_NODES }, () => 0),
    pLine: P_LINE_RATED,
    wLine: 0,
    tcv: 0,
    bpv: 0,
    turbineOnline: false,
    turbineTripped: false,
    tsvClosing: null,
    tsvPowerAtTrip: 0,
    msiv: 1,
    msivClosing: false,
    srvOpen: false,
    pumpSpeed: RECIRC.minSpeed,
    pumpSet: RECIRC.minSpeed,
    pumpsTripped: false,
    fw: 0,
    fwI: 0,
    fwTripped: false,
    fwTempC: FEED.condensateC,
    injecting: false,
    rodDemand: 0,
    mode: "startup",
    irmRange: 1,
    regSetPsig: EHC.setPsig,
    sur: 0,
    scram: null,
    eIn: 0,
    eOut: 0,
    mIn: 0,
    mOut: 0,
    flows: { fission: 0, decay: 0, coreFlow: 0, steam: 0, turbine: 0, bypass: 0, srv: 0, feed: 0, inject: 0, pumpHeat: 0, fc: 0 },
  };
}

/** Every temperature, void and pressure of a steady plant at power n and core flow, before the rods are set. */
function steady(a: SteadyAsk): BwrState {
  const s = blank();
  s.n = a.n;
  s.c = precursorsWith(BWR_GROUPS, BWR_LAMBDA, a.n);
  s.dh = decayFor(a.n);
  s.mode = a.mode;
  s.irmRange = a.irmRange;
  s.regSetPsig = a.regSetPsig;
  s.turbineOnline = a.online;
  s.pumpSpeed = a.flow;
  s.pumpSet = a.flow;
  if (a.poison) s.poison = { ...a.poison };
  else if (a.xenon !== null) {
    const eq = poisonEquilibrium(a.xenon);
    s.poison = { ...eq, Pm: eq.Pm, Sm: SM_EQ1 };
  }
  const q = a.n * BWR.coreMW * 1e6;
  const pump = BWR.pumpMW * 1e6 * a.flow ** 3;
  const wCore = coreFlow(a.flow, a.n * BWR.coreMW);
  // steam flow, feedwater temperature and line pressure depend on each other: iterate to a fixed point
  let ws = q / 2e6;
  let pLine = P_LINE_RATED;
  let p = BWR.domeMPa * 1e6;
  let tFw = FEED.condensateC;
  for (let k = 0; k < 40; k++) {
    tFw = fwTempFor(a.online ? ws / W_RATED : 0);
    const sd = sat(p);
    ws = (q + pump) / (sd.hg - hLiquid(tFw));
    // line pressure where the regulator's valve opening passes ws
    let lo = 1e6;
    let hi = 1e7;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      const D = Math.max(0, ehcDemand(m, a.regSetPsig));
      const open = a.online ? Math.min(D, EHC.loadLimit) : Math.min(D, EHC.bypassCap);
      if (valveFlow(open, m) < ws) lo = m;
      else hi = m;
    }
    pLine = (lo + hi) / 2;
    p = pLine + K_LINE * ws * ws;
  }
  const D = Math.max(0, ehcDemand(pLine, a.regSetPsig));
  s.tcv = a.online ? Math.min(D, EHC.loadLimit) : 0;
  s.bpv = a.online ? Math.min(Math.max(0, D - EHC.loadLimit), EHC.bypassCap) : Math.min(D, EHC.bypassCap);
  s.pLine = pLine;
  s.wLine = ws;
  s.lineW = Array.from({ length: LINE_NODES }, () => ws);
  s.lineP = Array.from({ length: LINE_NODES }, (_, i) => p - ((i + 1) * K_LINE * ws * ws) / LINE_NODES);
  s.p = p;
  s.fwTempC = tFw;
  s.fw = ws;
  s.fwI = 0;
  const sd = sat(p);
  const hFw = hLiquid(tFw);
  s.hl = sd.hf - (ws / wCore) * (sd.hf - hFw);
  s.tMetal = tLiquid(s.hl);
  const pCore = p + BWR.coreDpMPa * 1e6 * (wCore / BWR.flowKgS) ** 2;
  const v = voidsFor(q, wCore, s.hl, pCore);
  s.voidCore = v.core;
  s.voidExit = v.exit;
  const fission = (1 - DECAY_TOTAL) * q;
  const toFuel = q - BWR.directGamma * fission;
  s.tFuel = sat(pCore).t + toFuel / UA_FUEL;
  // vessel water so the level sits at normal
  const vSteam = BWR.domeM3 + steamUnderSurface(s);
  s.ml = sd.rf * (BWR.vesselM3 - vSteam);
  s.mg = sd.rg * vSteam;
  s.p = solvePressure(s.mg, s.ml, p);
  const turbine = valveFlow(s.tcv, pLine);
  s.flows = { fission, decay: q - fission, coreFlow: wCore, steam: ws, turbine, bypass: valveFlow(s.bpv, pLine), srv: 0, feed: ws, inject: 0, pumpHeat: pump, fc: toFuel };
  return s;
}

/** Fuel-to-coolant conductance, W/K: rated heat into the fuel over the rated fuel-to-saturation difference. */
const UA_FUEL = (() => {
  const q = BWR.coreMW * 1e6;
  const toFuel = q - BWR.directGamma * (1 - DECAY_TOTAL) * q;
  return toFuel / (BWR.tFuelFull - sat(BWR.domeMPa * 1e6 + BWR.coreDpMPa * 1e6).t);
})();

/** Rod demand (notches along the sequence) at which this state is exactly critical. */
export function criticalRodDemand(s: BwrState) {
  const probe = { ...s, scram: null };
  let lo = 0;
  let hi = ROD_TOTAL;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    probe.rodDemand = m;
    if (bwrReactivity(probe).total < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** Hot standby: every rod in, 920 psig held by the bypass valves, pumps at minimum speed, xenon-free. */
export function bwrPresetShutdown(): BwrState {
  const s = steady({ n: 0, flow: RECIRC.minSpeed, online: false, regSetPsig: EHC.setPsig, xenon: null, mode: "startup", irmRange: 1 });
  s.rodDemand = 0;
  const rho = bwrReactivity(s).total / 1e5;
  const n = (-BWR_SOURCE * BWR_LAMBDA) / rho;
  s.n = n;
  s.c = precursorsWith(BWR_GROUPS, BWR_LAMBDA, n);
  s.dh = decayFor(n);
  return s;
}

/** Critical and heating at 1 %: bypass valves carry the steam, pumps at minimum, IRMs on range 8. */
export function bwrPresetHeating(): BwrState {
  const s = steady({ n: 0.01, flow: RECIRC.minSpeed, online: false, regSetPsig: EHC.setPsig, xenon: null, mode: "startup", irmRange: 8 });
  s.rodDemand = criticalRodDemand(s);
  return s;
}

/** Rated: 3293 MWt, 100 % flow, mode switch in Run, equilibrium xenon, rods where the core is just critical. */
export function bwrPresetFull(): BwrState {
  const s = steady({ n: 1, flow: 1, online: true, regSetPsig: EHC.setPsig, xenon: 1, mode: "run", irmRange: 10 });
  s.rodDemand = criticalRodDemand(s);
  return s;
}

/** Test setup: Peach Bottom 2 just before TT2 — 2030 MWt (61.65 %), 10445 kg/s, 6.798 MPa dome [TT2]. */
export function bwrPresetTT2(): BwrState {
  // regulator setpoint chosen so the dome sits at the measured 6.798 MPa
  let lo = 850;
  let hi = 1000;
  let s = steady({ n: 0.6165, flow: 10445 / BWR.flowKgS, online: true, regSetPsig: 920, xenon: 0.6165, mode: "run", irmRange: 10 });
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    s = steady({ n: 0.6165, flow: 10445 / BWR.flowKgS, online: true, regSetPsig: m, xenon: 0.6165, mode: "run", irmRange: 10 });
    if (s.p < 6.798e6) lo = m;
    else hi = m;
  }
  s.rodDemand = criticalRodDemand(s);
  return s;
}

/**
 * The rod line through the plant's present state: with the rods (and xenon) where they are now, the steady power
 * the core settles at for each core flow. This is the line a BWR operator moves along with the recirculation pumps.
 */
export function rodLine(s: BwrState, flows: readonly number[] = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.05]) {
  return flows.map((f) => {
    let lo = 0.001;
    let hi = 1.4;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      const t = steady({ n: m, flow: f, online: s.turbineOnline && !s.turbineTripped, regSetPsig: s.regSetPsig, xenon: null, mode: s.mode, irmRange: s.irmRange, poison: s.poison });
      t.rodDemand = s.rodDemand;
      if (bwrReactivity(t).total > 0) lo = m;
      else hi = m;
    }
    return { flow: f, power: (lo + hi) / 2 };
  });
}

/** The high-power, low-flow corner of the map where BWR cores can oscillate (density waves). Marked, not modeled. Drawn as the
 * corner above the 80 % rod line below 45 % flow: GE SIL-380 has the operator insert rods to the 80 % rod line after a
 * recirculation pump trip lands there [GE A4.3]. The exact region boundaries are plant-specific (typical). */
export const inStabilityRegion = (powerPct: number, flowPct: number) => flowPct < 45 && powerPct > 30 + 0.75 * flowPct - 10;

{
  // Doppler reference: fuel at the saturation temperature of the 920 psig hot standby
  T_REF = sat(psigToMPa(EHC.setPsig) * 1e6).t;
}
export const bwrFeedbackReference = () => T_REF;

/* --------------------------------------------------------------- readings */

export function bwrReadings(s: BwrState) {
  const level = bwrLevel(s);
  const rho = bwrReactivity(s);
  const flowPct = (100 * s.flows.coreFlow) / BWR.flowKgS || (100 * coreFlow(s.pumpSpeed, s.n * BWR.coreMW)) / BWR.flowKgS;
  const irm = (125 * s.n) / irmFullScale(s.irmRange);
  const sd = sat(s.p);
  return {
    aprm: s.n * 100,
    thermalMW: (s.flows.fission + s.flows.decay) / 1e6,
    decayMW: s.flows.decay / 1e6,
    sur: s.sur,
    period: Math.abs(s.sur) < 1e-3 ? Infinity : 26.06 / s.sur,
    srmCps: s.mode === "run" ? null : Math.max(0.1, Math.min(1e6, NM.srmCpsPerN * s.n)),
    irm,
    irmRange: s.irmRange,
    domePsig: mpaToPsig(s.p / 1e6),
    domeMPa: s.p / 1e6,
    throttlePsig: mpaToPsig(s.pLine / 1e6),
    level,
    coreFlowPct: flowPct,
    pumpSpeedPct: s.pumpSpeed * 100,
    pumpSetPct: s.pumpSet * 100,
    voidPct: s.voidCore * 100,
    exitQuality: voidsFor(s.flows.fc + BWR.directGamma * s.flows.fission, s.flows.coreFlow || 1, s.hl, s.p).xExit,
    subcoolingKJ: (sd.hf - s.hl) / 1000,
    tFuel: s.tFuel,
    tSat: sd.t,
    steamPct: (100 * s.flows.steam) / W_RATED,
    feedPct: (100 * s.flows.feed) / W_RATED,
    fwTempC: s.fwTempC,
    turbinePct: (100 * s.flows.turbine) / W_RATED,
    bypassPct: (100 * s.flows.bypass) / W_RATED,
    mwe: (BWR.mwe * s.flows.turbine) / W_RATED,
    srvOpen: s.srvOpen,
    rho,
    positions: rodPositions(s),
    rodDemand: s.rodDemand,
    xenonPcm: rho.xenon,
    aprmScramPct: Math.min(NM.scramMax, NM.scramSlope * flowPct + NM.scramOffset),
    aprmBlockPct: NM.scramSlope * flowPct + NM.blockOffset,
  };
}
export type BwrReadings = ReturnType<typeof bwrReadings>;

/** Rod group and notch the sequence has reached, for the board: "group 3, position 10" (positions 00–48 in 2s). */
export function rodCursor(demand: number) {
  const g = Math.min(ROD_GROUPS.length - 1, Math.floor(Math.min(demand, ROD_TOTAL - 1e-9) / NOTCHES));
  const notch = Math.max(0, Math.min(NOTCHES, demand - g * NOTCHES));
  return { group: g + 1, position: Math.round(notch) * 2 };
}

function scramCheck(s: BwrState, r: BwrReadings, opts: BwrStepOptions): BwrScramCause | null {
  if (s.mode === "startup" && r.irm > NM.irmScram) return "IRM high flux";
  if (s.mode === "startup" && r.aprm > NM.setdownScram) return "APRM setdown (15 %)";
  if (s.mode === "run" && r.aprm > r.aprmScramPct) return "APRM flow-biased high flux";
  if (r.domePsig > SETPOINT.scramPsig) return "reactor pressure high";
  if (r.level < SETPOINT.L3) return "reactor water level low (L3)";
  if (s.mode === "run" && s.msiv < 0.9) return "MSIV closure";
  void opts;
  return null;
}

/** Why rod withdrawal is blocked, or null. */
export function bwrRodBlock(s: BwrState): string | null {
  if (s.scram) return "Scram in";
  const r = bwrReadings(s);
  if (s.mode === "startup") {
    if (r.irm > NM.irmBlock) return "IRM upscale (108/125): range up";
    if (s.irmRange > 1 && r.irm < NM.irmDown) return "IRM downscale (5/125): range down";
    if (r.aprm > NM.setdownBlock) return "APRM setdown rod block (12 %)";
  } else if (r.aprm > r.aprmBlockPct) return "APRM flow-biased rod block";
  if (s.rodDemand >= ROD_TOTAL) return "All rods out";
  return null;
}

/* ----------------------------------------------------------------- actions */

export type BwrAction =
  | { kind: "scram" }
  | { kind: "reset" }
  | { kind: "mode"; to: "startup" | "run" }
  | { kind: "irm"; step: 1 | -1 }
  | { kind: "flow"; set: number }
  | { kind: "tripPumps" }
  | { kind: "startPumps" }
  | { kind: "sync" }
  | { kind: "tripTurbine" }
  | { kind: "pressureSet"; psig: number }
  | { kind: "resetFeed" };

export function bwrAct(s: BwrState, a: BwrAction): string | null {
  const r = bwrReadings(s);
  switch (a.kind) {
    case "scram":
      if (!s.scram) doScram(s, "manual");
      return null;
    case "reset": {
      if (!s.scram) return "No scram to reset.";
      if (s.t - s.scram.t < RODS.scramFullS) return "Rods still driving in.";
      if (r.level < SETPOINT.L3) return "Level is below L3; the scram signal is still in.";
      if (r.domePsig > SETPOINT.scramPsig) return "Pressure is above the scram setpoint.";
      s.scram = null;
      s.rodDemand = 0;
      return null;
    }
    case "mode":
      if (a.to === "run" && r.aprm < NM.runMinApm) return `APRMs below ${NM.runMinApm} % (downscale): stay in Startup.`;
      s.mode = a.to;
      if (a.to === "run") s.irmRange = 10;
      return null;
    case "irm":
      if (s.mode === "run") return "IRMs are bypassed in Run.";
      s.irmRange = Math.max(1, Math.min(10, s.irmRange + a.step));
      return null;
    case "flow":
      if (s.pumpsTripped) return "Recirculation pumps are tripped.";
      s.pumpSet = Math.max(RECIRC.minSpeed, Math.min(RECIRC.maxSpeed, a.set));
      return null;
    case "tripPumps":
      s.pumpsTripped = true;
      return null;
    case "startPumps":
      if (!s.pumpsTripped) return "Pumps are running.";
      s.pumpsTripped = false;
      s.pumpSet = RECIRC.minSpeed;
      return null;
    case "sync":
      if (s.turbineOnline && !s.turbineTripped) return "Turbine is online.";
      if (s.flows.steam < 0.05 * W_RATED) return "Not enough steam to roll the turbine (5 %).";
      if (r.level > SETPOINT.L8) return "Level above L8: turbine trip still in.";
      s.turbineOnline = true;
      s.turbineTripped = false;
      s.tsvClosing = null;
      return null;
    case "tripTurbine":
      if (!s.turbineOnline || s.turbineTripped) return "Turbine is not online.";
      tripTurbine(s);
      return null;
    case "pressureSet":
      s.regSetPsig = Math.max(800, Math.min(1000, a.psig));
      return null;
    case "resetFeed":
      if (!s.fwTripped) return "Feed pumps are running.";
      if (r.level > SETPOINT.L8) return "Level above L8: the trip is still in.";
      s.fwTripped = false;
      s.fwI = 0;
      return null;
  }
}

function doScram(s: BwrState, cause: BwrScramCause) {
  s.scram = { cause, t: s.t, n: s.n, pos: groupPositions(s.rodDemand) };
}

function tripTurbine(s: BwrState) {
  s.turbineTripped = true;
  s.tsvClosing = s.t;
  s.tsvPowerAtTrip = s.flows.turbine / W_RATED;
}

/* -------------------------------------------------------------------- step */

export function stepBwr(s: BwrState, inp: BwrInputs, dt: number, opts: BwrStepOptions = {}): BwrState {
  const maxStep = Math.min(opts.maxStep ?? 0.02, 0.02); // the steam line's sound waves need a step well under Δx/c (57 ms)
  let left = dt;
  while (left > 1e-12) {
    const omega = Math.abs(s.sur) / 26.06;
    let h = Math.min(maxStep, left, omega > 1e-6 ? 0.004 / omega : maxStep);
    if (s.scram && s.t - s.scram.t < RODS.scramFullS + 0.5) h = Math.min(h, 0.005);
    if (s.tsvClosing !== null && s.t - s.tsvClosing < 3) h = Math.min(h, 0.005);
    h = Math.max(h, Math.min(left, 1e-5));
    sub(s, inp, h, opts);
    left -= h;
  }
  return s;
}

function sub(s: BwrState, inp: BwrInputs, h: number, opts: BwrStepOptions) {
  if (opts.scramAt !== undefined && !s.scram && s.t >= opts.scramAt) doScram(s, "manual");

  /* rods */
  if (!s.scram) {
    let v = 0;
    if (inp.rods === -1) v = -RODS.notchPerS;
    else if (inp.rods === 1 && !bwrRodBlock(s)) v = RODS.notchPerS;
    s.rodDemand = Math.max(0, Math.min(ROD_TOTAL, s.rodDemand + v * h));
  }

  /* recirculation */
  if (s.pumpsTripped) s.pumpSpeed -= (s.pumpSpeed / RECIRC.coastTau) * h;
  else {
    const step = RECIRC.ratePerS * h;
    s.pumpSpeed += Math.max(-step, Math.min(step, s.pumpSet - s.pumpSpeed));
    if (s.pumpSpeed < RECIRC.minSpeed) s.pumpSpeed = Math.min(RECIRC.minSpeed, s.pumpSpeed + RECIRC.ratePerS * h * 5);
  }

  /* kinetics */
  const rho = bwrReactivity(s, opts.extraPcm ?? 0).total / 1e5;
  const n0 = s.n;
  s.n = Math.max(1e-14, kineticsStepWith(BWR_GROUPS, BWR_LAMBDA, n0, s.c, rho, h, BWR_SOURCE));
  s.sur += (26.06 * (Math.log(s.n / n0) / h) - s.sur) * Math.min(1, h / 1.0);

  const decay = decayStep(s.dh, s.n, h);
  if (!opts.freezePoisons) poisonStep(s.poison, s.n, h);

  /* heat */
  const fission = BWR.coreMW * 1e6 * (1 - DECAY_TOTAL) * s.n;
  const decayW = BWR.coreMW * 1e6 * decay;
  const direct = BWR.directGamma * fission;
  const toFuel = fission - direct + decayW;
  const heatMW = (fission + decayW) / 1e6;
  const wCore = coreFlow(s.pumpSpeed, heatMW);
  const pCore = s.p + BWR.coreDpMPa * 1e6 * (wCore / BWR.flowKgS) ** 2;
  const sc = sat(pCore);
  const qFc = UA_FUEL * (s.tFuel - sc.t);
  const pumpHeat = BWR.pumpMW * 1e6 * s.pumpSpeed ** 3;
  const qWater = qFc + direct + pumpHeat;

  /* voids: the core inlet is the bulk liquid */
  const sd = sat(s.p);
  const hFw = hLiquid(s.fwTempC);
  const hInj = hLiquid(FEED.injectC);
  const wInj = s.injecting ? FEED.hpciKgS : 0;
  const v = voidsFor(qFc + direct, wCore, s.hl, pCore);
  // voids grow as bubbles are made and carried up; they collapse in place when the water around them subcools
  const kGrow = Math.min(1, h / BWR.voidTau);
  const kCollapse = Math.min(1, h / BWR.collapseTau);
  s.voidCore += (v.core - s.voidCore) * (v.core < s.voidCore ? kCollapse : kGrow);
  s.voidExit += (v.exit - s.voidExit) * (v.exit < s.voidExit ? kCollapse : kGrow);

  /* steam line, valves and regulator */
  const live = s.turbineOnline && !s.turbineTripped;
  let tsv = 1;
  if (s.turbineTripped && s.tsvClosing !== null) tsv = Math.max(0, 1 - (s.t - s.tsvClosing) / EHC.tsvCloseS);
  // MSIVs (in the first section) close over 4 s once isolated
  if (s.msivClosing) s.msiv = Math.max(0, s.msiv - h / 4);
  // flows from the old pressures, then pressures from the new flows (symplectic: the wave neither grows nor dies numerically)
  for (let i = 0; i < LINE_NODES; i++) {
    const up = i === 0 ? s.p : s.lineP[i - 1];
    const k = i === 0 ? SEG_K / Math.max(0.02, s.msiv) ** 2 : SEG_K;
    // friction taken implicitly (linearized), so a nearly closed MSIV cannot make the step unstable
    if (i === 0 && s.msiv <= 0) s.lineW[0] = 0;
    else s.lineW[i] = (s.lineW[i] + ((up - s.lineP[i]) / SEG_I) * h) / (1 + (h * k * Math.abs(s.lineW[i])) / SEG_I);
  }
  for (let i = 0; i < LINE_NODES - 1; i++) s.lineP[i] = Math.max(1e5, s.lineP[i] + ((s.lineW[i] - s.lineW[i + 1]) / SEG_C) * h);
  // The turbine end is solved implicitly with the regulator and both valves: the regulator acts on this small
  // volume, a loop far faster than the step, so an explicit update would ring.
  const at = Math.min(1, h / EHC.tcvTau);
  const ab = Math.min(1, h / EHC.bypassTau);
  const valves = (pT: number) => {
    const Dp = Math.max(0, ehcDemand(pT, s.regSetPsig));
    const tT = live ? Math.min(Dp, EHC.loadLimit) : 0;
    const bT = Math.min(EHC.bypassCap, Math.max(0, Dp - tT));
    const ot = s.tcv + (tT - s.tcv) * at;
    const ob = s.bpv + (bT - s.bpv) * ab;
    return { ot, ob, w: valveFlow(ot * tsv + ob, pT) };
  };
  const pN0 = s.lineP[LINE_NODES - 1];
  const wIn = s.lineW[LINE_NODES - 1];
  let pT = pN0;
  for (let i = 0; i < 30; i++) {
    const f = (x: number) => (SEG_C * (x - pN0)) / h - (wIn - valves(x).w);
    const y = f(pT);
    const d = (f(pT + 20) - f(pT - 20)) / 40;
    const dp = -y / d;
    pT = Math.max(1e5, pT + dp);
    if (Math.abs(dp) < 1e-3) break;
  }
  const vv = valves(pT);
  s.tcv = vv.ot;
  s.bpv = vv.ob;
  s.lineP[LINE_NODES - 1] = pT;
  const wTurb = valveFlow(s.tcv * tsv, pT);
  const wByp = valveFlow(s.bpv, pT);
  s.pLine = pT;
  s.wLine = s.lineW[0];

  /* SRVs on the vessel */
  const domePsig = mpaToPsig(s.p / 1e6);
  if (domePsig > SRV.openPsig) s.srvOpen = true;
  else if (domePsig < SRV.closePsig) s.srvOpen = false;
  const wSrv = s.srvOpen ? SRV.count * SRV.kgS * (s.p / (BWR.domeMPa * 1e6)) : 0;

  /* feedwater: three-element control */
  const level = bwrLevel(s);
  const err = SETPOINT.levelNormal - level;
  const demandRaw = s.wLine + FEED.kpPerIn * err + s.fwI;
  const demand = Math.max(0, Math.min(FEED.maxFrac * W_RATED, demandRaw));
  if (demand === demandRaw) s.fwI += FEED.kiPerInS * err * h;
  s.fw += ((s.fwTripped ? 0 : demand) - s.fw) * Math.min(1, h / FEED.tau);
  s.fwTempC += ((fwTempFor(wTurb / W_RATED) - s.fwTempC) / FEED.tempTau) * h;
  if (level < SETPOINT.L2) s.injecting = true;
  if (level > SETPOINT.L8) s.injecting = false;

  /* steam made: core heat less what brings the inlet water to saturation; superheated bulk liquid flashes */
  const hfg = sd.hg - sd.hf;
  const qMetal = ((BWR.metalMJK * 1e6) / BWR.metalTau) * (s.tMetal - tLiquid(s.hl));
  let gen = (qWater - wCore * (sd.hf - s.hl)) / hfg;
  if (s.hl > sd.hf) gen += (s.ml * (s.hl - sd.hf)) / (hfg * BWR.flashTau);
  const wOut = s.wLine + wSrv;
  // implicit pressure step: the boiling region's liquid re-saturates with the new pressure (k = m_tp·dhf/dp / hfg)
  const k = (twoPhaseLiquidKg(s, sd.rf) * sd.dhf) / hfg;
  const mg0 = s.mg + (gen - wOut) * h;
  const ml0 = s.ml + (s.fw + wInj - gen) * h;
  const pOld = s.p;
  let pNew = pOld;
  for (let i = 0; i < 20; i++) {
    const g = (x: number) => {
      const t = sat(x);
      const moved = k * (x - pOld);
      return t.rg * (BWR.vesselM3 - (ml0 + moved) / t.rf) - (mg0 - moved);
    };
    const y = g(pNew);
    const d = (g(pNew + 50) - g(pNew - 50)) / 100;
    const dp = -y / d;
    pNew = Math.max(2e5, Math.min(1.2e7, pNew + dp));
    if (Math.abs(dp) < 1e-3) break;
  }
  const moved = k * (pNew - pOld);
  s.mg = mg0 - moved;
  // liquid energy: core heat, feed and injection, the steam it gives up, metal, and the re-saturation latent heat
  const hl0 = s.hl;
  const genTotal = gen - moved / h;
  const dE = qWater + qMetal + s.fw * (hFw - hl0) + wInj * (hInj - hl0) - genTotal * (sd.hg - hl0);
  s.ml = ml0 + moved;
  // enthalpy form: the liquid also takes the pressure work V·dp
  s.hl = hl0 + (dE * h + (s.ml / sd.rf) * (pNew - pOld)) / Math.max(1, s.ml);
  s.p = pNew;
  s.tMetal -= (qMetal / (BWR.metalMJK * 1e6)) * h;
  s.tFuel += ((toFuel - qFc) / (BWR.fuelMJK * 1e6)) * h;
  s.mIn += (s.fw + wInj) * h;
  s.mOut += wOut * h;
  s.eIn += (fission + decayW + pumpHeat + s.fw * hFw + wInj * hInj) * h;
  s.eOut += wOut * sd.hg * h;

  s.flows = { fission, decay: decayW, coreFlow: wCore, steam: s.wLine, turbine: wTurb, bypass: wByp, srv: wSrv, feed: s.fw, inject: wInj, pumpHeat, fc: qFc };
  s.t += h;

  /* protection and automatic actions */
  const lv = bwrLevel(s);
  if (lv > SETPOINT.L8) {
    s.fwTripped = true;
    if (s.turbineOnline && !s.turbineTripped) tripTurbine(s);
  }
  if (lv < SETPOINT.L1 || (s.mode === "run" && mpaToPsig(s.pLine / 1e6) < SETPOINT.msivLowPsig && s.msiv > 0)) s.msivClosing = true;
  if (lv < SETPOINT.L2 || mpaToPsig(s.p / 1e6) > SETPOINT.rptPsig) s.pumpsTripped = true;
  if (!s.scram) {
    const r = bwrReadings(s);
    // turbine stop valve closure scrams above 30 % (first-stage pressure); TT2 held it off
    if (!opts.noTsvScram && s.turbineTripped && s.tsvClosing !== null && s.t - s.tsvClosing > EHC.tsvCloseS * 0.15 && s.tsvPowerAtTrip > NM.tsvBypass) doScram(s, "turbine stop valve closure");
    const cause = s.scram ? null : scramCheck(s, r, opts);
    if (cause) doScram(s, cause);
  }
}
