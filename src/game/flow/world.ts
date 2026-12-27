/**
 * What the flow changes in the walking world: doors your badge does not open yet, the things you have not looked at,
 * and where people wait. Side channels, like the introduction pins in week.ts, because sim.ts is frozen and reads
 * ROOMS itself. GameApp sets these each frame.
 */
import { ROOMS, type RoomId } from "../content";
import { text3, textW3 } from "../pxFont";
import { paintRope, ropeStrip, type RopeLook } from "../aftermath/rope";

type Door = (typeof ROOMS)[RoomId]["doors"][number];
type Prop = (typeof ROOMS)[RoomId]["props"][number];
const ALL = new Map<RoomId, Door[]>();
const PROPS = new Map<RoomId, Prop[]>();
/** `rope`: shut by an accident on nights (aftermath/), not by a badge. */
export type Lock = { room: RoomId; to: RoomId; rope?: RopeLook };
let locked: Lock[] = [];
let key = "";

/** Takes a locked door out of the room, so sim's own walls close the doorway. An empty list opens everything. */
export function setLocks(list: Lock[]): void {
  const k = list.map((l) => `${l.room}>${l.to}${l.rope ?? ""}`).join(" ");
  if (k === key) return;
  key = k;
  locked = list;
  for (const [id, doors] of ALL) ROOMS[id].doors = doors;
  ALL.clear();
  for (const [id, props] of PROPS) ROOMS[id].props = props;
  PROPS.clear();
  for (const { room } of list) {
    if (ALL.has(room)) continue;
    ALL.set(room, ROOMS[room].doors);
    ROOMS[room].doors = ROOMS[room].doors.filter((d) => !list.some((l) => l.room === room && l.to === d.to));
    // A rope stands a step out from its door, and it is solid.
    const strips = ropesHere(room).map((r): Prop => ({ kind: "rope", rect: r.strip.rect, block: true }));
    if (strips.length) {
      PROPS.set(room, ROOMS[room].props);
      ROOMS[room].props = [...ROOMS[room].props, ...strips];
    }
  }
}

/** The roped doors in this room: what they lead to, where the rope stands, and how to draw it (render.ts, by depth). */
export function ropesHere(room: RoomId) {
  return lockedHere(room).flatMap((d) => {
    const look = locked.find((l) => l.room === room && l.to === d.to)?.rope;
    if (!look) return [];
    const strip = ropeStrip(d.rect, ROOMS[room].muralH);
    return [{ to: d.to, strip, draw: (g: Pen, t: number, still: boolean) => paintRope(g, d.rect, ROOMS[room].muralH, look, t, still) }];
  });
}

/** The rope you are standing at, if you are. */
export function ropeAt(room: RoomId, x: number, y: number): RoomId | null {
  for (const { to, strip } of ropesHere(room)) {
    const r = strip.rect;
    const nx = Math.max(r.x, Math.min(r.x + r.w, x));
    const ny = Math.max(r.y, Math.min(r.y + r.h, y));
    if (Math.hypot(x - nx, y - ny) < 14) return to;
  }
  return null;
}

export function lockedHere(room: RoomId): Door[] {
  return (ALL.get(room) ?? []).filter((d) => locked.some((l) => l.room === room && l.to === d.to));
}

/** The locked door you are standing at, if you are. */
export function lockedDoorAt(room: RoomId, x: number, y: number): RoomId | null {
  for (const d of lockedHere(room)) {
    const nx = Math.max(d.rect.x, Math.min(d.rect.x + d.rect.w, x));
    const ny = Math.max(d.rect.y, Math.min(d.rect.y + d.rect.h, y));
    // The shut wall keeps your feet at 66, and a door in it ends at 48.
    if (Math.hypot(x - nx, y - ny) < 20) return d.to;
  }
  return null;
}

/**
 * Things you can stand at that the rooms do not list themselves: Tommy's bench and the pumps behind the rail (Tuesday
 * and Wednesday), and on any Friday the core desk, which moves out of Engineering to the console beside the vessel.
 */
type Thing = (typeof ROOMS)[RoomId]["interacts"][number];
const THINGS = new Map<RoomId, Thing[]>();
let set = "";
const BENCH: Thing = { id: "flow-bench", rect: { x: 48, y: 192, w: 66, h: 34 }, label: "Tommy's bench", kind: "talk" };
const RAIL: Thing = { id: "flow-rail", rect: { x: 32, y: 158, w: 84, h: 20 }, label: "The pumps", kind: "talk" };
const CORE_DESK = { x: 288, y: 160, w: 32, h: 32 };
export function setThings(a: { bench: boolean; hallDesk: boolean }): void {
  const k = `${a.bench}${a.hallDesk}`;
  if (k === set) return;
  set = k;
  for (const [id, list] of THINGS) ROOMS[id].interacts = list;
  THINGS.clear();
  const put = (id: RoomId, make: (list: Thing[]) => Thing[]) => {
    if (!THINGS.has(id)) THINGS.set(id, ROOMS[id].interacts);
    ROOMS[id].interacts = make(ROOMS[id].interacts);
  };
  if (a.bench) put("maintenance", (l) => [BENCH, RAIL, ...l]);
  if (a.hallDesk) {
    const desk = ROOMS.engineering.interacts.find((i) => i.id === "shuffle");
    if (desk) {
      put("engineering", (l) => l.filter((i) => i.id !== "shuffle"));
      put("reactor", (l) => [...l, { ...desk, rect: CORE_DESK, label: "Core desk" }]);
    }
  }
}

let lid = false;
/** Mabel's laptop on the counter: shut until the ten weeks are done (deskLock.ts). */
export function setLaptopOpen(on: boolean): void {
  lid = on;
}
export function laptopOpen(): boolean {
  return lid;
}

/** `foot`: where the thing it's about meets the floor, so somebody standing in front of that is in front of the card. */
export type Mark = { x: number; y: number; foot: number };
let marks: Mark[] = [];
/** The things in this room still to look at. */
export function setMarks(list: Mark[]): void {
  marks = list;
}
export function marksHere(): readonly Mark[] {
  return marks;
}

type Pen = CanvasRenderingContext2D;
const px = (g: Pen, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

/** The badge reader beside each locked door, and the blue light under the reactor hall's. */
export function paintLocks(g: Pen, room: RoomId, t: number, still: boolean): void {
  for (const d of lockedHere(room)) {
    if (locked.some((l) => l.room === room && l.to === d.to && l.rope)) continue;
    const r = d.rect;
    const tall = r.h > r.w;
    if (d.to === "reactor") {
      // It spills out along the floor: sideways from Control's door, downward from the two doors in a top wall.
      const glow = still ? 0.6 : 0.52 + 0.12 * Math.sin(t * 1.3);
      if (!tall) for (let i = 0; i < 12; i++) {
        g.globalAlpha = glow * (1 - i / 12) ** 1.5;
        const out = Math.round(i * 1.4) - 6;
        px(g, r.x - out, 67 + i * 2, r.w + out * 2, 2, i < 2 ? "#8cd2fa" : i < 6 ? "#2f86e0" : "#1e4fa0");
      }
      else for (let i = 0; i < 9; i++) {
        g.globalAlpha = glow * (1 - i / 9) ** 1.4;
        const inset = 8 + Math.abs(i - 2) * 3;
        px(g, r.x + 2 - i * 6, r.y + inset, 6, r.h - inset * 2, i < 2 ? "#8cd2fa" : i < 5 ? "#2f86e0" : "#1e4fa0");
      }
      g.globalAlpha = 1;
    }
    // A shut leaf across the opening, with a stripe, so it reads as a door and not a gap.
    if (tall) {
      const x = r.x < 40 ? r.x : r.x + r.w - 7;
      px(g, x, r.y + 2, 7, r.h - 4, "#3b2318");
      px(g, x + 1, r.y + 3, 5, r.h - 6, "#5a7a84");
      px(g, x + 1, r.y + 3, 2, r.h - 6, "#7c9aa4");
      for (let y = r.y + 8; y < r.y + r.h - 10; y += 10) px(g, x + 1, y, 5, 4, "#c9a227");
    }
    const lx = tall ? (r.x < 40 ? r.x + 9 : r.x - 13) : r.x + r.w + 3;
    const ly = tall ? r.y - 12 : r.y < 58 ? r.y + 36 : r.y - 8;
    px(g, lx, ly, 11, 14, "#3b2318");
    px(g, lx + 1, ly + 1, 9, 12, "#2a221b");
    px(g, lx + 2, ly + 8, 7, 3, "#8d8594");
    const on = still || Math.floor(t * 1.5) % 2 === 0;
    px(g, lx + 4, ly + 3, 3, 3, on ? "#ff5a4a" : "#7a2a24");
  }
}

/** A small card with a question mark over anything you have not looked at yet. render.ts puts it in depth order. */
export function paintMark(g: Pen, m: Mark, t: number, still: boolean): void {
  {
    const bob = still ? 0 : Math.round(Math.sin(t * 3 + m.x) * 1.5);
    const w = textW3("?") + 8;
    const x = Math.round(m.x - w / 2);
    const y = Math.round(m.y - 14 + bob);
    px(g, x, y, w, 13, "#3b2318");
    px(g, x + 1, y + 1, w - 2, 11, "#f3e6d0");
    px(g, x + 1, y + 1, w - 2, 1, "#ffffff");
    text3(g, x + 4, y + 4, "?", "#b0391f");
    px(g, x + w / 2 - 1, y + 13, 3, 1, "#3b2318");
    px(g, x + w / 2, y + 14, 1, 1, "#3b2318");
  }
}
