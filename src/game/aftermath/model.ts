/**
 * What a rotation leaves for the week after it.
 *
 * The owner, 23 December 2026: "I want these to really resonate with each other, changing the dialog, and the daily
 * task of the next day, or the next week. I want this to really be an alive place to work, with events, outages of
 * locations due to spills. Just make it only the worst accidents that spill over."
 *
 * Every last night has one accident (pairs.ts), and it is the only thing on any night that can spill over. Every night
 * writes to a ledger. When the next day week starts, the ledger colours its days: a room is roped off or somebody is off
 * the floor, the brief says why, and somebody is waiting to talk to you about it. How far it spills:
 *
 *   called in time      Monday morning. It is put right while you are standing there, or the day after.
 *   missed, no blame    until you say when it began (the time is what tells them how far it went), or Wednesday.
 *   missed, and yours   the same, or Thursday. They say their half first, then ask for yours.
 *
 * Kept in the machine profile per plant, never in the shift save. What you said about it is on the shift's flags.
 * Pure except readLedger and writeLedger. Words: pairWords.ts and words.ts. What the world draws: step.ts, rope.ts.
 */
import type { NpcId, NpcSlot, RoomId } from "../content";
import type { SiteKind } from "../plantLoops";
import { profileGet, profileSet } from "../profile";
import type { Night } from "../nightwatch/model";
import { pairOf, ROOM_OF, spillOf, type FirstHalf, type Pair, type Spill } from "./pairs";

export type PlantId = "holt" | "colt";

/** The last night's accident, missed. */
export interface Accident {
  /** The camera it was on. */
  camera: string;
  /** The how-manyth night stood, counting ones stood again. */
  stood: number;
  /** When it began, in minutes after midnight. */
  start: number;
  /** Times you had that camera up after it began. */
  looks: number;
}

export interface Ledger {
  /** The week whose nights these are. */
  week: number;
  site: SiteKind;
  /** Nights stood, counting ones stood again. */
  stood: number;
  /** What was done about the first half, by day. */
  first: FirstHalf;
  /** How the last night's accident ended. Null until that night has settled it. */
  second: null | "caught" | "missed";
  accident: Accident | null;
  /** The first reactor trip of the rotation that wasn't the accident's own. */
  trip: { night: number; at: number; title: string } | null;
  /** Other problems missed, which the day crew just dealt with. */
  small: number;
  /** Set when the next week starts: the week these nights are felt in. */
  felt?: number;
}

export function freshLedger(week: number, site: SiteKind): Ledger {
  return { week, site, stood: 0, first: "unseen", second: null, accident: null, trip: null, small: 0 };
}

/** Tonight's accident, if it was dealt. */
export const secondHalf = (n: Night) => n.events.find((e) => e.spill) ?? null;

/** Did it run its whole course? Being relieved hands an open one to Elena, who sees to it. */
export function missedSecond(n: Night): Accident | null {
  const e = secondHalf(n);
  if (!e || e.doneAt === null || e.doneAt < e.start + e.def.escalate - 1) return null;
  return { camera: e.def.camera, stood: 0, start: e.start, looks: n.gaze.filter((g) => g.camera === e.def.camera && g.to > e.start + 0.05).length };
}

/** This rotation's page, or a clean one. */
export function pageFor(l: Ledger | null, week: number, site: SiteKind): Ledger {
  return l && l.week === week && l.felt === undefined ? l : freshLedger(week, site);
}

/** Write one finished night into the ledger. */
export function noteNight(prior: Ledger | null, week: number, n: Night, first: FirstHalf): Ledger {
  const l: Ledger = { ...pageFor(prior, week, n.site), first };
  l.stood += 1;
  const e = secondHalf(n);
  const bad = missedSecond(n);
  if (bad) {
    l.second = "missed";
    l.accident = { ...bad, stood: l.stood };
  } else if (e && (e.caughtAt !== null || (e.doneAt !== null && n.over?.why === "relieved"))) l.second = "caught";
  if (n.over?.why === "trip" && !bad && !l.trip) l.trip = { night: n.night, at: n.over.at, title: n.over.cause ?? "" };
  l.small += n.events.filter((x) => x.doneAt !== null && !x.spill).length;
  return l;
}

/** The next week is starting: these nights are felt in it. Nights from any other week are not. */
export function carryInto(l: Ledger | null, from: number, to: number): Ledger | null {
  if (!l || l.stood === 0 || l.felt !== undefined || l.week !== from) return null;
  return { ...l, felt: to };
}

// ---------------------------------------------------------------------------------------------------------------
// The store

let cache: { plant: PlantId; ledger: Ledger | null } | null = null;

export function readLedger(plant: PlantId): Ledger | null {
  if (cache?.plant === plant) return cache.ledger;
  let ledger: Ledger | null = null;
  try {
    const all = (profileGet("aftermath") ?? {}) as Partial<Record<PlantId, Ledger>>;
    const l = all[plant];
    if (l && typeof l.week === "number" && typeof l.stood === "number" && typeof l.site === "string" && typeof l.first === "string") ledger = l;
  } catch {
    ledger = null;
  }
  cache = { plant, ledger };
  return ledger;
}

export function writeLedger(plant: PlantId, ledger: Ledger | null): void {
  cache = { plant, ledger };
  const all = { ...((profileGet("aftermath") ?? {}) as Partial<Record<PlantId, Ledger | null>>) };
  all[plant] = ledger;
  profileSet("aftermath", all);
}

/** Tests only: forget what was read. */
export function dropLedgerCache(): void {
  cache = null;
}

// ---------------------------------------------------------------------------------------------------------------
// The days after

/** On the shift's flags: what you said at the rope, and the day you said it. A shrug only lasts the day. */
export const ownedDay = (day: number) => `am:own:${day}`;
export const dodgedDay = (day: number) => `am:dodge:${day}`;
export const saidFlag = (npc: NpcId, beat: string) => `am:said:${npc}:${beat}`;
/** Set when you have stood in the room again, or seen them back on the floor. */
export const SEEN_MENDED = "am:back";
/** With nobody to say when it started, it takes until Thursday. Nobody's fault, and it takes until Wednesday. */
export const SLOW_DAYS = 3;
export const SLOW_DAYS_OWN = 2;

export interface After {
  /** That week's pair: whose first half it was. */
  pair: Pair;
  /** What happened on its last night: the pair's second half, or the week's own accident. */
  spill: Spill;
  site: SiteKind;
  first: FirstHalf;
  second: Ledger["second"];
  /** Only when it was missed. */
  accident: Accident | null;
  trip: Ledger["trip"];
  small: number;
  /** Nothing tripped, nothing spilled, nothing missed. */
  quiet: boolean;
  /** The day you told them, 1 to 5. 0 if you haven't. */
  owned: number;
  /** The days you were asked and shrugged. */
  dodged: number[];
}

export function afterFor(l: Ledger | null, week: number, flags: Record<string, boolean>): After | null {
  if (!l || l.felt === undefined || l.felt !== week) return null;
  let owned = 0;
  const dodged: number[] = [];
  for (let d = 5; d >= 1; d--) {
    if (flags[ownedDay(d)]) owned = d;
    if (flags[dodgedDay(d)]) dodged.unshift(d);
  }
  return {
    pair: pairOf(l.week),
    spill: spillOf(l.week, l.first),
    site: l.site,
    first: l.first,
    second: l.accident ? "missed" : l.second === "caught" ? "caught" : null,
    accident: l.accident,
    trip: l.trip,
    small: l.small,
    quiet: !l.accident && !l.trip && l.small === 0,
    owned,
    dodged,
  };
}

/** Called in time: it still reached Monday morning, and no further. */
export const caughtInTime = (a: After | null): boolean => a?.second === "caught";

/** The last day it takes if nobody ever says when it began. */
export const slowDays = (a: After): number => (a.first === "fixed" ? SLOW_DAYS_OWN : SLOW_DAYS);

/** Is it still there on this day? One you called in time is over the moment you've seen to it. */
export function openOn(a: After | null, day: number): boolean {
  if (!a?.second || day > 5) return false;
  if (a.second === "caught") return day === 1 && !a.owned;
  if (a.owned) return day <= a.owned;
  return day <= slowDays(a);
}

/** The morning it is put right. 0 if there was nothing to put right. */
export function mendedOn(a: After | null): number {
  if (!a?.second) return 0;
  if (a.second === "caught") return a.owned === 1 ? 1 : 2;
  return (a.owned || slowDays(a)) + 1;
}

/** The room that is shut today, if one is. */
export function closedRoom(a: After | null, day: number): RoomId | null {
  return openOn(a, day) ? ROOM_OF[a!.spill.place] : null;
}

/**
 * Who has it to tell. A pair that was called in time is told by the person whose half it was, where the host would have
 * stood. It is the same person every week but the tenth, when the half was yours.
 */
export function hostOf(a: After): { npc: NpcId; slot: NpcSlot } {
  return caughtInTime(a) && a.first !== "fixed" ? { npc: a.pair.who, slot: a.spill.host.slot } : a.spill.host;
}

/** Still waiting to hear from you today? Someone who shrugged on Monday can still say it on Tuesday. */
export function hostWaiting(a: After | null, day: number): boolean {
  return openOn(a, day) && !a!.owned && !a!.dodged.includes(day);
}

/** Where people go when their room is shut. */
const REFUGE: Partial<Record<RoomId, Partial<Record<NpcId, NpcSlot>>>> = {
  engineering: {
    marcus: { room: "breakroom", x: 168, y: 188, face: "up", radius: 6 },
    priya: { room: "breakroom", x: 214, y: 190, face: "left", radius: 6 },
  },
  reactor: { priya: { room: "engineering", x: 240, y: 150, face: "left", radius: 12 } },
  parlor: {
    mabel: { room: "cafe", x: 210, y: 150, face: "down", radius: 12 },
    jordan: { room: "cafe", x: 244, y: 130, face: "left", radius: 8 },
  },
  breakroom: {
    jordan: { room: "cafe", x: 108, y: 206, face: "right", radius: 8 },
    tommy: { room: "maintenance", x: 180, y: 160, face: "down", radius: 12 },
  },
};

/**
 * Who stands somewhere else today. `home` is where the day would have put them. Whoever is waiting for you waits until
 * you have spoken to them that day, then goes back to work. Somebody who is off the floor stays at Mabel's all day.
 * `needed` is whoever the day is waiting on this minute (flow/model.ts neededNow): they are at their post, not at a rope.
 */
export function movedPeople(a: After | null, day: number, home: (id: NpcId) => RoomId, needed: NpcId | null = null): Partial<Record<NpcId, NpcSlot>> {
  const out: Partial<Record<NpcId, NpcSlot>> = {};
  if (!openOn(a, day)) return out;
  const { place } = a!.spill;
  const host = hostOf(a!);
  const room = closedRoom(a, day);
  if (room) for (const [id, slot] of Object.entries(REFUGE[room] ?? {}) as [NpcId, NpcSlot][]) if (home(id) === room) out[id] = slot;
  if ((!room || hostWaiting(a, day)) && host.npc !== needed) out[host.npc] = host.slot;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Standing the last night again: the accident has already happened

export interface NightEffects {
  /** A camera on a roped-off place. Nothing else can go wrong there, and it needs no call from you. */
  closed: string | null;
  /** Minutes for Jordan to walk anywhere. He is on the cleanup too. */
  walk: number;
  /** Jordan is off tonight. Tommy has the floor, and he will not leave it on a hunch. */
  alone: boolean;
}

export const CLEANUP_WALK = 25;

/** The accident hanging over tonight, if one is. */
export function overTonight(l: Ledger | null, week: number): Accident | null {
  if (!l || l.week !== week || l.felt !== undefined) return null;
  return l.accident;
}

export function nightEffects(l: Ledger | null, week: number, walk: number): NightEffects {
  const a = overTonight(l, week);
  if (!a) return { closed: null, walk, alone: false };
  if (spillOf(week, l!.first).place === "jordan") return { closed: null, walk, alone: true };
  return { closed: a.camera, walk: CLEANUP_WALK, alone: false };
}

/** The room that is shut on the walk in to a night. */
export function closedTonight(l: Ledger | null, week: number): RoomId | null {
  return overTonight(l, week) ? ROOM_OF[spillOf(week, l!.first).place] : null;
}

/** At dawn after the last night: the accident has just put a rope across the reactor hall. */
export function hallShutAtDawn(l: Ledger | null, week: number): boolean {
  return !!l && l.week === week && !!l.accident && spillOf(week, l.first).place === "reactor";
}
