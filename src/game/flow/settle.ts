/**
 * What a call does to the shift, in every week but the first Monday, and what it has turned into by the next morning.
 * sim.ts is frozen and keeps each day's problem in a slot of its own (valve, tag, dose, log), and pays the person week 1
 * gave that slot to. Here the slots are only Monday to Thursday, and the right person gets paid.
 */
import type { Line, NpcId } from "../content";
import { partOf } from "../calendar";
import { fromTheNights, whereTheyWait } from "../aftermath/words";
import { caughtInTime, hostWaiting, type After } from "../aftermath/model";
import { PAIR_FIXED, PAIR_LEFT, pairOf } from "../aftermath/pairs";
import { bumpCulture, bumpTrust, resolveIncident, slotOf, type GameState } from "../sim";
import { callOf, dk, kitFor, leftOver, looksOut, planned, RESIDUE } from "./model";
import { dayKit, FIRST_NEXT, speak, weekText, type DayKit } from "./plan";
import type { MorningRow } from "./WeekScreens";
import { DAY_NAME } from "./days";
import { missedEnd, missedMorning, missedTell, readBack, took } from "./missed";
import { two } from "./two";
import { LAKE_AGAIN, LAKE_WEEKS, lakeTalk } from "./lakeTalk";
import { WEEK_ASKS } from "./weekAsks";
import { asking } from "./weekTalk";

/** Whom sim.ts pays for each day's slot, and what. */
const SIM_OWNER: Record<number, NpcId> = { 1: "elena", 2: "tommy", 3: "marcus", 4: "holt" };
const SIM_PAY = { peer: 12, report: 8, hide: -6 } as const;

export type How = "told" | "wrote" | "kept" | "lost" | "left";
const LOG: Record<How, string> = { told: "Told %n.", wrote: "Wrote it up.", kept: "Gave %n an hour. Written up, with %n's own name on it.", lost: "Gave %n an hour. Nobody said anything.", left: "Left it." };
const PAY: Record<How, number> = { told: 12, wrote: -4, kept: 14, lost: -2, left: -4 };

/** Sorts out the day's problem one way or another. The talk that goes with it is the caller's. */
export function settle(s: GameState, kit: DayKit, how: How): void {
  const day = s.day;
  const f = s.flags;
  const key = (name: string) => dk(day, name);
  const sim = how === "told" ? "peer" : how === "wrote" || how === "kept" ? "report" : "hide";
  if (how === "told" || how === "wrote") {
    f[key(how)] = true;
    f[day === 1 ? `choice:flow-${how}` : `choice:flow-${how}-${day}`] = true;
  }
  if (how === "kept") {
    f[key("hour:kept")] = true;
    f[`choice:flow-hour-${day}`] = true;
  }
  if (how === "lost") f[key("hour:lost")] = true;
  const eyes = f.elenaSecondEyes;
  resolveIncident(s, sim);
  bumpTrust(s, SIM_OWNER[day], -SIM_PAY[sim]);
  bumpTrust(s, kit.who, PAY[how]);
  if (kit.who !== "elena" && !eyes) delete f.elenaSecondEyes;
  // Giving somebody an hour isn't hiding it, even when nothing comes of it.
  if (how === "lost") s.hides = Math.max(0, s.hides - 1);
  const last = s.weekLog[s.weekLog.length - 1];
  if (last) last.text = `Day ${day} · ${LOG[how].replaceAll("%n", kit.name)} ${kit.note.log}`;
  // One problem a week is the one that waits for the last night (aftermath/pairs.ts).
  const part = partOf(f);
  if (part > 1 && pairOf(part).day === day) f[sim === "hide" ? PAIR_LEFT : PAIR_FIXED] = true;
}

/** The day the number is your own (plan.ts YoursText), and how it came out. Null on any other week. */
export type Yours = { how: "told"; by: NpcId } | { how: "found" | "late" | "alone" };
const YOURS_DAY = 4;
const BY = "by:";
const CREW: NpcId[] = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];
export function yoursOf(flags: Record<string, boolean>): Yours | null {
  if (!weekText(partOf(flags))?.days[YOURS_DAY].yours) return null;
  if (flags[dk(YOURS_DAY, "late")]) return { how: "late" };
  // Holt paid to have it put right, so he heard about it from somebody, and that was you.
  if (callOf(flags, YOURS_DAY) === "left") return { how: flags[PAIR_FIXED] ? "late" : "alone" };
  const by = CREW.find((id) => flags[dk(YOURS_DAY, BY + id)]);
  return by ? { how: "told", by } : { how: "found" };
}
/**
 * You said that every line of your own sheet matches. On a floor that has been steady for a while somebody stops you, and it is
 * the person you are closest to. On any other floor nobody does. Returns what is said, and by whom.
 */
export function signedBlind(s: GameState, kit: DayKit, away: NpcId | null = null): { who: NpcId; lines: Line[] } {
  const f = s.flags;
  const own = kit.yours!;
  if (looksOut(s)) {
    const who = closest(s, [away]);
    f[dk(s.day, "match")] = true;
    f[dk(s.day, BY + who)] = true;
    bumpTrust(s, who, 6);
    return { who, lines: own.tells[who] };
  }
  // Nobody is hiding anything: you don't know. So it costs you nothing today, and there is nothing to go and say.
  s.incidentOpen = false;
  s.incidentResolved = true;
  s.residue[RESIDUE[s.day]] = "hid";
  f[dk(s.day, "missed")] = true;
  return { who: kit.who, lines: own.missed.talk };
}
const missed = (s: Pick<GameState, "flags">, day: number) => !!s.flags[dk(day, "missed")];
/** Your own sheet is the one you never hear about: nobody else knows either (YoursText). Anything else, you learn at dusk. */
const unaware = (s: GameState, day: number) => missed(s, day) && !!dayKit(Math.max(1, partOf(s.flags)), day, s.plant?.type)?.yours;

/**
 * You said that somebody else's two lists match, and they don't (missed.ts). On a floor that has been steady for a while, the person
 * you are closest to asks you to read it back, once: returns the line. Anywhere else they take your word for it, and the day
 * is over: returns the talk. It isn't hiding, because you don't know.
 */
export function saidClean(s: GameState, kit: DayKit, away: NpcId | null = null): string | { who: NpcId; lines: Line[] } {
  const f = s.flags;
  const part = Math.max(1, partOf(f));
  const again = dk(s.day, "again");
  if (looksOut(s) && !f[again]) {
    f[again] = true;
    return readBack(closest(s, [kit.who, away]), kit.same);
  }
  s.incidentOpen = false;
  s.incidentResolved = true;
  s.residue[RESIDUE[s.day]] = "hid";
  f[dk(s.day, "missed")] = true;
  s.weekLog = [...s.weekLog, { day: s.day, kind: "note", text: `Day ${s.day} · Read both. Said they match.` }];
  if (part > 1 && pairOf(part).day === s.day) f[PAIR_LEFT] = true;
  return { who: kit.who, lines: took(part, kit) };
}
const closest = (s: GameState, not: (NpcId | null)[]): NpcId => CREW.filter((id) => !not.includes(id)).reduce((a, b) => ((s.trust[b] ?? 0) > (s.trust[a] ?? 0) ? b : a));
/** What the afternoon says, and what the floor writes back in the evening. */
export function endOf(s: GameState, kit: DayKit): { later: string; back: { plant: string; person: string } } {
  if (kit.yours && missed(s, kit.day)) return { later: kit.yours.missed.later, back: kit.yours.missed.back };
  if (missed(s, kit.day)) return missedEnd(Math.max(1, partOf(s.flags)), kit);
  const call = callOf(s.flags, kit.day);
  return { later: kit.later[call], back: kit.back[call] };
}
/** What Holt can pay to have fixed on a Friday: the one waiting for the last night if you left it, or else the first. */
export function repairable(s: GameState): { day: number; thing: string } | null {
  const part = Math.max(1, partOf(s.flags));
  const days = leftOver(s).map((k) => Number(Object.keys(RESIDUE).find((d) => RESIDUE[Number(d)] === k))).filter((d) => !unaware(s, d));
  const day = part > 1 && days.includes(pairOf(part).day) ? pairOf(part).day : days[0];
  const n = day ? nextOf(part, day, s.plant?.type) : null;
  return n ? { day, thing: `${n.next.thing[0].toUpperCase()}${n.next.thing.slice(1)}` } : null;
}
export function repair(s: GameState, day: number): void {
  s.residue[RESIDUE[day]] = "caught";
  mendPair(s, day);
}
/** It was the one that waits for the last night, and now it isn't. */
function mendPair(s: GameState, day: number): void {
  const part = Math.max(1, partOf(s.flags));
  if (part <= 1 || pairOf(part).day !== day) return;
  delete s.flags[PAIR_LEFT];
  s.flags[PAIR_FIXED] = true;
}

/** Who should have heard about a day's problem, and what they say when they hear it late. */
export function nextOf(part: number, day: number, kind: Parameters<typeof dayKit>[2]): { who: NpcId; next: DayKit["next"] } | null {
  if (part <= 1 && day === 1) {
    const n = FIRST_NEXT[1];
    return { who: n.who, next: { ...n.next, late: speak(n.who, n.next.late) } };
  }
  const k = dayKit(Math.max(1, part), day, kind);
  // Week 1's log was Holt's to hear about, whoever had the desk.
  return k ? { who: part <= 1 && day === 4 ? "holt" : k.who, next: k.next } : null;
}

/** Everything the morning has to tell you: yesterday, whatever you did about it, and anything older that nobody has fixed. */
export function morningRows(s: GameState, after: After | null): MorningRow[] {
  const part = Math.max(1, partOf(s.flags));
  const kind = s.plant?.type;
  const rows: MorningRow[] = [];
  if (s.day === 1) {
    const text = fromTheNights(after);
    if (text) rows.push({ day: 0, from: "The night week", text: `${text.replace(/^From your (last )?nights?: /, (_, l) => (l ? "On your last night, " : "")).replace(/^[a-z]/, (c) => c.toUpperCase())}${hostWaiting(after, 1) ? ` ${whereTheyWait(after!)}` : ""}`, good: !after!.accident && !after!.trip && !after!.small || caughtInTime(after!) });
    return rows;
  }
  for (let d = s.day - 1; d >= 1; d--) {
    const how = s.residue[RESIDUE[d]];
    const n = nextOf(part, d, kind);
    if (!n || how === "open") continue;
    const yesterday = d === s.day - 1;
    if (how === "hid" && unaware(s, d)) {
      // You don't know about this one, so the morning doesn't either.
      if (yesterday) rows.push({ day: d, from: `${DAY_NAME[d]} · ${n.next.thing}`, text: dayKit(part, d, kind)!.yours!.missed.next, good: true });
    } else if (how === "hid") {
      const old = s.day - 1 - d;
      const text = missed(s, d) ? missedMorning(part, d, n.next.left, old) : n.next.left[Math.min(old, n.next.left.length - 1)];
      const name = kitName(n.who);
      rows.push({ day: d, from: `${DAY_NAME[d]} · ${n.next.thing}, still`, text, good: false, tell: { who: n.who, label: `Go and tell ${name} about ${n.next.thing}` } });
    } else if (yesterday && !s.flags[dk(d, "late")]) rows.push({ day: d, from: `${DAY_NAME[d]} · ${n.next.thing}`, text: n.next.fixed, good: true });
  }
  return rows;
}
const kitName = (id: NpcId) => ({ mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" })[id];

/** Saying it a day late, or three. It still counts, and it costs you the walk. Returns the talk. */
export function tellLate(s: GameState, day: number): { who: NpcId; lines: Line[] } | null {
  const part = Math.max(1, partOf(s.flags));
  const n = nextOf(part, day, s.plant?.type);
  if (!n || s.residue[RESIDUE[day]] !== "hid") return null;
  const { own, late } = missed(s, day) ? missedTell(part, day, s.day, n.who, n.next) : n.next;
  s.residue[RESIDUE[day]] = "caught";
  // Giving somebody an hour wasn't hiding it, and neither was reading it too fast.
  if (!s.flags[dk(day, "hour:lost")] && !missed(s, day)) s.hides = Math.max(0, s.hides - 1);
  s.catches += 1;
  s.flags[dk(day, "late")] = true;
  // Owning up to a slip gets back what the slip cost. It doesn't put you ahead of having read it properly.
  if (!missed(s, day)) s.flags[`choice:flow-late-${day}`] = true;
  bumpCulture(s, 6);
  bumpTrust(s, n.who, 5);
  mendPair(s, day);
  s.weekLog = [...s.weekLog, { day: s.day, kind: "peer", text: `Day ${s.day} · Said it late. ${own}` }];
  return { who: n.who, lines: [{ speaker: "", text: `“${own}”`, mood: "even" }, ...late] };
}

/**
 * On the way past, once a week has its own (weeks/): what they've got to say to you today, and what you can say back
 * (weekAsks.ts). Two real talks a week with everybody, on two different days. The person whose day it is has a line of
 * their own instead, and isn't up for a chat until it's sorted out. Null once they've had today's. `had` marks it.
 *
 * It used to be one line, then a second one, and then that second one again every time until Friday.
 */
export function passing(s: GameState, npc: NpcId): { lines: Line[]; had: () => void } | null {
  const w = weekText(partOf(s.flags), s.plant?.type);
  if (!w || !planned(s)) return null;
  const today = dk(s.day, `said:${npc}`);
  if (s.flags[today]) return null;
  const own = kitFor(s)?.small[npc];
  if (own) return { lines: [own], had: () => { s.flags[today] = true; } };
  const keys = [`flow:small:${npc}`, `flow:small2:${npc}`], i = keys.findIndex((k) => !s.flags[k]);
  if (i < 0) return null;
  const text = w.small[npc][i];
  const line: Line = { speaker: kitName(npc), text: typeof text === "string" ? text : two(text), mood: "even" };
  const ask = WEEK_ASKS[w.part]?.small[npc][i];
  return { lines: ask ? asking([line], `say:p${w.part}:${npc}:${i}`, ask) : [line], had: () => { s.flags[today] = true; s.flags[keys[i]] = true; } };
}

// ---------------------------------------------------------------------------------------------------------------
// Friday, by the lake (lakeTalk.ts)

/** The order you reach them in, walking west. Elena is by the van, so she's last. */
const ALONG: NpcId[] = ["priya", "tommy", "jordan", "marcus", "holt", "mabel", "elena"];
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** sim.ts counts in figures. People say the word. */
const spoken = (t: string) => t.replace(/\b\d\b/g, (d) => COUNT[Number(d)]).replace(/^[a-z]/, (c) => c.toUpperCase());
/** You've said good night to them. */
export const lakeKey = (npc: NpcId): string => `flow:lake:${npc}`;
/** Everybody who came down to the water, and the ones you haven't got to yet. */
export const byTheLake = (s: GameState): NpcId[] => ALONG.filter((id) => slotOf(s, id).room === "gate");
export const lakeLeft = (s: GameState): NpcId[] => byTheLake(s).filter((id) => !s.flags[lakeKey(id)]);

const DAY_OF: Partial<Record<NpcId, 1 | 2 | 3 | 4>> = { elena: 1, tommy: 2, marcus: 3, jordan: 4 };
export function lakeLines(s: GameState, npc: NpcId, sim: Line[], again: boolean): Line[] {
  if (again) return [{ speaker: kitName(npc), text: LAKE_AGAIN[npc], mood: "warm" }];
  const first = sim[0] ?? { text: "", mood: "even" as const };
  const w = planned(s) ? weekText(partOf(s.flags), s.plant?.type) : null;
  const text = w?.lake[npc];
  const answers = w ? LAKE_WEEKS[w.part]?.[npc] : undefined;
  const day = DAY_OF[npc];
  return lakeTalk(
    { npc, held: s.ended === "a", call: day ? callOf(s.flags, day) : "told", line: spoken(first.text), mood: first.mood },
    text && answers ? { open: typeof text === "string" ? text : two(text), answers } : null,
  );
}
/** The notebook on Friday evening. It names who is still waiting, and never says everyone when it isn't. */
export function lakeNote(s: GameState): string {
  const left = lakeLeft(s).map((id) => kitName(id));
  if (!left.length) return "That's everybody. Elena's van, when you're ready.";
  const list = left.length === 1 ? left[0] : `${left.slice(0, -1).join(", ")} and ${left[left.length - 1]}`;
  return `Along the water, west. Say good night to ${list}.`;
}
