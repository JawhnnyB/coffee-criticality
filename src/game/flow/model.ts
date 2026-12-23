/**
 * The flow of a shift (docs/GAME-FLOW.md, approved by the owner on 22 December 2026): Look, Say, Carry.
 *
 * Monday of the first week is the first shift built this way. Everything here is worked out from the shift's flags, so
 * the save format does not change and a reload lands on the same beat. Pure: no drawing, no sound, no DOM.
 * sim.ts is frozen. GameApp reads the beat from here, shows the right screen, and calls sim's own functions.
 */
import type { NpcId, RoomId } from "../content";
import type { Season } from "../parlorOS";
import { cultureAxes, type CultureInput } from "../floorCulture";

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
} as const;

/** The flags of one shift's flow that a new day must not inherit. */
export const SEED_BITS = 3;

export interface FlowShift {
  day: number;
  flags: Flags;
  incidentResolved: boolean;
  residue: { valve: string };
}

export type Beat = "coffee" | "brief" | "rounds" | "call" | "job" | "dusk";
export const BEATS: { id: Beat; name: string }[] = [
  { id: "coffee", name: "Coffee" },
  { id: "brief", name: "Brief" },
  { id: "rounds", name: "Rounds" },
  { id: "call", name: "The call" },
  { id: "job", name: "The job" },
  { id: "dusk", name: "Dusk" },
];

/** Is this shift run by the flow? Monday of a first week, and only by day. */
export function flowOn(s: Pick<FlowShift, "day" | "flags">): boolean {
  return !!s.flags[F.on] && s.day === 1 && !s.flags.endingWalk && !s.flags["rot:nights"];
}

export function found(flags: Flags): boolean {
  return !!(flags[F.board] && flags[F.log] && flags[F.valves] && flags[F.match]);
}

export function beatOf(s: FlowShift): Beat {
  if (!s.flags[F.cup]) return "coffee";
  if (!s.flags[F.holt]) return "brief";
  if (!found(s.flags)) return "rounds";
  if (!s.incidentResolved) return "call";
  if (s.residue.valve === "caught" && !s.flags[F.job]) return "job";
  return "dusk";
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

export function notebookLine(s: FlowShift & { room: RoomId }): string {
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
  const { trust, candor } = cultureAxes(s);
  const low = Math.min(trust, candor);
  const k = Math.max(0.5, Math.min(1.1, 1 + 0.05 * (low - 4)));
  return { coffee: trust, criticality: candor, k: Math.round(k * 100) / 100 };
}

// ---------------------------------------------------------------------------------------------------------------
// The evening

export type Evening = "mabel" | "elena" | "holt" | "home";
export interface EveningOption {
  id: Evening;
  open: boolean;
  /** The game that goes with it, if they have one. */
  cab?: "golf" | "fish";
}
export type Call = "told" | "wrote" | "left";
export function callOf(flags: Flags): Call {
  if (flags[F.told]) return "told";
  if (flags[F.wrote]) return "wrote";
  return "left";
}
/** Telling Elena yourself costs the evening: you stayed to walk it down. Writing it up means she has gone home. */
export function evenings(call: Call): EveningOption[] {
  return [
    { id: "mabel", open: call !== "told", cab: "golf" },
    { id: "elena", open: call !== "wrote", cab: "fish" },
    { id: "holt", open: call !== "told" },
    { id: "home", open: call !== "told" },
  ];
}
export const EVE_PREFIX = "flow:eve:";
export function eveningOf(flags: Flags): Evening | null {
  for (const id of ["mabel", "elena", "holt", "home"] as Evening[]) if (flags[EVE_PREFIX + id]) return id;
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Doors your badge does not open yet, and who waits where

export const LOCKED_MONDAY: { room: RoomId; to: RoomId }[] = [
  { room: "cafe", to: "parlor" },
  { room: "corridor", to: "engineering" },
  { room: "corridor", to: "breakroom" },
  { room: "control", to: "reactor" },
];
export function lockedDoors(s: Pick<FlowShift, "day" | "flags">): { room: RoomId; to: RoomId }[] {
  return flowOn(s) ? LOCKED_MONDAY : [];
}
export function lockLine(to: RoomId): string {
  if (to === "parlor") return "Mabel's parlor. It opens after the shift.";
  if (to === "reactor") return "Your badge blinks red. There's blue light under the door.";
  return "Your badge blinks red. Not today.";
}

/** Once you are past her, Elena waits by the plant door, so telling her is a short walk. */
export function flowPins(s: FlowShift & { room: RoomId }): Partial<Record<NpcId, { room: RoomId; x: number; y: number; face: "up" | "down" | "left" | "right"; radius: number }>> {
  if (!s.flags[F.elena] || (s.room === "gate" && !s.flags.plantEntered)) return {};
  return { elena: { room: "gate", x: 748, y: 196, face: "right", radius: 12 } };
}

/** The season outside your window, for a plant in Pennsylvania. */
export function seasonFor(d: Date): Season {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "fall";
}
