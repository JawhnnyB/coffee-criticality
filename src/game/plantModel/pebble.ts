/**
 * The live pebble bed: China's HTR-10 (Tsinghua INET, 10 MWt), in real time.
 *
 * About 27 000 graphite spheres, each holding thousands of coated fuel particles, sit in a 1.8 m graphite-walled
 * cylinder. Helium at 3 MPa flows down through the bed, 250 °C in and 700 °C out, to a steam generator beside it.
 * Pebbles drain from the bottom, are measured, and either go back in the top or are replaced: the reactor refuels at
 * power and never stops for an outage. What this model is built to show:
 *   - a big negative temperature coefficient that sets the power: cut the helium flow and power falls on its own;
 *   - the 2003 safety demonstration at 3 MW: trip the helium blower with the scram bypassed, and the core shuts itself
 *     down, sits subcritical while the heat soaks into the graphite, comes back critical about an hour later, swings a
 *     few times and settles where the cavity cooling can carry the heat away;
 *   - the rod-withdrawal tests without scram: a rod pulled, power up, the blower tripped, and feedback turns it round;
 *   - the reflector's positive coefficient: the graphite wall warming slowly gives reactivity back;
 *   - decay heat leaving with no pump at all, by conduction and radiation to water panels on the cavity wall.
 *
 * Model:
 *   - six-group kinetics (the Keepin U-235 shape at the benchmark's β = 0.726 %, Λ = 1.68 ms);
 *   - the bed in five layers, top to bottom, each with its pebbles' graphite (the moderator) and their fuel; helium
 *     marches down through them; 13 % of the flow bypasses the bed through the reflector;
 *   - the side, top and bottom graphite reflector as one lump, and the carbon bricks, core barrel and pressure vessel
 *     as another, cooled in operation by the cold helium and always by radiation to the cavity panels at 50 °C;
 *   - heat across the bed by conduction and radiation (rising steeply with temperature), and between layers by
 *     natural convection when the blower stops;
 *   - the ten rods in the side reflector as one bank, the helium blower, the steam generator as the heat sink, xenon,
 *     decay heat, the scrams, and a test switch that bypasses them, as the HTR-10 did for its demonstrations.
 * Everything is in °C, MW, kg/s and cm. Teaching model, not a procedure.
 *
 * Sources (tags in the comments; the list with what each gave is in docs/facts.md):
 *   [TE1694]  IAEA-TECDOC-1694, Evaluation of high temperature gas cooled reactor performance: benchmark analysis
 *             related to the PBMR-400, PBMM, GT-MHR, HTR-10 and the ASTRA critical facility (2013): the HTR-10's
 *             design, flow split, steam generator, reflectors, rods, RCCS; the loss-of-flow and rod-withdrawal tests
 *             without scram; β, Λ and the three temperature coefficients
 *   [TE1382]  IAEA-TECDOC-1382, HTR-10 core physics benchmarks: shutdown systems in the side reflector, multi-pass
 *             fuelling, all pressure vessels at the cold helium temperature
 *   [MCNP]    Nukleonika (2019), control rod worth of the HTR-10 with MCNP6: ten rods 15.87 % Δk/k
 *   [GT-ATWS] Lang & Dong, Nucl. Eng. Des. 271 (2014): an HTR-10 rod withdrawn at 1 cm/s
 *   [KNS2008] Jun et al., KNS 2008, GAMMA analysis of the HTR-10 rod-withdrawal tests: 3.315 MW, 1 mk in 20 s and 5 mk
 *             in 128 s, the circulator tripped at 120 %; measured peaks 149 % at 22 s and 241 % at 30 s, and 25 % at
 *             4200 s on the return
 *   [HU]      Hu et al., safety demonstration tests on the HTR-10: the 2003 blower trip at 3 MW settled near 200 kW
 *   [HTR2008] THERMIX analysis of the 2005 blower trip at full power: the 1230 °C fuel limit of the first phase
 *   [PKBENCH] HTR-10 multiphysics point kinetics benchmark (M&C 2017): fuel 853 °C over moderator 827.6 °C at 10 MW;
 *             only the 25 K between them is used (the model's own core-average temperatures run lower)
 *   (estimate) a rounded estimate where no source gave the number; listed in docs/decisions-pending.md
 */

import { decayFor, decayStep, kineticsStepWith, precursorsWith, scaleGroups } from "./core";
import { DECAY_TOTAL } from "./decay";
import { KEEPIN_U235 } from "../academy/physics";

const HOUR = 3600;

/* ------------------------------------------------------------------ design */

export const HTR = {
  ratedMW: 10, // [TE1694]
  heliumKgS: 4.32, // full-power helium flow [TE1694]
  tInC: 250, // [TE1694]
  tOutC: 700, // [TE1694]
  pressureMPa: 3.0, // [TE1694]
  /** 87 % of the helium cools the bed; 10 % leaks between reflector blocks, 2 % runs down the rod channels, 1 % the discharge tube [TE1694]. */
  bedShare: 0.87,
  cpHe: 5193e-6, // MW·s/(kg·K)
  /** Steam generator: 4.0 MPa, 440 °C, 3.47 kg/s, feed at 104 °C [TE1694]. */
  steamMPa: 4.0,
  steamC: 440,
  feedC: 104,
  /** Fuel temperature limit for the first phase of the HTR-10 [HTR2008]. */
  fuelLimitC: 1230,
  rccsC: 50, // cavity water panels [TE1694]
  pebbles: 27000, // equilibrium core [TE1382]
} as const;

/** Six groups: Keepin's U-235 shape at the benchmark's β = 0.726 % [TE1694]; Λ = 1.68 ms [TE1694]. */
export const HTR_GROUPS = scaleGroups(KEEPIN_U235, 0.00726);
export const HTR_BETA = 0.00726;
export const HTR_LAMBDA = 0.00168;

/**
 * Temperature coefficients at the operating state, pcm per K [TE1694]: the fuel (Doppler) −2.13, the pebbles' graphite
 * moderator −16.2, the graphite reflector +7.71. Reactivity is counted from an isothermal core at 250 °C.
 */
export const COEF = { fuelPcmK: -2.13, modPcmK: -16.2, reflPcmK: 7.71 } as const;
export const T_REF = 250;
/** Rods out, isothermal 250 °C, no xenon: +8500 pcm (estimate), so full power sits critical with the bank about a third in. */
export const RHO0 = 8500;

/* ------------------------------------------------------------------ the bed */

export const NB = 5;
/** Axial power shape, top to bottom: peaked a little above the middle, where the gas is still cool (estimate). */
const SHAPE = [0.85, 1.15, 1.2, 1.0, 0.8];
const SHAPE_SUM = SHAPE.reduce((a, b) => a + b, 0);
export const PROD = SHAPE.map((x) => x / SHAPE_SUM);
const W_RAW = SHAPE.map((x) => x * x);
/** Weights for the nuclear-mean temperatures (flux × importance). */
export const W = W_RAW.map((x) => x / W_RAW.reduce((a, b) => a + b, 0));

export const THERMAL = {
  /** Pebble graphite: 27 000 balls of about 0.2 kg at about 1.6 kJ/kg·K, MJ/K per layer (estimate). */
  bedC: (27000 * 0.2 * 1.6e-3) / NB,
  /** Reflector graphite next to the core (side, top and bottom), MJ/K (estimate, about 40 t of graphite). */
  reflC: 25,
  /** Carbon bricks, core barrel and pressure vessel, MJ/K (estimate). */
  outerC: 40,
  /** Pebble to helium at full flow, MW/K per layer: the moderator sits about 55 K above the gas at full power (estimate). */
  gasG: 0.0364,
  /** Fuel over moderator at full power: 25 K (853 over 827.6 °C) [PKBENCH]. */
  fuelOverModK: 25,
  /** The fuel follows the pebble with a 5 s lag (conduction through the fuel zone; estimate). */
  fuelTau: 5,
  /** Bed conductivity across to the reflector, W/m·K: 1.2 + 4×10⁻⁹ T³ (conduction plus radiation, estimate). */
  kBed: (tC: number) => 1.2 + 4e-9 * (tC + 273.15) ** 3,
  /**
   * Bed to reflector conductance per layer per unit bed conductivity, MW/K per (W/m·K): 8πk·(H/5) for a heated
   * cylinder, times REFL_FIT. REFL_FIT (3) is the model's one fitted number: it sets how fast the core's heat soaks
   * into the graphite wall, and is chosen so that after the blower trip at 3 MW the power comes back near the measured
   * recriticality at 4075 s [TE1694] (the model: reactivity back above zero at 2850 s, fission power back above 1 % of
   * the start at 3850 s). Values of 2–3 cover the top and bottom reflectors and the helium's own convection in the bed.
   */
  reflPerK: (8 * Math.PI * (1.97 / 5) * 1e-6) * 3,
  /** Natural convection between layers when the gas is still, MW/K (estimate). */
  axialG: 0.002,
  /** Bypass helium through the reflector at full flow, MW/K (estimate). */
  bypassG: 0.02,
  /** Reflector to the bricks and vessel, MW/K (estimate). */
  reflOuterG: 0.002,
  /** Cold helium along the barrel and vessel at full flow, MW/K (estimate). */
  outerGasG: 0.01,
  /** Vessel to the cavity panels, MW/K: about 0.2 MW with the vessel near 230 °C, sized to the 200 kW the 2003 test settled at [HU] (estimate). */
  rccsG: 0.0011,
} as const;

/* ------------------------------------------------------------------ hardware */

/**
 * The rod bank: ten rods in the side reflector, 15.87 % Δk/k in all [MCNP], moving at 1 cm/s [GT-ATWS] over 220 cm
 * (estimate), dropping by gravity in about 8 s (estimate).
 */
export const RODS = { stroke: 220, speed: 1, worth: 15870, dropS: 8 } as const;
/** Blower: speed ramps 2 %/s; a trip coasts down with a 10 s time constant (estimates). */
export const BLOWER = { rampPerS: 0.02, coastTau: 10, minSpeed: 0.1 } as const;
/** Steam generator: holds the helium coming back at 250 °C; without feed it stops cooling over about 2 minutes (estimate). */
export const SG = { tau: 120 } as const;
/**
 * Protection (estimates; the HTR-10's own setpoints were not in the sources): scram above 120 % power, a core outlet
 * above 750 °C, a core inlet above 350 °C, or the blower tripped above 5 % power. Rod withdrawal stops at a period
 * under 30 s. The test switch bypasses every automatic trip and the inhibit, as the 2003–2005 demonstrations did.
 */
export const TRIP = { powerFrac: 1.2, outletC: 750, inletC: 350, flowPowerFrac: 0.05, inhibitPeriodS: 30 } as const;
/**
 * Xenon (estimates): saturated xenon would be worth about 2.7 %; full-power flux about 2.5 × 10¹³ (from 2 MW/m³ and the
 * U-235 left in the core), so σφ ≈ 5 × 10⁻⁵/s and full-power xenon is worth about 1.9 %.
 */
export const XE = { gammaI: 0.0639, gammaX: 0.00237, lI: Math.LN2 / (6.57 * HOUR), lX: Math.LN2 / (9.14 * HOUR), sigmaPhi: 5e-5, satPcm: 2700 } as const;
/**
 * Pebble traffic (estimates): 5 g of uranium a ball to 80 GWd/t is 0.4 MWd, so 25 fresh balls a day at 10 MW; at
 * about five passes each, some 125 a day go past the burnup meter.
 */
export const PEBBLES = { freshPerDay: 25, passesPerDay: 125, passes: 5 } as const;
/** Source: about 10 mW with every rod in (estimate). */
export const HTR_SOURCE = (1e-9 * 0.08) / HTR_LAMBDA;

/* ------------------------------------------------------------------ state */

export type HtrScramCause = "manual" | "power above 120 %" | "core outlet above 750 °C" | "core inlet above 350 °C" | "blower tripped at power";

export type HtrState = {
  t: number;
  n: number;
  sur: number;
  c: number[];
  dh: number[];
  xe: { I: number; X: number };
  /** Pebble graphite (moderator) and fuel by layer, top to bottom; reflector; bricks and vessel; °C. */
  tm: number[];
  tf: number[];
  tr: number;
  to: number;
  /** Helium coming back from the steam generator, °C. */
  tIn: number;
  /** Blower speed command and actual, fraction. */
  blowerSet: number;
  blower: number;
  blowerOn: boolean;
  feedOn: boolean;
  /** Rod bank inserted, cm from fully out. */
  rodIn: number;
  bypass: boolean;
  scram: null | { cause: HtrScramCause; t: number; n: number; rodIn: number };
  /** Last step's heat flows, MW, and the helium temperatures. */
  qGas: number;
  qRccs: number;
  tOut: number;
  tBedOut: number;
  pebblesOut: number;
  eIn: number;
  eOut: number;
};

export type HtrInputs = { rods: -1 | 0 | 1; blower: -1 | 0 | 1 };
export type HtrStepOptions = { maxStep?: number; extraPcm?: number; freezePoisons?: boolean };

/* ------------------------------------------------------------------ reactivity */

const rodS = (u: number) => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
export const rodWorth = (inCm: number) => -RODS.worth * rodS(Math.max(0, Math.min(1, inCm / RODS.stroke)));
export const weighted = (a: readonly number[]) => a.reduce((s, x, k) => s + W[k] * x, 0);
export const xenonPcm = (X: number) => (-XE.satPcm * XE.sigmaPhi * X) / (XE.gammaI + XE.gammaX);

export function htrReactivity(s: HtrState, extraPcm = 0) {
  const rods = rodWorth(s.rodIn);
  const fuel = COEF.fuelPcmK * (weighted(s.tf) - T_REF);
  const moderator = COEF.modPcmK * (weighted(s.tm) - T_REF);
  const reflector = COEF.reflPcmK * (s.tr - T_REF);
  const xenon = xenonPcm(s.xe.X);
  const total = RHO0 + rods + fuel + moderator + reflector + xenon + extraPcm;
  return { core: RHO0, rods, fuel, moderator, reflector, xenon, extra: extraPcm, total };
}

/* ------------------------------------------------------------------ heat */

const flowOf = (blower: number) => Math.max(0, blower);
/** Pebble-to-gas conductance per layer, MW/K, rising with flow to the 0.6 power. */
const gasG = (f: number) => THERMAL.gasG * Math.pow(Math.max(f, 1e-6), 0.6);
const reflG = (tm: number, tr: number) => THERMAL.reflPerK * THERMAL.kBed((tm + tr) / 2);

type Heat = { qm: number[]; qr: number; qo: number; qGas: number; qRccs: number; tBedOut: number; tOut: number };

/** Heat flows for a set of temperatures (MW): into each layer, the reflector and the vessel; carried off by gas and cavity. */
function heatFlows(tm: readonly number[], tr: number, to: number, tIn: number, f: number, src: readonly number[]): Heat {
  const mBed = f * HTR.heliumKgS * HTR.bedShare * HTR.cpHe; // MW/K
  const mByp = f * HTR.heliumKgS * (1 - HTR.bedShare) * HTR.cpHe;
  const qm = src.slice();
  let tGas = tIn;
  let qGas = 0;
  const gG = gasG(f);
  for (let k = 0; k < NB; k++) {
    // the helium leaves each layer an exponential step closer to the pebbles
    const eff = mBed > 1e-12 ? 1 - Math.exp(-gG / mBed) : 1;
    const q = mBed * eff * (tm[k] - tGas);
    qm[k] -= q;
    qGas += q;
    tGas += mBed > 1e-12 ? q / mBed : 0;
  }
  const tBedOut = tGas;
  let qr = 0;
  for (let k = 0; k < NB; k++) {
    const q = reflG(tm[k], tr) * (tm[k] - tr);
    qm[k] -= q;
    qr += q;
    if (k > 0) {
      const qa = THERMAL.axialG * (tm[k] - tm[k - 1]);
      qm[k] -= qa;
      qm[k - 1] += qa;
    }
  }
  // bypass helium through the reflector
  const effB = mByp > 1e-12 ? 1 - Math.exp(-(THERMAL.bypassG * Math.pow(Math.max(f, 1e-6), 0.6)) / mByp) : 0;
  const qByp = mByp * effB * (tr - tIn);
  const qRo = THERMAL.reflOuterG * (tr - to);
  qr -= qByp + qRo;
  const qOg = THERMAL.outerGasG * Math.pow(Math.max(f, 1e-6), 0.6) * (to - tIn) * (f > 1e-6 ? 1 : 0);
  const qRccs = THERMAL.rccsG * (to - HTR.rccsC);
  const qo = qRo - qOg - qRccs;
  qGas += qByp + qOg;
  const mAll = mBed + mByp;
  const tOut = mAll > 1e-12 ? (mBed * tBedOut + mByp * (tIn + (mByp > 0 ? qByp / mByp : 0))) / mAll : tBedOut;
  return { qm, qr, qo, qGas, qRccs, tBedOut, tOut };
}

/** The helium leaving each layer on its way down, °C (for the core map). */
export function gasTemps(s: HtrState) {
  const f = flowOf(s.blower);
  const mBed = f * HTR.heliumKgS * HTR.bedShare * HTR.cpHe;
  const eff = mBed > 1e-12 ? 1 - Math.exp(-gasG(f) / mBed) : 1;
  let tGas = s.tIn;
  return s.tm.map((tm) => (tGas += mBed > 1e-12 ? eff * (tm - tGas) : 0));
}

/** Fission power share per layer at power n (MW): prompt to the fuel, decay heat where the pebbles are. */
function sources(n: number, dh: readonly number[]) {
  const fis = HTR.ratedMW * n * (1 - DECAY_TOTAL);
  const dec = HTR.ratedMW * dh.reduce((a, b) => a + b, 0);
  return PROD.map((p) => (fis + dec) * p);
}

const fuelTarget = (tm: number, qLayerMW: number) => tm + THERMAL.fuelOverModK * (qLayerMW / (HTR.ratedMW / NB));

/* ------------------------------------------------------------------ presets */

function baseState(): HtrState {
  return {
    t: 0,
    n: 0,
    sur: 0,
    c: HTR_GROUPS.map(() => 0),
    dh: decayFor(0),
    xe: { I: 0, X: 0 },
    tm: Array(NB).fill(T_REF),
    tf: Array(NB).fill(T_REF),
    tr: T_REF,
    to: T_REF,
    tIn: HTR.tInC,
    blowerSet: 1,
    blower: 1,
    blowerOn: true,
    feedOn: true,
    rodIn: 0,
    bypass: false,
    scram: null,
    qGas: 0,
    qRccs: 0,
    tOut: T_REF,
    tBedOut: T_REF,
    pebblesOut: 0,
    eIn: 0,
    eOut: 0,
  };
}

/** Steady temperatures at power n and flow f (Gauss–Seidel on the balances; heat capacities don't enter). */
export function thermalSteady(n: number, f: number, tIn = HTR.tInC) {
  const dh = decayFor(n);
  const src = sources(n, dh);
  const tm = Array(NB).fill(tIn + 100);
  let tr = tIn + 50;
  let to = tIn + 20;
  for (let it = 0; it < 4000; it++) {
    const mBed = f * HTR.heliumKgS * HTR.bedShare * HTR.cpHe;
    const mByp = f * HTR.heliumKgS * (1 - HTR.bedShare) * HTR.cpHe;
    const gG = gasG(f);
    const eff = mBed > 1e-12 ? 1 - Math.exp(-gG / mBed) : 1;
    const A = mBed * eff;
    let tGas = tIn;
    let dmax = 0;
    for (let k = 0; k < NB; k++) {
      const gr = reflG(tm[k], tr);
      const up = k > 0 ? tm[k - 1] : null;
      const dn = k < NB - 1 ? tm[k + 1] : null;
      const nn = (up !== null ? 1 : 0) + (dn !== null ? 1 : 0);
      const next = (src[k] + A * tGas + gr * tr + THERMAL.axialG * ((up ?? 0) + (dn ?? 0))) / (A + gr + THERMAL.axialG * nn);
      dmax = Math.max(dmax, Math.abs(next - tm[k]));
      tm[k] = next;
      tGas += A * (tm[k] - tGas) / Math.max(mBed, 1e-12);
    }
    const B = mByp > 1e-12 ? mByp * (1 - Math.exp(-(THERMAL.bypassG * Math.pow(f, 0.6)) / mByp)) : 0;
    let sg = 0;
    let sgT = 0;
    for (let k = 0; k < NB; k++) {
      const gr = reflG(tm[k], tr);
      sg += gr;
      sgT += gr * tm[k];
    }
    const trN = (sgT + B * tIn + THERMAL.reflOuterG * to) / (sg + B + THERMAL.reflOuterG);
    const Go = THERMAL.outerGasG * Math.pow(f, 0.6);
    const toN = (THERMAL.reflOuterG * trN + Go * tIn + THERMAL.rccsG * HTR.rccsC) / (THERMAL.reflOuterG + Go + THERMAL.rccsG);
    dmax = Math.max(dmax, Math.abs(trN - tr), Math.abs(toN - to));
    tr = trN;
    to = toN;
    if (dmax < 1e-9) break;
  }
  const tf = tm.map((x, k) => fuelTarget(x, src[k]));
  return { tm, tf, tr, to, dh };
}

/** Rod bank position (cm in) that makes the core just critical, or NaN. */
export function criticalRods(s: HtrState) {
  const need = (1e5 * (-HTR_LAMBDA * HTR_SOURCE)) / Math.max(1e-30, s.n); // the source's few pcm
  const f = (x: number) => htrReactivity({ ...s, rodIn: x }).total - need;
  if (f(0) < 0 || f(RODS.stroke) > 0) return NaN;
  let lo = 0;
  let hi: number = RODS.stroke;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

export type HtrPresetAsk = { n: number; flow: number; xenonAt?: number; bypass?: boolean };

export function htrPreset(a: HtrPresetAsk): HtrState {
  const s = baseState();
  s.n = a.n;
  s.blower = s.blowerSet = a.flow;
  const th = thermalSteady(a.n, a.flow);
  s.tm = th.tm;
  s.tf = th.tf;
  s.tr = th.tr;
  s.to = th.to;
  s.dh = th.dh;
  s.c = precursorsWith(HTR_GROUPS, HTR_LAMBDA, a.n);
  const nx = a.xenonAt ?? a.n;
  if (nx > 0) {
    s.xe.I = (XE.gammaI * nx) / XE.lI;
    s.xe.X = ((XE.gammaI + XE.gammaX) * nx) / (XE.lX + XE.sigmaPhi * nx);
  }
  s.bypass = !!a.bypass;
  const x = criticalRods(s);
  s.rodIn = Number.isFinite(x) ? x : 0;
  const h = heatFlows(s.tm, s.tr, s.to, s.tIn, a.flow, sources(s.n, s.dh));
  s.qGas = h.qGas;
  s.qRccs = h.qRccs;
  s.tOut = h.tOut;
  s.tBedOut = h.tBedOut;
  return s;
}

/** Full power: 10 MW, full helium flow, xenon at equilibrium. */
export const htrPresetFull = () => htrPreset({ n: 1, flow: 1 });
/** 3 MW with the flow cut to a third, xenon at its 3 MW level: where the 2003 and 2005 demonstrations started. */
export const htrPresetTest = () => htrPreset({ n: 0.3, flow: 0.333 });
/** Hot and critical at 1 kW: helium circulating at 30 % and 250 °C, no xenon. */
export const htrPresetZero = () => htrPreset({ n: 1e-4, flow: 0.3, xenonAt: 0 });

/* ------------------------------------------------------------------ readings */

export function htrReadings(s: HtrState) {
  const rho = htrReactivity(s);
  const fis = HTR.ratedMW * s.n;
  const decay = HTR.ratedMW * s.dh.reduce((a, b) => a + b, 0);
  const omega = s.sur / 26.06;
  // hottest fuel: the hottest layer, with the channel next to the axis running 40 % further above the gas (estimate)
  const maxFuel = Math.max(...s.tf.map((x, k) => x + 0.4 * Math.max(0, x - (k === 0 ? s.tIn : s.tm[k - 1]))));
  return {
    powerMW: fis * (1 - DECAY_TOTAL) + decay,
    fissionMW: fis,
    decayMW: decay,
    powerPct: (100 * (fis * (1 - DECAY_TOTAL) + decay)) / HTR.ratedMW,
    sur: s.sur,
    period: Math.abs(omega) > 1e-6 ? 1 / omega : Infinity,
    tIn: s.tIn,
    tOut: s.tOut,
    tModNuc: weighted(s.tm),
    tFuelNuc: weighted(s.tf),
    maxFuel,
    tRefl: s.tr,
    tVessel: s.to,
    flowPct: 100 * flowOf(s.blower),
    heliumKgS: HTR.heliumKgS * flowOf(s.blower),
    qGas: s.qGas,
    qRccsKW: s.qRccs * 1000,
    rho,
    xenonPcm: rho.xenon,
    rodInCm: s.rodIn,
  };
}
export type HtrReadings = ReturnType<typeof htrReadings>;

export function htrRodBlock(s: HtrState): string | null {
  if (s.scram) return "scrammed";
  if (s.rodIn <= 0) return "fully withdrawn";
  if (!s.bypass && s.sur > 26.06 / TRIP.inhibitPeriodS) return `period under ${TRIP.inhibitPeriodS} s`;
  return null;
}

/* ------------------------------------------------------------------ actions */

export type HtrAction =
  | { kind: "scram" }
  | { kind: "reset" }
  | { kind: "blowerTrip" }
  | { kind: "blowerStart" }
  | { kind: "feed"; on: boolean }
  | { kind: "bypass"; on: boolean };

function doScram(s: HtrState, cause: HtrScramCause) {
  s.scram = { cause, t: s.t, n: s.n, rodIn: s.rodIn };
}

export function htrAct(s: HtrState, a: HtrAction): string | null {
  switch (a.kind) {
    case "scram":
      if (!s.scram) doScram(s, "manual");
      return null;
    case "reset":
      if (!s.scram) return null;
      s.scram = null;
      return "Scram reset. The rods stay in; withdraw them by hand.";
    case "blowerTrip":
      s.blowerOn = false;
      return s.bypass ? "Blower tripped with the protection bypassed: no scram. Watch the temperatures." : null;
    case "blowerStart":
      s.blowerOn = true;
      return null;
    case "feed":
      s.feedOn = a.on;
      return a.on ? null : "Feedwater off: the steam generator stops taking heat.";
    case "bypass":
      s.bypass = a.on;
      return a.on ? "Test switch on: the automatic scrams and the rod inhibit are bypassed, as for the 2003–2005 demonstrations. The manual scram still works." : "Protection back in.";
  }
}

/* ------------------------------------------------------------------ the step */

export function stepHtr(s: HtrState, inp: HtrInputs, dt: number, opts: HtrStepOptions = {}): HtrState {
  const maxStep = Math.min(opts.maxStep ?? 0.2, 0.2);
  let left = dt;
  while (left > 1e-12) {
    const omega = Math.abs(s.sur) / 26.06;
    let h = Math.min(maxStep, left, omega > 1e-6 ? 0.01 / omega : maxStep);
    if (s.scram && s.t - s.scram.t < RODS.dropS + 1) h = Math.min(h, 0.05);
    h = Math.max(h, Math.min(left, 1e-4));
    sub(s, inp, h, opts);
    left -= h;
  }
  return s;
}

function sub(s: HtrState, inp: HtrInputs, h: number, opts: HtrStepOptions) {
  /* blower */
  if (s.blowerOn) {
    if (inp.blower !== 0) s.blowerSet = Math.max(BLOWER.minSpeed, Math.min(1, s.blowerSet + inp.blower * BLOWER.rampPerS * h));
    const d = BLOWER.rampPerS * h;
    s.blower += Math.max(-d, Math.min(d, s.blowerSet - s.blower));
  } else s.blower -= s.blower * Math.min(1, h / BLOWER.coastTau);
  const f = flowOf(s.blower);

  /* rods */
  if (s.scram) {
    const frac = Math.min(1, (s.t - s.scram.t) / RODS.dropS);
    s.rodIn = Math.max(s.rodIn, s.scram.rodIn + (RODS.stroke - s.scram.rodIn) * frac * frac);
  } else if (inp.rods === 1) s.rodIn = Math.min(RODS.stroke, s.rodIn + RODS.speed * h);
  else if (inp.rods === -1 && !htrRodBlock(s)) s.rodIn = Math.max(0, s.rodIn - RODS.speed * h);

  /* kinetics */
  const n0 = s.n;
  const rho = htrReactivity(s, opts.extraPcm ?? 0).total / 1e5;
  s.n = Math.max(1e-14, kineticsStepWith(HTR_GROUPS, HTR_LAMBDA, s.n, s.c, rho, h, HTR_SOURCE));
  s.sur += (26.06 * (Math.log(s.n / n0) / h) - s.sur) * Math.min(1, h / 1.0);
  decayStep(s.dh, s.n, h);
  if (!opts.freezePoisons) {
    const dI = XE.gammaI * s.n - XE.lI * s.xe.I;
    const dX = XE.gammaX * s.n + XE.lI * s.xe.I - (XE.lX + XE.sigmaPhi * s.n) * s.xe.X;
    s.xe.I += dI * h;
    s.xe.X += dX * h;
  }

  /* heat */
  const src = sources(s.n, s.dh);
  const hf = heatFlows(s.tm, s.tr, s.to, s.tIn, f, src);
  for (let k = 0; k < NB; k++) {
    s.tm[k] += (hf.qm[k] / THERMAL.bedC) * h;
    const target = fuelTarget(s.tm[k], src[k]);
    s.tf[k] += (target - s.tf[k]) * Math.min(1, h / THERMAL.fuelTau);
  }
  s.tr += (hf.qr / THERMAL.reflC) * h;
  s.to += (hf.qo / THERMAL.outerC) * h;
  s.qGas = hf.qGas;
  s.qRccs = hf.qRccs;
  s.tOut = hf.tOut;
  s.tBedOut = hf.tBedOut;
  // the steam generator sends the helium back at 250 °C while it has feed; without feed it stops cooling
  const sgTarget = s.feedOn ? HTR.tInC : s.tOut;
  s.tIn += (sgTarget - s.tIn) * Math.min(1, h / SG.tau) * (s.feedOn ? 1 : f > 0.01 ? 1 : 0);
  if (s.feedOn) s.tIn = HTR.tInC + (s.tIn - HTR.tInC) * Math.exp(-h / 10);
  s.eIn += src.reduce((a, b) => a + b, 0) * h;
  s.eOut += (hf.qGas + hf.qRccs) * h;
  s.pebblesOut += (PEBBLES.passesPerDay / 86400) * h * (f > 0.05 ? 1 : 0);
  s.t += h;

  /* protection */
  if (!s.scram && !s.bypass) {
    // the power channels see neutrons: fission power, not the decay heat
    const p = s.n;
    if (p > TRIP.powerFrac) doScram(s, "power above 120 %");
    else if (s.tOut > TRIP.outletC) doScram(s, "core outlet above 750 °C");
    else if (s.tIn > TRIP.inletC) doScram(s, "core inlet above 350 °C");
    else if (!s.blowerOn && p > TRIP.flowPowerFrac) doScram(s, "blower tripped at power");
  }
}

/** Stored heat above 0 °C, MJ (the tests check it against eIn − eOut). */
export function htrStoredEnergy(s: HtrState) {
  return s.tm.reduce((a, x) => a + THERMAL.bedC * x, 0) + THERMAL.reflC * s.tr + THERMAL.outerC * s.to;
}
