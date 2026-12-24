/**
 * One accident on every last night, and what is behind it.
 *
 * Usually it is the week's pair: something small by day, and what it turns into on the last night.
 *
 * The owner, 23 December 2026: "I want one potential spill over throughout the weeks, how does each week have its own
 * possible spill over and why? So the game treats each event as pairs instead of single isolated moments. Set the
 * accident that spills over to happen on the last night of the watch and no other."
 *
 * The first half belongs to one person, the one docs/GAME-FLOW.md gives that week to. It is a tired, kind or tidy
 * thing to do, and you are there for it. Say something and it is fixed for good. Let it go and it grows a little every
 * night, where you can hear it on the radio, until the last night.
 *
 * The owner, the same evening: "I need one accident that spills over into the next workday every final night shift,
 * into the day shift swap. We need to generate more if there is not enough accidents." So a week whose first half was
 * put right has an accident of its own (OWN): weather, wear, a mouse. Nobody's mistake, and it costs less. Either way
 * the last night always has exactly one, and it always reaches Monday. Miss it and the day week loses a room, or a
 * person, for days. Call it in time and it is Monday morning's job.
 *
 * Which week, who, what and where. The words are pairWords.ts and ownWords.ts. Pure.
 */
import type { NpcId, NpcSlot, RoomId } from "../content";
import type { SiteKind } from "../plantLoops";
import type { RopeLook } from "./rope";

/** What the next day week goes without: a room, or somebody. */
export type Place = "engineering" | "reactor" | "parlor" | "breakroom" | "jordan" | "tommy" | "elena" | "priya" | "holt";

/** The accident on the last night of a week, whatever is behind it. */
export interface Spill {
  week: number;
  /** The problem on the last night. */
  event: Record<SiteKind, string>;
  place: Place;
  look: RopeLook;
  /** Who waits for you the Monday after, and where. */
  host: { npc: NpcId; slot: NpcSlot };
}

export interface Pair extends Spill {
  /** Whose half it is. In part 5, the last of the story, it is yours, and Priya brings you the sheet. */
  who: NpcId;
  /** The day of the week it happens, 1 to 5. */
  day: number;
}

/** The last night of the rotation, and the only one an accident can happen on. */
export const LAST_NIGHT = 4;
/** When it starts, in game minutes into the night. Late enough to be the last thing, early enough to end before six. */
export const PAIR_START = 255;

const same = (id: string): Record<SiteKind, string> => ({ pwr: id, bwr: id, pebble: id, msr: id });

const AT_ENGINEERING: NpcSlot = { room: "corridor", x: 244, y: 206, face: "left", radius: 4 };
const AT_HALL: NpcSlot = { room: "control", x: 284, y: 154, face: "left", radius: 4 };
const AT_PARLOR: NpcSlot = { room: "cafe", x: 108, y: 206, face: "right", radius: 4 };
const AT_COUNTER: NpcSlot = { room: "cafe", x: 210, y: 150, face: "down", radius: 6 };
const AT_WINDOW: NpcSlot = { room: "cafe", x: 276, y: 162, face: "left", radius: 4 };

/**
 * In parts of the campaign (calendar.ts). The first five are the story, so the ones that need the ending are there:
 * Marcus the day before his board and with fuel coming out that Friday, and your own number in the last one. Parts 6 to
 * 10 are the weeks after it.
 */
export const PAIRS: readonly Pair[] = [
  { week: 1, who: "tommy", day: 1, event: same("valve-14"), place: "engineering", look: "rad", host: { npc: "tommy", slot: AT_ENGINEERING } },
  { week: 2, who: "tommy", day: 3, event: same("xfmr-fire"), place: "parlor", look: "power", host: { npc: "tommy", slot: AT_PARLOR } },
  { week: 3, who: "mabel", day: 2, event: same("radwaste-leak"), place: "breakroom", look: "rad", host: { npc: "mabel", slot: AT_COUNTER } },
  { week: 4, who: "marcus", day: 4, event: same("pool-cooling"), place: "engineering", look: "rad", host: { npc: "marcus", slot: AT_ENGINEERING } },
  { week: 5, who: "priya", day: 4, event: { pwr: "boron-dilution", bwr: "feed-heating", pebble: "blower-hot", msr: "cell-heater" }, place: "reactor", look: "rad", host: { npc: "holt", slot: AT_HALL } },
  { week: 6, who: "jordan", day: 3, event: same("lhra-door"), place: "jordan", look: "rad", host: { npc: "jordan", slot: AT_PARLOR } },
  { week: 7, who: "priya", day: 3, event: { pwr: "sg-tube", bwr: "msl-rad", pebble: "cavity-rad", msr: "bed-rad" }, place: "reactor", look: "rad", host: { npc: "priya", slot: AT_HALL } },
  { week: 8, who: "tommy", day: 2, event: same("boots"), place: "tommy", look: "rad", host: { npc: "tommy", slot: AT_PARLOR } },
  { week: 9, who: "holt", day: 3, event: same("bus-lost"), place: "parlor", look: "power", host: { npc: "holt", slot: AT_PARLOR } },
  { week: 10, who: "elena", day: 2, event: { pwr: "rcp-seal", bwr: "recirc-seal", pebble: "moisture", msr: "freeze-air" }, place: "reactor", look: "rad", host: { npc: "elena", slot: AT_HALL } },
];

/**
 * The accident a week has when somebody dealt with its pair by day. Nobody did this one. No two weeks running lose the
 * same thing, whichever of the two each week had.
 */
export const OWN: readonly Spill[] = [
  { week: 1, event: same("feed-pump"), place: "breakroom", look: "work", host: { npc: "tommy", slot: AT_WINDOW } },
  { week: 2, event: same("pool-fme"), place: "reactor", look: "work", host: { npc: "jordan", slot: AT_HALL } },
  { week: 3, event: same("line-down"), place: "elena", look: "power", host: { npc: "elena", slot: AT_PARLOR } },
  { week: 4, event: { pwr: "steam-dump", bwr: "srv-seat", pebble: "discharge-bridge", msr: "offgas-press" }, place: "priya", look: "work", host: { npc: "priya", slot: AT_PARLOR } },
  { week: 5, event: same("yard-arc"), place: "parlor", look: "power", host: { npc: "marcus", slot: AT_PARLOR } },
  { week: 6, event: same("pool-level"), place: "engineering", look: "rad", host: { npc: "priya", slot: AT_ENGINEERING } },
  { week: 7, event: same("pool-sheet"), place: "parlor", look: "work", host: { npc: "mabel", slot: AT_COUNTER } },
  { week: 8, event: same("intake-debris"), place: "jordan", look: "work", host: { npc: "jordan", slot: AT_PARLOR } },
  { week: 9, event: { pwr: "rcp-hot", bwr: "recirc-oil", pebble: "blower-vib", msr: "fan-down" }, place: "breakroom", look: "work", host: { npc: "tommy", slot: AT_WINDOW } },
  { week: 10, event: { pwr: "msiv-drift", bwr: "tunnel-flow", pebble: "cavity-hot", msr: "plug-warm" }, place: "holt", look: "work", host: { npc: "holt", slot: AT_PARLOR } },
];

const at = (week: number) => Math.min(PAIRS.length, Math.max(1, Math.floor(week) || 1)) - 1;
/** A save from before the ten weeks (week 0) plays week 1's. */
export const pairOf = (week: number): Pair => PAIRS[at(week)];
export const ownOf = (week: number): Spill => OWN[at(week)];

export const ROOM_OF: Record<Place, RoomId | null> = {
  engineering: "engineering",
  reactor: "reactor",
  parlor: "parlor",
  breakroom: "breakroom",
  jordan: null,
  tommy: null,
  elena: null,
  priya: null,
  holt: null,
};

/**
 * Problems too big to be a night like any other. A story night never deals these by chance: a transformer that burned
 * and changed nothing would undo the ones that do. They still turn up in the Daily Night and Endless.
 */
const BIG = ["xfmr-fire", "radwaste-leak"];

/** What this week's nights must not deal: the big ones, and the two that may be waiting for the last night. */
export function reservedFor(week: number, site: SiteKind): string[] {
  return [...new Set([...BIG, pairOf(week).event[site], ownOf(week).event[site]])];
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

/** The accident this week's last night has. Put the first half right, and it is nobody's fault instead of yours. */
export function spillOf(week: number, first: FirstHalf): Spill {
  return first === "fixed" ? ownOf(week) : pairOf(week);
}

/** Is somebody waiting to be asked? From their day until Friday, once a week. */
export function pairWaiting(week: number, day: number, npc: NpcId, flags: Record<string, boolean>): boolean {
  const p = pairOf(week);
  return week > 1 && npc === p.who && day >= p.day && !flags[PAIR_FIXED] && !flags[PAIR_LEFT];
}
