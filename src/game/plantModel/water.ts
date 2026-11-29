/**
 * Saturated water and steam, 1–10 MPa, for the boiling plant: densities, enthalpies and internal energies as
 * smooth functions of pressure. Read from the standard saturated-water pressure table (Çengel & Boles Table A-5,
 * itself from IAPWS-95). The test file checks that the table's saturation temperatures agree with IF97 (steam.ts),
 * which shows the table was copied correctly.
 *
 * Interpolation is monotone cubic (Fritsch–Carlson), so the curves and their slopes are continuous; the boiling
 * plant's pressure solve and its void model both lean on the slopes.
 */

// P (MPa), Tsat (°C), vf (m³/kg), vg (m³/kg), hf (kJ/kg), hg (kJ/kg)
const SAT: readonly (readonly [number, number, number, number, number, number])[] = [
  [1, 179.91, 0.001127, 0.19444, 762.81, 2778.1],
  [2, 212.42, 0.001177, 0.09963, 908.79, 2799.5],
  [3, 233.9, 0.001216, 0.06668, 1008.42, 2804.2],
  [4, 250.4, 0.001252, 0.04978, 1087.31, 2801.4],
  [5, 263.99, 0.001286, 0.03944, 1154.23, 2794.3],
  [6, 275.64, 0.001319, 0.03244, 1213.35, 2784.3],
  [7, 285.88, 0.001351, 0.02737, 1267.0, 2772.1],
  [8, 295.06, 0.001384, 0.02352, 1316.64, 2758.0],
  [9, 303.4, 0.001418, 0.02048, 1363.26, 2742.1],
  [10, 311.06, 0.001452, 0.01803, 1407.56, 2724.7],
];
export const SAT_TABLE = SAT;

/** Monotone cubic interpolation through (xs, ys); returns [value, slope]. */
function monotone(xs: readonly number[], ys: readonly number[]) {
  const n = xs.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x: number): [number, number] => {
    const xc = Math.max(xs[0], Math.min(xs[n - 1], x));
    let i = 0;
    while (i < n - 2 && xc > xs[i + 1]) i++;
    const hh = xs[i + 1] - xs[i];
    const t = (xc - xs[i]) / hh;
    const t2 = t * t;
    const t3 = t2 * t;
    const v = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hh * m[i + 1];
    const dv = ((6 * t2 - 6 * t) * ys[i] + (3 * t2 - 4 * t + 1) * hh * m[i] + (-6 * t2 + 6 * t) * ys[i + 1] + (3 * t2 - 2 * t) * hh * m[i + 1]) / hh;
    // outside the table, carry the end slope on linearly
    if (x !== xc) return [v + dv * (x - xc), dv];
    return [v, dv];
  };
}

const P = SAT.map((r) => r[0]);
const fT = monotone(P, SAT.map((r) => r[1]));
const fRf = monotone(P, SAT.map((r) => 1 / r[2]));
const fRg = monotone(P, SAT.map((r) => 1 / r[3]));
const fHf = monotone(P, SAT.map((r) => r[4]));
const fHg = monotone(P, SAT.map((r) => r[5]));

export type Sat = {
  /** °C */ t: number;
  /** kg/m³ */ rf: number;
  rg: number;
  /** J/kg */ hf: number;
  hg: number;
  /** J/kg (u = h − p·v) */ uf: number;
  ug: number;
  /** slopes per Pa */ drf: number;
  drg: number;
  dhf: number;
  dhg: number;
  dt: number;
};

/** Saturation properties at p (Pa). */
export function sat(pPa: number): Sat {
  const p = pPa / 1e6;
  const [t, dt] = fT(p);
  const [rf, drf] = fRf(p);
  const [rg, drg] = fRg(p);
  const [hfk, dhfk] = fHf(p);
  const [hgk, dhgk] = fHg(p);
  const hf = hfk * 1000;
  const hg = hgk * 1000;
  return {
    t,
    rf,
    rg,
    hf,
    hg,
    uf: hf - pPa / rf,
    ug: hg - pPa / rg,
    drf: drf / 1e6,
    drg: drg / 1e6,
    dhf: (dhfk * 1000) / 1e6,
    dhg: (dhgk * 1000) / 1e6,
    dt: dt / 1e6,
  };
}

/** Saturated-liquid enthalpy by temperature (kJ/kg), for subcooled feedwater; the ~6 kJ/kg of pump compression is added by the caller. */
const HF_BY_T: readonly [number, number][] = [
  [20, 83.9],
  [40, 167.5],
  [60, 251.1],
  [80, 335.0],
  [100, 419.1],
  [120, 503.8],
  [140, 589.2],
  [160, 675.5],
  [180, 763.1],
  [200, 852.3],
  [220, 943.6],
  [240, 1037.5],
  [260, 1134.9],
  [280, 1236.8],
  [300, 1344.8],
  [320, 1461.3],
];
const fHt = monotone(HF_BY_T.map((r) => r[0]), HF_BY_T.map((r) => r[1]));
/** Compressed-liquid enthalpy of feedwater at temperature (°C), J/kg. */
export const hLiquid = (tC: number) => (fHt(tC)[0] + 6) * 1000;
const fTh = monotone(HF_BY_T.map((r) => r[1]), HF_BY_T.map((r) => r[0]));
/** Temperature (°C) of liquid water with enthalpy h (J/kg); the inverse of the table above. */
export const tLiquid = (h: number) => fTh(h / 1000)[0];
