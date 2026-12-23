/**
 * What the aftermath does to the walking world, one frame at a time: which doors are roped, who stands where, and the
 * small things that happen while it lasts. GameApp calls these; nothing here touches the sim's own files.
 */
import { ROOMS, type NpcId, type NpcSlot, type RoomId } from "../content";
import type { Lock } from "../flow/world";
import { setIntroPins } from "../week";
import { BACK, TELL } from "./brief";
import { closedRoom, closedTonight, hostWaiting, mendedOn, movedPeople, openOn, overTonight, readLedger, SEEN_MENDED, type After, type AccidentKind, type PlantId } from "./model";
import { DODGED_LOG, FLOOR_EVENTS, OPEN_AGAIN, ropeToast, TOLD_LOG, TRAVEL_SHUT, WHERE_THEY_WAIT } from "./words";

/** Every door into the room, from the outside. Whoever is inside can still walk out. */
export function ropesInto(room: RoomId | null, kind: AccidentKind | null): Lock[] {
  if (!room || !kind) return [];
  const out: Lock[] = [];
  for (const id of Object.keys(DOORS) as RoomId[]) if (id !== room) for (const to of DOORS[id]) if (to === room) out.push({ room: id, to, rope: kind === "fire" ? "power" : "rad" });
  return out;
}
// Read once, before any lock takes a door out of ROOMS.
const DOORS = Object.fromEntries(Object.values(ROOMS).map((r) => [r.id, r.doors.map((d) => d.to)])) as Record<RoomId, RoomId[]>;

/** Tonight's ropes on the walk in to a night, or today's. */
export function ropesNow(a: After | null, day: number, night: boolean, plant: PlantId, week: number): Lock[] {
  if (night) {
    const l = readLedger(plant);
    return ropesInto(closedTonight(l, week), overTonight(l, week)?.kind ?? null);
  }
  return ropesInto(closedRoom(a, day), a?.accident?.kind ?? null);
}

/** Pins for today: whoever is waiting for you, and whoever lost their desk. `slot` is where the day puts a person. */
export function pinPeople(a: After | null, day: number, pins: Partial<Record<NpcId, NpcSlot>>, slot: (id: NpcId) => NpcSlot): void {
  setIntroPins(pins);
  if (!openOn(a, day)) return;
  setIntroPins({ ...movedPeople(a, day, (id) => slot(id).room), ...pins });
}

export interface Floor {
  day: number;
  minutes: number;
  room: RoomId;
  mode: string;
  flags: Record<string, boolean>;
  goals: { id: string; done: boolean }[];
}

/** One frame. Marks the day's job done, and hands back anything to say out loud or write in the log. */
export function floorStep(s: Floor, a: After | null): { toast?: string; log?: string } {
  if (!a?.accident || s.mode !== "play") return {};
  const kind = a.accident.kind;
  const done = (id: string) => {
    const g = s.goals.find((x) => x.id === id);
    if (g) g.done = true;
  };
  const once = (key: string) => {
    if (s.flags[key]) return false;
    s.flags[key] = true;
    return true;
  };
  if (a.owned === s.day) {
    done(TELL);
    if (once("am:logged")) return { log: `Day ${s.day} · ${TOLD_LOG[kind]}` };
  }
  if (a.dodged.includes(s.day) && !a.owned && once(`am:logged:${s.day}`)) return { log: `Day ${s.day} · ${DODGED_LOG[kind]}` };
  if (openOn(a, s.day)) {
    for (const e of FLOOR_EVENTS[kind]) {
      if (s.minutes >= e.at && s.minutes < e.at + 60 && once(`am:event:${e.at}`)) return { toast: e.text };
    }
    return {};
  }
  if (s.day !== mendedOn(a)) return {};
  if (s.minutes >= 425 && once("am:open")) return { toast: OPEN_AGAIN[kind] };
  if (closedRoom({ ...a, owned: s.day }, s.day) === s.room) s.flags[SEEN_MENDED] = true;
  if (s.flags[SEEN_MENDED]) done(BACK);
  return {};
}

/** Where to go, under the day's list, until you have answered. Mabel still comes first on a Monday. */
export function nextStep(a: After | null, s: { day: number; flags: Record<string, boolean> }): string | null {
  if (!s.flags.mabelTalked || !a?.accident) return null;
  if (hostWaiting(a, s.day)) return WHERE_THEY_WAIT[a.accident.kind];
  return null;
}

export function ropeLine(a: After | null, day: number, night: boolean, kind: AccidentKind): string {
  if (night) return TRAVEL_SHUT[kind].replace(" today.", ".");
  return ropeToast(kind, hostWaiting(a, day), !!a?.owned || day === 3);
}

/** What the spill left on Engineering's floor for the rest of the week. */
export function newFloor(a: After | null, day: number): "none" | "square" | "wide" {
  if (a?.accident?.kind !== "spill" || openOn(a, day)) return "none";
  return a.owned ? "square" : "wide";
}

/** The pause map: a shut room says so instead of taking you there. */
export function travelShut(a: After | null, day: number, to: RoomId): string | null {
  return closedRoom(a, day) === to ? TRAVEL_SHUT[a!.accident!.kind] : null;
}
