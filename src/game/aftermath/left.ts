/** The turnover's "What the day crew walks into": what tonight sends into the week, and what it does not. */
import type { Night } from "../nightwatch/model";
import { accidentOf, ACCIDENTS } from "../nightwatch/harm";
import { accidentsIn, type Ledger } from "./model";
import { dayFixes, FOLDED, GETS_OUT, HELD_IN, NOTHING_LEFT, RESTART, STAYS, stillShut } from "./words";

export interface LeftRow {
  kind: "accident" | "saved" | "small" | "none";
  text: string;
}

export function leftRows(n: Night, was: Ledger | null, passed: boolean, nightNo: number): LeftRow[] {
  const rows: LeftRow[] = [];
  const worst = accidentsIn(n)[0];
  const before = was && was.felt === undefined ? was.accident : null;
  if (worst) {
    const folded = before && ACCIDENTS.indexOf(before.kind) <= ACCIDENTS.indexOf(worst.kind);
    // On the last night of the rotation there is no tomorrow night for Jordan to miss.
    const out = worst.kind === "exposure" && nightNo >= 4 && passed ? GETS_OUT.exposure.replace(" He is off tomorrow night, and benched when the week starts.", " He is benched when the week starts.") : GETS_OUT[worst.kind];
    rows.push({ kind: "accident", text: folded ? FOLDED : passed ? out : `${out} ${STAYS}` });
  }
  for (const kind of ACCIDENTS) {
    if (n.events.some((e) => e.caughtAt !== null && accidentOf(e.def.id) === kind)) rows.push({ kind: "saved", text: HELD_IN[kind] });
  }
  const missed = n.events.filter((e) => e.doneAt !== null && !accidentOf(e.def.id));
  const tripped = n.over?.why === "trip" && missed.some((e) => e.def.title === n.over!.cause);
  if (tripped) rows.push({ kind: "small", text: RESTART });
  const others = missed.length - (tripped ? 1 : 0);
  if (others) rows.push({ kind: "small", text: dayFixes(others) });
  if (before && !worst) rows.push({ kind: "small", text: stillShut(before) });
  if (!rows.length) rows.push({ kind: "none", text: NOTHING_LEFT });
  return rows;
}
