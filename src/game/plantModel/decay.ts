/**
 * Decay heat as eleven first-order groups, so it can follow any power history.
 *
 * Fitted by tools/plant/fit_decay.py to Way–Wigner, P/P₀ = 0.0622 [t^−0.2 − (t + T)^−0.2], for one year at power,
 * 1 s to 30 days. Worst error 2.2 % (at 1 s), under 0.6 % from 10 s on. Each group obeys dH/dt = λ (a·n − H), so at
 * steady power H = a·n and the groups together hold Σa = 6.8 % of the heat. [WAYWIGNER] [DOE2]
 */
export const DECAY_GROUPS = [
  { halfLife: 1.5, lambda: 0.462098, a: 0.0213012 },
  { halfLife: 6.76, lambda: 0.102536, a: 0.0117402 },
  { halfLife: 30.47, lambda: 0.022752, a: 0.00999374 },
  { halfLife: 137.3, lambda: 0.0050485, a: 0.00692807 },
  { halfLife: 618.8, lambda: 0.00112022, a: 0.00530359 },
  { halfLife: 2789, lambda: 0.000248569, a: 0.00384675 },
  { halfLife: 1.257e4, lambda: 5.51556e-5, a: 0.00289619 },
  { halfLife: 5.664e4, lambda: 1.22386e-5, a: 0.0020899 },
  { halfLife: 2.552e5, lambda: 2.71566e-6, a: 0.00164917 },
  { halfLife: 1.15e6, lambda: 6.02584e-7, a: 0.000871016 },
  { halfLife: 5.184e6, lambda: 1.33709e-7, a: 0.00157746 },
] as const;

export const DECAY_TOTAL = DECAY_GROUPS.reduce((a, g) => a + g.a, 0);
