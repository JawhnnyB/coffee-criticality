/**
 * What moved the floor's k, in words.
 *
 * The owner, 27 December 2026: "the K eff of how unstable the personalities and culture is in the game feels off, its good
 * to have but make it clear what raises and lowers the K-eff". The sum is floorCulture.ts. This says it: what you did
 * today and what each thing was worth, the whole list of what raises it and what lowers it, and what the number does.
 *
 * Amounts are in k, so they add up with what's on the page: one step of a row is 0.05. Words drafted by Claude.
 */
import type { NpcId } from "../content";
import { choiceAxes, cultureAxes, dawnOf, fridayK, ROW, sinceDawn, weekStartRows, type Rows } from "../floorCulture";
import { callOf, dk, kitFor, kOfRow, planned, RESIDUE, type FlowShift } from "./model";
import { two } from "./two";

export const STEP = 0.05;
/** "+0.10", "-0.05". */
export const inK = (n: number): string => `${n < 0 ? "-" : "+"}${Math.abs(n * STEP).toFixed(2)}`;

export interface Move extends Rows {
  id: string;
  text: string;
}
/** "Coffee +0.10, Criticality +0.05" */
export function worth(m: Rows): string {
  if (m.coffee && m.coffee === m.criticality) return `Both ${inK(m.coffee)}`;
  return [m.coffee ? `Coffee ${inK(m.coffee)}` : "", m.criticality ? `Criticality ${inK(m.criticality)}` : ""].filter(Boolean).join(", ");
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
  const w = choiceAxes(id) ?? {};
  return (w.c ?? 0) < 0 ? "You let something go by." : (w.t ?? 0) < 0 ? "You kept your distance." : (w.c ?? 0) > 0 ? "You said it out loud." : "You backed somebody up.";
}

/** What each way of handling a problem is worth. The same four every day, in every week. */
export const CALLS = {
  told: { coffee: 2, criticality: 1 },
  wrote: { coffee: 0, criticality: 3 },
  hour: { coffee: 2, criticality: 4 },
  left: { coffee: -2, criticality: -2 },
  late: { coffee: 3, criticality: 4 },
} as const;

type Shift = FlowShift & { reports: number; catches: number; hides: number };

/** Everything that has moved a row since this morning, in the order a day goes. */
export function movesToday(s: Shift): Move[] {
  // The first Monday of all has no morning on record. Any other day without one hasn't started yet.
  if (!dawnOf(s.flags) && (s.day > 1 || planned(s))) return [];
  const f = s.flags, day = s.day, raw = cultureAxes(s), at = dawnOf(f) ?? { trust: 0, candor: 0 };
  let coffee = raw.trust - at.trust, criticality = raw.candor - at.candor;
  const first: Move[] = [], talks: Move[] = [], last: Move[] = [];
  let late = false;
  for (const key of sinceDawn(f)) {
    if (key.startsWith("gift:")) {
      talks.push({ id: key, coffee: 1, criticality: 0, text: `You gave ${NAME[key.slice(5) as NpcId]} a present.` });
      continue;
    }
    const id = key.slice(7);
    // The day's problem is one line, not a choice and a catch and a report.
    if (/^flow-(told|wrote|hour)/.test(id)) continue;
    if (id.startsWith("flow-late")) {
      late = true;
      continue;
    }
    const w = choiceAxes(id)!;
    (id.startsWith("flow-eve") ? last : talks).push({ id, coffee: w.t ?? 0, criticality: w.c ?? 0, text: saidOf(id) });
  }
  for (const m of [...talks, ...last]) {
    coffee -= m.coffee;
    criticality -= m.criticality;
  }
  const call = callOf(f, day);
  const hid = call === "left" && s.residue[RESIDUE[day]] === "hid" && !f[dk(day, "missed")] && !f[dk(day, "hour:lost")];
  if (day <= 4 && (call !== "left" || hid)) {
    const w = CALLS[call], who = day === 1 && !planned(s) ? "Elena" : (kitFor(s)?.name ?? "them");
    const text = {
      told: `You told ${who} yourself.`,
      wrote: who === "Holt" ? "You wrote it up." : `You wrote it up. ${who} heard it from Holt.`,
      hour: `You gave ${who} an hour, and ${who} wrote it up.`,
      left: "You saw it, and you didn't say anything.",
    }[call];
    first.push({ id: "call", ...w, text });
    coffee -= w.coffee;
    criticality -= w.criticality;
  }
  // What's left over came through sim.ts without a choice of its own.
  if (coffee || criticality) first.unshift({ id: late ? "late" : "other", coffee, criticality, text: late || coffee + criticality > 0 ? "You went back and said what was still wrong." : "Something was left as it was." });
  return [...first, ...talks, ...last].filter((m) => m.coffee || m.criticality);
}

/** Where the rows stood this morning. */
export const thisMorning = (s: Pick<Shift, "flags">): Rows => dawnOf(s.flags) ?? weekStartRows(s.flags);

/** Why k moved, or why it didn't. The part people miss: only the lower row counts. */
export function whyK(before: Rows, now: Rows): string {
  const a = Math.min(before.coffee, before.criticality), b = Math.min(now.coffee, now.criticality), k = kOfRow(b).toFixed(2);
  if (b !== a) return `k goes from ${kOfRow(a).toFixed(2)} to ${k}.`;
  if (b === ROW.hi || b === ROW.lo) return `k stays at ${k}. That's as ${b === ROW.hi ? "high" : "low"} as it goes.`;
  const low = now.coffee < now.criticality ? "Coffee" : now.criticality < now.coffee ? "Criticality" : null;
  return low ? `k stays at ${k}. ${low} is still the lower one.` : `k stays at ${k}.`;
}

/** Monday of a later week: where last Friday's number went. */
export function weekendLine(flags: Record<string, boolean>): string | null {
  const was = fridayK(flags);
  if (was === null) return null;
  const now = kOfRow(Math.min(...(Object.values(weekStartRows(flags)) as number[])));
  if (was >= 1) return was > 1 ? `It was ${was.toFixed(2)} on Friday. A floor at 1.00 or more holds at 1.00 over a weekend.` : "It was 1.00 on Friday, and it held.";
  if (now > was) return `It was ${was.toFixed(2)} on Friday. A weekend took the edge off.`;
  return now < was ? `It was ${was.toFixed(2)} on Friday. Below 1.00, half of it fades over a weekend.` : `It was ${was.toFixed(2)} on Friday too.`;
}

export const bandOf = (k: number): { name: string; line: string } =>
  k > 1 ? { name: "Growing", line: "One person speaks up, and more than one follows." }
  : k === 1 ? { name: "Holding", line: "One person speaks up, and somebody else does too. It keeps itself going." }
  : k >= 0.9 ? { name: "Nearly holding", line: "People speak up while you keep pushing. It fades when you stop." }
  : k >= 0.75 ? { name: "Fading", line: "Somebody speaks up now and then. Nobody follows." }
  : { name: "Dying out", line: "People see things, and they keep them to themselves." };

export interface Rule extends Partial<Rows> {
  /** What you do. */
  text: string;
  /** Said instead of an amount. */
  amount?: string;
}
export const RAISES: Rule[] = [
  { text: "Tell the person yourself", ...CALLS.told },
  { text: "Write it up", ...CALLS.wrote },
  { text: "Give them an hour, and they own up", ...CALLS.hour },
  { text: "Go back and say what you left", ...CALLS.late },
  { text: "Own up when somebody asks you", coffee: 1, criticality: 1 },
  { text: "Be straight with somebody", coffee: 0, criticality: 1 },
  { text: "Have a kind word for somebody", coffee: 1, criticality: 0 },
  { text: "Spend the evening with somebody", coffee: 1, criticality: 0 },
  { text: "Give somebody a present", coffee: 1, criticality: 0 },
];
export const LOWERS: Rule[] = [
  { text: "See something, and say nothing", ...CALLS.left },
  { text: "Say it wasn't you when it was", coffee: -1, criticality: -1 },
  { text: "Let something go by in a talk", coffee: 0, criticality: -1 },
  { text: "Turn somebody away", coffee: -1, criticality: 0 },
  { text: "A weekend, below 1.00", amount: "Half of it fades" },
];
export const NEITHER = "A few talks count double. Night shift, the arcade and small talk don't move it. Hearts are how one person feels about you. k is the whole floor, and it has nothing to do with the reactor's.";
export const TWO_ROWS = "Coffee is trust. Criticality is saying it out loud. The lower one is the floor's k.";
export const DOES: { at: string; text: string }[] = [
  { at: "1.00 and up", text: "If you read something wrong, somebody stops you. And it holds over a weekend." },
  { at: "Below 1.00", text: "Nobody stops you. You find out later." },
];
/** What a floor that has gone quiet leads to (campaign.ts). */
export const downLine = (colt: boolean): string => `At ${kOfRow(-2).toFixed(2)} or less, or with ${colt ? "three" : "two"} things left in one week, heads go down.`;
export const DOWN_END = two(["End a week like that, and Holt stops the work.", "End a week like that, and Colt sits everybody down."]);
