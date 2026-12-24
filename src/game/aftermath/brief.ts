/** How a day reads: last week's pair in the brief, the list and the jobs, and this week's first half among the jobs. */
import type { DayDef } from "../week";
import type { SiteKind } from "../plantLoops";
import { caughtInTime, closedRoom, mendedOn, openOn, type After } from "./model";
import { pairOf } from "./pairs";
import { pairWords } from "./pairWords";
import { ACADEMY_ONLY, afterWords, BENCH_ROPED, BRIEF_QUIET, BRIEF_TRIP, type BriefWords } from "./words";

/** Monday's title and Holt's line. Null when the nights left nothing worth his minute. */
export function mondayWords(a: After | null): BriefWords | null {
  if (!a) return null;
  if (a.accident) return afterWords(a).brief;
  if (caughtInTime(a)) return afterWords(a).clean.brief;
  if (a.trip) return BRIEF_TRIP;
  if (a.quiet) return BRIEF_QUIET;
  return null;
}

type Goal = { id: string; label: string };
/** First on the list, except that a Monday still starts with Mabel. */
function first(goal: Goal, goals: DayDef["goals"]): DayDef["goals"] {
  return goals[0]?.id === "mabel" ? [goals[0], goal, ...goals.slice(1)] : [goal, ...goals];
}

export const TELL = "after";
export const BACK = "after-back";
export const PAIR = "pair";

/** This week's first half, on its day. Week 1's is Monday's own job. */
export function pairDay(d: DayDef, week: number, site: SiteKind): DayDef {
  if (week < 2 || pairOf(week).day !== d.n) return d;
  const seed = pairWords(week, site).seed;
  if (!seed) return d;
  // Second: the day's own job still leads.
  return { ...d, goals: [...d.goals.slice(0, 1), { id: PAIR, label: seed.goal }, ...d.goals.slice(1)] };
}

/** `keepBrief`: a stand-down has its own title and its own words from Holt. The rope is still there. */
export function afterDay(d: DayDef, a: After | null, keepBrief: boolean): DayDef {
  if (!a) return d;
  let out = d;
  const words = d.n === 1 && !keepBrief ? mondayWords(a) : null;
  if (words) out = { ...out, title: words.title, holt: words.holt };
  if (!a.second) return out;
  const w = afterWords(a);
  const clean = caughtInTime(a);
  // One you called in time is Monday's job even after you've done it, so the list still shows it ticked off.
  if (openOn(a, d.n) || (clean && d.n === 1)) {
    // It takes the place of the list's second line on Monday (the painted brief has four), and leads it after that.
    const line = clean ? w.clean.shut : d.n === 1 || a.owned ? w.shut : w.still;
    const room = closedRoom(a, d.n);
    const roped = room === "engineering";
    const items = out.items.map((i) => (roped && i.includes("ΔT bench") ? BENCH_ROPED : i)).filter((i) => !(roped && i.startsWith("Marcus is in Engineering")));
    out = {
      ...out,
      // A stand-down calls everybody to the break room. Not this week.
      holt: room === "breakroom" ? out.holt.replace("Everyone to the break room.", "Everyone to Mabel's.") : out.holt,
      items: d.n === 1 ? items.map((i, k) => (k === 1 ? line : i)) : [line, ...items].slice(0, 4),
      goals: first({ id: TELL, label: clean ? w.clean.tell : w.tell }, out.goals).map((g) => (roped && g.label.includes("ΔT") ? { ...g, label: ACADEMY_ONLY } : g)),
    };
  } else if (d.n === mendedOn(a)) {
    out = { ...out, items: [w.open, ...out.items].slice(0, 4), goals: clean ? out.goals : first({ id: BACK, label: w.back }, out.goals) };
  }
  return out;
}
