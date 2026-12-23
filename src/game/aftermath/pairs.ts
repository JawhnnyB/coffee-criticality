/**
 * One pair a week: something small by day, and what it turns into on the last night.
 *
 * The owner, 23 December 2026: "I want one potential spill over throughout the weeks, how does each week have its own
 * possible spill over and why? So the game treats each event as pairs instead of single isolated moments. Set the
 * accident that spills over to happen on the last night of the watch and no other."
 *
 * The first half belongs to one person, the one docs/GAME-FLOW.md gives that week to. It is a tired, kind or tidy
 * thing to do, and you are there for it. Say something and it is fixed for good. Let it go and it grows a little every
 * night, where you can hear it on the radio, until the last night. Catch it on a camera and it stops there. Miss it and
 * it costs the next week a room, or a person.
 *
 * Which week, who, what and where. The words are pairWords.ts. Pure.
 */
import type { NpcId, NpcSlot, RoomId } from "../content";
import type { SiteKind } from "../plantLoops";
import type { RopeLook } from "./rope";

/** What the next week goes without: a room, or somebody. */
export type Place = "engineering" | "reactor" | "parlor" | "breakroom" | "jordan" | "tommy";

export interface Pair {
  week: number;
  /** Whose half it is. In week 10 it is yours, and Priya brings you the sheet. */
  who: NpcId;
  /** The day of the week it happens, 1 to 5. */
  day: number;
  /** The problem on the last night. */
  event: Record<SiteKind, string>;
  place: Place;
  look: RopeLook;
  /** Who waits for you the Monday after, and where. */
  host: { npc: NpcId; slot: NpcSlot };
}

/** The last night of the rotation, and the only one an accident can happen on. */
export const LAST_NIGHT = 4;
/** When it starts, in minutes after midnight. A problem in the switchyard is the grid problem, so it keeps that time. */
export const PAIR_START = 270;

const same = (id: string): Record<SiteKind, string> => ({ pwr: id, bwr: id, pebble: id, msr: id });

const AT_ENGINEERING: NpcSlot = { room: "corridor", x: 244, y: 206, face: "left", radius: 4 };
const AT_HALL: NpcSlot = { room: "control", x: 284, y: 154, face: "left", radius: 4 };
const AT_PARLOR: NpcSlot = { room: "cafe", x: 108, y: 206, face: "right", radius: 4 };
const AT_COUNTER: NpcSlot = { room: "cafe", x: 210, y: 150, face: "down", radius: 6 };

export const PAIRS: readonly Pair[] = [
  { week: 1, who: "tommy", day: 1, event: same("valve-14"), place: "engineering", look: "rad", host: { npc: "tommy", slot: AT_ENGINEERING } },
  { week: 2, who: "tommy", day: 3, event: same("xfmr-fire"), place: "parlor", look: "power", host: { npc: "tommy", slot: AT_PARLOR } },
  { week: 3, who: "mabel", day: 2, event: same("radwaste-leak"), place: "breakroom", look: "rad", host: { npc: "mabel", slot: AT_COUNTER } },
  { week: 4, who: "jordan", day: 3, event: same("lhra-door"), place: "jordan", look: "rad", host: { npc: "jordan", slot: AT_PARLOR } },
  { week: 5, who: "elena", day: 2, event: { pwr: "rcp-seal", bwr: "recirc-seal", pebble: "moisture", msr: "freeze-air" }, place: "reactor", look: "rad", host: { npc: "elena", slot: AT_HALL } },
  { week: 6, who: "marcus", day: 4, event: same("pool-cooling"), place: "engineering", look: "rad", host: { npc: "marcus", slot: AT_ENGINEERING } },
  { week: 7, who: "priya", day: 3, event: { pwr: "sg-tube", bwr: "msl-rad", pebble: "cavity-rad", msr: "bed-rad" }, place: "reactor", look: "rad", host: { npc: "priya", slot: AT_HALL } },
  { week: 8, who: "tommy", day: 2, event: same("boots"), place: "tommy", look: "rad", host: { npc: "tommy", slot: AT_PARLOR } },
  { week: 9, who: "holt", day: 3, event: same("bus-lost"), place: "parlor", look: "power", host: { npc: "holt", slot: AT_PARLOR } },
  { week: 10, who: "priya", day: 4, event: { pwr: "boron-dilution", bwr: "feed-heating", pebble: "blower-hot", msr: "cell-heater" }, place: "reactor", look: "rad", host: { npc: "holt", slot: AT_HALL } },
];

/** A save from before the ten weeks (week 0) plays week 1's. */
export function pairOf(week: number): Pair {
  return PAIRS[Math.min(PAIRS.length, Math.max(1, Math.floor(week) || 1)) - 1];
}

export const ROOM_OF: Record<Place, RoomId | null> = { engineering: "engineering", reactor: "reactor", parlor: "parlor", breakroom: "breakroom", jordan: null, tommy: null };

/**
 * Problems too big to be a night like any other. A story night never deals these by chance: a transformer that burned
 * and changed nothing would undo the ones that do. They still turn up in the Daily Night and Endless.
 */
const BIG = ["xfmr-fire", "radwaste-leak"];

/** What this week's nights must not deal: the big ones, and the one that is waiting for the last night. */
export function reservedFor(week: number, site: SiteKind): string[] {
  return [...new Set([...BIG, pairOf(week).event[site]])];
}

// ---------------------------------------------------------------------------------------------------------------
// The first half

/** What you did about it by day. "unseen": you never got there, and it still grows. */
export type FirstHalf = "fixed" | "left" | "unseen";

export const PAIR_FIXED = "pair:fixed";
export const PAIR_LEFT = "pair:left";

/** Week 1's first half is Monday's own job, valve 14. The others are a talk (talk.ts). */
export function firstHalf(week: number, flags: Record<string, boolean>, valve: string): FirstHalf {
  if (pairOf(week).week === 1) return valve === "caught" ? "fixed" : valve === "hid" ? "left" : "unseen";
  return flags[PAIR_FIXED] ? "fixed" : flags[PAIR_LEFT] ? "left" : "unseen";
}

/** Is somebody waiting to be asked? From their day until Friday, once a week. */
export function pairWaiting(week: number, day: number, npc: NpcId, flags: Record<string, boolean>): boolean {
  const p = pairOf(week);
  return week > 1 && npc === p.who && day >= p.day && !flags[PAIR_FIXED] && !flags[PAIR_LEFT];
}
