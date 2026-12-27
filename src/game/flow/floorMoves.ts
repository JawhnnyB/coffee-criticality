/**
 * What moved the floor's k, in words.
 *
 * The owner, 27 December 2026: "make it clear what raises and lowers the K-eff", and then: "the perfect K-eff is 1.0000 ...
 * We need a balance of nice and harsh personality." The sum is floorCulture.ts. This says it: what you did today and which
 * way each thing pushed, what to do next, and what the number means. Words drafted by Claude.
 */
import type { NpcId } from "../content";
import { dawnOf, FLOOR, fridayX, pushOf, rawPush, sinceDawn, steady, steadyDays, trippedBy, weekStart, type CultureInput } from "../floorCulture";
import { callOf, dk, kitFor, kOf, planned, RESIDUE, type FlowShift } from "./model";

export const kText = (x: number): string => kOf(x).toFixed(3);
/** "+0.001", "-0.004". */
export const push = (x: number): string => (x === 0 ? "No push" : `${x < 0 ? "-" : "+"}${Math.abs(x * FLOOR.step).toFixed(3)}`);
/** Straight heats it, kind cools it, and hiding something is neither. */
export type Way = "straight" | "kind" | "hidden" | "level";

export interface Move {
  id: string;
  x: number;
  way: Way;
  text: string;
}

const NAME: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };

/** What you did, for the talks where the choice itself doesn't say it. Anything not here goes by which way it leaned. */
const SAID: Record<string, string> = {
  "mabel-sit": "You sat with Mabel.",
  "mabel-catch": "You asked Mabel why he didn't stop.",
  "holt-line": "You told Holt that he'd get times and places.",
  "holt-later": "You put Holt off.",
  "elena-seat": "You talked about who's waiting at home.",
  "elena-whose": "You asked Elena about her daughter.",
  "tommy-four": "You asked Tommy to show you.",
  "tommy-leave": "You stayed out of Tommy's way.",
  "marcus-forty": "You told Marcus to say the number.",
  "priya-walk": "You went to see the real thing with Priya.",
  "priya-sheet": "You told Priya that the sheet was enough.",
  "jordan-out": "You told Jordan you'd say it out loud.",
  "jordan-say": "You told Jordan you'd say it out loud.",
  "jordan-quiet": "You told Jordan that it depends who's listening.",
  "soc-mabel-1a": "You sat and had a coffee with Mabel.",
  "soc-mabel-2a": "You asked Mabel if she'd ever said it out loud.",
  "soc-mabel-2b": "You told Mabel that nobody got hurt.",
  "soc-mabel-3a": "You said you'd chalk what's said, not what's pretty.",
  "soc-holt-1a": "You told Holt that he'd get the log unedited.",
  "soc-holt-3b": "You asked Holt what happens if you disagree.",
  "soc-elena-1a": "You asked Elena to check you.",
  "soc-elena-1b": "You told Elena that you don't need checking.",
  "soc-elena-2a": "You asked Elena if you could read it with her.",
  "soc-elena-3a": "You told Elena what was swapped.",
  "soc-elena-3b": "You gave Elena the credit.",
  "soc-tommy-1a": "You knew Tommy's four words.",
  "soc-tommy-2a": "You asked Tommy to show you on the pump.",
  "soc-tommy-3a": "You wrote your name on Tommy's lock.",
  "soc-marcus-1a": "You asked Marcus about his own ugly numbers.",
  "soc-marcus-2a": "You told Marcus to tell the floor.",
  "soc-marcus-2b": "You kept it between you and Marcus.",
  "soc-marcus-3a": "You called it a catch, with Marcus's name on it.",
  "soc-priya-1a": "You asked Priya to walk you through it.",
  "soc-jordan-1a": "You asked Jordan whose catch it is.",
  "soc-jordan-2a": "You put your name next to Jordan's.",
  "soc-jordan-3a": "You said you'd go bowling with Jordan.",
  "mom-valve-hid-a": "Elena asked, and you said it was you.",
  "mom-valve-hid-b": "Elena asked, and you said you didn't know.",
  "mom-tag-moved-a": "Elena asked, and you said it was you.",
  "mom-tag-moved-b": "Elena asked, and you blamed the night shift.",
  "mom-jordan-distance-a": "You told Jordan that you'd left things out.",
  "mom-jordan-distance-b": "You took Jordan's name off.",
  "mom-marcus-check-a": "You told Marcus that line three was last week's.",
  "pair-speak": "You said something while it was still small.",
  "pair-let": "You let it go by.",
};

function saidOf(id: string): string {
  if (SAID[id]) return SAID[id];
  const eve = /^flow-eve-([a-z]+)/.exec(id);
  if (eve) return `You spent the evening with ${NAME[eve[1] as NpcId]}.`;
  // Two people talking (floorTalks.ts): the one who asked you is the first name in the id.
  const floor = /^floor-(?:c\d-)?([a-z]+)-.*-([tc])$/.exec(id);
  if (floor) return floor[2] === "t" ? `You had a kind word for ${NAME[floor[1] as NpcId] ?? "them"}.` : `You were straight with ${NAME[floor[1] as NpcId] ?? "them"}.`;
  return pushOf(id) < 0 ? "You were easy on somebody." : "You said it out loud.";
}

/** What each way of handling a problem does. The same four every day, in every week. */
export const CALLS = { told: 1, wrote: 2, hour: 0, left: FLOOR.hide } as const;
const LIES = ["mom-valve-hid-b", "mom-tag-moved-b", "mom-jordan-distance-b"];

type Shift = FlowShift & CultureInput;

/** Everything that has pushed it since this morning, in the order a day goes. */
export function movesToday(s: Shift): Move[] {
  // The first Monday of all has no morning on record. Any other day without one hasn't started yet.
  if (!dawnOf(s.flags) && (s.day > 1 || planned(s))) return [];
  const f = s.flags, day = s.day;
  let rest = rawPush(s) - (dawnOf(f)?.raw ?? 0);
  const first: Move[] = [], talks: Move[] = [], last: Move[] = [];
  const add = (to: Move[], id: string, x: number, text: string, way: Way = x > 0 ? "straight" : x < 0 ? "kind" : "level") => {
    to.push({ id, x, way, text });
    rest -= x;
  };
  for (const key of sinceDawn(f)) {
    if (key.startsWith("gift:")) add(talks, key, -1, `You gave ${NAME[key.slice(5) as NpcId]} a present.`);
    else {
      const id = key.slice(7);
      // The day's problem has a line of its own, below.
      if (!/^flow-(told|wrote)/.test(id)) add(id.startsWith("flow-eve") ? last : talks, id, pushOf(id), saidOf(id), LIES.includes(id) ? "hidden" : undefined);
    }
  }
  const call = callOf(f, day);
  const hid = call === "left" && s.residue[RESIDUE[day]] === "hid" && !f[dk(day, "missed")] && !f[dk(day, "hour:lost")];
  if (day <= 4 && (call !== "left" || hid)) {
    const who = day === 1 && !planned(s) ? "Elena" : (kitFor(s)?.name ?? "them");
    const text = {
      told: `You told ${who} yourself.`,
      wrote: who === "Holt" ? "You wrote it up." : `You wrote it up. ${who} heard it from Holt.`,
      hour: `You gave ${who} an hour, and ${who} wrote it up.`,
      left: "You saw it, and you didn't say anything.",
    }[call];
    add(first, "call", call === "left" ? pushOfHide(f) : CALLS[call], text, call === "left" ? "hidden" : undefined);
  }
  // What's left over is something you hid on another day, said at last.
  if (rest) add(first, "late", rest, rest > 0 ? "You went back and said what was still wrong." : "Something was left as it was.", rest > 0 ? "level" : "hidden");
  const trip = trippedBy(f);
  return [...first, ...talks, ...last, ...(trip ? [{ id: "trip", x: trip, way: "level" as const, text: TRIPPED }] : [])];
}
const pushOfHide = (f: Record<string, boolean>): number => rawPush({ flags: f["plant:colt"] ? { "plant:colt": true } : {}, reports: 0, catches: 0, hides: 1 });

/** Where it stood this morning. */
export const thisMorning = (s: Pick<Shift, "flags">): number => dawnOf(s.flags)?.x ?? weekStart(s.flags).x;

export interface Band {
  name: string;
  line: string;
  /** What would bring it back. */
  next: string;
}
/** What the number means, and what to do about it. */
export function bandOf(x: number, hidden = false): Band {
  if (hidden) return { name: "Something's hidden", line: "People can tell, and it won't settle until it's said.", next: "Go back and say what you left." };
  if (x >= FLOOR.far) return { name: "Too harsh", line: "People are straight with each other, and it's starting to sound like blame.", next: "Be kind to somebody." };
  if (x > FLOOR.band) return { name: "A little harsh", line: "More straight talk than kindness, lately.", next: "Something kind would level it." };
  if (x <= -FLOOR.far) return { name: "Too soft", line: "Everybody's kind, and nobody's saying the hard thing.", next: "Be straight with somebody." };
  if (x < -FLOOR.band) return { name: "A little soft", line: "More kindness than straight talk, lately.", next: "Something straight would level it." };
  return { name: "Steady", line: "As kind as it is straight.", next: "Keep it there." };
}
/** What k just did, and what would level it. */
export function whyK(before: number, now: number, hidden = false, tripped = false): string {
  const b = bandOf(now, hidden), at = now === before ? `k stays at ${kText(now)}.` : `k goes from ${kText(before)} to ${kText(now)}.`;
  if (tripped) return `${at} Everybody cools off.`;
  return hidden ? `${at} ${b.name}.` : steady(now) ? `${at} Steady.` : `${at} ${b.next}`;
}
/** "Steady for 3 mornings" */
export const steadyLine = (flags: Record<string, boolean>): string | null => {
  const n = steadyDays(flags);
  return n >= 2 ? `Steady for ${n} mornings.` : null;
};

/** What the night did, on any morning but a Monday. */
export function overnightLine(flags: Record<string, boolean>): string | null {
  const d = dawnOf(flags);
  return d && d.eve !== d.x ? `It was ${kText(d.eve)} last night, and it settled to ${kText(d.x)}.` : null;
}
/** Monday of a later week: where last Friday's number went. */
export function weekendLine(flags: Record<string, boolean>): string | null {
  const was = fridayX(flags);
  if (was === null) return null;
  const now = weekStart(flags).x;
  return was === now ? `It was ${kText(was)} on Friday, and it held.` : `It was ${kText(was)} on Friday. A weekend settled it to ${kText(now)}.`;
}
/** Said out loud when it trips. */
export const TRIPPED = "It got too hot, and Mabel sat everybody down.";
export const TRIP_LINE = "Mabel: Right. Cups down, everybody sit. Nobody's shouting on an empty stomach.";

export interface Rule {
  /** What you do. */
  text: string;
  x: number;
}
export const HEATS: Rule[] = [
  { text: "Tell the person yourself", x: CALLS.told },
  { text: "Write it up", x: CALLS.wrote },
  { text: "Be straight with somebody", x: 1 },
];
export const COOLS: Rule[] = [
  { text: "Have a kind word for somebody", x: -1 },
  { text: "Spend the evening with somebody", x: -1 },
  { text: "Give somebody a present", x: -1 },
];
export const SHUTS: Rule[] = [
  { text: "See something, and say nothing", x: CALLS.left },
  { text: "Say it wasn't you when it was", x: -3 },
];
export const LEVEL = "Giving somebody an hour doesn't push it either way. Going back to say what you hid gets back everything it cost.";
export const holds = (colt: boolean): string[] => [
  "You want 1.000, and it takes both: straight with people, and kind to them.",
  `It comes ${colt ? "most of the way" : "halfway"} back to 1.000 overnight, as long as nothing's hidden.`,
  "Steady two mornings running, and people look out for you. Read something wrong, and somebody stops you.",
  "It can't run away. At 1.006 Mabel sits everybody down, and you start again from 0.998.",
];
export const NEITHER = "A few talks push twice as hard. Night shift, the arcade and small talk don't push it. Hearts are how one person feels about you. This is the whole floor, and it has nothing to do with the reactor's k.";
export const downLine = (colt: boolean): string => `Leave ${colt ? "three" : "two"} things hidden in one week, and heads go down.`;
