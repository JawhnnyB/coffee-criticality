/**
 * What a later week's days put on its nights (docs/GAME-FLOW.md, rule 3: what you leave, you meet again at night). Week
 * 1's are in nightwatch/carryover.ts. The week's pair waits for the last night (aftermath/pairs.ts); each of the other
 * three has a night of its own before that. Pure.
 */
import type { Residue } from "../content";
import { pairOf } from "../aftermath/pairs";
import type { SiteKind } from "../plantLoops";
import { RESIDUE } from "./model";
import { dayKit, weekText, type DayKit } from "./plan";

export interface NightThread {
  day: number;
  kit: DayKit;
  /** Left, and still out there. */
  left: boolean;
  event: string | null;
}
/** The day whose problem is on tonight, if it isn't the pair's: Monday's on the first night, and so on round the pair. */
export function threadOn(part: number, site: SiteKind, night: number, residue: Residue): NightThread | null {
  if (night > 3 || !weekText(part)) return null;
  const others = [1, 2, 3, 4].filter((d) => d !== pairOf(part).day);
  const day = others[night - 1];
  const kit = dayKit(part, day, site);
  if (!kit?.night) return null;
  const how = residue[RESIDUE[day]];
  if (how === "open") return null;
  const e = kit.night.event;
  return { day, kit, left: how === "hid", event: how === "hid" && e ? (typeof e === "string" ? e : e[site]) : null };
}
