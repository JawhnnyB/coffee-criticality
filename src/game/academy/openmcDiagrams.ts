/**
 * Pure helpers behind the Academy's OpenMC diagrams (Diagrams.tsx), kept free of React so the tests can check
 * them against OPENMC directly.
 */
import { OPENMC, type OmcValue } from "./openmcResults";

type Grid = readonly (readonly number[])[];

/**
 * Fold a radial power map onto one quarter by averaging the four mirror-image cells, centre at q[0][0].
 * Empty (0) cells don't count. The full PWR map carries a ~3 % Monte Carlo tilt (the BWR's is evened already); folding averages it out,
 * as core designers do with a symmetric core.
 */
export function quarterFold(grid: Grid): { q: number[][]; peak: number; peakAt: [number, number]; mean: number } {
  const n = grid.length;
  const qn = Math.ceil(n / 2);
  const sum = Array.from({ length: qn }, () => Array<number>(qn).fill(0));
  const cnt = Array.from({ length: qn }, () => Array<number>(qn).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!(grid[r][c] > 0)) continue;
      // distance from the centre line, so index 0 is the middle of the core
      const qr = qn - 1 - Math.min(r, n - 1 - r);
      const qc = qn - 1 - Math.min(c, n - 1 - c);
      sum[qr][qc] += grid[r][c];
      cnt[qr][qc] += 1;
    }
  }
  let peak = 0;
  let peakAt: [number, number] = [0, 0];
  let total = 0;
  let cells = 0;
  const q = sum.map((row, r) =>
    row.map((s, c) => {
      if (!cnt[r][c]) return 0;
      const v = s / cnt[r][c];
      total += v;
      cells += 1;
      if (v > peak) {
        peak = v;
        peakAt = [r, c];
      }
      return v;
    }),
  );
  return { q, peak, peakAt, mean: cells ? total / cells : 0 };
}

/**
 * The operator's 1/M plot for loading pebbles: 1 − k against bed height for the subcritical points, and the
 * straight line through the last two of them extended to 1/M = 0 (the predicted critical height).
 */
export function pebbleOneM(kByHeight: readonly (readonly [number, number])[]): { oneM: [number, number][]; hCrit: number | null } {
  const oneM = kByHeight.filter(([, k]) => k < 1).map(([h, k]) => [h, 1 - k] as [number, number]);
  if (oneM.length < 2) return { oneM, hCrit: null };
  const [h1, m1] = oneM[oneM.length - 2];
  const [h2, m2] = oneM[oneM.length - 1];
  return { oneM, hCrit: h2 + (m2 * (h2 - h1)) / (m1 - m2) };
}

/** The thermal (left) hump of a spectrum: its highest point below 1 eV, where the line's name is printed. */
export function thermalPeak(spectrum: readonly (readonly [number, number])[]): [number, number] {
  let best: [number, number] = [spectrum[0][0], spectrum[0][1]];
  for (const [e, f] of spectrum) if (e < 1 && f > best[1]) best = [e, f];
  return best;
}

/* ------------------------------------------------- "This plant in OpenMC" card */

export type OmcPlant = "pwr" | "bwr" | "msr" | "pebble";

/** The k-ladder the run has for each plant, smallest piece first, as [label, value]. */
export function openmcLadder(p: OmcPlant): [string, OmcValue][] {
  switch (p) {
    case "pwr":
      return [["pin k∞", OPENMC.pwr.pinKinf], ["assembly k∞", OPENMC.pwr.assemblyKinf31], ["core k_eff", OPENMC.pwr.coreKeff]];
    case "bwr":
      return [["assembly k∞ (40% void)", OPENMC.bwr.assemblyKinfHot40], ["core k_eff", OPENMC.bwr.coreKeff]];
    case "msr":
      return [["cell k∞", OPENMC.msr.cellKinf], ["core k_eff", OPENMC.msr.coreKeff]];
    case "pebble":
      return [["cell k∞", OPENMC.pebble.cellKinf], ["core k_eff at 175 cm", OPENMC.pebble.coreKeff175]];
  }
}

/** Each model's biggest simplification, in reference/openmc/README.md's words. */
export function openmcCaveat(p: OmcPlant): string {
  switch (p) {
    case "pwr":
      return "No burnable absorber (Pyrex) rods, so the boron worth and critical boron are higher than in a real first core.";
    case "bwr":
      return "One bundle design everywhere, and the steam voids are fixed at 0, 40 and 70 % up the core instead of following the power.";
    case "msr":
      return "β-eff is for salt standing still. In the real MSRE about a third of the delayed neutrons decayed outside the core.";
    case "pebble":
      return `50 % fuel pebbles and no impurities, boronated bricks or coolant channels, so it goes critical at about ${Math.round(OPENMC.pebble.criticalHeightCm.v)} cm of pebbles, against HTR-10's 123 cm.`;
  }
}
