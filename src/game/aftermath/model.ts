/**
 * What a night leaves for the days, and the days for the week.
 *
 * The owner, 23 December 2026: "I want these to really resonate with each other, changing the dialog, and the daily
 * task of the next day, or the next week. I want this to really be an alive place to work, with events, outages of
 * locations due to spills. Just make it only the worst accidents that spill over."
 *
 * Every night writes to a ledger. When the next week starts, the ledger colours its days: a room is roped off, people
 * work somewhere else, the brief says why, and one person needs to hear what you saw. Say it straight and the room
 * opens the next day, because the time it started is what tells them how far it went. Shrug and it takes until
 * Thursday. A rotation where nothing happened is news too.
 *
 * Kept in the machine profile per plant, never in the shift save. What you said about it is on the shift's flags.
 * Pure except readLedger and writeLedger. Words: words.ts. What the world draws: world.ts.
 */
import type { NpcId, NpcSlot, RoomId } from "../content";
import { profileGet, profileSet } from "../profile";
import { ACCIDENTS, accidentOf, harmOf, type AccidentKind } from "../nightwatch/harm";
import type { Night } from "../nightwatch/model";

export type { AccidentKind };
export type PlantId = "holt" | "colt";

export interface Accident {
  kind: AccidentKind;
  /** The problem it was: sites.ts or carryover.ts id. */
  event: string;
  /** The camera it was on. */
  camera: string;
  /** Which night of the rotation, 1 to 4. */
  night: number;
  /** The how-manyth night stood, counting ones stood again. */
  stood: number;
  /** When it began, in minutes after midnight. */
  start: number;
  /** How long it ran, in minutes. */
  ran: number;
  /** Times you had that camera up after it began. */
  looks: number;
  /** It was something you left by day. */
  fromDays: boolean;
  /** Jordan had said on the radio that something looked wrong there. */
  nudged: boolean;
}

export interface Ledger {
  /** The week whose nights these are. */
  week: number;
  /** Nights stood, counting ones stood again. */
  stood: number;
  accident: Accident | null;
  /** The first reactor trip of the rotation. */
  trip: { night: number; at: number; title: string } | null;
  /** Accidents that would have happened, called in time. Worst first. */
  saves: AccidentKind[];
  /** Missed problems the day crew just dealt with. */
  small: number;
  /** Set when the next week starts: the week these nights are felt in. */
  felt?: number;
}

export function freshLedger(week: number): Ledger {
  return { week, stood: 0, accident: null, trip: null, saves: [], small: 0 };
}

const rank = (k: AccidentKind) => ACCIDENTS.indexOf(k);

/** Accidents from tonight that ran their whole course. Being relieved hands an open one to Elena, who sees to it. */
export function accidentsIn(n: Night): Omit<Accident, "night" | "stood">[] {
  return n.events
    .filter((e) => accidentOf(e.def.id) && e.doneAt !== null && e.doneAt >= e.start + e.def.escalate - 1)
    .map((e) => ({
      kind: accidentOf(e.def.id)!,
      event: e.def.id,
      camera: e.def.camera,
      start: e.start,
      ran: Math.round((e.def.consequence === "trip" ? e.doneAt! : 360) - e.start),
      looks: n.gaze.filter((g) => g.camera === e.def.camera && g.to > e.start + 0.05).length,
      fromDays: !!e.fromDays,
      nudged: n.night === 1 && !e.fromDays && Object.keys(e.def.effect).length === 0,
    }))
    .sort((a, b) => rank(a.kind) - rank(b.kind));
}

/** Write one finished night into the ledger. A worse accident takes the place of a lesser one; two never stack. */
export function noteNight(prior: Ledger | null, week: number, n: Night): Ledger {
  const l: Ledger = prior && prior.week === week && prior.felt === undefined ? { ...prior, saves: [...prior.saves] } : freshLedger(week);
  l.stood += 1;
  const worst = accidentsIn(n)[0];
  if (worst && (!l.accident || rank(worst.kind) < rank(l.accident.kind))) l.accident = { ...worst, night: n.night, stood: l.stood };
  if (n.over?.why === "trip" && !l.trip) l.trip = { night: n.night, at: n.over.at, title: n.over.cause ?? "" };
  for (const e of n.events) {
    const kind = accidentOf(e.def.id);
    if (kind && e.caughtAt !== null && !l.saves.includes(kind)) l.saves.push(kind);
    if (e.doneAt !== null && harmOf(e.def.id) !== "accident") l.small += 1;
  }
  l.saves.sort((a, b) => rank(a) - rank(b));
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
    if (l && typeof l.week === "number" && typeof l.stood === "number" && Array.isArray(l.saves)) ledger = l;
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
/** Set when you have stood in the room again, or seen Jordan back on the floor. */
export const SEEN_MENDED = "am:back";
/** With nobody to say when it started, it takes until Thursday. */
export const SLOW_DAYS = 3;

export interface After {
  accident: Accident | null;
  trip: Ledger["trip"];
  saves: AccidentKind[];
  small: number;
  /** Nothing tripped, nothing spilled, nothing missed. */
  quiet: boolean;
  /** The day you told them, 1 to 5. 0 if you haven't. */
  owned: number;
  /** The days you were asked and shrugged. */
  dodged: number[];
  /** You have seen it put right. */
  seen: boolean;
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
    accident: l.accident,
    trip: l.trip,
    saves: l.saves,
    small: l.small,
    quiet: !l.accident && !l.trip && l.small === 0,
    owned,
    dodged,
    seen: !!flags[SEEN_MENDED],
  };
}

/** Is the damage still there on this day? */
export function openOn(a: After | null, day: number): boolean {
  if (!a?.accident || day > 5) return false;
  if (a.owned) return day <= a.owned;
  return day <= SLOW_DAYS;
}

/** The morning it is put right. 0 if there was nothing to put right. */
export function mendedOn(a: After | null): number {
  if (!a?.accident) return 0;
  return (a.owned || SLOW_DAYS) + 1;
}

const ROOM: Record<AccidentKind, RoomId | null> = { spill: "engineering", leak: "reactor", fire: "parlor", exposure: null };

/** The room that is shut today, if one is. */
export function closedRoom(a: After | null, day: number): RoomId | null {
  return openOn(a, day) ? ROOM[a!.accident!.kind] : null;
}

/** Still waiting to hear from you today? Someone who shrugged on Monday can still say it on Tuesday. */
export function hostWaiting(a: After | null, day: number): boolean {
  return openOn(a, day) && !a!.owned && !a!.dodged.includes(day);
}

export interface Host {
  npc: NpcId;
  slot: NpcSlot;
}

/** Who needs to hear what you saw, and where they wait. Beside the rope, or with Mabel. */
export const HOST: Record<AccidentKind, Host> = {
  spill: { npc: "tommy", slot: { room: "corridor", x: 244, y: 206, face: "left", radius: 4 } },
  leak: { npc: "elena", slot: { room: "control", x: 300, y: 124, face: "right", radius: 4 } },
  fire: { npc: "tommy", slot: { room: "cafe", x: 108, y: 206, face: "right", radius: 4 } },
  exposure: { npc: "jordan", slot: { room: "cafe", x: 108, y: 206, face: "right", radius: 4 } },
};

/** Where people go when their room is shut. */
const REFUGE: Partial<Record<RoomId, Partial<Record<NpcId, NpcSlot>>>> = {
  engineering: {
    marcus: { room: "breakroom", x: 112, y: 184, face: "right", radius: 6 },
    priya: { room: "breakroom", x: 214, y: 190, face: "left", radius: 6 },
  },
  reactor: { priya: { room: "engineering", x: 240, y: 150, face: "left", radius: 12 } },
  parlor: {
    mabel: { room: "cafe", x: 210, y: 150, face: "down", radius: 12 },
    jordan: { room: "cafe", x: 244, y: 130, face: "left", radius: 8 },
  },
};

/**
 * Who stands somewhere else today. `home` is where the day would have put them. The host waits at the rope until you
 * have spoken to them that day, then goes back to work.
 */
export function movedPeople(a: After | null, day: number, home: (id: NpcId) => RoomId): Partial<Record<NpcId, NpcSlot>> {
  const out: Partial<Record<NpcId, NpcSlot>> = {};
  if (!openOn(a, day)) return out;
  const kind = a!.accident!.kind;
  const room = closedRoom(a, day);
  if (room) for (const [id, slot] of Object.entries(REFUGE[room] ?? {}) as [NpcId, NpcSlot][]) if (home(id) === room) out[id] = slot;
  const host = HOST[kind];
  if (kind === "exposure") out.jordan = host.slot;
  else if (hostWaiting(a, day)) out[host.npc] = host.slot;
  return out;
}

/** What the rest of the rotation is like once something has happened: the same week, the next night. */
export interface NightEffects {
  /** A camera on a roped-off place. Nothing else can go wrong there, and it needs no call from you. */
  closed: string | null;
  /** Minutes for Jordan to walk anywhere. He is on the cleanup too. */
  walk: number;
  /** Jordan is off tonight. Tommy has the floor, and he will not leave it on a hunch. */
  alone: boolean;
}

export const CLEANUP_WALK = 25;

/** The accident hanging over tonight, if one is. Jordan is only off for the very next night. */
export function overTonight(l: Ledger | null, week: number): Accident | null {
  if (!l || l.week !== week || l.felt !== undefined || !l.accident) return null;
  return l.accident.kind === "exposure" && l.stood !== l.accident.stood ? null : l.accident;
}

export function nightEffects(l: Ledger | null, week: number, walk: number): NightEffects {
  const a = overTonight(l, week);
  if (!a) return { closed: null, walk, alone: false };
  if (a.kind === "exposure") return { closed: null, walk, alone: true };
  return { closed: a.camera, walk: CLEANUP_WALK, alone: false };
}

/** The room that is shut on the walk in to a night. */
export function closedTonight(l: Ledger | null, week: number): RoomId | null {
  const a = overTonight(l, week);
  return a ? ROOM[a.kind] : null;
}
