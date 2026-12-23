/**
 * What the aftermath does to the walking world, one frame at a time: which doors are roped, who stands where, and the
 * small things that happen while it lasts. GameApp calls these; nothing here touches the sim's own files.
 */
import { ROOMS, type NpcId, type NpcSlot, type RoomId } from "../content";
import type { Lock } from "../flow/world";
import { setIntroPins } from "../week";
import { BACK, PAIR, TELL } from "./brief";
import { closedRoom, closedTonight, hostWaiting, mendedOn, movedPeople, openOn, readLedger, SEEN_MENDED, type After, type PlantId } from "./model";
import { PAIR_FIXED, PAIR_LEFT, pairOf } from "./pairs";
import type { RopeLook } from "./rope";
import { afterWords, dodgedLog, nightRope, ropeToast, spokeLog, toldLog, whereTheyWait } from "./words";

/** Every door into the room, from the outside. Whoever is inside can still walk out. */
export function ropesInto(room: RoomId | null, look: RopeLook): Lock[] {
  if (!room) return [];
  const out: Lock[] = [];
  for (const id of Object.keys(DOORS) as RoomId[]) if (id !== room) for (const to of DOORS[id]) if (to === room) out.push({ room: id, to, rope: look });
  return out;
}
// Read once, before any lock takes a door out of ROOMS.
const DOORS = Object.fromEntries(Object.values(ROOMS).map((r) => [r.id, r.doors.map((d) => d.to)])) as Record<RoomId, RoomId[]>;

/** Tonight's ropes on the walk in to a night, or today's. */
export function ropesNow(a: After | null, day: number, night: boolean, plant: PlantId, week: number): Lock[] {
  if (night) return ropesInto(closedTonight(readLedger(plant), week), pairOf(week).look);
  return a ? ropesInto(closedRoom(a, day), a.pair.look) : [];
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

const EVENTS_AT = [545, 790];

/** One frame. Marks the day's jobs done, and hands back anything to say out loud or write in the log. */
export function floorStep(s: Floor, a: After | null, week: number): { toast?: string; log?: string } {
  if (s.mode !== "play") return {};
  const done = (id: string) => {
    const g = s.goals.find((x) => x.id === id);
    if (g) g.done = true;
  };
  const once = (key: string) => {
    if (s.flags[key]) return false;
    s.flags[key] = true;
    return true;
  };
  // This week's first half: answered either way, the job is done. The log only keeps it if you spoke up.
  if (s.flags[PAIR_FIXED] || s.flags[PAIR_LEFT]) done(PAIR);
  if (s.flags[PAIR_FIXED] && once("pair:logged")) return { log: `Day ${s.day} · ${spokeLog(pairOf(week).who)}` };
  if (!a?.accident) return {};
  if (a.owned === s.day) {
    done(TELL);
    if (once("am:logged")) return { log: `Day ${s.day} · ${toldLog(a)}` };
  }
  if (a.dodged.includes(s.day) && !a.owned && once(`am:logged:${s.day}`)) return { log: `Day ${s.day} · ${dodgedLog(a)}` };
  const w = afterWords(a);
  if (openOn(a, s.day)) {
    for (const [i, at] of EVENTS_AT.entries()) if (s.minutes >= at && s.minutes < at + 60 && once(`am:event:${at}`)) return { toast: w.events[i] };
    return {};
  }
  if (s.day !== mendedOn(a)) return {};
  if (s.minutes >= 425 && once("am:open")) return { toast: w.again };
  if (closedRoom({ ...a, owned: s.day }, s.day) === s.room) s.flags[SEEN_MENDED] = true;
  if (s.flags[SEEN_MENDED]) done(BACK);
  return {};
}

/** Where to go, under the day's list, until you have answered. Mabel still comes first on a Monday. */
export function nextStep(a: After | null, s: { day: number; flags: Record<string, boolean> }): string | null {
  if (!a?.accident || !hostWaiting(a, s.day)) return null;
  return s.flags.mabelTalked ? whereTheyWait(a) : null;
}

export function ropeLine(a: After | null, day: number, night: boolean, week: number): string {
  if (night || !a) return nightRope(pairOf(week).place);
  return ropeToast(a, hostWaiting(a, day), !!a.owned || day === 3);
}

/** What valve 14 left on Engineering's floor for the rest of the week. */
export function newFloor(a: After | null, day: number): "none" | "square" | "wide" {
  if (!a?.accident || a.pair.week !== 1 || openOn(a, day)) return "none";
  return a.owned ? "square" : "wide";
}

/** The pause map: a shut room says so instead of taking you there. */
export function travelShut(a: After | null, day: number, to: RoomId): string | null {
  return a && closedRoom(a, day) === to ? nightRope(a.pair.place) : null;
}
