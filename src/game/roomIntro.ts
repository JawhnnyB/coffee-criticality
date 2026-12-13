/**
 * Day 1 introductions as room transitions (content.ts ROOM_INTROS): when one is due, who waits where until met, and
 * which call the player made on Valve 14. Pure functions; GameApp runs the overlay, because sim.ts is frozen.
 */
import { ROOM_INTROS, type Line, type NpcId, type NpcSlot, type RoomId, type RoomIntro, type RoomIntroId } from "./content";
import { RETURNING_FLAG } from "./crewCarry";

type Flags = Record<string, boolean>;

/** Set once a room's introduction has played. Kept in the save with the other flags. */
export function introFlag(id: RoomIntroId): string {
  return `intro:${id}`;
}

/** The builder already sets priyaTalked (sim.ts finishBuilder), so for her only her own intro flag counts. */
function met(id: RoomIntroId, flags: Flags): boolean {
  if (flags[introFlag(id)]) return true;
  if (id === "door" || id === "priya") return false;
  return !!flags[`${id}Talked`];
}

/**
 * The introduction that plays on walking into `room` now, if any. A person's needs them in the room (`here`, the
 * ids sim.ts npcsHere puts there). The door plays before Holt. A returning week meets nobody again.
 */
export function roomIntroDue(a: { day: number; room: RoomId; flags: Flags; here: readonly string[] }): RoomIntro | null {
  if (a.flags[RETURNING_FLAG]) return null;
  for (const it of ROOM_INTROS) {
    if (it.room !== a.room || !it.days.includes(a.day) || met(it.id, a.flags)) continue;
    if (it.id === "door") {
      if (a.flags.holtTalked) continue;
      return it;
    }
    if (!a.here.includes(it.id)) continue;
    return it;
  }
  return null;
}

/** Day 1: where the people not yet introduced wait (week.ts setIntroPins). */
export function introPinsFor(day: number, flags: Flags): Partial<Record<NpcId, NpcSlot>> {
  const out: Partial<Record<NpcId, NpcSlot>> = {};
  if (day !== 1 || flags[RETURNING_FLAG]) return out;
  for (const it of ROOM_INTROS) {
    if (!it.post || it.id === "door" || met(it.id, flags)) continue;
    out[it.id] = it.post;
  }
  return out;
}

/** A test setup that starts mid-day (bootPlay) has met nobody through a room, and should not meet them that way. */
export function markIntrosSeen(flags: Flags): void {
  for (const it of ROOM_INTROS) flags[introFlag(it.id)] = true;
}

/** Copies, so a choice's reply spliced into the talk never lands in the shared content array. */
export function copyLines(lines: readonly Line[]): Line[] {
  return lines.map((l) => ({ ...l, ...(l.choices ? { choices: l.choices.map((c) => ({ ...c })) } : {}) }));
}

/** The objects that carry Valve 14 on day 1 (sim.ts useInteract and the P/R keys). */
export const VALVE_JOB_IDS: readonly string[] = ["board", "shift-log", "valve", "dose"];

/** Who has to be met before the valve call is the player's to make: Holt hands over Board A, Elena is the peer. */
export function valveWait(flags: Flags): "holt" | "elena" | null {
  if (!flags.holtTalked) return "holt";
  if (!flags.elenaTalked) return "elena";
  return null;
}

type Tally = { reports: number; catches: number; hides: number };

/** Which call sim.ts resolveIncident just made, from the counters it moves. */
export function valveCall(before: Tally, after: Tally): "report" | "peer" | "hide" | null {
  if (after.hides > before.hides) return "hide";
  if (after.reports > before.reports) return "report";
  if (after.catches > before.catches) return "peer";
  return null;
}
