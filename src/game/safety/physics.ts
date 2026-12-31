/**
 * The heat half of the safety analysis: one fuel rod, one hot channel of water, point kinetics and energy balances.
 *
 * Teaching models, worked with public formulas and typical sizes. Each case says what it leaves out (cases.ts). None of
 * it is a licensing calculation: that takes checked codes, a plant's own numbers and a review.
 *
 * Rod and channel: 17×17 fuel, 193 assemblies, 264 rods each, BEAVRS sizes, the same as the OpenMC models.
 */
import { BORON, COEFF, moderatorTemp, NI, PLANT, presetHfp, stepPlant } from "../plantModel/model";
import { decayFor, decayStep, kineticsStepWith, precursorsWith, scaleGroups } from "../plantModel/core";
import { hLiquid } from "../plantModel/water";
import { GEN_TIME_PWR, KEEPIN_U235 } from "../academy/physics";

/* ---------------------------------------------------------------- sizes */

const R_FUEL = 0.0039218;
const R_CI = 0.0040005;
const R_CO = 0.004572;
const PITCH = 0.0126;
export const HEIGHT = 3.6576;
export const RODS = 264 * 193;
/** Share of the core's heat made in the fuel; the rest is made in the water. */
const IN_FUEL = 0.974;
/** Water that goes through the core but not past the rods. */
const BYPASS = 0.06;
const A_FLOW = PITCH ** 2 - Math.PI * R_CO ** 2;
const D_H = (4 * A_FLOW) / (2 * Math.PI * R_CO);
const FLOW_AREA_CORE = 4.75; // m², typical of a 193-assembly core
export const G_FULL = (PLANT.flowKgS * (1 - BYPASS)) / FLOW_AREA_CORE;
/** Average heat of a metre of rod at full power, W/m. About 17.8 kW/m. */
export const Q_AVG = (PLANT.coreMW * 1e6 * IN_FUEL) / (RODS * HEIGHT);

/** How much hotter than average: the hottest rod, and the hottest height on it. Typical limits for this fuel. */
export const PEAK = { rod: 1.55, height: 1.55 };
export const F_Q = PEAK.rod * PEAK.height;

/* ------------------------------------------------------------- materials */

const K = 273.15;
/** UO₂ conductivity, W/m·K, 95 % dense (Fink 2000). */
export const kFuel = (tC: number) => {
  const t = (tC + K) / 1000;
  return 100 / (7.5408 + 17.692 * t + 3.6142 * t * t) + (6400 / t ** 2.5) * Math.exp(-16.35 / t);
};
const [C1, TH, C2, C3, EA] = [302.27, 548.68, 2.463e-3, 8.745e7, 18531.7];
/** UO₂ enthalpy above 25 °C, J/kg (Fink 2000). */
export const hFuel = (tC: number) => {
  const T = tC + K;
  return C1 * TH * (1 / (Math.exp(TH / T) - 1) - 1 / (Math.exp(TH / 298.15) - 1)) + C2 * (T * T - 298.15 ** 2) + C3 * Math.exp(-EA / T);
};
export const cpFuel = (tC: number) => {
  const T = tC + K;
  const e = Math.exp(TH / T);
  return (C1 * (TH / T) ** 2 * e) / (e - 1) ** 2 + 2 * C2 * T + (C3 * EA * Math.exp(-EA / T)) / (T * T);
};
export const CAL = 4184; // J/kg in one cal/g
const RHO_FUEL = 10257;
const RHO_CLAD = 6550;
const CP_CLAD = 330;

/* ------------------------------------------------------------ the fuel rod */

const N = 10;
const EDGE = Array.from({ length: N + 1 }, (_, i) => (R_FUEL * i) / N);
const AREA = Array.from({ length: N }, (_, i) => Math.PI * (EDGE[i + 1] ** 2 - EDGE[i] ** 2));
const MID = Array.from({ length: N }, (_, i) => (EDGE[i] + EDGE[i + 1]) / 2);
const A_FUEL = Math.PI * R_FUEL ** 2;
const A_CLAD = Math.PI * (R_CO ** 2 - R_CI ** 2);
const K_CLAD = 16;
/** Pellet to cladding, W/m²K. Typical early in life. */
const H_GAP = 5700;

/** Temperatures in °C: ten rings of pellet, then the cladding. */
export type Rod = Float64Array;

/** One implicit step of heat through the rod. q: W/m made in the pellet. h: W/m²K to water at tw. dt = Infinity settles it. */
export function stepRod(T: Rod, q: number, h: number, tw: number, dt: number) {
  const a = new Float64Array(N + 1), b = new Float64Array(N + 1), c = new Float64Array(N + 1), d = new Float64Array(N + 1);
  const inv = dt === Infinity ? 0 : 1 / dt;
  const link = new Float64Array(N + 1); // conductance from ring i outward, W/m·K
  for (let i = 0; i < N - 1; i++) link[i] = (2 * Math.PI * EDGE[i + 1] * ((kFuel(T[i]) + kFuel(T[i + 1])) / 2)) / (MID[i + 1] - MID[i]);
  const rOut = Math.log(EDGE[N] / MID[N - 1]) / (2 * Math.PI * kFuel(T[N - 1])) + 1 / (2 * Math.PI * ((R_FUEL + R_CI) / 2) * H_GAP) + Math.log((R_CI + R_CO) / 2 / R_CI) / (2 * Math.PI * K_CLAD);
  link[N - 1] = 1 / rOut;
  link[N] = 1 / (1 / (2 * Math.PI * R_CO * h) + Math.log(R_CO / ((R_CI + R_CO) / 2)) / (2 * Math.PI * K_CLAD));
  for (let i = 0; i <= N; i++) {
    const m = i < N ? RHO_FUEL * cpFuel(T[i]) * AREA[i] : RHO_CLAD * CP_CLAD * A_CLAD;
    const left = i > 0 ? link[i - 1] : 0;
    a[i] = -left;
    c[i] = i < N ? -link[i] : 0;
    b[i] = m * inv + left + link[i];
    d[i] = m * inv * T[i] + (i < N ? (q * AREA[i]) / A_FUEL : link[N] * tw);
  }
  for (let i = 1; i <= N; i++) {
    const w = a[i] / b[i - 1];
    b[i] -= w * c[i - 1];
    d[i] -= w * d[i - 1];
  }
  T[N] = d[N] / b[N];
  for (let i = N - 1; i >= 0; i--) T[i] = (d[i] - c[i] * T[i + 1]) / b[i];
  /** W/m into the water. */
  return link[N] * (T[N] - tw);
}

export function steadyRod(q: number, h: number, tw: number): Rod {
  const T = new Float64Array(N + 1).fill(tw + 300);
  for (let i = 0; i < 40; i++) stepRod(T, q, h, tw, Infinity);
  return T;
}
const over = (T: Rod, f: (t: number) => number) => {
  let s = 0;
  for (let i = 0; i < N; i++) s += f(T[i]) * AREA[i];
  return s / A_FUEL;
};
export const fuelMean = (T: Rod) => over(T, (t) => t);
/** Heat held in the pellet across its whole width, cal/g above 25 °C: the number the rod-ejection limits are written in. */
export const fuelCal = (T: Rod) => over(T, hFuel) / CAL;

/* ------------------------------------------------------- the hot channel */

/** Saturated water, kJ/kg, 13 to 17 MPa (IAPWS-IF97, checked against the iapws package). */
const SATW: readonly (readonly [number, number, number])[] = [[13, 1531.4, 2662.9], [14, 1570.9, 2638.1], [15, 1610.2, 2610.9], [16, 1649.7, 2580.8], [17, 1690.0, 2547.4]];
export function satH(p: number) {
  const i = Math.max(0, Math.min(SATW.length - 2, Math.floor(p) - 13));
  const f = p - SATW[i][0];
  return { hf: SATW[i][1] + f * (SATW[i + 1][1] - SATW[i][1]), hg: SATW[i][2] + f * (SATW[i + 1][2] - SATW[i][2]) };
}

/**
 * W-3: the heat flux at which steam blankets the rod, kW/m², for evenly heated rods (Tong 1967; SI form as printed in
 * MIT 22.313J). p in MPa, G in kg/m²s, x is steam quality, enthalpies in kJ/kg. Fitted for 5.5–16 MPa, 1,360–6,800 kg/m²s, x −0.15 to 0.15.
 */
export function w3(p: number, G: number, x: number, hf: number, hin: number) {
  const X = Math.max(-0.15, Math.min(0.15, x));
  return (2.022 - 0.06238 * p + (0.1722 - 0.01427 * p) * Math.exp((18.177 - 0.5987 * p) * X))
    * ((0.1484 - 1.596 * X + 0.1729 * X * Math.abs(X)) * 2.326 * G + 3271)
    * (1.157 - 0.869 * X) * (0.2664 + 0.8357 * Math.exp(-124.1 * D_H)) * (0.8258 + 0.0003413 * (hf - hin));
}

const Z = 24;
const DZ = HEIGHT / Z;
/** A chopped cosine up the rod: the average is 1 and the top of the hump is PEAK.height. */
const SHAPE = (() => {
  let lo = 0.01, hi = Math.PI / 2;
  for (let i = 0; i < 60; i++) {
    const a = (lo + hi) / 2;
    if (a / Math.sin(a) < PEAK.height) lo = a;
    else hi = a;
  }
  return Array.from({ length: Z }, (_, i) => PEAK.height * Math.cos(((2 * (i + 0.5)) / Z - 1) * lo));
})();

/**
 * The smallest margin to steam blanketing up the hottest channel (DNBR: the flux that would do it over the flux there is).
 * flux: W/m of heat reaching the water at each height. h: water enthalpy at each height, kJ/kg. Tong's factor carries what the heat below did.
 */
export function dnbr(flux: ArrayLike<number>, h: ArrayLike<number>, G: number, p: number, hin: number) {
  const { hf, hg } = satH(p);
  let least = Infinity, at = 0;
  for (let i = 0; i < Z; i++) {
    const x = (h[i] - hf) / (hg - hf);
    const C = (185.6 * (1 - Math.min(0.9, x)) ** 4.31) / G ** 0.478;
    const l = (i + 0.5) * DZ;
    let sum = 0;
    for (let j = 0; j <= i; j++) sum += flux[j] * Math.exp(-C * (l - (j + 0.5) * DZ)) * (j === i ? DZ / 2 : DZ);
    const F = Math.max(1, (C * sum) / (flux[i] * (1 - Math.exp(-C * l))));
    const r = w3(p, G, x, hf, hin) / F / (flux[i] / (2 * Math.PI * R_CO) / 1000);
    if (r < least) [least, at] = [r, i];
  }
  return { least, x: (h[at] - hf) / (hg - hf), z: (at + 0.5) / Z };
}

/** The reactor's own operating point, as a share of the design's 3,411 MWt and full flow. */
export type Point = { power: number; flow: number; tIn: number; p: number };
/** Safety analysis starts from the worst end of what the instruments could be wrong by: 2 % more power, 2.2 °C warmer, 0.2 MPa less. */
export const worst = (o: Point): Point => ({ power: o.power * 1.02, flow: o.flow, tIn: o.tIn + 2.2, p: o.p - 0.21 });

/** Settled hot channel: water enthalpy up the channel and the margin. */
export function channel(o: Point) {
  const G = G_FULL * o.flow;
  const hin = hLiquid(o.tIn) / 1000;
  const flux = SHAPE.map((s) => Q_AVG * PEAK.rod * o.power * s);
  const h: number[] = [];
  let e = hin;
  for (let i = 0; i < Z; i++) {
    const d = ((flux[i] / IN_FUEL) * DZ) / (G * A_FLOW) / 1000;
    h.push(e + d / 2);
    e += d;
  }
  return { G, hin, flux, h, ...dnbr(flux, h, G, o.p, hin) };
}

/* ---------------------------------------------------------- loss of flow */

/** Pumps lose power. Their flywheels carry them: flow halves in this many seconds. Typical of a four-loop plant. */
export const COAST_S = 12;
/** From the pumps losing voltage to the rods starting to fall (Comanche Peak's analysis uses 1.5 s), and to the bottom of the fast part. */
export const TRIP = { delay: 1.5, fall: 2.7, worth: 0.04 };
/** How much of the rods' worth is in, for a share x of the way down: little at the top, most through the middle. */
const inWorth = (x: number) => { const y = Math.max(0, Math.min(1, x)); return y - Math.sin(2 * Math.PI * y) / (2 * Math.PI); };
const H_WATER = 34000;
const RHO_WATER = 710;

export type FlowRun = { t: number; dnbr: number; flow: number; power: number }[];
export function lossOfFlow(point: Point, seconds = 8, every = 0.25, trip = true): FlowRun {
  const o = worst(point);
  const s = channel(o);
  const tw = 335;
  const rods = SHAPE.map((f) => steadyRod(Q_AVG * PEAK.rod * o.power * f, H_WATER, tw));
  const h = [...s.h];
  const flux = [...s.flux];
  let n = o.power;
  const c = precursorsWith(KEEPIN_U235, GEN_TIME_PWR, n);
  const dh = decayFor(n);
  const mean = steadyRod(Q_AVG * o.power, H_WATER, 310);
  const T0 = fuelMean(mean);
  const out: FlowRun = [];
  const dt = 0.01;
  let decay = decayStep(dh, n, 0);
  const total0 = decay;
  for (let i = 0; i * dt <= seconds + 1e-9; i++) {
    const t = i * dt;
    const f = o.flow / (1 + t / COAST_S);
    if (i % Math.round(every / dt) === 0) out.push({ t, dnbr: dnbr(flux, h, G_FULL * f, o.p, s.hin).least, flow: f / o.flow, power: (n * (1 - total0 / o.power) + decay) / o.power });
    const rho = (trip ? -TRIP.worth * inWorth((t - TRIP.delay) / TRIP.fall) : 0) - 2.26e-5 * (fuelMean(mean) - T0);
    n = kineticsStepWith(KEEPIN_U235, GEN_TIME_PWR, n, c, rho, dt, 0);
    decay = decayStep(dh, n, dt);
    const heat = n * (1 - total0 / o.power) + decay;
    stepRod(mean, Q_AVG * heat, H_WATER, 310, dt);
    const G = G_FULL * f;
    let below = s.hin;
    for (let z = 0; z < Z; z++) {
      flux[z] = stepRod(rods[z], Q_AVG * PEAK.rod * heat * SHAPE[z], H_WATER, tw, dt);
      // water moves up and warms: implicit, so a short step isn't needed
      const m = RHO_WATER * A_FLOW * DZ, w = G * A_FLOW * dt;
      h[z] = (m * h[z] + w * below + ((flux[z] + Q_AVG * PEAK.rod * heat * SHAPE[z] * (1 / IN_FUEL - 1)) * DZ * dt) / 1000) / (m + w);
      below = h[z];
    }
  }
  return out;
}

/* --------------------------------------------------- rods pulled at power */

/** A licensing analysis lets the high-power trip come late, at 118 %. The plant model trips at 109 %, so whatever is over full power is doubled. */
const LATE = (118 - 100) / (100 * NI.prHighTripN - 100);
export type PullRun = { least: number; power: number; cause: string | null; t: number };
/**
 * Control rods pulled out by a fault while the plant is at full power, adding this many pcm a second. The game's own plant model runs it
 * (stepPlant), trips included, and the hot channel reads the margin. hotTrip: with the overtemperature ΔT trip, or as if there were none. feedback: whether warm water pushes back, as late in a cycle, or doesn't, as early.
 */
export function pullRods(point: Point, pcmS: number, feedback: boolean, { hotTrip = true, seconds = 600 } = {}): PullRun {
  const s = presetHfp();
  const t0 = moderatorTemp(s);
  const [p0, c0] = [s.pzrP, s.tCold];
  const heat = () => { const q = (s.tFuel - moderatorTemp(s)) / (PLANT.tFuelFull - t0); return q > 1 ? 1 + (q - 1) * LATE : q; };
  let least = Infinity, power = 0, i = 0;
  const w = worst(point);
  while (s.t < seconds) {
    stepPlant(s, { rods: 0, boron: 0 }, 0.1, { extraPcm: (s.trip ? s.trip.t : s.t) * pcmS - (feedback ? 0 : COEFF.modPcmK * (moderatorTemp(s) - t0)), freezePoisons: true, noHotTrip: !hotTrip });
    power = Math.max(power, s.n);
    if (i++ % 5 === 0) least = Math.min(least, channel({ power: w.power * heat(), flow: w.flow, tIn: w.tIn + s.tCold - c0, p: w.p + s.pzrP - p0 }).least);
    if (s.trip && s.t > s.trip.t + 3) break;
  }
  return { least, power, cause: s.trip?.cause ?? null, t: s.trip?.t ?? seconds };
}

/* ----------------------------------------------------------- rod ejection */

/** Doppler falls off as one over the square root of temperature. Set so 292 to 627 °C gives the −2.26 pcm/K our OpenMC runs found. */
const DOP = (2.26e-5 * 335) / (2 * (Math.sqrt(900) - Math.sqrt(565)));
export const dopplerOf = (tC: number, t0C: number) => -2 * DOP * (Math.sqrt(tC + K) - Math.sqrt(t0C + K));

const pow = (k: number) => SHAPE.reduce((a, v) => a + v ** k, 0) / Z;
/** ⟨p³⟩/⟨p²⟩⟨p⟩ up the core. The map across it has its own, worked out with the OpenMC runs (neutronRuns.ts). */
export const WEIGHT_UP = pow(3) / pow(2) / pow(1);

export type Ejection = { peak: number; rise: number; power: number; width: number; dollars: number; trace: { t: number; n: number; cal: number }[] };
/**
 * A control rod thrown out of a core that is critical and making no heat, in a tenth of a second. worthPcm: what the rod was holding.
 * hot: the hottest spot against the average, once the rod is out. The whole core moves together (point kinetics).
 * weight: fuel heats most where the neutrons are, so its push back counts for more than the core's average temperature says. First-order
 * perturbation theory gives ⟨p³⟩/⟨p²⟩⟨p⟩ over the power map.
 */
export function ejectRod(worthPcm: number, hot: number, { weight = 1, beta = 0.0065, start = 1e-6, seconds = 3 } = {}): Ejection {
  const groups = scaleGroups(KEEPIN_U235, beta);
  const T0 = 292;
  let n = start;
  const c = precursorsWith(groups, GEN_TIME_PWR, n);
  const mean = new Float64Array(N + 1).fill(T0);
  const spot = new Float64Array(N + 1).fill(T0);
  const cal0 = fuelCal(spot);
  let t = 0, peak = cal0, top = 0, tripAt = Infinity, next = 0;
  const seen: [number, number][] = [];
  const trace: Ejection["trace"] = [];
  while (t < seconds) {
    const rho = (worthPcm / 1e5) * Math.min(1, t / 0.1) + weight * dopplerOf(fuelMean(mean), T0) - (t > tripAt ? 0.02 * inWorth((t - tripAt) / TRIP.fall) : 0);
    const h = t < 0.1 || t > 1 ? 1e-3 : n > 0.05 ? 2e-4 : 5e-4;
    n = kineticsStepWith(groups, GEN_TIME_PWR, n, c, rho, h, 0);
    if (n > 0.35 && tripAt === Infinity) tripAt = t + 0.5; // the low-power trip, at 35 %, half a second to act
    top = Math.max(top, n);
    seen.push([n, h]);
    stepRod(mean, Q_AVG * n, H_WATER, T0, h);
    stepRod(spot, Q_AVG * n * hot, 5000, T0, h); // the hot spot is given poor cooling, as a limiting analysis would
    const cal = fuelCal(spot);
    peak = Math.max(peak, cal);
    t += h;
    if (t >= next) { trace.push({ t, n, cal }); next += 0.05; }
  }
  const wide = seen.reduce((a, [v, h]) => a + (v > top / 2 ? h : 0), 0);
  return { peak, rise: peak - cal0, power: top, width: wide, dollars: worthPcm / 1e5 / beta, trace };
}

/* --------------------------------------------------------- boron dilution */

/** Pure water pumped in by mistake: seconds until the boron is down from a safe amount to where the core goes critical. */
export function dilution({ marginPcm, criticalPpm, worthPcmPpm, waterKg = BORON.rcsKg, kgS = BORON.diluteKgS }: { marginPcm: number; criticalPpm: number; worthPcmPpm: number; waterKg?: number; kgS?: number }) {
  const start = criticalPpm + marginPcm / worthPcmPpm;
  const at = (ppm: number) => (waterKg / kgS) * Math.log(start / ppm);
  const lost = at(criticalPpm);
  /** The source range has doubled when half the margin is gone, and that's the alarm. */
  const alarm = at(criticalPpm + marginPcm / 2 / worthPcmPpm);
  return { start, lost, alarm, left: lost - alarm };
}

/* ------------------------------------------------------- decay heat sums */

/**
 * Decay heat for a safety sum: the NRC review plan's own fit (NUREG-0800 9.2.5, Branch Technical Position ASB 9-2,
 * p. 9.2.5-9), for a core that never stopped running. [A, a per second], in MeV a fission out of 200. The live plant and the Academy
 * use Way–Wigner, which runs up to a third below this in the first hour, so 20 % on top of it would still have been short.
 */
export const ASB92 = [
  [0.598, 1.772], [1.65, 0.5774], [3.1, 6.743e-2], [3.87, 6.214e-3], [2.33, 4.739e-4], [1.29, 4.81e-5],
  [0.462, 5.344e-6], [0.328, 5.716e-7], [0.17, 1.036e-7], [0.0865, 2.959e-8], [0.114, 7.585e-10],
] as const;
/** Share of full power still coming out t seconds after shutdown, after a long run. */
export const decayAt = (t: number) => ASB92.reduce((s, [A, a]) => s + A * Math.exp(-a * t), 0) / 200;
/** Joules of decay heat from shutdown to t, for a core that ran at `mw`. */
export const decayJoules = (t: number, mw: number) => (mw * 1e6 * ASB92.reduce((s, [A, a]) => s + (A / a) * (1 - Math.exp(-a * t)), 0)) / 200;

/** All power gone. Typical four-loop sizes. */
export const BLACKOUT = {
  /** Water in the four steam generators at full power, kg. */
  sgKg: 4 * 47000,
  /** Boiling a kilogram at the relief valves' pressure, and from the storage tank's 40 °C. */
  boil: 1.467e6,
  fromTank: 2.6e6,
  /** Heat already in the fuel and the water when the rods drop. */
  storedJ: PLANT.fuelMJK * 1e6 * (PLANT.tFuelFull - 295) + 1300e6 * 14,
  /** Water kept for this in the storage tank: 110,000 gallons, the example in the NRC's standard specifications. */
  tankKg: 110000 * 3.785,
  /** Reactor water that can go before the top of the fuel is bare, and what it takes to boil it off through the relief valves. */
  toCoreKg: 110000,
  hot: 1300e6 * 50 + 110000 * 0.966e6,
};
/** Decay heat 20 % high, the allowance Appendix K of Part 50 asks for. */
const HIGH = 1.2;
const when = (need: number, mw: number) => {
  let lo = 0, hi = 5 * 86400;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (HIGH * decayJoules(m, mw) < need) lo = m;
    else hi = m;
  }
  return hi;
};
export function blackout(mw: number) {
  const B = BLACKOUT;
  const dry = when(B.sgKg * B.boil - B.storedJ, mw);
  return {
    dry,
    bare: when(B.sgKg * B.boil - B.storedJ + B.hot, mw),
    tankFor: (hours: number) => (HIGH * decayJoules(hours * 3600, mw) + B.storedJ) / B.fromTank,
    tankLasts: when(B.tankKg * B.fromTank - B.storedJ, mw),
  };
}

/* ------------------------------------------------- a big break, no water */

export type HeatUp = { t: number; f: number; ecr: number }[];
/**
 * The hottest spot after a big pipe break, if no emergency water ever came. It starts when the break has emptied the vessel.
 * Decay heat is taken 20 % high and the steam reaction by Baker and Just, both as Appendix K of Part 50 asks.
 */
export function heatUp(power: number, startC = 800, after = 30, seconds = 400): HeatUp {
  const dt = 0.05;
  const kgF = A_FUEL * RHO_FUEL, kgC = A_CLAD * RHO_CLAD, thick = 0.0572 * 6.5e3; // cladding, mg per square cm
  let T = startC, w2 = 0;
  const out: HeatUp = [];
  for (let i = 0; i * dt <= seconds; i++) {
    const w = Math.sqrt(w2);
    if (i % 20 === 0) out.push({ t: i * dt, f: T * 1.8 + 32, ecr: w / thick });
    if (T > 1800) break;
    w2 += 33.3e6 * Math.exp(-45500 / (1.987 * (T + K))) * dt;
    const made = Math.min(thick, Math.sqrt(w2)) - Math.min(thick, w); // mg/cm² of zirconium turned to oxide
    const react = made * 1e-6 * 2 * Math.PI * R_CO * 1e4 * 6.5e6; // J per metre
    const q = Q_AVG * power * 1.02 * F_Q * decayAt(after + i * dt) * HIGH;
    T += (q * dt + react) / (kgF * cpFuel(T) + kgC * 360);
  }
  return out;
}

/* ------------------------------------------------------ spent fuel pool */

/** The whole core just moved into the pool, and the cooling stops. Typical pool: 1,500 tonnes, 7 m of water over the fuel, 120 m². */
export function poolHeat(mw: number, days = 6, startC = 49) {
  const kg = 1.5e6, w = decayAt(days * 86400) * mw * 1e6 + 1.5e6; // and 1.5 MW from older fuel
  const boil = (kg * 4190 * (100 - startC)) / w;
  return { mw: w / 1e6, boil, bare: boil + (7 * 120 * 958 * 2.257e6) / w };
}
