/**
 * The card before each night: what your own week put on this watch. The owner, 23 December 2026: "Is it clear how the
 * errors made during the day affect the night?" It wasn't. Every line here is one that carryover.ts really applies
 * tonight, or one that the ledger (aftermath/model.ts) does.
 */
import type { CarryInput } from "./carryover";
import { overLine } from "../aftermath/words";
import type { Accident } from "../aftermath/model";

export interface HandoverRow {
  /** When it was: a weekday, or an earlier night. */
  from: string;
  text: string;
  /** Something you left, or something you put right. */
  good: boolean;
}

export function handoverRows(s: CarryInput, night: number, over: { accident: Accident; camera: string } | null): HandoverRow[] {
  const out: HandoverRow[] = [];
  const add = (from: string, good: boolean, text: string) => out.push({ from, good, text });
  // The cleanup crew is standing at valve 14 already, so it can't be tonight's surprise.
  const shut = over && over.accident.kind !== "exposure" ? over.accident.camera : null;
  if (over) add(over.accident.night === night ? "Your last try" : `Night ${over.accident.night}`, false, overLine(over.accident, over.camera));
  if (night === 1 && s.residue.valve === "hid" && shut !== "aux") add("Monday", false, "You saw valve 14 and said nothing. It's still leaking, and tonight it gets worse.");
  if (night === 1 && s.residue.valve === "caught") add("Monday", true, "You spoke up about valve 14. Tommy repacked it, and it's dry.");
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
