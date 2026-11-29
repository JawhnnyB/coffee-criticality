/**
 * A real-time model of a Westinghouse-style 4-loop PWR, the reference plant the Academy teaches (3411 MWt).
 *
 * What it carries, and how:
 * - Core: six-group point kinetics (Keepin U-235, Λ = 20 µs) with a neutron source, solved backward-Euler so a
 *   large time step stays stable. Reactivity from the control banks (the Academy's S-curves and A–D overlap), the
 *   shutdown banks, soluble boron, Doppler, moderator temperature, xenon and samarium.
 * - Heat: one fuel lump, the core coolant, a hot-leg node, one lumped steam generator primary side and a cold-leg
 *   node, plus pump heat. Decay heat as eleven groups fitted to Way–Wigner. The steam generators' secondary side is
 *   one saturated lump; its pressure comes from IF97.
 * - Secondary: a turbine in load control (5 %/min ramp, valves wide open at 105 %), condenser steam dumps in steam
 *   pressure mode holding 1092 psig, and the steam generator safety valves.
 * - Pressurizer: level from coolant swell plus charging, which follows the level program; pressure from the
 *   bubble's compression and the heaters, spray, PORVs and code safeties, at their Westinghouse setpoints.
 * - Protection: the source, intermediate and power range flux trips with their P-6 and P-10 blocks, the positive
 *   flux rate trip, pressurizer pressure low and high and level high, and a manual trip. Rod stops C-1, C-2, C-5.
 *
 * What it leaves out, on purpose: spatial flux and axial offset, ΔT trips (OTΔT/OPΔT), reactor coolant pump trips
 * and flow coastdown, steam generator level, the Tavg mode of the steam dumps, boron's effect on the moderator
 * coefficient, and two-phase pressurizer physics. The pressurizer is lumped and tuned to the size of real swings.
 *
 * Values carry source keys from academy/refs.ts, or "typical" where the number is a representative value rather
 * than one plant's. scripts/plant-model.test.mjs holds the model to the textbook results it should reproduce.
 * Teaching model. Not a plant simulator of record and not a procedure.
 */

import {
  BANK_TOTAL_STEPS,
  GEN_TIME_PWR,
  KEEPIN_U235,
  POISON,
  STARTUP_BANKS,
  STEPS_OUT,
  bankPositions,
  integralWorthInserted,
  poisonEquilibrium,
  type PoisonState,
} from "../academy/physics";
import { DECAY_GROUPS, DECAY_TOTAL } from "./decay";
import { cToF, dpsatdT, mpaToPsig, psat, psigToMPa, rho155, tsat } from "./steam";

/* ------------------------------------------------------------------ design */

export const PLANT = {
  coreMW: 3411, // [CATAWBA] [WATTSBAR]
  pumpMW: 14, // NSSS 3425 MWt = core + reactor coolant pump heat [CATAWBA]
  flowKgS: 18250, // [CATAWBA]
  tColdFull: 292, // [CATAWBA]
  tHotFull: 325, // [CATAWBA]
  /** Volume-average fuel temperature at full power; typical 600–650 °C. Sets the fuel-to-coolant conductance. */
  tFuelFull: 620,
  /** UO₂ (~116 t × 0.3 kJ/kg·K) plus cladding, MJ/K. With the conductance this gives a fuel time constant near 4 s. */
  fuelMJK: 40,
  /** Coolant node masses, tonnes (hot leg and upper plenum, steam generator tubes and plenums, cold leg to lower plenum). Typical. */
  hotT: 50,
  sgT: 80,
  coldT: 90,
  coreT: 12,
  /** Steam generator secondary water and metal, MJ per K of saturation temperature. Typical. */
  secondaryMJK: 1200,
  steamFullMPa: 6.9, // ~1000 psia at full load [WTSM32]
};

/** Loop flow × heat capacity, MW/K, from the design point: the full-power ΔT is 33 °C at 18,250 kg/s. */
export const WCP = PLANT.coreMW / (PLANT.tHotFull - PLANT.tColdFull);
/** Effective loop heat capacity, kJ/kg·K (water at 15.5 MPa runs 5.2 at 290 °C to 6.6 at 325 °C). */
export const CP_EFF = (WCP * 1000) / PLANT.flowKgS;
export const NSSS_MW = PLANT.coreMW + PLANT.pumpMW;
const T_MOD_FULL = (PLANT.tHotFull + PLANT.tColdFull) / 2;
/** Fuel-to-coolant conductance, MW/K. */
export const UA_FC = PLANT.coreMW / (PLANT.tFuelFull - T_MOD_FULL);
const T_SG_OUT_FULL = PLANT.tColdFull - PLANT.pumpMW / WCP;
const T_SAT_FULL = tsat(PLANT.steamFullMPa);
/** Steam generator conductance, MW/K, so full load runs at 6.9 MPa steam. */
export const UA_SG = NSSS_MW / ((PLANT.tHotFull + T_SG_OUT_FULL) / 2 - T_SAT_FULL);

/** Condenser steam dumps, steam pressure mode. [WTSM 11.2] Capacity 40 % of full-load steam flow (typical). */
export const DUMPS = { setPsig: 1092, capacity: 0.4, psiPerPct: 1.8 };
/** Steam generator code safety valves (typical first lift). */
const SG_SAFETY_PSIG = 1185;

/** Tavg program: no-load is the saturation temperature at the dump setpoint (557 °F); full load is the design Tavg. */
export const TREF_NOLOAD = tsat(psigToMPa(DUMPS.setPsig));
export const TREF_FULL = T_MOD_FULL;
export const tref = (load: number) => TREF_NOLOAD + (TREF_FULL - TREF_NOLOAD) * Math.max(0, Math.min(1, load));

/** Turbine: load control, 5 %/min ramp [AP1000 DCD 7.7], governor valves wide open at 105 % of rated steam flow. */
export const TURBINE = { rampPerMin: 0.05, vwo: 1.05 };

/* ---------------------------------------------------------------- reactivity */

/** Typical mid-cycle coefficients, pcm per K. Doppler −1.6 pcm/°F; moderator −11 pcm/°F (range 0 to −45). [WTSM21] */
export const COEFF = { dopplerPcmK: -2.8, modPcmK: -20, boronPcmPpm: -8 };
/** Shutdown banks' total worth, pcm (typical). Control banks A–D are the Academy's STARTUP_BANKS. */
export const SHUTDOWN_BANK_PCM = 3500;
/** Boron the Academy's startup core uses: with it, banks all in give −3880 pcm and the core goes critical with D near 120 steps. */
export const STARTUP_BORON = 1300;
/** Samarium at its full-power equilibrium, carried into every preset. */
const SM_EQ_PCM = -POISON.smEqPcm;
/**
 * Core reactivity with every rod out, no boron, no xenon, samarium out and the core at the zero-power reference
 * temperature, pcm. Chosen so that at STARTUP_BORON with equilibrium samarium the rods-out core is +420 pcm, which
 * is the Academy's −3880 all-in plus its 4300 pcm of control banks. Keeps the board and the Academy on one core.
 */
export const RHO_CORE0 = 420 - SM_EQ_PCM - COEFF.boronPcmPpm * STARTUP_BORON;

/* ----------------------------------------------------------- instruments */

/**
 * Excore ranges [WTSM 9.1]: source range 10⁰–10⁶ cps; intermediate range 10⁻¹¹–10⁻³ A, the top near 200 % power;
 * P-6 at 10⁻¹⁰ A, where the source range reads about 3/5 decade under its 10⁵ cps trip.
 */
export const NI = {
  irAmpsPerN: 1e-3 / 2,
  srCpsPerN: Math.pow(10, 5 - 0.6) / (1e-10 / (1e-3 / 2)),
  p6Amps: 1e-10,
  srTripCps: 1e5,
  irTripN: 0.25,
  prLowTripN: 0.25,
  prHighTripN: 1.09,
  p10N: 0.1,
  p7Load: 0.1,
  c1N: 0.2,
  c2N: 1.03,
  c5Load: 0.15,
  rateTrip: 0.05,
  rateTau: 2,
};

/** Pressurizer [WTSM 10.2]: setpoints in psig, sizes typical for a 4-loop plant (1800 ft³, 1800 kW of heaters). */
export const PZR = {
  volM3: 51,
  setPsig: 2235,
  propFullPsig: 2220,
  propOffPsig: 2250,
  backupOnPsig: 2210,
  backupOffPsig: 2217,
  sprayStartPsig: 2260,
  sprayFullPsig: 2310,
  porvOpenPsig: 2335,
  porvClosePsig: 2315,
  safetyPsig: 2485,
  tripHighPsig: 2385,
  tripLowPsig: 1865,
  tripLevelPct: 92,
  heaterCutoffPct: 17,
  levelNoLoad: 25,
  levelFull: 61.5,
  propKW: 400,
  backupKW: 1400,
  lossKW: 200,
  /** Full spray (about 800 gpm of cold-leg water warmed to saturation) as an equivalent heat sink, MW. */
  sprayMW: 12.6,
  porvMW: 2 * 26,
  safetyMW: 150,
  /** Effective exponent of the bubble's compression. A dry steam bubble would be ~1.1; condensation makes it far softer. Tuned. */
  gamma: 0.2,
  rhoLiq: 594,
  cpLiq: 9,
  letdownGpm: 75,
};
const GPM_M3S = 6.309e-5;

export const levelProgram = (tavg: number) =>
  PZR.levelNoLoad + (PZR.levelFull - PZR.levelNoLoad) * Math.max(0, Math.min(1, (tavg - TREF_NOLOAD) / (TREF_FULL - TREF_NOLOAD)));

/** Rod speeds [WTSM 8.1]: manual 48 steps/min; automatic 8 spm at 1.5–3 °F error, rising to 72 spm at 5 °F; shutdown banks 64 spm. */
export const RODS = { manualSpm: 48, autoMinSpm: 8, autoMaxSpm: 72, deadbandF: 1.5, slowF: 3, fastF: 5, shutdownSpm: 64, dropS: 2 };

/** Boron change rates: 120 gpm of pure water, or 40 gpm of 7000 ppm boric acid, into ~250 t of coolant; core sees it through a 90 s mixing lag. */
export const BORON = { diluteKgS: 7.5, borateKgS: 2.5, acidPpm: 7000, rcsKg: 250000, mixTau: 90 };

/* ------------------------------------------------------------------- state */

const BETA = KEEPIN_U235.reduce((a, g) => a + g.beta, 0);
/** Neutron source, per second in units of full-power fission rate: puts the all-in startup core (−3880 pcm) at 10⁻⁹. */
export const SOURCE = (1e-9 * 0.0388) / GEN_TIME_PWR;

export type TripCause =
  | "manual"
  | "source range high flux"
  | "intermediate range high flux"
  | "power range low setpoint"
  | "power range high setpoint"
  | "power range positive rate"
  | "pressurizer pressure low"
  | "pressurizer pressure high"
  | "pressurizer level high";

export type PlantState = {
  /** Simulated seconds. */
  t: number;
  /** Fission rate, fraction of full power. */
  n: number;
  /** Delayed-neutron precursors, six groups, in the kinetics' natural units. */
  c: number[];
  /** Decay-heat groups, fraction of full power. */
  dh: number[];
  poison: PoisonState;
  tFuel: number;
  tHot: number;
  tSg: number;
  tCold: number;
  tSat: number;
  /** Control bank demand on the overlap counter, 0..612. */
  bankDemand: number;
  /** Shutdown banks, steps withdrawn, 0..228. */
  sdSteps: number;
  boronRcs: number;
  boronCore: number;
  /** Turbine load, fraction of NSSS rating, and its setpoint. */
  load: number;
  loadSet: number;
  rodsAuto: boolean;
  srBlocked: boolean;
  irBlocked: boolean;
  /** Pressurizer pressure (MPa abs), water volume (m³), backup heaters latched, PORVs latched, charging integral. */
  pzrP: number;
  pzrVw: number;
  backupOn: boolean;
  porvOpen: boolean;
  chargingI: number;
  /** Coolant volume at the last step, for the surge. */
  vRcs: number;
  /** Power-range rate signal: lagged flux. */
  nLag: number;
  /** Startup rate meter, DPM (lagged). */
  sur: number;
  trip: null | { cause: TripCause; t: number; n: number; banks: number[]; sd: number };
  /** Bookkeeping for the energy test: MJ in (fission, decay, pumps) and out (turbine, dumps, reliefs). */
  eIn: number;
  eOut: number;
  /** Last step's flows, MW, for the board. */
  flows: { core: number; decay: number; sg: number; turbine: number; dump: number; sgRelief: number; heaters: number; spray: number; charging: number };
};

export type PlantInputs = {
  /** Manual rod lever: −1 in, 0 hold, +1 out. Ignored in automatic, except that "in" always works. */
  rods: -1 | 0 | 1;
  /** −1 dilute, 0 none, +1 borate. */
  boron: -1 | 0 | 1;
};

export type StepOptions = {
  /** Largest internal step, s. Default 0.1. */
  maxStep?: number;
  /** Extra reactivity, pcm. Test setup only: a step insertion that no lever on the board can make. */
  extraPcm?: number;
  /** Hold xenon and samarium where they are. Test setup only, to isolate a fast transient. */
  freezePoisons?: boolean;
};

/* ------------------------------------------------------------- pieces */

/** Feedback reference: the moderator and fuel temperature at hot zero power, set below from the HZP steady state. */
let T_REF = TREF_NOLOAD;

function bankWorthOut(positions: readonly number[]) {
  return -positions.reduce((a, s, i) => a + integralWorthInserted(s, STARTUP_BANKS[i]), 0);
}

const XE_EQ1 = poisonEquilibrium(1).Xe;
const SM_EQ1 = poisonEquilibrium(1).Sm;

export function moderatorTemp(s: Pick<PlantState, "tCold" | "tFuel">) {
  const g = UA_FC / (2 * WCP);
  return (s.tCold + g * s.tFuel) / (1 + g);
}

/** Every reactivity term, pcm. */
export function reactivity(s: PlantState, extraPcm = 0) {
  let banks: number[];
  let sd: number;
  if (s.trip) {
    const f = Math.max(0, 1 - (Math.min(s.t - s.trip.t, RODS.dropS) / RODS.dropS) ** 2);
    banks = s.trip.banks.map((b) => b * f);
    sd = s.trip.sd * f;
  } else {
    banks = bankPositions(s.bankDemand);
    sd = s.sdSteps;
  }
  const tMod = moderatorTemp(s);
  const rods = bankWorthOut(banks);
  const shutdown = -integralWorthInserted(sd, SHUTDOWN_BANK_PCM);
  const boron = COEFF.boronPcmPpm * s.boronCore;
  const doppler = COEFF.dopplerPcmK * (s.tFuel - T_REF);
  const moderator = COEFF.modPcmK * (tMod - T_REF);
  const xenon = -POISON.xeEqPcm * (s.poison.Xe / XE_EQ1);
  const samarium = -POISON.smEqPcm * (s.poison.Sm / SM_EQ1);
  const total = RHO_CORE0 + rods + shutdown + boron + doppler + moderator + xenon + samarium + extraPcm;
  return { core: RHO_CORE0, rods, shutdown, boron, doppler, moderator, xenon, samarium, extra: extraPcm, total };
}

function rcsVolume(s: PlantState) {
  const tMod = moderatorTemp(s);
  return (
    (PLANT.hotT * 1000) / rho155(s.tHot) +
    (PLANT.sgT * 1000) / rho155((s.tHot + s.tSg) / 2) +
    (PLANT.coldT * 1000) / rho155(s.tCold) +
    (PLANT.coreT * 1000) / rho155(tMod)
  );
}

/** Steam pressure, MPa. The secondary never leaves 100–370 °C here; the clamp keeps a wild input from NaN-ing the solver. */
const psatSafe = (t: number) => psat(Math.max(100, Math.min(370, t)));
export const steamMPa = (s: PlantState) => psatSafe(s.tSat);

export const tavg = (s: PlantState) => (s.tHot + s.tCold) / 2;

/** Heat stored in the fuel, the coolant nodes and the steam generator secondary, MJ (for the energy balance). */
export function storedEnergy(s: PlantState) {
  return (
    PLANT.fuelMJK * s.tFuel +
    CP_EFF * (PLANT.hotT * s.tHot + PLANT.sgT * s.tSg + PLANT.coldT * s.tCold) +
    PLANT.secondaryMJK * s.tSat
  );
}
export const pzrLevel = (s: PlantState) => (100 * s.pzrVw) / PZR.volM3;

/* --------------------------------------------------------------- presets */

function baseState(): PlantState {
  return {
    t: 0,
    n: 0,
    c: KEEPIN_U235.map(() => 0),
    dh: DECAY_GROUPS.map(() => 0),
    poison: { I: 0, Xe: 0, Pm: 0, Sm: SM_EQ1 },
    tFuel: TREF_NOLOAD,
    tHot: TREF_NOLOAD,
    tSg: TREF_NOLOAD,
    tCold: TREF_NOLOAD,
    tSat: TREF_NOLOAD,
    bankDemand: 0,
    sdSteps: STEPS_OUT,
    boronRcs: STARTUP_BORON,
    boronCore: STARTUP_BORON,
    load: 0,
    loadSet: 0,
    rodsAuto: false,
    srBlocked: false,
    irBlocked: false,
    pzrP: psigToMPa(PZR.setPsig),
    pzrVw: 0,
    backupOn: false,
    porvOpen: false,
    chargingI: 0,
    vRcs: 0,
    nLag: 0,
    sur: 0,
    trip: null,
    eIn: 0,
    eOut: 0,
    flows: { core: 0, decay: 0, sg: 0, turbine: 0, dump: 0, sgRelief: 0, heaters: 0, spray: 0, charging: 0 },
  };
}

function setKinetics(s: PlantState, n: number) {
  s.n = n;
  s.c = precursorsFor(n);
  s.dh = DECAY_GROUPS.map((g) => g.a * n);
  s.nLag = n;
}

/** Temperatures for a plant whose steam dumps hold no-load pressure, at fission level n. */
function dumpSteady(s: PlantState, n: number) {
  const qCore = PLANT.coreMW * n; // decay groups at equilibrium: total heat = n
  const qSg = qCore + PLANT.pumpMW;
  const demandPct = (100 * qSg) / (DUMPS.capacity * NSSS_MW);
  const p = psigToMPa(DUMPS.setPsig + demandPct * DUMPS.psiPerPct);
  s.tSat = tsat(p);
  const sgAvg = s.tSat + qSg / UA_SG;
  s.tHot = sgAvg + qSg / (2 * WCP);
  s.tSg = sgAvg - qSg / (2 * WCP);
  s.tCold = s.tSg + PLANT.pumpMW / WCP;
  const tMod = s.tCold + qCore / (2 * WCP);
  s.tFuel = tMod + qCore / UA_FC;
}

function finishPzr(s: PlantState) {
  s.pzrVw = (levelProgram(tavg(s)) / 100) * PZR.volM3;
  s.vRcs = rcsVolume(s);
  // the charging integral starts where it holds charging equal to letdown
  s.chargingI = 0;
}

/** Hot standby, rods in: control banks on the bottom, shutdown banks out, startup boron, xenon-free. */
export function presetShutdown(): PlantState {
  const s = baseState();
  dumpSteady(s, 0);
  s.bankDemand = 0;
  const rho = reactivity(s).total / 1e5;
  setKinetics(s, (-SOURCE * GEN_TIME_PWR) / rho);
  dumpSteady(s, s.n);
  finishPzr(s);
  return s;
}

/** Critical at hot zero power: 10⁻⁵ of full power, source range blocked, bank D where the startup core goes critical. */
export function presetHzp(): PlantState {
  const s = baseState();
  setKinetics(s, 1e-5);
  dumpSteady(s, s.n);
  s.srBlocked = true;
  s.bankDemand = criticalBankDemand(s);
  finishPzr(s);
  return s;
}

/** Full power, equilibrium xenon and samarium, bank D at 215 steps, boron where the core is just critical. */
export function presetHfp(): PlantState {
  const s = baseState();
  setKinetics(s, 1);
  s.poison = poisonEquilibrium(1);
  s.tCold = PLANT.tColdFull;
  s.tHot = PLANT.tHotFull;
  s.tSg = T_SG_OUT_FULL;
  s.tSat = T_SAT_FULL;
  s.tFuel = PLANT.tFuelFull;
  s.bankDemand = BANK_TOTAL_STEPS - (STEPS_OUT - 215);
  s.load = 1;
  s.loadSet = 1;
  s.srBlocked = true;
  s.irBlocked = true;
  s.rodsAuto = false;
  s.boronRcs = 0;
  s.boronCore = 0;
  const c = reactivity(s).total / -COEFF.boronPcmPpm;
  s.boronRcs = c;
  s.boronCore = c;
  finishPzr(s);
  return s;
}

/** Control bank demand at which this state is exactly critical (bisection on the model's own reactivity). */
export function criticalBankDemand(s: PlantState) {
  const probe = { ...s, trip: null };
  let lo = 0;
  let hi = BANK_TOTAL_STEPS;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    probe.bankDemand = m;
    if (reactivity(probe).total < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

// Fix the feedback reference at the hot-zero-power temperatures, so HZP is critical exactly where the Academy says.
{
  const s = baseState();
  dumpSteady(s, 1e-5);
  T_REF = moderatorTemp(s);
}
export const feedbackReference = () => T_REF;

/* -------------------------------------------------------------- actions */

export type PlantAction =
  | { kind: "trip" }
  | { kind: "reset" }
  | { kind: "blockSR" }
  | { kind: "blockIR" }
  | { kind: "auto"; on: boolean }
  | { kind: "load"; set: number };

/** Applies one operator action; returns a short refusal when the plant will not take it (an interlock), else null. */
export function act(s: PlantState, a: PlantAction): string | null {
  const r = readings(s);
  switch (a.kind) {
    case "trip":
      if (!s.trip) doTrip(s, "manual");
      return null;
    case "reset": {
      if (!s.trip) return "Not tripped.";
      if (s.t - s.trip.t < RODS.dropS) return "Rods still dropping.";
      const cause = tripCheck(s, r);
      if (cause) return `Trip signal still in: ${cause}.`;
      s.trip = null;
      s.bankDemand = 0;
      s.sdSteps = 0;
      return null;
    }
    case "blockSR":
      if (!r.p6) return "Needs P-6 (intermediate range above 10⁻¹⁰ A).";
      s.srBlocked = true;
      return null;
    case "blockIR":
      if (!r.p10) return "Needs P-10 (power range above 10 %).";
      s.irBlocked = true;
      return null;
    case "auto":
      s.rodsAuto = a.on;
      return null;
    case "load":
      if (s.trip && a.set > 0) return "Turbine is tripped with the reactor.";
      s.loadSet = Math.max(0, Math.min(1, a.set));
      return null;
  }
}

function doTrip(s: PlantState, cause: TripCause) {
  s.trip = { cause, t: s.t, n: s.n, banks: bankPositions(s.bankDemand), sd: s.sdSteps };
  s.rodsAuto = false;
  // reactor trip trips the turbine
  s.load = 0;
  s.loadSet = 0;
}

/* -------------------------------------------------------------- readings */

export function readings(s: PlantState) {
  const irAmps = Math.max(1e-11, NI.irAmpsPerN * s.n);
  const p6 = NI.irAmpsPerN * s.n > NI.p6Amps;
  const p10 = s.n > NI.p10N;
  const p7 = p10 || s.load > NI.p7Load;
  const srOn = !s.srBlocked && !p10;
  const srCps = srOn ? Math.min(1e6, NI.srCpsPerN * s.n) : null;
  const psig = mpaToPsig(s.pzrP);
  const level = pzrLevel(s);
  const rho = reactivity(s);
  const tav = tavg(s);
  const steam = steamMPa(s);
  return {
    pr: s.n * 100,
    srCps,
    irAmps,
    p6,
    p7,
    p10,
    sur: s.sur,
    period: Math.abs(s.sur) < 1e-3 ? Infinity : 26.06 / s.sur,
    thermalMW: s.flows.core + s.flows.decay,
    decayMW: s.flows.decay,
    tavg: tav,
    tref: tref(s.load),
    tHot: s.tHot,
    tCold: s.tCold,
    tFuel: s.tFuel,
    tMod: moderatorTemp(s),
    pzrMPa: s.pzrP,
    pzrPsig: psig,
    pzrLevel: level,
    levelProgram: levelProgram(tav),
    steamMPa: steam,
    steamPsig: mpaToPsig(steam),
    loadPct: s.load * 100,
    loadSetPct: s.loadSet * 100,
    dumpPct: (100 * s.flows.dump) / (DUMPS.capacity * NSSS_MW),
    rho,
    boronPpm: s.boronRcs,
    banks: s.trip ? s.trip.banks.map(() => 0) : bankPositions(s.bankDemand),
    sdSteps: s.trip ? 0 : s.sdSteps,
    xenonPcm: rho.xenon,
    heatersKW: s.flows.heaters * 1000,
    sprayPct: (100 * s.flows.spray) / PZR.sprayMW,
    porvOpen: s.porvOpen,
    chargingGpm: s.flows.charging,
  };
}
export type Readings = ReturnType<typeof readings>;

function tripCheck(s: PlantState, r: Readings): TripCause | null {
  if (r.srCps !== null && NI.srCpsPerN * s.n > NI.srTripCps) return "source range high flux";
  if (!s.irBlocked && s.n > NI.prLowTripN) return "power range low setpoint";
  if (!s.irBlocked && s.n > NI.irTripN) return "intermediate range high flux";
  if (s.n > NI.prHighTripN) return "power range high setpoint";
  if (s.n - s.nLag > NI.rateTrip) return "power range positive rate";
  if (r.p7 && r.pzrPsig < PZR.tripLowPsig) return "pressurizer pressure low";
  if (r.pzrPsig > PZR.tripHighPsig) return "pressurizer pressure high";
  if (r.p7 && r.pzrLevel > PZR.tripLevelPct) return "pressurizer level high";
  return null;
}

/** Why rod withdrawal is blocked right now, or null. */
export function rodStop(s: PlantState): string | null {
  if (s.trip) return "Reactor tripped";
  if (s.sdSteps < STEPS_OUT) return "Shutdown banks not out";
  if (!s.irBlocked && s.n > NI.c1N) return "C-1 intermediate range rod stop";
  if (s.n > NI.c2N) return "C-2 power range rod stop";
  if (s.bankDemand >= BANK_TOTAL_STEPS) return "Banks fully out";
  return null;
}

/** Automatic rod speed, steps/min, signed: negative inserts. */
export function autoRodSpeed(s: PlantState) {
  const errF = (tavg(s) - tref(s.load)) * 1.8;
  const a = Math.abs(errF);
  let spm = 0;
  if (a >= RODS.fastF) spm = RODS.autoMaxSpm;
  else if (a >= RODS.slowF) spm = RODS.autoMinSpm + ((a - RODS.slowF) / (RODS.fastF - RODS.slowF)) * (RODS.autoMaxSpm - RODS.autoMinSpm);
  else if (a >= RODS.deadbandF) spm = RODS.autoMinSpm;
  return errF > 0 ? -spm : spm;
}

/* ---------------------------------------------------------------- the step */

/**
 * One backward-Euler step of six-group point kinetics with a source:
 *   dn/dt = (ρ − β)/Λ · n + Σ λᵢcᵢ + S,   dcᵢ/dt = βᵢ/Λ · n − λᵢcᵢ.
 * The precursors are eliminated, so the new n is one division; then each cᵢ follows. L-stable: a step far longer
 * than the prompt time Λ/β (3 ms) still lands on the prompt-jump solution instead of blowing up. Updates c in
 * place and returns the new n. Exported so the tests can hold the solver alone to the inhour equation.
 */
export function kineticsStep(n: number, c: number[], rho: number, h: number, source = SOURCE): number {
  const L = GEN_TIME_PWR;
  let coef = 1 - (h * (rho - BETA)) / L;
  let rhs = n + h * source;
  for (let i = 0; i < KEEPIN_U235.length; i++) {
    const g = KEEPIN_U235[i];
    const d = 1 + h * g.lambda;
    coef -= (h * h * g.lambda * g.beta) / (L * d);
    rhs += (h * g.lambda * c[i]) / d;
  }
  // coef ≤ 0 only when a step is far too long for a prompt-supercritical core; take a bounded rise instead
  const n1 = coef > 0 ? rhs / coef : n * 10;
  for (let i = 0; i < KEEPIN_U235.length; i++) {
    const g = KEEPIN_U235[i];
    c[i] = (c[i] + ((h * g.beta) / L) * n1) / (1 + h * g.lambda);
  }
  return n1;
}

/** Precursors in equilibrium with a steady n. */
export function precursorsFor(n: number) {
  return KEEPIN_U235.map((g) => (g.beta * n) / (g.lambda * GEN_TIME_PWR));
}

/** Advances the plant by dt seconds in place and returns it. Internal steps are adaptive; see StepOptions. */
export function stepPlant(s: PlantState, inp: PlantInputs, dt: number, opts: StepOptions = {}): PlantState {
  const maxStep = opts.maxStep ?? 0.1;
  let left = dt;
  while (left > 1e-12) {
    // fast kinetics wants a short step: keep the change in ln(n) per step small
    const omega = Math.abs(s.sur) / 26.06;
    let h = Math.min(maxStep, left, omega > 1e-6 ? 0.004 / omega : maxStep);
    if (s.trip && s.t - s.trip.t < RODS.dropS + 0.5) h = Math.min(h, 0.005);
    h = Math.max(h, Math.min(left, 1e-5));
    subStep(s, inp, h, opts);
    left -= h;
  }
  return s;
}

function subStep(s: PlantState, inp: PlantInputs, h: number, opts: StepOptions) {
  /* rods */
  if (!s.trip) {
    if (s.sdSteps < STEPS_OUT) s.sdSteps = Math.min(STEPS_OUT, s.sdSteps + (RODS.shutdownSpm / 60) * h);
    let spm = 0;
    if (inp.rods === -1) spm = -RODS.manualSpm;
    else if (s.rodsAuto) {
      spm = autoRodSpeed(s);
      if (spm > 0 && s.load < NI.c5Load) spm = 0; // C-5: no automatic withdrawal below 15 % turbine load
    } else if (inp.rods === 1) spm = RODS.manualSpm;
    if (spm > 0 && rodStop(s)) spm = 0;
    s.bankDemand = Math.max(0, Math.min(BANK_TOTAL_STEPS, s.bankDemand + (spm / 60) * h));
  }

  /* boron */
  if (inp.boron === -1) s.boronRcs -= ((BORON.diluteKgS / BORON.rcsKg) * s.boronRcs) * h;
  else if (inp.boron === 1) s.boronRcs += ((BORON.borateKgS / BORON.rcsKg) * (BORON.acidPpm - s.boronRcs)) * h;
  s.boronCore += ((s.boronRcs - s.boronCore) / BORON.mixTau) * h;

  /* kinetics, reactivity from the start of the step */
  const rho = reactivity(s, opts.extraPcm ?? 0).total / 1e5;
  const n0 = s.n;
  s.n = Math.max(1e-14, kineticsStep(n0, s.c, rho, h));
  const omega = Math.log(s.n / n0) / h;
  s.sur += (26.06 * omega - s.sur) * Math.min(1, h / 1.0);
  s.nLag += ((s.n - s.nLag) / NI.rateTau) * h;

  /* decay heat */
  let decay = 0;
  for (let j = 0; j < DECAY_GROUPS.length; j++) {
    const g = DECAY_GROUPS[j];
    s.dh[j] += g.lambda * (g.a * s.n - s.dh[j]) * h;
    decay += s.dh[j];
  }

  /* poisons (academy rate equations, flux ∝ fission rate) */
  if (!opts.freezePoisons) {
    const p = s.n;
    const phi = POISON.phi * p;
    const lI = Math.LN2 / POISON.halfI;
    const lX = Math.LN2 / POISON.halfXe;
    const lP = Math.LN2 / POISON.halfPm;
    const y = s.poison;
    const dI = POISON.gammaI * p - lI * y.I;
    const dX = POISON.gammaXe * p + lI * y.I - lX * y.Xe - POISON.sigmaXe * phi * y.Xe;
    const dP = POISON.gammaPm * p - lP * y.Pm;
    const dS = lP * y.Pm - POISON.sigmaSm * phi * y.Sm;
    y.I += dI * h;
    y.Xe += dX * h;
    y.Pm += dP * h;
    y.Sm += dS * h;
  }

  /* heat */
  const qFission = PLANT.coreMW * (1 - DECAY_TOTAL) * s.n;
  const qDecay = PLANT.coreMW * decay;
  const qGen = qFission + qDecay;
  const tMod = moderatorTemp(s);
  const qFc = UA_FC * (s.tFuel - tMod);
  const tOut = 2 * tMod - s.tCold;
  const qSg = UA_SG * ((s.tHot + s.tSg) / 2 - s.tSat);

  // turbine follows its setpoint at the ramp limit; steam it can pass is capped by valves wide open
  const ramp = (TURBINE.rampPerMin / 60) * h;
  s.load += Math.max(-ramp, Math.min(ramp, s.loadSet - s.load));
  const steam = psatSafe(s.tSat);
  const qTurb = Math.min(s.load * NSSS_MW, TURBINE.vwo * NSSS_MW * (steam / PLANT.steamFullMPa));
  const steamPsig = mpaToPsig(steam);
  const dumpDemand = Math.max(0, Math.min(1, (steamPsig - DUMPS.setPsig) / (100 * DUMPS.psiPerPct)));
  const qDump = dumpDemand * DUMPS.capacity * NSSS_MW;
  const qRelief = Math.max(0, Math.min(1, (steamPsig - SG_SAFETY_PSIG) / 30)) * 1.1 * NSSS_MW;
  const qOut = qTurb + qDump + qRelief;

  // every rate from the start-of-step temperatures, then all updates, so no node gains or loses heat in the order
  const MJ = (tonnes: number) => tonnes * CP_EFF; // MJ/K for a node of this many tonnes
  const dFuel = (qGen - qFc) / PLANT.fuelMJK;
  const dHot = (WCP * (tOut - s.tHot)) / MJ(PLANT.hotT);
  const dSg = (WCP * (s.tHot - s.tSg) - qSg) / MJ(PLANT.sgT);
  const dCold = (WCP * (s.tSg - s.tCold) + PLANT.pumpMW) / MJ(PLANT.coldT);
  const dSat = (qSg - qOut) / PLANT.secondaryMJK;
  s.tFuel += dFuel * h;
  s.tHot += dHot * h;
  s.tSg += dSg * h;
  s.tCold += dCold * h;
  s.tSat += dSat * h;
  s.eIn += (qGen + PLANT.pumpMW) * h;
  s.eOut += qOut * h;

  /* pressurizer */
  const vRcs = rcsVolume(s);
  const surge = vRcs - s.vRcs;
  s.vRcs = vRcs;
  const level = pzrLevel(s);
  const err = levelProgram(tavg(s)) - level;
  const netRaw = 15 * err + s.chargingI;
  const netGpm = Math.max(-PZR.letdownGpm, Math.min(PZR.letdownGpm, netRaw));
  if (netRaw === netGpm) s.chargingI += 0.05 * err * h; // integrate only while not saturated
  const psig = mpaToPsig(s.pzrP);
  const prop = Math.max(0, Math.min(1, (PZR.propOffPsig - psig) / (PZR.propOffPsig - PZR.propFullPsig)));
  if (psig < PZR.backupOnPsig) s.backupOn = true;
  else if (psig > PZR.backupOffPsig) s.backupOn = false;
  const heatersOk = level > PZR.heaterCutoffPct;
  const qHeat = heatersOk ? (prop * PZR.propKW + (s.backupOn ? PZR.backupKW : 0)) / 1000 : 0;
  const spray = Math.max(0, Math.min(1, (psig - PZR.sprayStartPsig) / (PZR.sprayFullPsig - PZR.sprayStartPsig)));
  const qSpray = spray * PZR.sprayMW;
  if (psig > PZR.porvOpenPsig) s.porvOpen = true;
  else if (psig < PZR.porvClosePsig) s.porvOpen = false;
  const qPorv = s.porvOpen ? PZR.porvMW : 0;
  const qSafety = Math.max(0, Math.min(1, (psig - PZR.safetyPsig) / 30)) * PZR.safetyMW;
  const relievedM3 = ((qPorv + qSafety) / 0.99 / PZR.rhoLiq) * h; // MW over ~0.99 MJ/kg latent heat → kg/s of steam, as liquid volume
  const dVw = surge + netGpm * GPM_M3S * h - relievedM3;
  const vSteam = Math.max(1, PZR.volM3 - s.pzrVw);
  s.pzrVw = Math.max(0, Math.min(PZR.volM3, s.pzrVw + dVw));
  const b = dpsatdT(tsat(s.pzrP)) / ((PZR.rhoLiq * Math.max(1, s.pzrVw) * PZR.cpLiq) / 1000); // MPa per MJ: dPsat/dT over the water's MJ/K
  const qNet = qHeat - qSpray - PZR.lossKW / 1000 - qPorv - qSafety;
  s.pzrP += PZR.gamma * s.pzrP * (dVw / vSteam) + b * qNet * h;
  s.pzrP = Math.max(1, Math.min(20, s.pzrP));

  s.flows = { core: qFission, decay: qDecay, sg: qSg, turbine: qTurb, dump: qDump, sgRelief: qRelief, heaters: qHeat, spray: qSpray, charging: PZR.letdownGpm + netGpm };

  s.t += h;

  /* protection */
  if (!s.trip) {
    const r = readings(s);
    if (r.p10) s.srBlocked = true;
    if (!r.p6) s.srBlocked = false;
    if (!r.p10) s.irBlocked = false;
    const cause = tripCheck(s, r);
    if (cause) doTrip(s, cause);
  }
}

/* ------------------------------------------------------------ annunciators */

export type Annunciator = { id: string; label: string; on: boolean; kind: "trip" | "alarm" | "status" };

/** The window panel: trips red, alarms amber, permissives and blocks as status lights. */
export function annunciators(s: PlantState): Annunciator[] {
  const r = readings(s);
  const devF = Math.abs(r.tavg - r.tref) * 1.8;
  return [
    { id: "trip", label: "REACTOR TRIP", on: !!s.trip, kind: "trip" },
    { id: "sur", label: "SUR > 1 DPM", on: !s.trip && r.sur > 1, kind: "alarm" },
    { id: "rodstop", label: "ROD STOP", on: !s.trip && (rodStop(s)?.startsWith("C-") ?? false), kind: "alarm" },
    { id: "tavg", label: "TAVG-TREF DEV", on: s.load > NI.c5Load && devF > 5, kind: "alarm" },
    { id: "plo", label: "PZR PRESS LO", on: r.pzrPsig < PZR.backupOnPsig, kind: "alarm" },
    { id: "phi", label: "PZR PRESS HI", on: r.pzrPsig > PZR.sprayFullPsig, kind: "alarm" },
    { id: "lvl", label: "PZR LVL DEV", on: Math.abs(r.pzrLevel - r.levelProgram) > 5, kind: "alarm" },
    { id: "porv", label: "PORV OPEN", on: s.porvOpen, kind: "alarm" },
    { id: "dumps", label: "STEAM DUMPS", on: r.dumpPct > 0.5, kind: "status" },
    { id: "p6", label: "P-6", on: r.p6, kind: "status" },
    { id: "p10", label: "P-10", on: r.p10, kind: "status" },
    { id: "srblk", label: "SR BLOCKED", on: s.srBlocked, kind: "status" },
    { id: "irblk", label: "IR/PR-LO BLOCKED", on: s.irBlocked, kind: "status" },
    { id: "auto", label: "RODS AUTO", on: s.rodsAuto, kind: "status" },
  ];
}

export const fmtTempF = (c: number) => `${cToF(c).toFixed(1)} °F`;
