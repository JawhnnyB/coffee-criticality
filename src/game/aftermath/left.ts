/** The turnover's "What the day crew walks into": what tonight sends into the week, and what it does not. */
import type { Night } from "../nightwatch/model";
import { clock } from "../nightwatch/model";
import { missedSecond, secondHalf, type Ledger } from "./model";
import { pairOf, type FirstHalf } from "./pairs";
import { pairWords } from "./pairWords";
import { dayFixes, NOTHING_LEFT, RESTART, STAYS, WEEKDAY } from "./words";

export interface LeftRow {
  kind: "accident" | "saved" | "small" | "none";
  text: string;
}

export function leftRows(n: Night, was: Ledger | null, week: number, passed: boolean): LeftRow[] {
  const rows: LeftRow[] = [];
  const w = pairWords(week, n.site);
  const bad = missedSecond(n);
  if (bad) rows.push({ kind: "accident", text: passed ? w.out : `${w.out} ${STAYS}` });
  else if (secondHalf(n)?.caughtAt != null) rows.push({ kind: "saved", text: w.kept });
  const missed = n.events.filter((e) => e.doneAt !== null && !e.spill);
  const tripped = n.over?.why === "trip" && missed.some((e) => e.def.title === n.over!.cause);
  if (tripped) rows.push({ kind: "small", text: RESTART });
  const others = missed.length - (tripped ? 1 : 0);
  if (others) rows.push({ kind: "small", text: dayFixes(others) });
  // Stood again after it got out: it is still out.
  if (!bad && was && was.felt === undefined && was.week === week && was.accident) rows.push({ kind: "accident", text: w.out });
  if (!rows.length) rows.push({ kind: "none", text: NOTHING_LEFT });
  return rows;
}

/** Both halves of the week's pair, side by side, on the last night's turnover. Null on any other night. */
export function halves(n: Night, week: number, first: FirstHalf): { when: string; text: string; good: boolean }[] | null {
  if (n.night !== n.lastNight) return null;
  const p = pairOf(week);
  const w = pairWords(week, n.site);
  const e = secondHalf(n);
  const day = { when: WEEKDAY[p.day], text: w.hand[first], good: first === "fixed" };
  if (first === "fixed") return n.over?.why === "dawn" ? [day, { when: "Tonight", text: "Nothing happened. That was the other half.", good: true }] : null;
  if (!e || (e.caughtAt === null && e.doneAt === null)) return null;
  const how = e.caughtAt !== null ? `You called it at ${clock(e.caughtAt)}.` : missedSecond(n) ? "Nobody called it." : "Elena saw to it.";
  return [day, { when: `Tonight, ${clock(e.start)}`, text: `${e.def.title}. ${how}`, good: e.caughtAt !== null }];
}
