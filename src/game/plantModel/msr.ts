/**
 * The live molten salt reactor: ORNL's Molten-Salt Reactor Experiment (MSRE), on its U-235 fuel (1965–68), in real time.
 *
 * The fuel is the salt. It rises through channels in a graphite core, leaves through the top, passes the pump and the
 * shell of a heat exchanger and comes back, once every 25 s. A second salt carries the heat to a radiator, where air
 * takes it away; there is no turbine. What sets it apart from the water plants, and what this model is built to show:
 *   - the delayed-neutron precursors ride the salt out of the core, so fewer delayed neutrons are born where they
 *     count: circulating costs 0.212 % δk/k, and stopping the pump gives it back;
 *   - two temperature coefficients on two time scales: the salt's, at once, and the graphite's, over minutes;
 *   - the reactor follows the radiator: open the doors and the colder salt coming back raises power with no rods;
 *   - xenon leaves in the pump bowl's off-gas, so at full power it costs about a quarter of a percent, not several;
 *   - a frozen plug of salt holds the fuel in the loop; thaw it and the fuel drains to tanks below the reactor.
 *
 * Model:
 *   - six-group kinetics with the measured groups, the precursors carried round the fuel loop cell by cell;
 *   - the fuel loop as 26 cells (lower plenum, six core cells, upper plenum, hot leg, heat-exchanger shell, cold leg)
 *     and the coolant loop as 25 (heat-exchanger tubes, pipe, radiator, pipe), each a well-mixed slug of salt moved on
 *     by the pumps or, with the fuel pump off, by natural circulation;
 *   - graphite in each core cell, heated by 6.6 % of the fission power and cooled by the salt beside it;
 *   - a shadow channel for reactivity: the channels near the axis carry the most importance and also heat the most,
 *     so the temperatures the neutrons feel ("nuclear mean") sit above the mixed ones;
 *   - the counterflow heat exchanger and the air-cooled radiator at their measured heat transfer, the radiator doors
 *     and two blowers setting the air;
 *   - three rods, the temperature servo on the regulating rod in Run, the period and flux scrams, the 1300 °F scram
 *     and drain, the radiator load scram, xenon with stripping, decay heat spread round the whole loop.
 * Everything is in °F, MW and inches, as the MSRE's own reports give them. Teaching model, not a procedure.
 *
 * Sources (tags in the comments; the list with what each gave is in docs/facts.md):
 *   [KERLIN]   Kerlin, Ball & Steffy, "Theoretical Dynamics Analysis of the Molten-Salt Reactor Experiment",
 *              Nucl. Technol. 10 (1971): Λ, the fuel and graphite coefficients, graphite heat capacity, fuel–graphite
 *              heat transfer, the power split, transit times, the 8 MW temperatures
 *   [ORNL4233] Prince et al., Zero-Power Physics Experiments on the MSRE (1968): delayed-neutron groups, the 0.212 %
 *              circulation loss, rod worths and stroke, the precursors' return about 13 s after the pump starts
 *   [TM732]    MSRE Design and Operations Report, Part V, Reactor Safety Analysis: rod speed and drop, salt liquidus,
 *              flows, radiator design, the 15 MW and 1300 °F scrams, the 1300 °F drain, the 5-minute freeze valve
 *   [TM733]    Operating limits (ORNL-TM-733): the 1 s period scram, 15 MW, 0.5 in/s, 1.3 s maximum scram time
 *   [CF68511]  Temperature servo and automatic load control tests (1968): servo above 1 MW, 0.5–8.625 MW demand,
 *              25 s period inhibit, setpoint 5 °F/min, 2 → 7 MW in about 50 s with no rod motion
 *   [HXPERF]   ORNL review of the MSRE heat exchanger and radiator performance (OSTI 4157686): measured U and area
 *              of both, the 8.0 MW heat balance
 *   [XENON]    ORNL study of xenon behaviour in the MSRE (OSTI 4731186): 0.26–0.28 % at full power on U-235
 *   [NUCAVG]   MSRE core temperature distributions (OSTI 4749259) and Part III, Nuclear Analysis (OSTI 4114686):
 *              nuclear-mean temperatures, the power coefficient, total rod worth and shutdown margin
 *   [MSREBENCH] the MSRE zero-power reactor physics benchmark (OSTI 1617123): the fuel loop's volumes by region
 *   (estimate) a rounded estimate where no report gave the number; listed in docs/decisions-pending.md
 */

import { decayFor, decayStep, type DelayedGroups } from "./core";
import { DECAY_TOTAL } from "./decay";

const HOUR = 3600;

/* ------------------------------------------------------------------ design */

export const MSR = {
  /** Full power by the heat balance, as the plant ran it [HXPERF]; isotopic analysis later put it nearer 7.3 MW. */
  ratedMW: 8,
  /** Core inlet and outlet at 8 MW [KERLIN]. */
  tInF: 1170,
  tOutF: 1210,
  /** Fuel salt heat capacity rate at full pump flow, MW/°F: 8 MW over 40 °F [KERLIN] (1200 gpm [TM732]). */
  cFuel: 0.2,
  /** Coolant salt, MW/°F: 850 gpm [TM732] of LiF–BeF₂ near 120 lb/ft³ and 0.55 Btu/lb·°F (estimate, rounded). */
  cCool: 0.13,
  /** Heat exchanger UA, MW/°F: measured U 656 Btu/h·ft²·°F over 279 ft² [HXPERF]. */
  uaHx: 0.0536,
  /** Radiator UA at full air flow, MW/°F: measured U 42.7 Btu/h·ft²·°F over 706 ft² [HXPERF]. */
  uaRad: 0.0088,
  /** Air heat capacity rate at full air flow, MW/°F: 164 000 cfm design [TM732], run about 6 % lower [HXPERF] (rounded). */
  cAir: 0.05,
  airF: 100, // design air inlet [TM732]
  /** Graphite heat capacity, MW·s/°F, and its heat transfer to the salt, MW/°F [KERLIN]. */
  graphiteH: 3.58,
  hFG: 0.02,
  /** Share of fission heat deposited in the graphite (gammas and slowing down): 1 − 0.934 [KERLIN]. */
  graphiteShare: 0.066,
  liquidusFuelF: 840, // [TM732]
  liquidusCoolF: 850, // [TM732]
} as const;

/** Delayed-neutron groups, U-235, effective with the fuel stationary [ORNL4233 Table 2]. Σβ = 0.00666. */
export const MSR_GROUPS: DelayedGroups = [
  { beta: 2.23e-4, lambda: 0.0124 },
  { beta: 14.57e-4, lambda: 0.0305 },
  { beta: 13.07e-4, lambda: 0.1114 },
  { beta: 26.28e-4, lambda: 0.3013 },
  { beta: 7.66e-4, lambda: 1.14 },
  { beta: 2.8e-4, lambda: 3.01 },
];
export const MSR_BETA = MSR_GROUPS.reduce((a, g) => a + g.beta, 0);
/** Prompt neutron generation time [KERLIN] (ORNL-4233 gives 2.6 × 10⁻⁴ s at the first critical loading). */
export const MSR_LAMBDA = 2.4e-4;

/**
 * Temperature coefficients, pcm per °F of nuclear-mean temperature [KERLIN]; zero at an isothermal 1200 °F. These are the
 * calculated values in ORNL's dynamics model, kept together with the rest of that model. The plant measured less for the two
 * together: −7.3 pcm/°F (−13.1 pcm/°C), and −4.7 ± 0.7 for the salt alone [ORNL4233], so its graphite was worth nearer −2.6.
 */
export const COEF = { fuelPcmF: -4.84, graphitePcmF: -3.7 };
export const T_REF = 1200;

/**
 * Reactivity with every rod out, isothermal at 1200 °F, fuel stationary, no xenon: +1000 pcm (estimate). The MSRE ran
 * with little excess and added uranium in small capsules; this leaves room for the circulation loss, xenon and the
 * graphite's power defect with the rods still partly in.
 */
export const RHO0 = 1000;

/* ------------------------------------------------------------------ the two loops */

/**
 * The fuel loop, cell by cell in flow order, from the MSRE benchmark's volume table [MSREBENCH Table 2.1]: lower head
 * 0.283 m³, core 0.708, upper head 0.297, vessel to pump 0.059, pump bowl 0.116, pump to exchanger 0.023, exchanger
 * shell 0.173, exchanger to vessel 0.062, vessel inlet and downcomer annulus 0.275. The core channels take Kerlin's 8.46 s;
 * the rest share his 16.73 s by volume [KERLIN]. So the salt spends about three quarters of every loop inside the vessel.
 */
const LOOP = [
  { part: "lower head", m3: 0.283, cells: 2 },
  { part: "core", m3: 0.708, cells: 6 },
  { part: "upper head", m3: 0.297, cells: 2 },
  { part: "to pump", m3: 0.059, cells: 1 },
  { part: "pump bowl", m3: 0.116, cells: 2 },
  { part: "to exchanger", m3: 0.023, cells: 1 },
  { part: "exchanger", m3: 0.173, cells: 4 },
  { part: "to vessel", m3: 0.062, cells: 1 },
  { part: "downcomer", m3: 0.275, cells: 3 },
] as const;
const CORE_S = 8.46;
const OUTSIDE_S = 16.73;
const OUTSIDE_M3 = LOOP.filter((x) => x.part !== "core").reduce((a, x) => a + x.m3, 0);
/** Seconds of transit per cubic metre outside the core channels. */
const S_PER_M3 = OUTSIDE_S / OUTSIDE_M3;

/**
 * Axial flux shape: one sine over the core's 1.63 m of graphite and the two heads beyond it (0.35 m each, estimate),
 * reaching zero EXTRAP_M past the heads (0.1 m, estimate). Fission and importance follow it.
 *   - The heads hold salt but no graphite, so they are under-moderated: their flux runs at HEAD of the sine. HEAD is
 *     the model's one fitted number, chosen so the circulation loss at full flow is the measured 0.212 % [ORNL4233]:
 *     it sets how much the precursors decaying in the heads still count.
 *   - The downcomer annulus, a 1-in sleeve of salt at the core's edge, sits where the radial flux has fallen to about a
 *     tenth of the centre's (J₀ near its zero): DOWNCOMER = 0.1 (estimate).
 */
const CORE_H = 1.63;
const HEAD_H = 0.35;
export const EXTRAP_M = 0.1;
export const HEAD = 0.6;
export const DOWNCOMER = 0.1;
const ACTIVE = 6;
const axial = (z: number) => Math.sin((Math.PI * (z + HEAD_H + EXTRAP_M)) / (CORE_H + 2 * HEAD_H + 2 * EXTRAP_M));
type Cell = { tau: number; shape: number; part: string };
function buildLoop(): Cell[] {
  const out: Cell[] = [];
  for (const seg of LOOP) {
    const total = seg.part === "core" ? CORE_S : seg.m3 * S_PER_M3;
    for (let j = 0; j < seg.cells; j++) {
      const frac = (j + 0.5) / seg.cells;
      let shape = 0;
      if (seg.part === "lower head") shape = HEAD * axial(-HEAD_H + frac * HEAD_H);
      else if (seg.part === "core") shape = axial(frac * CORE_H);
      else if (seg.part === "upper head") shape = HEAD * axial(CORE_H + frac * HEAD_H);
      else if (seg.part === "downcomer") shape = DOWNCOMER * axial(CORE_H * (1 - frac));
      out.push({ tau: total / seg.cells, shape, part: seg.part });
    }
  }
  return out;
}
export const FUEL_CELLS: Cell[] = buildLoop();
export const NF = FUEL_CELLS.length;
/** The up-path through the vessel: lower head, core, upper head. Graphite is in the core cells only. */
export const UP_CELLS = 10;
export const G0 = 2;
export const OUTLET = UP_CELLS - 1;
export const INLET = NF - 1; // the last downcomer cell feeds the lower head
export const HX_FUEL = FUEL_CELLS.findIndex((c) => c.part === "exchanger");
const HX_N = 4;
const isGraphite = (k: number) => k >= G0 && k < G0 + ACTIVE;

/**
 * Coolant loop, residence at full flow (s): 21.48 s in all [KERLIN]. Heat-exchanger tubes 1.3 s, radiator 4.7 s (120
 * tubes of ¾ in, 30 ft [HXPERF]) and the pipes either side are estimates from the geometry.
 */
export const COOL_CELLS: { tau: number }[] = [
  ...Array.from({ length: 4 }, () => ({ tau: 0.325 })),
  ...Array.from({ length: 8 }, () => ({ tau: 0.9625 })),
  ...Array.from({ length: 5 }, () => ({ tau: 0.94 })),
  ...Array.from({ length: 8 }, () => ({ tau: 0.9725 })),
];
export const NC = COOL_CELLS.length;
export const RAD = 12; // cells 12–16
const RAD_N = 5;
export const RAD_OUT = RAD + RAD_N - 1;
export const HX_COOL_OUT = HX_N - 1;

const SHAPE_SUM = FUEL_CELLS.reduce((a, c) => a + c.shape, 0);
/** Share of fission in each cell (Σ = 1). */
export const PROD = FUEL_CELLS.map((c) => c.shape / SHAPE_SUM);
/** Importance of a delayed neutron born in each cell, normalised so a stationary core gives back exactly β. */
const IMP_NORM = FUEL_CELLS.reduce((a, c, k) => a + c.shape * PROD[k], 0);
export const IMP = FUEL_CELLS.map((c) => c.shape / IMP_NORM);
/** Weights for the nuclear-mean temperatures (importance × flux), over the core cells and over the graphite. */
const W2 = FUEL_CELLS.slice(0, UP_CELLS).map((c) => c.shape * c.shape);
const W2_SUM = W2.reduce((a, b) => a + b, 0);
export const WF = W2.map((w) => w / W2_SUM);
const WG_RAW = Array.from({ length: ACTIVE }, (_, j) => FUEL_CELLS[G0 + j].shape ** 2);
export const WG = WG_RAW.map((w) => w / WG_RAW.reduce((a, b) => a + b, 0));
/**
 * Radial weighting: the high-importance channels near the axis carry more power per unit of flow, so their salt rises
 * more. With κ = 1.3 the nuclear-mean fuel temperature sits 0.76 of the way from inlet to outlet and the graphite's
 * about 40 °F above it at 8 MW, as ORNL's 2-D calculation gave (1213 and 1257 °F at 10 MW, inlet 1175, outlet 1225)
 * [NUCAVG]. κ itself is an estimate.
 */
export const KAPPA = 1.3;
/** The graphite's own: ORNL's graphite nuclear mean sits 44 °F above the fuel's at 10 MW [NUCAVG]; κ_g = 1.65 gives that (estimate). */
export const KAPPA_G = 1.65;

/** Decay heat goes wherever the fission products are: spread round the loop by volume. */
const TAU_SUM = FUEL_CELLS.reduce((a, c) => a + c.tau, 0);
const DECAY_SHARE = FUEL_CELLS.map((c) => c.tau / TAU_SUM);

/* ------------------------------------------------------------------ hardware */

/**
 * Rods: three flexible rods in thimbles, 51 in of stroke, 0.5 in/s [TM732] [ORNL4233]. One rod alone is worth 2.26 %,
 * two 4.05 %, all three 5.59 % [ORNL4233]: each shadows the others by 8.85 % of their inserted worth (fitted to those).
 * The drop: clutch release under 0.05 s, about 13 ft/s², 0.8 s from fully out [TM732].
 */
export const RODS = { stroke: 51, speed: 0.5, w1: 2260, shadow: 0.0885, clutchS: 0.05, accel: 156 } as const;
/** Rod withdrawal is stopped at a period under 10 s by hand [TM732] and under 25 s under the servo [CF68511]. */
export const INHIBIT = { manualPeriodS: 10, servoPeriodS: 25 } as const;
/**
 * Temperature servo [CF68511]: holds the core outlet at the setpoint by asking for power between 0.5 and 8.625 MW;
 * the setpoint moves at 5 °F/min. Its gains (0.5 MW/°F, 60 s reset, 20 s lead on the period) are estimates sized to
 * the tests: a 25 °F setpoint drop took power from 7.1 to about 1.5 MW before it recovered. It drops out to Start
 * when the fuel pump stops (estimate): with the salt barely moving, the outlet answers too late to steer by.
 */
export const SERVO = { kpMWF: 0.5, resetS: 60, minMW: 0.5, maxMW: 8.625, leadS: 20, band: 0.015, setRateFS: 5 / 60, runMinMW: 1, minFlow: 0.5 } as const;
/** Protection: rod scram above 15 MW, at a period under 1 s, or with the core outlet above 1300 °F, which also drains [TM732] [TM733]. */
export const TRIP = { fluxMW: 15, periodS: 1, outletF: 1300, outletAlarmF: 1250 } as const;
/**
 * Radiator: doors 0–100 % (full travel about 100 s, estimate); air flow with both blowers 1, one 0.6, none 0.1 (natural
 * draft through the stack), estimates sized so one blower with the doors full open takes about 6 MW and the doors at
 * their minimum about 2 MW, as the load-control tests found [CF68511]. The load scram drops the doors shut (within
 * 30 s if coolant flow stops [TM732]; 10 s here) and stops the blowers: on coolant flow lost, or radiator outlet salt
 * under 900 °F (estimate). Below the coolant's 850 °F liquidus for 30 s the radiator tubes freeze (estimate).
 */
export const RADIATOR = { doorPerS: 0.01, dropPerS: 0.1, blowerAir: [0.1, 0.6, 1.0], airTau: 5, uaExp: 0.6, loadScramF: 900, freezeS: 30, lowFlow: 0.5 } as const;
/**
 * Pumps: the fuel pump comes up with a 2 s lag and coasts down with 5 s (estimates). With it off, natural circulation
 * moves the salt at 0.012·√ΔT of full flow (ΔT the core rise in °F): a few percent at a few hundred kW (estimate).
 */
export const PUMPS = { upTau: 2, downTau: 5, natural: 0.012, coolNatural: 0.02 } as const;
/** Drain: freeze valve FV-103 thaws in 5 min [TM732]; the salt then takes about 10 min to drain (estimate). */
export const DRAIN = { thawS: 300, drainS: 600, pcm: 30000 } as const;
/**
 * Xenon. Without stripping, full-power xenon in this core would be worth about 1.5 % (estimate); the pump bowl's spray
 * and the graphite pores take it out, and the MSRE measured 0.26–0.28 % [XENON]. The stripping constant is fitted to
 * 0.27 %. Full-power thermal flux 1 × 10¹³ (estimate). I-135 yield, half-lives and cross-section as everywhere else.
 */
export const XE = {
  gammaI: 0.0639,
  gammaX: 0.00237,
  lI: Math.LN2 / (6.57 * HOUR),
  lX: Math.LN2 / (9.14 * HOUR),
  sigmaPhi: 2.6e-18 * 1e13,
  unstrippedPcm: 1500,
  eqPcm: 270,
} as const;
const XE_UNSTRIPPED1 = (XE.gammaI + XE.gammaX) / (XE.lX + XE.sigmaPhi);
export const XE_STRIP = (XE.lX + XE.sigmaPhi) * (XE.unstrippedPcm / XE.eqPcm - 1);

/** Neutron source: with every rod in, the core settles near 10 mW (estimate; the salt's own (α,n) source plus the startup source). */
export const MSR_SOURCE = (1e-9 * 0.048) / MSR_LAMBDA;

/* ------------------------------------------------------------------ state */

export type MsrScramCause = "manual" | "flux above 15 MW" | "period shorter than 1 s" | "core outlet above 1300 °F";
export type MsrMode = "start" | "run";

export type MsrState = {
  t: number;
  /** Fission power, fraction of 8 MW. */
  n: number;
  sur: number;
  /** Precursor concentration, [group][fuel cell], per second of residence: a cell holds cᵢₖ·τₖ, and a stationary core at power n holds βᵢ·n·PRODₖ/(λᵢΛ) in each. */
  c: number[][];
  dh: number[];
  xe: { I: number; X: number };
  /** Fuel salt (°F) by cell, graphite by active core cell, coolant by cell. */
  tf: number[];
  tg: number[];
  tc: number[];
  /** The nuclear shadow channel: fuel over the core cells, graphite over the active cells. */
  nf: number[];
  ng: number[];
  fuelPump: boolean;
  fuelPumpFlow: number;
  flow: number;
  coolPump: boolean;
  coolFlow: number;
  /** Rods withdrawn, inches (51 = fully out): regulating, shim 1, shim 2. */
  rods: number[];
  doors: number;
  blowers: number;
  /** Air the blowers (or the stack's draft) would move with the doors full open; the doors scale it. */
  blowerFlow: number;
  air: number;
  mode: MsrMode;
  tSet: number;
  tSetTarget: number;
  /** The servo's slow power reference, MW. */
  pRef: number;
  servoDir: -1 | 0 | 1;
  loadScram: null | { cause: string; t: number };
  scram: null | { cause: MsrScramCause; t: number; n: number; pos: number[] };
  drain: null | { cause: string; t: number };
  drained: number;
  radColdS: number;
  radFrozen: boolean;
  qHx: number;
  qRad: number;
  /** For the tests: energy in (fission + decay into the salt) and out (radiator), MJ. */
  eIn: number;
  eOut: number;
};

export type MsrInputs = { reg: -1 | 0 | 1; shim: -1 | 0 | 1; doors: -1 | 0 | 1 };
export type MsrStepOptions = { maxStep?: number; extraPcm?: number; freezePoisons?: boolean };

/* ------------------------------------------------------------------ reactivity */

const rodS = (u: number) => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);

/** Rod reactivity, pcm (negative), from the three positions in inches withdrawn. */
export function rodWorth(pos: readonly number[]) {
  const s = pos.map((x) => rodS(Math.max(0, Math.min(1, (RODS.stroke - x) / RODS.stroke))));
  const sum = s.reduce((a, b) => a + b, 0);
  return -s.reduce((a, si) => a + RODS.w1 * si * (1 - RODS.shadow * (sum - si)), 0);
}

export function nuclearFuelF(s: Pick<MsrState, "nf">) {
  let a = 0;
  for (let k = 0; k < UP_CELLS; k++) a += WF[k] * s.nf[k];
  return a;
}
export function nuclearGraphiteF(s: Pick<MsrState, "ng">) {
  let a = 0;
  for (let j = 0; j < ACTIVE; j++) a += WG[j] * s.ng[j];
  return a;
}
export const xenonPcm = (X: number) => (-XE.unstrippedPcm * X) / XE_UNSTRIPPED1;

/** Static reactivity, pcm: everything but the precursors' drift, which the kinetics carries itself. */
export function msrReactivity(s: MsrState, extraPcm = 0) {
  const rods = rodWorth(s.rods);
  const fuel = COEF.fuelPcmF * (nuclearFuelF(s) - T_REF);
  const graphite = COEF.graphitePcmF * (nuclearGraphiteF(s) - T_REF);
  const xenon = xenonPcm(s.xe.X);
  const drain = -DRAIN.pcm * s.drained;
  const total = RHO0 + rods + fuel + graphite + xenon + drain + extraPcm;
  return { core: RHO0, rods, fuel, graphite, xenon, drain, extra: extraPcm, total };
}

/** Importance-weighted delayed source: Σᵢ λᵢ Σₖ IMPₖ cᵢₖ τₖ (each cell's precursors, weighted by where they are). */
function delayedSource(c: number[][]) {
  let a = 0;
  for (let i = 0; i < MSR_GROUPS.length; i++) {
    let ai = 0;
    for (let k = 0; k < NF; k++) ai += IMP[k] * c[i][k] * FUEL_CELLS[k].tau;
    a += MSR_GROUPS[i].lambda * ai;
  }
  return a;
}

/** Delayed neutrons born where they count, as a share of β. Stationary and steady: 1. */
export function delayedInCore(s: MsrState) {
  return (MSR_LAMBDA * delayedSource(s.c)) / (Math.max(1e-30, s.n) * MSR_BETA);
}

/* ------------------------------------------------------------------ steady states (presets and the tests) */

/** Precursors in steady state at power n and fuel flow f: each group marched once round the loop and closed. */
export function precursorsSteady(n: number, f: number) {
  return MSR_GROUPS.map((g) => {
    // production per second of residence in each cell
    const prod = PROD.map((p, k) => (g.beta * n * p) / (MSR_LAMBDA * FUEL_CELLS[k].tau));
    if (f <= 1e-9) return prod.map((q) => q / g.lambda);
    // cell k: (λ + f/τ) cₖ = (f/τ) cₖ₋₁ + qₖ  → cₖ = a cₖ₋₁ + b, linear in c₋₁
    const march = (c0: number) => {
      const out: number[] = [];
      let prev = c0;
      for (let k = 0; k < NF; k++) {
        const r = f / FUEL_CELLS[k].tau;
        prev = (r * prev + prod[k]) / (g.lambda + r);
        out.push(prev);
      }
      return out;
    };
    const z = march(0);
    const o = march(1);
    const slope = o[NF - 1] - z[NF - 1];
    const cl = z[NF - 1] / (1 - slope);
    return march(cl);
  });
}

/** The circulation loss at steady state, pcm: β less the delayed neutrons still born in the core. */
export function circulationLossPcm(f = 1) {
  const c = precursorsSteady(1, f);
  return 1e5 * (MSR_BETA - MSR_LAMBDA * delayedSource(c));
}

/** Radiator air flow, as a fraction of full, for a door position and number of blowers. */
export const airFor = (doors: number, blowers: number) => doors * RADIATOR.blowerAir[Math.max(0, Math.min(2, blowers))];

/** Heat each radiator cell gives the air, per °F above the air inlet (MW/°F): crossflow, fresh air on each cell. */
function radConductance(air: number) {
  if (air <= 1e-9) return 0;
  const cA = (MSR.cAir * air) / RAD_N;
  const ua = (MSR.uaRad * Math.pow(air, RADIATOR.uaExp)) / RAD_N;
  return cA * (1 - Math.exp(-ua / cA));
}

type Thermal = { tf: number[]; tg: number[]; tc: number[]; nf: number[]; ng: number[] };

/**
 * Steady temperatures at fission power P (MW, prompt + decay at equilibrium), fuel flow f, coolant flow fc and radiator
 * air. Each loop is linear in its starting temperature, so each is marched twice and closed; the two loops are then
 * iterated against each other through the heat exchanger. With the radiator as the only sink the answer is affine in
 * P, so a caller can scale to any outlet temperature.
 */
export function thermalSteady(P: number, f: number, fc: number, air: number): Thermal {
  const fis = P * (1 - DECAY_TOTAL);
  const dec = P * DECAY_TOTAL;
  const g = MSR.graphiteShare;
  const qf = FUEL_CELLS.map((_, k) => fis * PROD[k] * (isGraphite(k) ? 1 - g : 1) + dec * DECAY_SHARE[k]);
  const qg = FUEL_CELLS.map((_, k) => (isGraphite(k) ? fis * PROD[k] * g : 0));
  const uaHx = MSR.uaHx / HX_N;
  const kr = radConductance(air);
  const cf = MSR.cFuel * f;
  const cc = MSR.cCool * fc;
  let tc = Array(NC).fill(MSR.airF);
  let tf = Array(NF).fill(MSR.airF);
  for (let it = 0; it < 400; it++) {
    // fuel loop, given the coolant in the exchanger
    const marchF = (t0: number) => {
      const out: number[] = [];
      let prev = t0;
      for (let k = 0; k < NF; k++) {
        const j = k - HX_FUEL;
        const hx = j >= 0 && j < HX_N;
        const u = hx ? uaHx : 0;
        const tPair = hx ? tc[HX_N - 1 - j] : 0;
        prev = (cf * prev + qf[k] + qg[k] + u * tPair) / (cf + u);
        out.push(prev);
      }
      return out;
    };
    const z = marchF(0);
    const o = marchF(1);
    const tf0 = z[NF - 1] / (1 - (o[NF - 1] - z[NF - 1]));
    const tfNew = marchF(tf0);
    // coolant loop, given the fuel in the exchanger
    const marchC = (t0: number) => {
      const out: number[] = [];
      let prev = t0;
      for (let k = 0; k < NC; k++) {
        const hx = k < HX_N;
        const rad = k >= RAD && k < RAD + RAD_N;
        const u = hx ? uaHx : 0;
        const tPair = hx ? tfNew[HX_FUEL + HX_N - 1 - k] : 0;
        const r = rad ? kr : 0;
        prev = (cc * prev + u * tPair + r * MSR.airF) / (cc + u + r);
        out.push(prev);
      }
      return out;
    };
    const zc = marchC(0);
    const oc = marchC(1);
    const tc0 = zc[NC - 1] / (1 - (oc[NC - 1] - zc[NC - 1]));
    const tcNew = marchC(tc0);
    let d = 0;
    for (let k = 0; k < NC; k++) d = Math.max(d, Math.abs(tcNew[k] - tc[k]));
    tc = tcNew;
    tf = tfNew;
    if (d < 1e-7 && it > 3) break;
  }
  // graphite and the shadow channel
  const tg: number[] = [];
  const ng: number[] = [];
  const nf: number[] = [];
  const tIn = tf[INLET];
  let prevN = tIn;
  for (let k = 0; k < UP_CELLS; k++) {
    const rise = tf[k] - (k === 0 ? tIn : tf[k - 1]);
    const decRise = cf > 0 ? (dec * DECAY_SHARE[k]) / cf : 0;
    prevN = prevN + KAPPA * (rise - decRise) + decRise;
    nf.push(prevN);
    if (isGraphite(k)) {
      const off = qg[k] / (MSR.hFG / ACTIVE);
      tg.push(tf[k] + off);
      ng.push(prevN + KAPPA_G * off);
    }
  }
  return { tf, tg, tc, nf, ng };
}

/** Radiator heat (MW) for a set of steady temperatures. */
export function radiatorMW(tc: readonly number[], air: number) {
  const kr = radConductance(air);
  let q = 0;
  for (let k = RAD; k < RAD + RAD_N; k++) q += kr * (tc[k] - MSR.airF);
  return q;
}

export type PresetAsk = { mode: MsrMode; doors: number; blowers: number; tSet: number; P?: number; xenon: boolean; shims: number };

function baseState(): MsrState {
  return {
    t: 0,
    n: 0,
    sur: 0,
    c: MSR_GROUPS.map(() => Array(NF).fill(0)),
    dh: decayFor(0),
    xe: { I: 0, X: 0 },
    tf: Array(NF).fill(T_REF),
    tg: Array(ACTIVE).fill(T_REF),
    tc: Array(NC).fill(T_REF),
    nf: Array(UP_CELLS).fill(T_REF),
    ng: Array(ACTIVE).fill(T_REF),
    fuelPump: true,
    fuelPumpFlow: 1,
    flow: 1,
    coolPump: true,
    coolFlow: 1,
    rods: [RODS.stroke, RODS.stroke, RODS.stroke],
    doors: 0,
    blowers: 0,
    blowerFlow: RADIATOR.blowerAir[0],
    air: 0,
    mode: "start",
    tSet: MSR.tOutF,
    tSetTarget: MSR.tOutF,
    pRef: 0,
    servoDir: 0,
    loadScram: null,
    scram: null,
    drain: null,
    drained: 0,
    radColdS: 0,
    radFrozen: false,
    qHx: 0,
    qRad: 0,
    eIn: 0,
    eOut: 0,
  };
}

/** Regulating rod position (in) that makes the core just critical with the shims where they are; NaN if it can't. */
export function criticalReg(s: MsrState) {
  // steady with the source: ρ = β − Λ(Σλc + S)/n
  const loss = 1e5 * (MSR_BETA - (MSR_LAMBDA * (delayedSource(s.c) + MSR_SOURCE)) / Math.max(1e-30, s.n));
  const f = (x: number) => {
    const r = msrReactivity({ ...s, rods: [x, s.rods[1], s.rods[2]] }).total;
    return r - loss;
  };
  if (f(0) > 0 || f(RODS.stroke) < 0) return NaN;
  let lo = 0;
  let hi: number = RODS.stroke;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

export function msrPreset(a: PresetAsk): MsrState {
  const s = baseState();
  s.mode = a.mode;
  s.tSet = s.tSetTarget = a.tSet;
  s.doors = a.doors;
  s.blowers = a.blowers;
  s.blowerFlow = RADIATOR.blowerAir[a.blowers];
  s.air = airFor(a.doors, a.blowers);
  let P: number;
  if (a.P !== undefined && a.P < 0.01) {
    // zero power, doors shut: the loop sits isothermal where the heaters hold it
    P = a.P;
  } else if (a.P !== undefined) {
    // power given: find the doors that carry it with the outlet at the setpoint
    P = a.P;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 50; i++) {
      const d = (lo + hi) / 2;
      const th = thermalSteady(1, 1, 1, airFor(d, a.blowers));
      const out = MSR.airF + P * (th.tf[OUTLET] - MSR.airF);
      if (out > a.tSet) lo = d;
      else hi = d;
    }
    s.doors = (lo + hi) / 2;
    s.air = airFor(s.doors, a.blowers);
  } else {
    // doors given: the power that holds the outlet at the setpoint
    const th = thermalSteady(1, 1, 1, s.air);
    P = (a.tSet - MSR.airF) / (th.tf[OUTLET] - MSR.airF);
  }
  s.n = P / MSR.ratedMW;
  if (s.air > 0) {
    const th = thermalSteady(1, 1, 1, s.air);
    const sc = (x: number) => MSR.airF + P * (x - MSR.airF);
    s.tf = th.tf.map(sc);
    s.tg = th.tg.map(sc);
    s.tc = th.tc.map(sc);
    s.nf = th.nf.map(sc);
    s.ng = th.ng.map(sc);
    s.qRad = radiatorMW(s.tc, s.air);
    s.qHx = s.qRad;
  }
  s.dh = decayFor(s.n);
  s.c = precursorsSteady(s.n, 1);
  if (a.xenon) {
    s.xe.I = (XE.gammaI * s.n) / XE.lI;
    s.xe.X = ((XE.gammaI + XE.gammaX) * s.n) / (XE.lX + XE.sigmaPhi * s.n + XE_STRIP);
  }
  s.rods = [RODS.stroke, a.shims, a.shims];
  const x = criticalReg(s);
  s.rods[0] = Number.isFinite(x) ? x : RODS.stroke;
  s.pRef = P;
  return s;
}

/** Zero power, 10 W: fuel circulating at 1200 °F, radiator doors shut, Start mode. The zero-power experiments ran here. */
export const msrPresetZero = () => msrPreset({ mode: "start", doors: 0, blowers: 0, tSet: MSR.tOutF, P: 10e-6, xenon: false, shims: 40 });
/** 1 MW in Run: the servo holding 1210 °F, doors part open on natural draft, xenon at its 1 MW level. */
export const msrPresetLow = () => msrPreset({ mode: "run", doors: 0, blowers: 0, tSet: MSR.tOutF, P: 1, xenon: true, shims: 40 });
/** Full load: doors open, both blowers, the servo at 1210 °F; power is whatever the radiator takes (about 7.7 MW). */
export const msrPresetFull = () => msrPreset({ mode: "run", doors: 1, blowers: 2, tSet: MSR.tOutF, xenon: true, shims: 40 });

/* ------------------------------------------------------------------ readings */

export function msrReadings(s: MsrState) {
  const rho = msrReactivity(s);
  const inCore = delayedInCore(s);
  const omega = s.sur / 26.06;
  const fis = MSR.ratedMW * s.n;
  const decay = MSR.ratedMW * s.dh.reduce((a, b) => a + b, 0);
  return {
    powerMW: fis * (1 - DECAY_TOTAL) + decay,
    fissionMW: fis,
    decayMW: decay,
    sur: s.sur,
    period: Math.abs(omega) > 1e-6 ? 1 / omega : Infinity,
    tOut: s.tf[OUTLET],
    tIn: s.tf[INLET],
    fuelNuc: nuclearFuelF(s),
    graphiteNuc: nuclearGraphiteF(s),
    coolHot: s.tc[HX_COOL_OUT],
    radIn: s.tc[RAD],
    radOut: s.tc[RAD_OUT],
    coolCold: s.tc[NC - 1],
    qHx: s.qHx,
    qRad: s.qRad,
    airPct: s.air * 100,
    doorsPct: s.doors * 100,
    flowPct: s.flow * 100,
    coolFlowPct: s.coolFlow * 100,
    rho,
    /** Delayed neutrons born in the core, % of β; and what is missing, pcm. */
    inCorePct: inCore * 100,
    lossPcm: MSR_BETA * 1e5 * (1 - inCore),
    xenonPcm: rho.xenon,
    drainedPct: s.drained * 100,
  };
}
export type MsrReadings = ReturnType<typeof msrReadings>;

/** Why withdrawal is stopped, if it is. */
export function msrRodBlock(s: MsrState, which: "reg" | "shim" = "reg"): string | null {
  if (s.scram) return "scrammed";
  if (s.drain) return "draining";
  const periodS = s.sur > 1e-6 ? 26.06 / s.sur : Infinity;
  const limit = s.mode === "run" && which === "reg" ? INHIBIT.servoPeriodS : INHIBIT.manualPeriodS;
  if (periodS > 0 && periodS < limit) return `period under ${limit} s`;
  const pos = which === "reg" ? s.rods[0] : Math.min(s.rods[1], s.rods[2]);
  if (pos >= RODS.stroke) return "fully withdrawn";
  return null;
}

/* ------------------------------------------------------------------ actions */

export type MsrAction =
  | { kind: "scram" }
  | { kind: "reset" }
  | { kind: "mode"; to: MsrMode }
  | { kind: "fuelPump"; on: boolean }
  | { kind: "coolPump"; on: boolean }
  | { kind: "blowers"; count: number }
  | { kind: "loadScram" }
  | { kind: "resetLoad" }
  | { kind: "setpoint"; tF: number }
  | { kind: "drain" };

function doScram(s: MsrState, cause: MsrScramCause) {
  s.scram = { cause, t: s.t, n: s.n, pos: [...s.rods] };
}
function doLoadScram(s: MsrState, cause: string) {
  if (!s.loadScram) s.loadScram = { cause, t: s.t };
  s.blowers = 0;
}
function startDrain(s: MsrState, cause: string) {
  if (s.drain) return;
  s.drain = { cause, t: s.t };
  s.fuelPump = false;
  if (s.mode === "run") s.mode = "start";
}

/** Board actions. Returns a message when an action is refused or needs saying. */
export function msrAct(s: MsrState, a: MsrAction): string | null {
  switch (a.kind) {
    case "scram":
      if (!s.scram) doScram(s, "manual");
      return null;
    case "reset":
      if (!s.scram) return null;
      if (s.tf[OUTLET] > TRIP.outletF) return "The core outlet is still above 1300 °F; the scram stays in.";
      s.scram = null;
      return "Scram reset. The rods stay where they fell; withdraw them by hand.";
    case "mode":
      if (a.to === s.mode) return null;
      if (a.to === "run") {
        if (s.scram || s.drain) return "Not with the rods scrammed or the fuel draining.";
        const r = msrReadings(s);
        if (r.powerMW < SERVO.runMinMW) return "Run needs about 1 MW: the servo works above that.";
      if (s.fuelPumpFlow < SERVO.minFlow) return "Run needs the fuel pump: the servo steers by the outlet temperature.";
        s.pRef = r.powerMW;
      }
      s.mode = a.to;
      return a.to === "run" ? "Run: the servo now holds the core outlet with the regulating rod." : "Start: the rods are yours again.";
    case "fuelPump":
      if (a.on && s.drain) return "The fuel is draining; the pump stays off.";
      s.fuelPump = a.on;
      return null;
    case "coolPump":
      if (a.on && s.radFrozen) return "The radiator tubes are frozen; the coolant can't move.";
      s.coolPump = a.on;
      return null;
    case "blowers":
      if (a.count > 0 && s.loadScram) return "The load scram is in; reset it first.";
      s.blowers = Math.max(0, Math.min(2, a.count));
      return null;
    case "loadScram":
      doLoadScram(s, "manual");
      return null;
    case "resetLoad": {
      if (!s.loadScram) return null;
      if (s.coolFlow < RADIATOR.lowFlow) return "Coolant flow is still low; the doors stay shut.";
      if (s.tc[RAD_OUT] < RADIATOR.loadScramF) return "The radiator salt is still under 900 °F; the doors stay shut.";
      s.loadScram = null;
      return null;
    }
    case "setpoint":
      s.tSetTarget = Math.max(1150, Math.min(1250, a.tF));
      return null;
    case "drain":
      if (s.drain) return null;
      if (!s.scram) doScram(s, "manual");
      startDrain(s, "manual");
      return "Rods in, fuel pump off, freeze valve thawing: about 5 minutes, then the salt drains to the tanks.";
  }
}

/* ------------------------------------------------------------------ the step */

const scratchF = new Float64Array(NF);
const scratchC = new Float64Array(NC);
const scratchN = new Float64Array(UP_CELLS);

/** Moves a ring of cells on by f·h/τ of a cell (explicit upwind; the caller keeps f·h/τ under 1). */
function advectRing(arr: number[], taus: readonly { tau: number }[], f: number, h: number, scratch: Float64Array) {
  const n = arr.length;
  for (let k = 0; k < n; k++) scratch[k] = arr[k];
  for (let k = 0; k < n; k++) {
    const up = scratch[k === 0 ? n - 1 : k - 1];
    arr[k] += ((f * h) / taus[k].tau) * (up - scratch[k]);
  }
}

export function stepMsr(s: MsrState, inp: MsrInputs, dt: number, opts: MsrStepOptions = {}): MsrState {
  const maxStep = Math.min(opts.maxStep ?? 0.05, 0.05); // the 0.325 s coolant cells need f·h/τ under 1; the salt moves 0.05 s a step
  let left = dt;
  while (left > 1e-12) {
    const omega = Math.abs(s.sur) / 26.06;
    let h = Math.min(maxStep, left, omega > 1e-6 ? 0.004 / omega : maxStep);
    if (s.scram && s.t - s.scram.t < 1.5) h = Math.min(h, 0.005);
    h = Math.max(h, Math.min(left, 1e-5));
    sub(s, inp, h, opts);
    left -= h;
  }
  return s;
}

function sub(s: MsrState, inp: MsrInputs, h: number, opts: MsrStepOptions) {
  /* setpoint drive */
  const ds = SERVO.setRateFS * h;
  s.tSet += Math.max(-ds, Math.min(ds, s.tSetTarget - s.tSet));

  /* pumps and flow */
  if (s.fuelPump) s.fuelPumpFlow += (1 - s.fuelPumpFlow) * Math.min(1, h / PUMPS.upTau);
  else s.fuelPumpFlow -= s.fuelPumpFlow * Math.min(1, h / PUMPS.downTau);
  const rise = Math.max(0, s.tf[OUTLET] - s.tf[INLET]);
  const nat = PUMPS.natural * Math.sqrt(rise);
  s.flow = s.drained >= 1 ? 0 : Math.max(s.fuelPumpFlow, nat) * (1 - s.drained);
  if (s.radFrozen) s.coolPump = false;
  if (s.coolPump) s.coolFlow += (1 - s.coolFlow) * Math.min(1, h / PUMPS.upTau);
  else s.coolFlow -= s.coolFlow * Math.min(1, h / PUMPS.downTau);
  const fc = s.radFrozen ? 0 : Math.max(s.coolFlow, PUMPS.coolNatural);

  /* the servo needs the pump: without fuel flow the outlet answers too slowly to steer by */
  if (s.mode === "run" && s.fuelPumpFlow < SERVO.minFlow) s.mode = "start";

  /* rods */
  if (s.scram) {
    const tt = s.t - s.scram.t - RODS.clutchS;
    if (tt > 0) {
      const fall = 0.5 * RODS.accel * tt * tt;
      s.rods = s.scram.pos.map((x) => Math.max(0, x - fall));
    }
  } else {
    const v = RODS.speed * h;
    const blockReg = msrRodBlock(s, "reg");
    const blockShim = msrRodBlock(s, "shim");
    // shims: always by hand
    if (inp.shim === -1) for (const i of [1, 2]) s.rods[i] = Math.max(0, s.rods[i] - v);
    else if (inp.shim === 1 && !blockShim) for (const i of [1, 2]) s.rods[i] = Math.min(RODS.stroke, s.rods[i] + v);
    // regulating rod: by hand in Start, the servo in Run
    let dir: -1 | 0 | 1 = 0;
    if (s.mode === "run" && !s.drain) {
      const r = s.tf[OUTLET];
      const pNow = MSR.ratedMW * s.n;
      s.pRef = Math.max(SERVO.minMW, Math.min(SERVO.maxMW, s.pRef + (SERVO.kpMWF / SERVO.resetS) * (s.tSet - r) * h));
      const pDem = Math.max(SERVO.minMW, Math.min(SERVO.maxMW, s.pRef + SERVO.kpMWF * (s.tSet - r)));
      const e = Math.log(pDem / Math.max(1e-9, pNow)) - SERVO.leadS * (s.sur / 26.06);
      dir = e > SERVO.band ? 1 : e < -SERVO.band ? -1 : 0;
    } else dir = inp.reg;
    s.servoDir = s.mode === "run" ? dir : 0;
    if (dir === -1) s.rods[0] = Math.max(0, s.rods[0] - v);
    else if (dir === 1 && !blockReg) s.rods[0] = Math.min(RODS.stroke, s.rods[0] + v);
  }

  /* radiator doors and air */
  if (s.loadScram) s.doors = Math.max(0, s.doors - RADIATOR.dropPerS * h);
  else if (inp.doors !== 0) s.doors = Math.max(0, Math.min(1, s.doors + inp.doors * RADIATOR.doorPerS * h));
  // the blowers spin up and down; the doors cut the air at once
  s.blowerFlow += (RADIATOR.blowerAir[s.blowers] - s.blowerFlow) * Math.min(1, h / RADIATOR.airTau);
  s.air = s.doors * s.blowerFlow;

  /* precursors ride the salt; then kinetics */
  for (let i = 0; i < MSR_GROUPS.length; i++) advectRing(s.c[i], FUEL_CELLS, s.flow, h, scratchF);
  const rho = msrReactivity(s, opts.extraPcm ?? 0).total / 1e5;
  const n0 = s.n;
  let coef = 1 - (h * (rho - MSR_BETA)) / MSR_LAMBDA;
  let rhs = n0 + h * MSR_SOURCE;
  for (let i = 0; i < MSR_GROUPS.length; i++) {
    const g = MSR_GROUPS[i];
    const d = 1 + h * g.lambda;
    let ai = 0;
    for (let k = 0; k < NF; k++) ai += IMP[k] * s.c[i][k] * FUEL_CELLS[k].tau;
    coef -= (h * h * g.lambda * g.beta) / (MSR_LAMBDA * d);
    rhs += (h * g.lambda * ai) / d;
  }
  const n1 = Math.max(1e-14, coef > 0 ? rhs / coef : n0 * 10);
  for (let i = 0; i < MSR_GROUPS.length; i++) {
    const g = MSR_GROUPS[i];
    const d = 1 + h * g.lambda;
    const ci = s.c[i];
    for (let k = 0; k < NF; k++) ci[k] = (ci[k] + ((h * g.beta) / MSR_LAMBDA) * n1 * (PROD[k] / FUEL_CELLS[k].tau)) / d;
  }
  s.n = n1;
  s.sur += (26.06 * (Math.log(s.n / n0) / h) - s.sur) * Math.min(1, h / 1.0);

  const decay = s.drained >= 1 ? 0 : decayStep(s.dh, s.n, h);
  if (!opts.freezePoisons) {
    const dI = XE.gammaI * s.n - XE.lI * s.xe.I;
    const strip = s.flow > 0.5 ? XE_STRIP : XE_STRIP * s.flow * 2; // the pump bowl's spray needs the pump
    const dX = XE.gammaX * s.n + XE.lI * s.xe.I - (XE.lX + XE.sigmaPhi * s.n + strip) * s.xe.X;
    s.xe.I += dI * h;
    s.xe.X += dX * h;
  }

  /* heat */
  if (s.drained < 1) {
    const wet = 1 - s.drained;
    const fis = MSR.ratedMW * (1 - DECAY_TOTAL) * s.n * wet;
    const dec = MSR.ratedMW * decay * wet;
    const g = MSR.graphiteShare;
    // move the salt
    const nfIn = s.tf[INLET];
    advectRing(s.tf, FUEL_CELLS, s.flow, h, scratchF);
    advectRing(s.tc, COOL_CELLS, fc, h, scratchC);
    // the shadow channel is fed from the same inlet
    for (let k = 0; k < UP_CELLS; k++) scratchN[k] = s.nf[k];
    for (let k = 0; k < UP_CELLS; k++) {
      const up = k === 0 ? nfIn : scratchN[k - 1];
      s.nf[k] += ((s.flow * h) / FUEL_CELLS[k].tau) * (up - scratchN[k]);
    }
    // core: fission into salt and graphite; graphite to salt
    const hCell = MSR.hFG / ACTIVE;
    const gCap = MSR.graphiteH / ACTIVE;
    for (let k = 0; k < UP_CELLS; k++) {
      const cap = MSR.cFuel * FUEL_CELLS[k].tau;
      const active = isGraphite(k);
      const qSalt = fis * PROD[k] * (active ? 1 - g : 1);
      const qDec = dec * DECAY_SHARE[k];
      let qGf = 0;
      let qGfN = 0;
      if (active) {
        const j = k - G0;
        qGf = hCell * (s.tg[j] - s.tf[k]);
        qGfN = hCell * (s.ng[j] - s.nf[k]);
        s.tg[j] += ((fis * PROD[k] * g - qGf) / gCap) * h;
        s.ng[j] += ((KAPPA_G * fis * PROD[k] * g - qGfN) / gCap) * h;
      }
      s.tf[k] += ((qSalt + qDec + qGf) / cap) * h;
      s.nf[k] += ((KAPPA * qSalt + qDec + qGfN) / cap) * h;
    }
    for (let k = UP_CELLS; k < NF; k++) s.tf[k] += ((fis * PROD[k] + dec * DECAY_SHARE[k]) / (MSR.cFuel * FUEL_CELLS[k].tau)) * h;
    // heat exchanger, counterflow
    let qHx = 0;
    const u = MSR.uaHx / HX_N;
    for (let j = 0; j < HX_N; j++) {
      const kf = HX_FUEL + j;
      const kc = HX_N - 1 - j;
      const q = u * (s.tf[kf] - s.tc[kc]);
      s.tf[kf] -= (q / (MSR.cFuel * FUEL_CELLS[kf].tau)) * h;
      s.tc[kc] += (q / (MSR.cCool * COOL_CELLS[kc].tau)) * h;
      qHx += q;
    }
    s.qHx = qHx;
    s.eIn += (fis + dec) * h;
  } else {
    s.qHx = 0;
    advectRing(s.tc, COOL_CELLS, fc, h, scratchC);
  }
  // radiator
  const kr = radConductance(s.air);
  let qRad = 0;
  for (let k = RAD; k < RAD + RAD_N; k++) {
    const q = kr * (s.tc[k] - MSR.airF);
    s.tc[k] -= (q / (MSR.cCool * COOL_CELLS[k].tau)) * h;
    qRad += q;
  }
  s.qRad = qRad;
  s.eOut += qRad * h;
  s.t += h;

  /* drain */
  if (s.drain && s.t - s.drain.t > DRAIN.thawS) s.drained = Math.min(1, s.drained + h / DRAIN.drainS);

  /* radiator freezing */
  if (s.tc[RAD_OUT] < MSR.liquidusCoolF && fc > 0) s.radColdS += h;
  else s.radColdS = Math.max(0, s.radColdS - h);
  if (s.radColdS > RADIATOR.freezeS) s.radFrozen = true;

  /* protection */
  if (s.coolFlow < RADIATOR.lowFlow) doLoadScram(s, "coolant flow lost");
  if (s.tc[RAD_OUT] < RADIATOR.loadScramF && s.doors > 0) doLoadScram(s, "radiator salt under 900 °F");
  if (s.tf[OUTLET] > TRIP.outletF && s.drained < 1) {
    if (!s.scram) doScram(s, "core outlet above 1300 °F");
    startDrain(s, "core outlet above 1300 °F");
  }
  if (!s.scram) {
    if (MSR.ratedMW * s.n > TRIP.fluxMW) doScram(s, "flux above 15 MW");
    else if (s.sur > 26.06 / TRIP.periodS) doScram(s, "period shorter than 1 s");
  }
}

/** Stored heat above 0 °F, MJ: salt, graphite and coolant (the tests check it against eIn − eOut). */
export function msrStoredEnergy(s: MsrState) {
  let e = 0;
  for (let k = 0; k < NF; k++) e += MSR.cFuel * FUEL_CELLS[k].tau * s.tf[k] * (1 - s.drained);
  for (let j = 0; j < ACTIVE; j++) e += (MSR.graphiteH / ACTIVE) * s.tg[j];
  for (let k = 0; k < NC; k++) e += MSR.cCool * COOL_CELLS[k].tau * s.tc[k];
  return e;
}
