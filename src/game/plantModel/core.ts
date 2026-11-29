/**
 * The pieces every plant type shares: point kinetics, decay heat and the xenon/samarium chain. Each plant model
 * supplies its own delayed-neutron groups, generation time and neutron source; the equations are the same.
 */

import { POISON, type PoisonState } from "../academy/physics";
import { DECAY_GROUPS } from "./decay";

export type DelayedGroups = readonly { beta: number; lambda: number }[];

/**
 * One backward-Euler step of six-group point kinetics with a source:
 *   dn/dt = (ρ − β)/Λ · n + Σ λᵢcᵢ + S,   dcᵢ/dt = βᵢ/Λ · n − λᵢcᵢ.
 * The precursors are eliminated, so the new n is one division; then each cᵢ follows. L-stable: a step far longer
 * than the prompt time Λ/β still lands on the prompt-jump solution instead of blowing up. Updates c in place and
 * returns the new n.
 */
export function kineticsStepWith(groups: DelayedGroups, L: number, n: number, c: number[], rho: number, h: number, source: number): number {
  let beta = 0;
  for (const g of groups) beta += g.beta;
  let coef = 1 - (h * (rho - beta)) / L;
  let rhs = n + h * source;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const d = 1 + h * g.lambda;
    coef -= (h * h * g.lambda * g.beta) / (L * d);
    rhs += (h * g.lambda * c[i]) / d;
  }
  // coef ≤ 0 only when a step is far too long for a prompt-supercritical core; take a bounded rise instead
  const n1 = coef > 0 ? rhs / coef : n * 10;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    c[i] = (c[i] + ((h * g.beta) / L) * n1) / (1 + h * g.lambda);
  }
  return n1;
}

/** Precursors in equilibrium with a steady n. */
export function precursorsWith(groups: DelayedGroups, L: number, n: number) {
  return groups.map((g) => (g.beta * n) / (g.lambda * L));
}

/** The same group shape with a different total β (for a core whose β differs from fresh U-235). */
export function scaleGroups(groups: DelayedGroups, betaTotal: number): DelayedGroups {
  const b = groups.reduce((a, g) => a + g.beta, 0);
  return groups.map((g) => ({ beta: (g.beta * betaTotal) / b, lambda: g.lambda }));
}

/** Advances the decay-heat groups one step and returns their total, as a fraction of full power. */
export function decayStep(dh: number[], n: number, h: number) {
  let total = 0;
  for (let j = 0; j < DECAY_GROUPS.length; j++) {
    const g = DECAY_GROUPS[j];
    dh[j] += g.lambda * (g.a * n - dh[j]) * h;
    total += dh[j];
  }
  return total;
}

export const decayFor = (n: number) => DECAY_GROUPS.map((g) => g.a * n);

/** Advances iodine, xenon, promethium and samarium one step (the Academy's rate equations, flux ∝ fission rate). */
export function poisonStep(y: PoisonState, p: number, h: number) {
  const phi = POISON.phi * p;
  const lI = Math.LN2 / POISON.halfI;
  const lX = Math.LN2 / POISON.halfXe;
  const lP = Math.LN2 / POISON.halfPm;
  const dI = POISON.gammaI * p - lI * y.I;
  const dX = POISON.gammaXe * p + lI * y.I - lX * y.Xe - POISON.sigmaXe * phi * y.Xe;
  const dP = POISON.gammaPm * p - lP * y.Pm;
  const dS = lP * y.Pm - POISON.sigmaSm * phi * y.Sm;
  y.I += dI * h;
  y.Xe += dX * h;
  y.Pm += dP * h;
  y.Sm += dS * h;
}
