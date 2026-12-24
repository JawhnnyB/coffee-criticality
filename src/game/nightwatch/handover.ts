/**
 * The card before each night: what your own week put on this watch. The owner, 23 December 2026: "Is it clear how the
 * errors made during the day affect the night?" It wasn't. Every line here is one that carryover.ts really applies
 * tonight, or the week's pair (aftermath/pairs.ts), which is there every night until the last one settles it.
 */
import type { CarryInput } from "./carryover";
import type { SiteKind } from "../plantLoops";
import { pairOf, type FirstHalf } from "../aftermath/pairs";
import { pairWords } from "../aftermath/pairWords";
import { overLine, WEEKDAY } from "../aftermath/words";
import { spillOf } from "../aftermath/pairs";
import { NEVER_TOLD } from "../weekend/coldWords";

export interface HandoverRow {
  /** When it was: a weekday, or an earlier night. */
  from: string;
  text: string;
  /** Something you left, or something you put right. */
  good: boolean;
}

/** The week's pair, as the card tells it: which week, which reactor, what was done by day, and whether it is over. */
export interface PairNote {
  week: number;
  site: SiteKind;
  first: FirstHalf;
  /** The last night already settled it, on an earlier try. */
  settled: boolean;
  /** Its camera is roped off tonight (the name of it), or Jordan is off. */
  over: string | null;
  /** The person whose half it was isn't speaking to you, so you never heard about it. */
  cold?: boolean;
}

export function handoverRows(s: CarryInput, night: number, pair: PairNote): HandoverRow[] {
  const out: HandoverRow[] = [];
  const add = (from: string, good: boolean, text: string) => out.push({ from, good, text });
  const p = pairOf(pair.week);
  if (pair.over !== null) add("Your last try", false, overLine(spillOf(pair.week, pair.first).place, pair.over, pair.first));
  else if (!pair.settled) add(WEEKDAY[p.day], pair.first === "fixed", pair.first === "unseen" && pair.cold && pair.week > 1 ? NEVER_TOLD[p.who] : pairWords(pair.week, pair.site).hand[pair.first]);
  if (pair.week > 1) {
    if (night === 1 && s.residue.valve === "hid") add("Monday", false, "You saw valve 14 weeping and said nothing. It's on your cameras tonight.");
    if (night === 1 && s.residue.valve === "caught") add("Monday", true, "You spoke up about valve 14. Tommy repacked it, and it's dry.");
  }
  if (night === 2 && s.residue.tag === "hid") add("Tuesday", false, "You left the wrong tag up. Somebody is going to trust that pump tonight.");
  if (night === 2 && s.residue.tag === "caught") add("Tuesday", true, "Your tag is on pump B, so nobody will count on it tonight.");
  if (night === 2 && !s.maintDone && s.residue.tag === "open") add("Tuesday", false, "The lockout was never finished. That feed pump will give trouble tonight.");
  if (night === 3 && s.residue.dose === "hid") add("Wednesday", false, "Nobody corrected the dose sticker. A radiation problem comes sooner tonight, with less time to call it.");
  if (night === 3 && s.residue.dose === "caught") add("Wednesday", true, "You got the dose sticker corrected. Jordan's dosimeter agrees with the board.");
  if (s.residue.log === "hid") add("Thursday", false, "The log went out unsigned. Elena hasn't forgotten, and nobody made the first pot.");
  if (night === 1 && s.residue.log === "caught") add("Thursday", true, "You got the log signed. Elena read it before she handed you the desk.");
  if (night === 4 && s.shuffleDone) add("Friday", true, "It's the first week on the core you loaded.");
  return out;
}

/** What Friday's three write-ups paid for (carryover.ts applyRepairs). "Fix what you left" shows as the thing it fixed. */
const REPAIRED = {
  coffee: "Your write-ups bought a second coffee pot. The next one is ready sooner.",
  rover: "Your write-ups bought a second rover. They'll call in what looks wrong.",
  camera: "Your write-ups bought new screens. The picture stays sharp, however long you look.",
} as const;
export function repairRow(flags: Record<string, boolean>): HandoverRow | null {
  const hit = (Object.keys(REPAIRED) as (keyof typeof REPAIRED)[]).find((k) => flags[`repair:${k}`]);
  return hit ? { from: "Friday", good: true, text: REPAIRED[hit] } : null;
}
