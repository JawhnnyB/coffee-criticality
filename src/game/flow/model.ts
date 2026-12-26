/**
 * The flow of a shift (docs/GAME-FLOW.md, approved by the owner on 22 December 2026): Look, Say, Carry.
 *
 * Every day week is built this way, all five days. Week 1's Monday has its own screens; the rest are kits (plan.ts). Everything here is worked out from the shift's flags, so the save
 * format does not change and a reload lands on the same beat. Pure: no drawing, no sound, no DOM.
 * sim.ts is frozen. GameApp reads the beat from here, shows the right screen, and calls sim's own functions.
 */
import type { NpcId, RoomId } from "../content";
import type { Season } from "../parlorOS";
import type { PlantType } from "../plant";
import { partOf } from "../calendar";
import { cultureAxes, type CultureInput } from "../floorCulture";
import { dayKit, weekText, type DayKit } from "./plan";

type Flags = Record<string, boolean>;

export const F = {
  on: "flow:on",
  cup: "flow:cup",
  elena: "flow:met:elena",
  holt: "flow:met:holt",
  board: "flow:look:board",
  log: "flow:look:log",
  valves: "flow:look:valves",
  match: "flow:match",
  toElena: "flow:to:elena",
  toHolt: "flow:to:holt",
  job: "flow:job",
  tight: "flow:job:tight",
  told: "flow:told",
  wrote: "flow:wrote",
  /** You haven't had your letter yet: the kind of plant, and what you look like. Mabel has it. */
  letter: "flow:letter",
} as const;

/** The flags of one shift's flow that a new day must not inherit. */
export const SEED_BITS = 3;

export interface FlowShift {
  day: number;
  flags: Flags;
  /** Some words depend on which reactor the site runs. */
  plant?: { type: PlantType } | null;
  incidentResolved: boolean;
  residue: { valve: string; tag?: string; dose?: string; log?: string };
  shuffleDone?: boolean;
}

type At = Pick<FlowShift, "day" | "flags" | "plant">;

/** Monday keeps the names in F. Every later day has its own, so nothing carries over by accident. */
export function dk(day: number, name: string): string {
  return day <= 1 ? `flow:${name}` : `flow:d${day}:${name}`;
}
const has = (s: Pick<FlowShift, "day" | "flags">, name: string) => !!s.flags[dk(s.day, name)];

export type Beat = "coffee" | "brief" | "rounds" | "call" | "job" | "dusk";
export const BEATS: { id: Beat; name: string }[] = [
  { id: "coffee", name: "Coffee" },
  { id: "brief", name: "Brief" },
  { id: "rounds", name: "Rounds" },
  { id: "call", name: "The call" },
  { id: "job", name: "The job" },
  { id: "dusk", name: "Dusk" },
];

/** Friday has no hidden problem, so three of its beats are called something else. */
const FRIDAY_NAMES: Partial<Record<Beat, string>> = { rounds: "The door", call: "Your design", job: "The core" };
export function beatName(beat: Beat, day: number, first = true): string {
  if (day === 5 && beat === "rounds" && !first) return "The rail";
  return (day === 5 && FRIDAY_NAMES[beat]) || BEATS.find((b) => b.id === beat)!.name;
}

/** Is this shift in one of the weeks written in weeks/, and not in week 1? */
export const planned = (s: Pick<FlowShift, "flags">): boolean => !!weekText(partOf(s.flags));
/** The day in hand, Monday to Thursday, whichever week it is. Null for week 1's Monday and for Fridays. */
export const kitFor = (s: At): DayKit | null => dayKit(Math.max(1, partOf(s.flags)), s.day, s.plant?.type);
export const whoOf = (s: At): NpcId => kitFor(s)?.who ?? DAY_WHO[s.day] ?? "elena";

/** Is this shift run by the flow? A first week, and only by day. */
export function flowOn(s: At): boolean {
  return !!s.flags[F.on] && s.day >= 1 && s.day <= 5 && !s.flags.endingWalk && !s.flags["rot:nights"];
}

export function found(flags: Flags): boolean {
  return !!(flags[F.board] && flags[F.log] && flags[F.valves] && flags[F.match]);
}

/** Which of sim's residues a day's problem is kept in. */
export const RESIDUE: Record<number, "valve" | "tag" | "dose" | "log"> = { 1: "valve", 2: "tag", 3: "dose", 4: "log" };

export function beatOf(s: FlowShift): Beat {
  if (s.day > 1 || planned(s)) return laterBeat(s);
  if (!s.flags[F.cup]) return "coffee";
  if (!s.flags[F.holt]) return "brief";
  if (!found(s.flags)) return "rounds";
  if (!s.incidentResolved) return "call";
  if (s.residue.valve === "caught" && !s.flags[F.job]) return "job";
  return "dusk";
}

/** Every day but week 1's Monday. */
function laterBeat(s: FlowShift): Beat {
  if (!has(s, "cup")) return "coffee";
  if (!has(s, "brief")) return "brief";
  if (s.day === 5) {
    if (!has(s, "inside")) return "rounds";
    // After week 1 the core is only drawn again at an outage.
    if (!has(s, "design") && designs(s)) return "call";
    return s.shuffleDone ? "dusk" : "job";
  }
  // You said that it all matches, and nobody stopped you (settle.ts saidClean, signedBlind). There is nothing left to look for.
  if (has(s, "missed")) return "dusk";
  if (!dayFound(s)) return "rounds";
  if (!s.incidentResolved) return "call";
  if (s.residue[RESIDUE[s.day]] === "caught" && !has(s, "job")) return "job";
  return "dusk";
}

/** Does this Friday have a core to draw? The first one does, and so does every outage after it. */
export const designs = (s: Pick<FlowShift, "flags" | "plant">): boolean => !planned(s) || !!weekText(partOf(s.flags), s.plant?.type)!.friday.redesign;

/** Each day's three stops: where they are, what sim calls the thing you stand at, and which two are read against each other. */
export interface StopDef {
  id: string;
  name: string;
  room: RoomId;
  near: string;
}
export const DAY_STOPS: Record<number, StopDef[]> = {
  2: [
    { id: "sheet", name: "the job sheet", room: "maintenance", near: "flow-bench" },
    { id: "pumps", name: "the pumps", room: "maintenance", near: "flow-rail" },
    { id: "locks", name: "the lock board", room: "maintenance", near: "maint" },
  ],
  3: [
    { id: "survey", name: "the survey sheet", room: "engineering", near: "shuffle" },
    { id: "stickers", name: "the wall stickers", room: "maintenance", near: "dose" },
    { id: "meter", name: "the meter", room: "maintenance", near: "flow-bench" },
  ],
  4: [
    { id: "log", name: "the night log", room: "control", near: "shift-log" },
    { id: "rota", name: "the night schedule", room: "breakroom", near: "coffee-break" },
    { id: "door", name: "the door list", room: "corridor", near: "still-hall" },
  ],
};
export function dayStopsLeft(s: At): StopDef[] {
  return stopsOf(s).filter((d) => !has(s, `look:${d.id}`));
}
export const stopsOf = (s: At): StopDef[] => (planned(s) ? kitFor(s)?.stops : DAY_STOPS[s.day]) ?? [];
export function dayStopFor(s: At, room: RoomId, nearId: string): StopDef | null {
  return stopsOf(s).find((d) => d.room === room && d.near === nearId) ?? null;
}
/** All three looked at, and the line that doesn't match has been pointed out. */
export function dayFound(s: At): boolean {
  return dayStopsLeft(s).length === 0 && has(s, "match");
}

/** Whose day it is, and where they and Holt stand while you carry a note. */
export const DAY_WHO: Record<number, NpcId> = { 1: "elena", 2: "tommy", 3: "marcus", 4: "jordan", 5: "priya" };
const WHO_ROOM: Record<number, RoomId> = { 2: "maintenance", 3: "engineering", 4: "breakroom", 5: "control" };
export const HOLT_ROOM: Record<number, RoomId> = { 1: "control", 2: "corridor", 3: "corridor", 4: "control", 5: "corridor" };
const FIRST_NAME: Partial<Record<NpcId, string>> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", jordan: "Jordan", priya: "Priya" };
/** Where Holt gives you the morning. */
export const holtRoomOf = (s: At): RoomId => (planned(s) ? (kitFor(s)?.holtRoom ?? "corridor") : HOLT_ROOM[s.day]);
/** Where the person whose day it is waits for you. */
export const whoRoomOf = (s: At): RoomId => (planned(s) ? (kitFor(s)?.room ?? "reactor") : WHO_ROOM[s.day]);

// ---------------------------------------------------------------------------------------------------------------
// Finding your way: one door at a time

const DOORS: Record<string, [RoomId, string][]> = {
  parlor: [["cafe", "Back up to the café."]],
  cafe: [["gate", "East door, to the lot."]],
  gate: [["cafe", "West, to the café."], ["corridor", "East along the lot, to the plant door."]],
  corridor: [["gate", "West door, to the lot."], ["control", "North door, to Control."], ["engineering", "South door, to Engineering."], ["breakroom", "East door, to the break room."]],
  control: [["corridor", "South door, to the hall."], ["reactor", "East door, with the blue light under it."]],
  engineering: [["corridor", "North door, to the hall."], ["maintenance", "East door, to Maintenance."]],
  maintenance: [["engineering", "West door, to Engineering."], ["reactor", "North door, to the reactor hall."]],
  breakroom: [["corridor", "West door, to the hall."]],
  reactor: [["control", "West door, to Control."], ["maintenance", "South door, to Maintenance."]],
};
/** The next door to take. Empty when you are already there. `shut`: a room that is roped off, so you go round it. */
export function wayToRoom(from: RoomId, to: RoomId, shut: RoomId | null = null): string {
  const seen = new Set<RoomId>(shut && shut !== from && shut !== to ? [from, shut] : [from]);
  let edge: { at: RoomId; first: string }[] = [{ at: from, first: "" }];
  while (edge.length) {
    const next: { at: RoomId; first: string }[] = [];
    for (const e of edge) {
      if (e.at === to) return e.first;
      for (const [room, say] of DOORS[e.at] ?? []) {
        if (seen.has(room)) continue;
        seen.add(room);
        next.push({ at: room, first: e.first || say });
      }
    }
    edge = next;
  }
  return "";
}
const listOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** Every day's one line but the first Monday's. Where to go, never what is wrong. */
function laterLine(s: FlowShift & { room: RoomId }, shut: RoomId | null): string {
  const beat = laterBeat(s);
  const kit = kitFor(s);
  const name = FIRST_NAME[whoOf(s)] ?? "";
  const to = (room: RoomId, there: string) => (s.room === room ? there : `${there} ${wayToRoom(s.room, room, shut)}`);
  if (beat === "coffee") return to("cafe", "Sit with Mabel.");
  if (beat === "brief") return to(holtRoomOf(s), holtRoomOf(s) === "corridor" ? "Holt's in the hall." : "Holt's in Control.");
  if (s.day === 5) {
    if (beat === "rounds" && planned(s)) return to("reactor", "Priya's at the rail.");
    if (beat === "rounds") return to("control", "Priya's by the blue light.");
    if (beat === "call") return to("reactor", "Priya's waiting at the core desk.");
    if (beat === "job") return to("reactor", "The core desk again. Friday's job is on it.");
    return "The shift is over.";
  }
  if (beat === "rounds") {
    const left = dayStopsLeft(s);
    const here = left.filter((d) => d.room === s.room);
    if (here.length) return `Look at ${listOf(here.map((d) => d.name))}.`;
    if (left.length) return `Next, ${left[0].name}. ${wayToRoom(s.room, left[0].room, shut)}`;
    return `Read the two lists against each other again.`;
  }
  if (beat === "call") {
    if (has(s, "to:who")) return to(whoRoomOf(s), `${kit?.verb ?? "Tell"} ${name}.`);
    if (has(s, "to:hour")) return to(whoRoomOf(s), `Give ${name} an hour.`);
    if (has(s, "to:holt")) return kit && kit.desk !== "holt" ? to("control", `Hand ${FIRST_NAME[kit.desk]} your note.`) : to(holtRoomOf(s), "Hand Holt your note.");
    return "You have a note. Who hears about it?";
  }
  if (beat === "job") return kit?.jobLine ?? "";
  return "The shift is over.";
}

// ---------------------------------------------------------------------------------------------------------------
// The notebook: one line, where to go, never what is wrong

export const STOPS = ["board", "log", "valves"] as const;
export type Stop = (typeof STOPS)[number];
export const STOP_NAME: Record<Stop, string> = { board: "Board A", log: "the night log", valves: "the two valves" };

export function stopsLeft(flags: Flags): Stop[] {
  return STOPS.filter((id) => !flags[F[id]]);
}

/** Control's objects (content.ts interacts) and the stop each one is. */
export function stopFor(nearId: string): Stop | null {
  if (nearId === "board") return "board";
  if (nearId === "shift-log") return "log";
  if (nearId === "valve") return "valves";
  return null;
}

/** The way to Control, or to the lot, from wherever you are standing. */
function wayTo(room: RoomId, to: "control" | "gate"): string {
  if (to === "control") {
    if (room === "cafe") return "East door, to the lot.";
    if (room === "gate") return "East along the lot, to the plant door.";
    if (room === "corridor") return "North door. Holt's in Control.";
    return "Back to Control.";
  }
  if (room === "control") return "She's on the lot. South door, then west.";
  if (room === "corridor") return "She's on the lot. West door.";
  if (room === "cafe") return "She's on the lot, by the plant door. East door.";
  return "She's by the plant door.";
}

export function notebookLine(s: FlowShift & { room: RoomId }, shut: RoomId | null = null): string {
  if (s.day > 1 || planned(s)) return laterLine(s, shut);
  const beat = beatOf(s);
  if (beat === "coffee") return "Sit with Mabel.";
  if (beat === "brief") return wayTo(s.room, "control");
  if (beat === "rounds") {
    if (s.room !== "control") return "Back to Control. You're not done looking.";
    const left = stopsLeft(s.flags).map((id) => STOP_NAME[id]);
    if (!left.length) return "Read the board against the log again.";
    const list = left.length === 1 ? left[0] : `${left.slice(0, -1).join(", ")} and ${left[left.length - 1]}`;
    return `Look at ${list}.`;
  }
  if (beat === "call") {
    if (s.flags[F.toElena]) return `Tell Elena. ${wayTo(s.room, "gate")}`;
    if (s.flags[F.toHolt]) return s.room === "control" ? "Hand Holt your note." : "Hand Holt your note. He's in Control.";
    return "You have a note. Who hears about it?";
  }
  if (beat === "job") return "Shut 14-B with Elena.";
  return "The shift is over.";
}

// ---------------------------------------------------------------------------------------------------------------
// The look: two things that should agree

export interface Row {
  id: string;
  valve: string;
  state: "OPEN" | "CLOSED";
}

const VALVES = ["10-A", "11-A", "12-A", "13-B", "15-A", "16-B", "17-A", "18-B"] as const;

/** Three coin flips made when the shift starts, so a second Monday is not a memorised click. */
export function rollSeed(flags: Flags, rand: () => number = Math.random): void {
  for (let i = 0; i < SEED_BITS; i++) {
    if (rand() < 0.5) flags[`flow:seed:${i}`] = true;
    else delete flags[`flow:seed:${i}`];
  }
}
export function seedOf(flags: Flags): number {
  let n = 0;
  for (let i = 0; i < SEED_BITS; i++) if (flags[`flow:seed:${i}`]) n += 1 << i;
  return n;
}

/**
 * Board A and the night log, line by line. Everything agrees except 14: the board shows 14-B open, and the night crew
 * shut 14-R. The order was to shut 14-B. (Elena's approved line: "Two different valves, and one of them is wrong.")
 */
export function lineup(seed: number): { board: Row[]; log: Row[]; wrong: string } {
  const board: Row[] = [];
  const log: Row[] = [];
  VALVES.slice(seed % 4, (seed % 4) + 5).forEach((valve, i) => {
    const state = ((seed >> (i % 3)) + i) % 2 ? "OPEN" : "CLOSED";
    board.push({ id: valve, valve, state });
    log.push({ id: valve, valve, state });
    if (valve === "13-B") {
      board.push({ id: "14", valve: "14-B", state: "OPEN" });
      log.push({ id: "14", valve: "14-R", state: "CLOSED" });
    }
  });
  return { board, log, wrong: "14" };
}

/** Mabel's "one thing in this room is wrong": which thing, this Monday. */
export type CafeWrong = "clock" | "calendar" | "cake";
export function cafeWrong(seed: number): CafeWrong {
  return (["clock", "calendar", "cake"] as const)[seed % 3];
}
/** The sign and the cake are the two halves of one disagreement, so either answer is right. */
export function cafeRight(wrong: CafeWrong, picked: string): boolean {
  return picked === wrong || (wrong === "cake" && picked === "sign");
}

// ---------------------------------------------------------------------------------------------------------------
// The valve: turn it, watch the needle, stop

export const TURN = {
  /** Degrees until it is shut. */
  shut: 900,
  /** Past this it is over-tight. */
  tight: 990,
  /** Degrees a second while you turn, open and near the seat. */
  fast: 330,
  slow: 120,
};
/** Steam past the seat, 40 down to 0, as the gauge shows it. Flat at first and steep at the end, like a gate valve. */
export function steamAt(angle: number): number {
  const x = Math.max(0, Math.min(1, angle / TURN.shut));
  return 40 * (1 - x * x);
}
export function turnRate(angle: number): number {
  const x = Math.max(0, Math.min(1, angle / TURN.shut));
  return TURN.fast + (TURN.slow - TURN.fast) * x * x;
}
export function seatOf(angle: number): "open" | "shut" | "tight" {
  if (angle < TURN.shut) return "open";
  return angle <= TURN.tight ? "shut" : "tight";
}

// ---------------------------------------------------------------------------------------------------------------
// The score is the title

export interface FloorScore {
  /** Trust: people feel safe with each other. */
  coffee: number;
  /** Candor: people say the hard thing out loud. */
  criticality: number;
  /** One number, set by the weaker of the two. 1.00 is where a floor keeps itself going. */
  k: number;
}

/**
 * The floor's k. floorCulture.ts calls a floor Respect when trust and candor are both 4 or more, so that is where k
 * reaches 1.00. A metaphor for people, never a reactor's k; the screens say so.
 */
export function floorK(s: CultureInput): FloorScore {
  const axes = cultureAxes(s);
  // A floor remembers. Half of what last week built is there on Monday, and from week 3 each new thing counts for less.
  const base = floorBase(s.flags);
  const pace = partOf(s.flags) > 1 ? 0.6 : 1;
  const trust = Math.round(base.coffee + axes.trust * pace);
  const candor = Math.round(base.criticality + axes.candor * pace);
  const low = Math.min(trust, candor);
  const k = Math.max(0.5, Math.min(1.1, 1 + 0.05 * (low - 4)));
  return { coffee: trust, criticality: candor, k: Math.round(k * 100) / 100 };
}

const BASE = "flow:base:";
export interface FloorBase {
  coffee: number;
  criticality: number;
}
function floorBase(flags: Flags): FloorBase {
  const out = { coffee: 0, criticality: 0 };
  for (const k of Object.keys(flags)) {
    const m = flags[k] ? /^flow:base:(coffee|criticality):(-?\d+)$/.exec(k) : null;
    if (m) out[m[1] as "coffee"] = Number(m[2]);
  }
  return out;
}
/** What a finished week hands to the next one. */
export function keepFloor(score: Pick<FloorScore, "coffee" | "criticality">): FloorBase {
  const half = (n: number) => Math.max(-2, Math.min(3, Math.round(n / 2)));
  return { coffee: half(score.coffee), criticality: half(score.criticality) };
}
export function stampFloor(flags: Flags, b: FloorBase): void {
  for (const k of Object.keys(flags)) if (k.startsWith(BASE)) delete flags[k];
  flags[`${BASE}coffee:${b.coffee}`] = true;
  flags[`${BASE}criticality:${b.criticality}`] = true;
}

// ---------------------------------------------------------------------------------------------------------------
// The evening

export type Evening = "mabel" | "elena" | "holt" | "tommy" | "marcus" | "jordan" | "priya" | "home";
export type EveCab = "golf" | "fish" | "catch" | "rods" | "bowl" | "pebble";
export interface EveningOption {
  id: Evening;
  open: boolean;
  /** The game that goes with it, if they have one. */
  cab?: EveCab;
}
export const EVE_CAB: Partial<Record<Evening, EveCab>> = { mabel: "golf", elena: "fish", tommy: "catch", marcus: "rods", jordan: "bowl", priya: "pebble" };
/** `hour`: you gave them one, and they wrote it up themselves. If they never did, it counts as left. */
export type Call = "told" | "wrote" | "hour" | "left";
export function callOf(flags: Flags, day = 1): Call {
  if (flags[dk(day, "told")]) return "told";
  if (flags[dk(day, "wrote")]) return "wrote";
  if (flags[dk(day, "hour:kept")]) return "hour";
  return "left";
}
const EVENINGS: Record<number, Evening[]> = {
  // Monday is a first meeting, so Elena isn't an evening of her own yet. She's at Mabel's counter for ten minutes.
  1: ["mabel", "holt", "home"],
  2: ["tommy", "mabel", "elena", "home"],
  3: ["marcus", "tommy", "mabel", "home"],
  4: ["jordan", "elena", "holt", "home"],
};
/** Telling someone yourself costs the evening: you stayed to put it right with them. Writing it up means they have gone home. */
/** `rested`: you slept all weekend, so it costs you nothing today (weekend/socials.ts). */
export function evenings(call: Call, day = 1, kit: DayKit | null = null, rested = false): EveningOption[] {
  const who = kit?.who ?? DAY_WHO[day];
  return (kit?.eves ?? EVENINGS[day] ?? EVENINGS[1]).map((id) => ({
    id,
    // Holt and Mabel don't go home early over a note.
    open: rested ? true : call === "told" ? id === (day === 1 && !kit ? "mabel" : who) : call === "wrote" ? id !== who || id === "mabel" || id === "holt" : true,
    ...(EVE_CAB[id] ? { cab: EVE_CAB[id] } : {}),
  }));
}
export const EVE_PREFIX = "flow:eve:";
export const evePrefix = (day: number) => dk(day, "eve:");
export function eveningOf(flags: Flags, day = 1): Evening | null {
  for (const id of ["mabel", "elena", "holt", "tommy", "marcus", "jordan", "priya", "home"] as Evening[]) if (flags[evePrefix(day) + id]) return id;
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// What the week adds up to

/** Your marks on Mabel's wall: one for her clock on Monday, and one for every catch you said out loud. */
export function chalkMarks(s: Pick<FlowShift, "flags" | "residue">): number {
  return 1 + (["valve", "tag", "dose", "log"] as const).filter((k) => s.residue[k] === "caught").length;
}
/** Holt: "One catch is a rumor. Three is a budget line." Written up, by you or by them, not told. */
export function writeUps(flags: Flags): number {
  return [1, 2, 3, 4].filter((d) => flags[dk(d, "wrote")] || flags[dk(d, "hour:kept")]).length;
}
export const REPAIRS = ["coffee", "rover", "camera", "fixed"] as const;
export type Repair = (typeof REPAIRS)[number];
export const REPAIR_PREFIX = "repair:";
export function repairOf(flags: Flags): Repair | null {
  return REPAIRS.find((r) => flags[REPAIR_PREFIX + r]) ?? null;
}
/** What is still wrong out there: anything you left, or put your own name over. */
export function leftOver(s: Pick<FlowShift, "residue">): ("valve" | "tag" | "dose" | "log")[] {
  return (["valve", "tag", "dose", "log"] as const).filter((k) => s.residue[k] === "hid");
}
export function repairDue(s: Pick<FlowShift, "flags" | "day" | "shuffleDone">): boolean {
  return s.day === 5 && !!s.shuffleDone && writeUps(s.flags) >= 3 && !repairOf(s.flags) && !s.flags["flow:repair:no"];
}

// ---------------------------------------------------------------------------------------------------------------
// Doors your badge does not open yet, and who waits where

export const LOCKED_MONDAY: { room: RoomId; to: RoomId }[] = [
  { room: "cafe", to: "parlor" },
  { room: "corridor", to: "engineering" },
  { room: "corridor", to: "breakroom" },
  { room: "control", to: "reactor" },
];
/** Your badge opens one more place each day. The reactor hall is last, and it opens when Priya says so. */
export function lockedDoors(s: At): { room: RoomId; to: RoomId }[] {
  // After week 1 your badge opens everything.
  if (!flowOn(s) || planned(s)) return [];
  if (s.day === 1) return LOCKED_MONDAY;
  const out: { room: RoomId; to: RoomId }[] = [{ room: "cafe", to: "parlor" }];
  if (s.day < 4) out.push({ room: "corridor", to: "breakroom" });
  if (s.day < 5 || !has(s, "door")) out.push({ room: "control", to: "reactor" }, { room: "maintenance", to: "reactor" }, { room: "breakroom", to: "reactor" });
  return out;
}
export function lockLine(to: RoomId, day = 1): string {
  if (to === "parlor") return "Mabel's parlor. It opens after the shift.";
  if (to === "reactor") return day === 5 ? "Locked. Priya has the key." : "Your badge blinks red. There's blue light under the door.";
  return "Your badge blinks red. Not today.";
}

type Pin = { room: RoomId; x: number; y: number; face: "up" | "down" | "left" | "right"; radius: number };
const AWAY: Pin = { room: "parlor", x: -400, y: -400, face: "down", radius: 0 };
/** Who is where. On Monday only Elena moves; from Tuesday everyone has a post, and people you haven't met stay out of sight. */
const POST: Partial<Record<RoomId, Pin>> = {
  cafe: { room: "cafe", x: 210, y: 150, face: "down", radius: 6 },
  control: { room: "control", x: 268, y: 176, face: "left", radius: 4 },
  engineering: { room: "engineering", x: 176, y: 156, face: "down", radius: 6 },
  maintenance: { room: "maintenance", x: 200, y: 202, face: "down", radius: 4 },
  breakroom: { room: "breakroom", x: 122, y: 174, face: "right", radius: 6 },
  reactor: { room: "reactor", x: 240, y: 180, face: "right", radius: 0 },
};
/** Whose room it is, and where they stand when somebody else has the day in it. */
const ASIDE: Partial<Record<RoomId, [NpcId, Pin]>> = {
  control: ["elena", { room: "control", x: 228, y: 212, face: "up", radius: 4 }],
  engineering: ["marcus", { room: "engineering", x: 262, y: 196, face: "left", radius: 4 }],
  reactor: ["priya", { room: "reactor", x: 104, y: 200, face: "up", radius: 4 }],
};
export const HOLT_POST: Record<"corridor" | "control", Pin> = { corridor: { room: "corridor", x: 236, y: 92, face: "down", radius: 6 }, control: { room: "control", x: 112, y: 166, face: "up", radius: 0 } };
export function flowPins(s: FlowShift & { room: RoomId }): Partial<Record<NpcId, Pin>> {
  if (planned(s)) {
    const who = whoOf(s);
    const at = POST[whoRoomOf(s)]!;
    const host = who === "holt" ? undefined : ASIDE[whoRoomOf(s)];
    const aside = s.day < 5 && host && host[0] !== who ? { [host[0]]: host[1] } : {};
    // Everybody has a post, and the person whose day it is waits where the day needs them.
    return {
      elena: { room: "control", x: 268, y: 176, face: "left", radius: 4 },
      tommy: POST.maintenance!,
      marcus: POST.engineering!,
      jordan: POST.breakroom!,
      priya: POST.reactor!,
      mabel: { room: "cafe", x: 210, y: 150, face: "down", radius: 12 },
      holt: HOLT_POST[holtRoomOf(s) === "control" ? "control" : "corridor"],
      ...aside,
      ...(s.day < 5 && who !== "mabel" && who !== "holt" ? { [who]: at } : {}),
    };
  }
  if (s.day > 1) {
    const d = s.day;
    const inside = has(s, "inside");
    return {
      mabel: { room: "cafe", x: 210, y: 150, face: "down", radius: 12 },
      holt: d === 4 ? { room: "control", x: 112, y: 166, face: "up", radius: 0 } : { room: "corridor", x: 236, y: 92, face: "down", radius: 6 },
      tommy: { room: "maintenance", x: 200, y: 202, face: d === 2 ? "up" : "down", radius: 4 },
      marcus: d === 2 ? AWAY : { room: "engineering", x: 176, y: 156, face: "down", radius: 8 },
      jordan: d < 4 ? AWAY : { room: "breakroom", x: 122, y: 174, face: "right", radius: 6 },
      priya: d < 5 ? AWAY : inside ? { room: "reactor", x: 240, y: 180, face: "right", radius: 0 } : { room: "control", x: 304, y: 118, face: "left", radius: 0 },
    };
  }
  // Once you are past her, Elena waits by the plant door, so telling her is a short walk.
  if (!s.flags[F.elena] || (s.room === "gate" && !s.flags.plantEntered)) return {};
  return { elena: { room: "gate", x: 748, y: 196, face: "right", radius: 12 } };
}

/**
 * Who the day itself is waiting on right now. They are where the day says, even if the last night has them at a rope
 * the rest of the time: Holt for the brief, then the person whose day it is, then whoever your note is going to.
 */
export function neededNow(s: FlowShift): NpcId | null {
  if (!planned(s) || s.day > 4) return null;
  const beat = beatOf(s);
  if (beat === "brief") return "holt";
  if (beat === "rounds") return has(s, "met") ? whoOf(s) : null;
  if (beat === "call") return has(s, "to:holt") ? (kitFor(s)?.desk ?? "holt") : whoOf(s);
  return beat === "job" ? whoOf(s) : null;
}

/** The season outside your window, for a plant in Pennsylvania. */
export function seasonFor(d: Date): Season {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "fall";
}
