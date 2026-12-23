/** How a day reads the week after an accident: the brief, the list and the jobs. campaign.ts dayVariant calls this last. */
import type { DayDef } from "../week";
import { closedRoom, mendedOn, openOn, type After } from "./model";
import {
  ACADEMY_ONLY,
  BACK_GOAL,
  BENCH_ROPED,
  BRIEF,
  BRIEF_QUIET,
  BRIEF_SAVED,
  BRIEF_TRIP,
  BRIEF_YOURS,
  OPEN_ITEM,
  SHUT_ITEM,
  STILL_ITEM,
  TELL_GOAL,
  type BriefWords,
} from "./words";

/** Monday's title and Holt's line. Null when the nights left nothing worth his minute. */
export function mondayWords(a: After | null): BriefWords | null {
  if (!a) return null;
  if (a.accident) return a.accident.event === "valve-14" ? BRIEF_YOURS : BRIEF[a.accident.kind];
  if (a.trip) return BRIEF_TRIP;
  if (a.quiet) return BRIEF_QUIET;
  if (a.saves.length) return BRIEF_SAVED;
  return null;
}

/** First on the list, except that a Monday still starts with Mabel. */
function first(goal: { id: string; label: string }, goals: DayDef["goals"]): DayDef["goals"] {
  return goals[0]?.id === "mabel" ? [goals[0], goal, ...goals.slice(1)] : [goal, ...goals];
}

export const TELL = "after";
export const BACK = "after-back";

/** `keepBrief`: a stand-down has its own title and its own words from Holt. The rope is still there. */
export function afterDay(d: DayDef, a: After | null, keepBrief: boolean): DayDef {
  if (!a) return d;
  let out = d;
  const words = d.n === 1 && !keepBrief ? mondayWords(a) : null;
  if (words) out = { ...out, title: words.title, holt: words.holt };
  if (!a.accident) return out;
  const kind = a.accident.kind;
  if (openOn(a, d.n)) {
    // It takes the place of the list's second line on Monday (the painted brief has four), and leads it after that.
    const line = d.n === 1 || a.owned ? SHUT_ITEM[kind] : STILL_ITEM[kind];
    const roped = closedRoom(a, d.n) === "engineering";
    const items = out.items.map((i) => (roped && i.includes("ΔT bench") ? BENCH_ROPED : i)).filter((i) => !(roped && i.startsWith("Marcus is in Engineering")));
    out = {
      ...out,
      items: d.n === 1 ? items.map((i, k) => (k === 1 ? line : i)) : [line, ...items].slice(0, 4),
      goals: first({ id: TELL, label: TELL_GOAL[kind] }, out.goals).map((g) => (roped && g.label.includes("ΔT") ? { ...g, label: ACADEMY_ONLY } : g)),
    };
  } else if (d.n === mendedOn(a)) {
    out = { ...out, items: [OPEN_ITEM[kind], ...out.items].slice(0, 4), goals: first({ id: BACK, label: BACK_GOAL[kind] }, out.goals) };
  }
  return out;
}
