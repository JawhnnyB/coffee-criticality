import { CORES, type CoreKind } from "./core3dModel";

/** The OpenMC case nearest to where the rods stand now. The pebble bed is shown full, at 175 cm. */
export function caseFor(kind: CoreKind, inserted: number): number {
  const from = kind === "pebble" ? 5 : 0;
  let best = from;
  CORES[kind].states.forEach((s, i) => {
    if (i >= from && Math.abs(s.rod - inserted) < Math.abs(CORES[kind].states[best].rod - inserted) - 1e-9) best = i;
  });
  return best;
}
