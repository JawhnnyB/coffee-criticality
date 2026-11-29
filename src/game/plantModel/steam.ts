/**
 * Water and steam properties the plant model needs, and nothing more.
 *
 * Saturation: IAPWS-IF97 region 4, the industry formulation. psat(26.85 °C) returns 0.00353658941 MPa, the IF97
 * verification value, and the test file checks it.
 *
 * Liquid density at 15.5 MPa: a short table read from steam tables (saturated liquid density, raised by the
 * compression to 15.5 MPa). Good to about 1 %, which is plenty for the pressurizer swell it feeds.
 */

const N = [
  0, 0.11670521452767e4, -0.72421316598389e6, -0.17073846940092e2, 0.1202082470247e5, -0.32325550322333e7,
  0.1491510861353e2, -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849, 0.65017534844798e3,
] as const;

/** Saturation pressure (MPa) at temperature (°C). IF97 eq. 30. Valid 0–373.9 °C. */
export function psat(tC: number): number {
  const T = tC + 273.15;
  const th = T + N[9] / (T - N[10]);
  const A = th * th + N[1] * th + N[2];
  const B = N[3] * th * th + N[4] * th + N[5];
  const C = N[6] * th * th + N[7] * th + N[8];
  return Math.pow((2 * C) / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
}

/** Saturation temperature (°C) at pressure (MPa). IF97 eq. 31. Valid 611 Pa–22.06 MPa. */
export function tsat(pMPa: number): number {
  const b = Math.pow(pMPa, 0.25);
  const E = b * b + N[3] * b + N[6];
  const F = N[1] * b * b + N[4] * b + N[7];
  const G = N[2] * b * b + N[5] * b + N[8];
  const D = (2 * G) / (-F - Math.sqrt(F * F - 4 * E * G));
  return (N[10] + D - Math.sqrt((N[10] + D) ** 2 - 4 * (N[9] + N[10] * D))) / 2 - 273.15;
}

/** dPsat/dT (MPa/K) at temperature (°C), centred difference. */
export const dpsatdT = (tC: number) => (psat(tC + 0.05) - psat(tC - 0.05)) / 0.1;

const PSI_MPA = 0.00689476;
export const psigToMPa = (psig: number) => (psig + 14.696) * PSI_MPA;
export const mpaToPsig = (mpa: number) => mpa / PSI_MPA - 14.696;
export const cToF = (c: number) => c * 1.8 + 32;

/** Compressed-water density at 15.5 MPa, kg/m³. */
const RHO_155: readonly [number, number][] = [
  [260, 801],
  [280, 765],
  [290, 746],
  [300, 726],
  [310, 703],
  [320, 678],
  [330, 646],
  [340, 612],
  [345, 594],
];

export function rho155(tC: number): number {
  const t = RHO_155;
  if (tC <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (tC <= t[i][0]) {
      const f = (tC - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
      return t[i - 1][1] + f * (t[i][1] - t[i - 1][1]);
    }
  }
  return t[t.length - 1][1];
}
