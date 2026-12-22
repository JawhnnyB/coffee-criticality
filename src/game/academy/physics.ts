/**
 * The Academy's physics, as plain functions. Every diagram in the Academy is drawn from these, so a picture can
 * never say something the maths does not. Values carry the source key they come from (see refs.ts); the unit tests
 * in scripts/academy-physics.test.mjs hold each result to the published figure it should reproduce.
 *
 * Typical numbers are for a Westinghouse 4-loop PWR (3411 MWt). Cycle-specific values (boron worth, MTC, rod worth,
 * β_eff) vary by plant and cycle; they are labelled "typical" wherever the Academy shows them.
 */

export const HOUR = 3600;
export const DAY = 24 * HOUR;

/* ------------------------------------------------------------------ kinetics */

/** Keepin six-group data, U-235 thermal fission. Half-life (s), λ (1/s), β_i. Sum β = 0.0065. [KEEPIN] */
export const KEEPIN_U235 = [
  { halfLife: 55.72, lambda: 0.0124, beta: 0.000215 },
  { halfLife: 22.72, lambda: 0.0305, beta: 0.001424 },
  { halfLife: 6.22, lambda: 0.111, beta: 0.001274 },
  { halfLife: 2.3, lambda: 0.301, beta: 0.002568 },
  { halfLife: 0.61, lambda: 1.14, beta: 0.000748 },
  { halfLife: 0.23, lambda: 3.01, beta: 0.000273 },
] as const;

export const BETA_U235 = 0.0065; // [DOE2] [KEEPIN]
export const BETA_PU239 = 0.002; // DOE prints 0.00200, NP-04 p. 12 [DOE2]
/** Prompt generation time for a PWR: Catawba design limits 16–32 µs. [CATAWBA] */
export const GEN_TIME_PWR = 2e-5;
/** One-group λ_eff: 0.1 /s for a power increase, 0.08 steady, 0.05 for a decrease. [DOE2] */
export const LAMBDA_EFF_UP = 0.1;

export function betaTotal(groups: readonly { beta: number }[] = KEEPIN_U235) {
  return groups.reduce((a, g) => a + g.beta, 0);
}

/** ρ = (k − 1) / k. */
export const rhoOfK = (k: number) => (k - 1) / k;
export const kOfRho = (rho: number) => 1 / (1 - rho);

/**
 * Inhour equation in ω = 1/τ: ρ = Λω + Σ β_i ω / (ω + λ_i). Monotonic in ω on each branch, so bisection finds the
 * stable period exactly for any step in reactivity. Positive ρ gives a positive period; negative ρ gives a negative
 * period that can never be shorter than −1/λ₁ ≈ −80 s, the longest-lived group. [DOE2]
 */
export function stablePeriod(rho: number, scale = 1, Lambda = GEN_TIME_PWR, groups: readonly { lambda: number; beta: number }[] = KEEPIN_U235): number {
  if (rho === 0) return Infinity;
  const g = groups.map((x) => ({ lambda: x.lambda, beta: x.beta * scale }));
  const f = (w: number) => Lambda * w + g.reduce((a, x) => a + (x.beta * w) / (w + x.lambda), 0) - rho;
  let lo: number;
  let hi: number;
  if (rho > 0) {
    lo = 0;
    hi = 1;
    while (f(hi) < 0) hi *= 2;
  } else {
    lo = -g[0].lambda * (1 - 1e-12);
    hi = 0;
  }
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return 1 / ((lo + hi) / 2);
}

/** DOE's one-group stable period, prompt term neglected: τ = (β − ρ) / (λ_eff ρ). Good below about 0.5 $. [DOE2] */
export const periodOneGroup = (rho: number, beta = BETA_U235, lambda = LAMBDA_EFF_UP) => (beta - rho) / (lambda * rho);
/** Prompt supercritical (ρ > β): τ ≈ Λ / (ρ − β). Not Λ/ρ, which ignores delayed neutrons entirely. */
export const periodPrompt = (rho: number, beta = BETA_U235, Lambda = GEN_TIME_PWR) => Lambda / (rho - beta);
/** Prompt jump: P₁/P₀ ≈ β / (β − ρ), valid for ρ < β. */
export const promptJump = (rho: number, beta = BETA_U235) => beta / (beta - rho);
/** Startup rate in decades per minute: SUR = 26.06 / τ. [DOE2] */
export const startupRate = (periodS: number) => 26.06 / periodS;

/* ------------------------------------------------------------- subcritical */

/** Subcritical multiplication M = 1/(1 − k); count rate CR = S·M. 1/M → 0 at criticality. [DOE2] */
export const multiplication = (k: number) => 1 / (1 - k);

/* --------------------------------------------------------------- rod worth */

/** Fully withdrawn on most Westinghouse plants; one step is 5/8 inch. Plant-specific: 228–231. [WTSM81] */
export const STEPS_OUT = 228;

/**
 * Bank worth for a cosine axial flux: integral worth inserted to fraction u of the core height is
 * W(u) = W_total · (u − sin(2πu)/(2π)), an S-curve; its slope, the differential worth, is a bell that peaks at
 * mid-core because worth goes as the flux it sees. [DOE2]
 */
export function integralWorthInserted(stepsWithdrawn: number, bankWorthPcm: number) {
  const u = Math.max(0, Math.min(1, (STEPS_OUT - stepsWithdrawn) / STEPS_OUT));
  return bankWorthPcm * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
}
/** pcm per step at this position (positive number; withdrawing adds this much). */
export function differentialWorth(stepsWithdrawn: number, bankWorthPcm: number) {
  const u = Math.max(0, Math.min(1, (STEPS_OUT - stepsWithdrawn) / STEPS_OUT));
  return ((bankWorthPcm / STEPS_OUT) * (1 - Math.cos(2 * Math.PI * u)));
}

/**
 * Westinghouse control banks A–D, withdrawn A→D with a fixed overlap (normally 100 steps) and inserted D→A. [WTSM81]
 * Given one "bank demand" counter, returns each bank's steps withdrawn.
 */
export function bankPositions(totalSteps: number, overlap = 100): [number, number, number, number] {
  const start = STEPS_OUT - overlap;
  return [0, 1, 2, 3].map((i) => Math.max(0, Math.min(STEPS_OUT, totalSteps - i * start))) as [number, number, number, number];
}
export const BANK_TOTAL_STEPS = 3 * (STEPS_OUT - 100) + STEPS_OUT;

/** Control bank worths A–D (pcm), each inside the typical "under 2,000 pcm" range, for the startup examples. [SALEM] */
export const STARTUP_BANKS = [1100, 1250, 1000, 950] as const;
/** All control banks in at the startup boron; chosen so the core goes critical with bank D near 120 steps. */
export const STARTUP_RHO_ALL_IN = -3880;
/** Reactivity (pcm) with banks at the given steps withdrawn [A, B, C, D]. */
export function rhoForBanks(steps: readonly number[], banks: readonly number[] = STARTUP_BANKS, allIn = STARTUP_RHO_ALL_IN) {
  const allWorth = banks.reduce((a, w) => a + w, 0);
  const stillIn = steps.reduce((a, s, i) => a + integralWorthInserted(s, banks[i]), 0);
  return allIn + (allWorth - stillIn);
}
export const startupRho = (demand: number) => rhoForBanks(bankPositions(demand));
/** Bank demand (total steps on the overlap counter) at which the startup core goes critical. */
export function criticalDemand() {
  let lo = 0;
  let hi = BANK_TOTAL_STEPS;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (startupRho(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
/** Overlap rule: the next bank may only be out once this one is past the overlap point, and fully out beyond it. */
export function sequenceOk(steps: readonly number[], overlap = 100) {
  for (let i = 0; i < steps.length - 1; i++) {
    const cap = steps[i] >= STEPS_OUT ? STEPS_OUT : Math.max(0, steps[i] - (STEPS_OUT - overlap));
    if (steps[i + 1] > cap + 1e-9) return false;
  }
  return true;
}

/* ------------------------------------------------------- xenon and samarium */

export const POISON = {
  gammaI: 0.0639, // I-135 cumulative yield, U-235 thermal [DOE2] (~6.3%)
  gammaXe: 0.00237, // Xe-135 direct yield (~0.24–0.3%) [DOE2]
  halfI: 6.57 * HOUR, // [DOE2]
  halfXe: 9.14 * HOUR, // ENSDF 9.14 ± 0.02 h (DOE prints 9.10 h)
  sigmaXe: 2.6e-18, // 2.6 × 10⁶ b in cm² [DOE2]
  gammaPm: 0.0109, // Pm-149 cumulative yield [DOE2]
  halfPm: 53.1 * HOUR, // [DOE2]
  sigmaSm: 4.1e-20, // 4.1 × 10⁴ b in cm² [DOE2]
  /**
   * Full-power thermal flux seen by the xenon, flux-weighted (n/cm²·s). PWR cores run 10¹³–10¹⁴; the higher the flux,
   * the later and taller the peak after a trip, which tops out near 11 h. DOE's example gives "about 10 to 11 hours".
   */
  phi: 4e13,
  /** Equilibrium full-power xenon worth, typical PWR: 2500–3000 pcm (Salem balance −2655). [SALEM] */
  xeEqPcm: 2700,
  /** Equilibrium samarium worth, typical PWR: ~650 pcm. [WTSM21] */
  smEqPcm: 650,
};

const ln2 = Math.LN2;

export type PoisonState = { I: number; Xe: number; Pm: number; Sm: number };

/** Equilibrium inventories at relative power p (fission rate ∝ p, flux ∝ p). Units: per unit full-power fission rate. */
export function poisonEquilibrium(p: number): PoisonState {
  const lI = ln2 / POISON.halfI;
  const lX = ln2 / POISON.halfXe;
  const lP = ln2 / POISON.halfPm;
  const phi = POISON.phi * p;
  const F = p;
  return {
    I: (POISON.gammaI * F) / lI,
    Xe: ((POISON.gammaI + POISON.gammaXe) * F) / (lX + POISON.sigmaXe * phi),
    Pm: (POISON.gammaPm * F) / lP,
    Sm: p > 0 ? (POISON.gammaPm * F) / (POISON.sigmaSm * phi) : 0,
  };
}

/**
 * Integrates DOE's rate equations (burnup of I and Pm neglected) through a power history.
 *   dI/dt  = γ_I F − λ_I I
 *   dXe/dt = γ_Xe F + λ_I I − λ_Xe Xe − σ_Xe φ Xe
 *   dPm/dt = γ_Pm F − λ_Pm Pm
 *   dSm/dt = λ_Pm Pm − σ_Sm φ Sm
 * power(t) is relative power (1 = full). Returns samples every `every` seconds with worths in pcm, scaled so the
 * full-power equilibria equal the typical worths above. [DOE2]
 */
export function poisonHistory(power: (t: number) => number, seconds: number, start: PoisonState, every = 600, dt = 60) {
  const lI = ln2 / POISON.halfI;
  const lX = ln2 / POISON.halfXe;
  const lP = ln2 / POISON.halfPm;
  const eq = poisonEquilibrium(1);
  const out: { t: number; p: number; xe: number; sm: number; xePcm: number; smPcm: number; I: number }[] = [];
  let s = { ...start };
  const deriv = (t: number, y: PoisonState): PoisonState => {
    const p = power(t);
    const phi = POISON.phi * p;
    return {
      I: POISON.gammaI * p - lI * y.I,
      Xe: POISON.gammaXe * p + lI * y.I - lX * y.Xe - POISON.sigmaXe * phi * y.Xe,
      Pm: POISON.gammaPm * p - lP * y.Pm,
      Sm: lP * y.Pm - POISON.sigmaSm * phi * y.Sm,
    };
  };
  const add = (a: PoisonState, b: PoisonState, h: number): PoisonState => ({ I: a.I + b.I * h, Xe: a.Xe + b.Xe * h, Pm: a.Pm + b.Pm * h, Sm: a.Sm + b.Sm * h });
  for (let t = 0; t <= seconds + 1e-9; t += dt) {
    if (Math.round(t) % every === 0) {
      out.push({ t, p: power(t), xe: s.Xe / eq.Xe, sm: s.Sm / eq.Sm, xePcm: -POISON.xeEqPcm * (s.Xe / eq.Xe), smPcm: -POISON.smEqPcm * (s.Sm / eq.Sm), I: s.I / eq.I });
    }
    // RK4
    const k1 = deriv(t, s);
    const k2 = deriv(t + dt / 2, add(s, k1, dt / 2));
    const k3 = deriv(t + dt / 2, add(s, k2, dt / 2));
    const k4 = deriv(t + dt, add(s, k3, dt));
    s = {
      I: s.I + (dt / 6) * (k1.I + 2 * k2.I + 2 * k3.I + k4.I),
      Xe: s.Xe + (dt / 6) * (k1.Xe + 2 * k2.Xe + 2 * k3.Xe + k4.Xe),
      Pm: s.Pm + (dt / 6) * (k1.Pm + 2 * k2.Pm + 2 * k3.Pm + k4.Pm),
      Sm: s.Sm + (dt / 6) * (k1.Sm + 2 * k2.Sm + 2 * k3.Sm + k4.Sm),
    };
  }
  return out;
}

/** The classic: a week at full power, then a trip at t = 0. Samples every 10 minutes for `hours`. */
export function xenonAfterTrip(hours = 80) {
  return poisonHistory(() => 0, hours * HOUR, poisonEquilibrium(1));
}

/* -------------------------------------------------------------- decay heat */

/**
 * Way–Wigner: P/P₀ ≈ 0.0622 [t^−0.2 − (t + T)^−0.2], t after shutdown and T operating time in seconds. Good from
 * about 10 s to ~100 days; engineering work uses ANS-5.1. [DOE2] [WAYWIGNER]
 */
export function decayHeatFraction(tAfter: number, tOperate = 365 * DAY) {
  const t = Math.max(tAfter, 1);
  return 0.0622 * (Math.pow(t, -0.2) - Math.pow(t + tOperate, -0.2));
}

/* ----------------------------------------------------------- heat removal */

export const PWR4 = {
  powerMWt: 3411, // [CATAWBA] [WATTSBAR]
  pressureMPa: 15.5, // 2250 psia [WTSM32]
  tColdC: 292, // 555–559 °F [CATAWBA] [WATTSBAR]
  tHotC: 325, // ≈617–619 °F [CATAWBA]
  flowKgS: 18250, // 144.8 × 10⁶ lbm/hr [CATAWBA]
  cpKJ: 5.4, // kJ/kg·K near 300 °C at 15.5 MPa
  linearHeatKWm: 17.8, // 5.44 kW/ft average [CATAWBA] [WTSM22]
  peakLinearKWm: 44.6, // 13.6 kW/ft basis [WTSM22]
  steamMPa: 6.9, // ~900–1000 psia at full load [WTSM32]
};

/** Q = ṁ c_p ΔT, solved for ΔT (°C) from MW and kg/s. */
export const deltaT = (mw: number, flowKgS: number, cp = PWR4.cpKJ) => (mw * 1000) / (flowKgS * cp);

/* --------------------------------------------------------------- feedback */

/** Doppler width Δ = sqrt(4 E₀ kT / A) in eV. */
export function dopplerWidth(e0: number, tempK: number, A = 238) {
  const kT = 8.617e-5 * tempK;
  return Math.sqrt((4 * e0 * kT) / A);
}

/**
 * A single U-238 capture resonance (6.67 eV, Γ ≈ 0.027 eV) broadened at fuel temperature T: the Breit–Wigner line
 * convolved with the Gaussian thermal-motion spread. Area is conserved; the peak drops and the wings rise. In a
 * lumped fuel pin the peak is self-shielded, so a wider, lower line absorbs more: the effective capture rate
 * ∫ σ/(1 + σ/σ_d) dE rises with T. That rise is the Doppler coefficient. Shape is illustrative; the peak height is
 * a round number, not evaluated data.
 */
export function resonance(tempK: number, points = 161, span = 0.5, e0 = 6.67, gamma = 0.027, peak = 2.2e4) {
  const d = dopplerWidth(e0, tempK);
  const xs: number[] = [];
  const ys: number[] = [];
  const n = 121;
  for (let i = 0; i < points; i++) {
    const e = e0 - span + (2 * span * i) / (points - 1);
    let acc = 0;
    let wsum = 0;
    for (let j = 0; j < n; j++) {
      const de = -4 * d + (8 * d * j) / (n - 1);
      const w = Math.exp(-(de * de) / (d * d));
      const x = (e - de - e0) / (gamma / 2);
      acc += w * (peak / (1 + x * x));
      wsum += w;
    }
    xs.push(e);
    ys.push(acc / wsum);
  }
  return { e: xs, sigma: ys };
}
export function effectiveCapture(tempK: number, dilution = 60) {
  const r = resonance(tempK, 401, 1.2);
  let a = 0;
  for (let i = 1; i < r.e.length; i++) {
    const s = r.sigma[i];
    a += (s / (1 + s / dilution)) * (r.e[i] - r.e[i - 1]);
  }
  return a;
}

/* ---------------------------------------------------------- size and leakage */

/** Bare cylinder: B² = (2.405/R)² + (π/H)²; P_NL ≈ 1/(1 + M²B²). M² ≈ 60 cm² for an LWR lattice (approximate). */
export function nonLeakage(radiusCm: number, heightCm = radiusCm * 2.15, M2 = 60) {
  const B2 = (2.405 / radiusCm) ** 2 + (Math.PI / heightCm) ** 2;
  return 1 / (1 + M2 * B2);
}

/* ---------------------------------------------------------- six factors */

export type SixFactors = { eps: number; p: number; f: number; eta: number; pfnl: number; ptnl: number };
/** A fresh, hot LWR lattice, typical teaching values: ε ≈ 1.03, p ≈ 0.75–0.85, f ≈ 0.95 unborated, η ≈ 1.8. [DOE2] */
export const FRESH_LATTICE: SixFactors = { eps: 1.03, p: 0.75, f: 0.95, eta: 1.8, pfnl: 0.975, ptnl: 0.993 };
export const kInf = (s: SixFactors) => s.eps * s.p * s.f * s.eta;
export const kEff = (s: SixFactors) => kInf(s) * s.pfnl * s.ptnl;
/** Follow N fast neutrons through one generation; each stage is what survives or multiplies. */
export function lifeCycle(s: SixFactors, n0 = 1000) {
  const afterEps = n0 * s.eps;
  const afterFast = afterEps * s.pfnl;
  const afterP = afterFast * s.p;
  const afterThermal = afterP * s.ptnl;
  const afterF = afterThermal * s.f;
  const next = afterF * s.eta;
  return [
    { label: "born fast", n: n0 },
    { label: "fast fission ε", n: afterEps },
    { label: "no fast leak", n: afterFast },
    { label: "past resonances p", n: afterP },
    { label: "no thermal leak", n: afterThermal },
    { label: "absorbed in fuel f", n: afterF },
    { label: "next generation η", n: next },
  ];
}

/* ------------------------------------------------------------ axial shape */

/**
 * One-group, one-dimensional diffusion along the core height, solved by power iteration: −D φ″ + Σ_a φ = νΣ_f φ / k
 * with zero flux at the extrapolated ends. A rod bank inserted from the top adds absorption over its depth (one
 * bank is a few RCCAs spread over the core, so its smeared absorption is small), and a lumped local feedback lets
 * hot regions pull themselves back, as Doppler and moderator feedback do at power. Returns
 * the normalised power shape, k, the axial peaking F_Z = max/avg, and axial offset AO = (top − bottom)/(top + bottom).
 */
export function axialShape(rodDepthFraction: number, cells = 72, rodSigma = 0.0004, feedback = 0.03) {
  const H = 366;
  const h = H / cells;
  const D = 1.0;
  const sa = 1 / 60;
  const nsf = sa * 1.03;
  let phi = Array.from({ length: cells }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / cells));
  let rel = phi.map(() => 1);
  // Local feedback (Doppler + moderator, lumped): where power runs above average, absorption rises a little.
  const sig = (i: number) => sa * (1 + feedback * (rel[i] - 1)) + ((i + 0.5) / cells > 1 - rodDepthFraction ? rodSigma : 0);
  let k = 1;
  for (let it = 0; it < 400; it++) {
    const src = phi.map((v) => (nsf * v) / k);
    // tridiagonal solve: (−D/h²) φ_{i−1} + (2D/h² + Σ_a,i) φ_i − (D/h²) φ_{i+1} = src_i
    const a = -D / (h * h);
    const n = cells;
    const cp = new Array(n).fill(0);
    const dp = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const b = 2 * (D / (h * h)) + sig(i);
      const denom = i === 0 ? b : b - a * cp[i - 1];
      cp[i] = a / denom;
      dp[i] = (src[i] - (i === 0 ? 0 : a * dp[i - 1])) / denom;
    }
    const next = new Array(n).fill(0);
    next[n - 1] = dp[n - 1];
    for (let i = n - 2; i >= 0; i--) next[i] = dp[i] - cp[i] * next[i + 1];
    const oldP = phi.reduce((s, v) => s + nsf * v, 0);
    const newP = next.reduce((s, v) => s + nsf * v, 0);
    k = (k * newP) / oldP;
    phi = next;
    const m = phi.reduce((a, v) => a + v, 0) / n;
    rel = phi.map((v) => v / m);
  }
  const avg = phi.reduce((s, v) => s + v, 0) / cells;
  const shape = phi.map((v) => v / avg);
  const half = cells / 2;
  const bottom = shape.slice(0, half).reduce((s, v) => s + v, 0);
  const top = shape.slice(half).reduce((s, v) => s + v, 0);
  return { shape, k, fz: Math.max(...shape), ao: (top - bottom) / (top + bottom) };
}

/* ---------------------------------------------------------- Monte Carlo */

/** A seeded generator so the convergence picture is the same every time. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Analog Monte Carlo of an infinite homogeneous medium: each history is absorbed, and if it is absorbed in fuel it
 * causes a fission that yields ν neutrons. k∞ = ν·Σ_f/Σ_a exactly, so the estimate can be checked. Batches of
 * `perBatch` histories; returns the running mean and its standard error, which falls as 1/√N. [OPENMC]
 */
export function monteCarloK(batches: number, perBatch = 200, seed = 7, pFission = 0.5, nu = 2.43) {
  const rnd = mulberry32(seed);
  const ks: number[] = [];
  const run: { n: number; mean: number; se: number }[] = [];
  for (let b = 0; b < batches; b++) {
    let born = 0;
    for (let h = 0; h < perBatch; h++) {
      if (rnd() < pFission) {
        // ν is not an integer: 2 or 3 with the right mean
        born += rnd() < nu - 2 ? 3 : 2;
      }
    }
    ks.push(born / perBatch);
    const n = ks.length;
    const mean = ks.reduce((s, v) => s + v, 0) / n;
    const v = n > 1 ? ks.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0;
    run.push({ n, mean, se: Math.sqrt(v / n) });
  }
  return { exact: pFission * nu, run };
}

/* ---------------------------------------------------------- fission energy */

/** Where ~200 MeV goes, DOE's split (MeV). Neutrinos leave the plant; the rest becomes heat. [DOE1] */
export const FISSION_ENERGY = [
  { part: "Fragments' motion", mev: 167, now: true, heat: true },
  { part: "Prompt neutrons", mev: 5, now: true, heat: true },
  { part: "Prompt gammas", mev: 5, now: true, heat: true },
  { part: "Capture gammas", mev: 10, now: true, heat: true },
  { part: "Decay betas", mev: 7, now: false, heat: true },
  { part: "Decay gammas", mev: 6, now: false, heat: true },
  { part: "Neutrinos", mev: 10, now: false, heat: false },
] as const;
