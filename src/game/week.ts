import type { NpcId, NpcSlot, Residue } from "./content";
import { anyHid } from "./content";
import { dayVariant, type WeekContext } from "./campaign";

export interface DayDef {
  n: number;
  name: string;
  kicker: string;
  title: string;
  holt: string;
  items: string[];
  incident: "valve" | "lockout" | "dose" | "log" | null;
  shuffle: boolean;
  goals: { id: string; label: string }[];
}

export type WeekLogKind = "report" | "peer" | "hide" | "shuffle" | "note";

export interface WeekLogEntry {
  day: number;
  kind: WeekLogKind;
  text: string;
}

/** Days 2–5: on the lot, east of the cafe door and west of the van, facing the hall. */
export const COMMUTE_SPAWN = { room: "gate" as const, x: 240, y: 200, facing: "right" as const };
/** Friday close: the alley west of the shore, looking up at the people. Not in the row. */
/**
 * Friday evening. You come out of the plant door, and everybody is along the water to the west, spaced out so that you
 * can stand in front of each of them, with Elena's van at the far end. (They were in one tight row on a strip of grass
 * behind Unit 1. The campus was repainted around them, and you couldn't get to them.)
 */
export const DUSK_SPAWN = { room: "gate" as const, x: 806, y: 172, facing: "left" as const };

export const WEEK: DayDef[] = [
  {
    n: 1,
    name: "Day 1 · First floor",
    kicker: "06:52  ·  Morning brief  ·  Holt",
    title: "Unit 1 is holding. You are not a hero today.",
    holt: "Holt: You signed the core on paper. Today, go and meet it. If something's wrong, bring me the time and place.",
    items: [
      "Sit with Mabel. The cup is already poured.",
      "Meet them where they work. See the shoes you have to fill.",
      "Academy in Control. Priya's ΔT bench in Engineering.",
      "Board A and the paper log should agree. They might not.",
    ],
    incident: "valve",
    shuffle: false,
    goals: [
      { id: "mabel", label: "Sit with Mabel" },
      { id: "meet", label: "Meet the floor" },
      { id: "study", label: "Academy or ΔT bench" },
      { id: "truth", label: "Handle valve 14 (R / P / H)" },
    ],
  },
  {
    n: 2,
    name: "Day 2 · Tags",
    kicker: "06:50  ·  Morning brief  ·  Holt",
    title: "LOTOTO is a sentence. Finish it.",
    holt: "Holt: Tommy has a lockout on pump 2A today. Watch how he does it. And please, one Academy module.",
    items: [
      "Maintenance wing — hang the lockout right. Teaching model only.",
      "Finish at least one Academy module.",
      "Greet people. Trust is a daily, not a trophy.",
    ],
    incident: "lockout",
    shuffle: false,
    goals: [
      { id: "maint", label: "Hang LOTOTO on pump 2A" },
      { id: "study", label: "Academy module" },
      { id: "meet", label: "Talk to someone you already met" },
    ],
  },
  {
    n: 3,
    name: "Day 3 · Dose and ego",
    kicker: "06:48  ·  Morning brief  ·  Holt",
    title: "The sticker is a liar or a prayer. Decide which.",
    holt: "Holt: A dose sticker in Maintenance reads high. Marcus will hope it's a typo. Be kind. Say the number anyway.",
    items: [
      "Look at the dose sticker in Maintenance. 40 mSv/h is not a paperwork thing.",
      "Marcus is in Engineering. Data, not vibes — but still catch.",
      "Jordan notices who shares a win.",
    ],
    incident: "dose",
    shuffle: false,
    goals: [
      { id: "truth", label: "Handle the dose sticker (R / P / H)" },
      { id: "marcus", label: "Talk to Marcus" },
      { id: "study", label: "Academy or ΔT" },
    ],
  },
  {
    n: 4,
    name: "Day 4 · Volume",
    kicker: "06:51  ·  Morning brief  ·  Holt",
    title: "One catch is a rumor. Three is a budget line.",
    holt: "Holt: A log in Control has no initials. I need to know who stood those hours. Close the day with me.",
    items: [
      "Unsigned shift log in Control. Catch it.",
      "Afternoon check-in with Holt.",
      "Tomorrow is the shuffle. Priya wants the multi-scale page and the fuel map in your hands.",
    ],
    incident: "log",
    shuffle: false,
    goals: [
      { id: "truth", label: "Catch the unsigned log" },
      { id: "holt2", label: "Afternoon check-in with Holt" },
      { id: "study", label: "Multi-scale or fuel Academy page" },
    ],
  },
  {
    n: 5,
    name: "Day 5 · Shuffle",
    kicker: "06:40  ·  Morning brief  ·  Holt",
    title: "Outage week. You program the core.",
    holt: "Holt: Outage week. You program the fuel shuffle today. Teaching model, not a license. Take your time.",
    items: [
      "Reactor hall — program the fuel shuffle. Watch the flux map.",
      "Priya will not sign a peak she cannot explain.",
      "Close the week when the heatmap is honest.",
    ],
    incident: null,
    shuffle: true,
    goals: [
      { id: "shuffle", label: "Program the fuel shuffle" },
      { id: "priya", label: "Show Priya the map" },
      { id: "holt2", label: "Close the week with Holt" },
    ],
  },
];

export const INCIDENTS: Record<
  "valve" | "lockout" | "dose" | "log",
  { title: string; body: string; report: string; peer: string; hide: string }
> = {
  valve: {
    title: "Valve 14 does not match the paper",
    body: "Board A shows 14-B OPEN. The paper log initials 14-R CLOSED. Steam is talking in Maintenance. The easy path is to initial the paper and keep walking. That is how quiet plants fail.",
    report: "You write it up with your ugly handwriting and a time. Uncomfortable. Correct. The board now agrees with the paper.",
    peer: "You pull Elena in. Two sets of eyes. The board now agrees with the paper.",
    hide: "The log looks like church. The hiss in Maintenance does not care. Hide paths grow later, in people you like.",
  },
  lockout: {
    title: "Pump 2A reads IN SERVICE",
    body: "Tommy's board has two LOTOTO tags and one IN SERVICE hung on a pump that is supposed to be dead. Someone will call it a leftover. Leftovers spin.",
    report: "You log the wrong tag. Tommy's initials land next to yours. The tag comes down.",
    peer: "You and Tommy hang the lockout together. Two sets of eyes. The pump stays quiet on purpose.",
    hide: "You leave IN SERVICE up. The pump looks busy. So does the next mistake.",
  },
  dose: {
    title: "Area sticker says 40 mSv/h",
    body: "The other stickers say 0.04. A decimal walked. Marcus will want it to be print. Print still shines.",
    report: "You write 40 mSv/h with a circle around the decimal. ALARA is a verb today.",
    peer: "Shared catch. The sticker stays 40 until the board says 0.04.",
    hide: "You stick a new label over it. The shine does not care about paper.",
  },
  log: {
    title: "The shift log has no initials",
    body: "Times. Valves. A blank where a person should be. An unsigned log is a room pretending it was empty.",
    report: "You refuse to initial someone else's blank. Holt gets a sentence with a time on it.",
    peer: "You find Elena. She signs what she actually did. The blank gets a real line.",
    hide: "You initial it because the line looks lonely. Lonely lines become incidents with your name already on them.",
  },
};

export const MAP_ROOMS: { id: string; x: number; y: number; w: number; h: number; label: string }[] = [
  { id: "cafe", x: 8, y: 72, w: 46, h: 30, label: "Cafe" },
  { id: "parlor", x: 8, y: 106, w: 46, h: 22, label: "Arcade" },
  { id: "gate", x: 56, y: 72, w: 48, h: 30, label: "Lot" },
  { id: "corridor", x: 108, y: 80, w: 70, h: 16, label: "Hall" },
  { id: "control", x: 118, y: 18, w: 50, h: 58, label: "Control" },
  { id: "reactor", x: 172, y: 18, w: 56, h: 58, label: "Reactor" },
  { id: "maintenance", x: 172, y: 100, w: 56, h: 40, label: "Maint." },
  { id: "engineering", x: 108, y: 100, w: 56, h: 40, label: "Eng." },
  { id: "breakroom", x: 182, y: 80, w: 44, h: 16, label: "Break" },
];

export const MAP_LINKS: [string, string][] = [
  ["cafe", "gate"],
  ["cafe", "parlor"],
  ["gate", "corridor"],
  ["corridor", "control"],
  ["corridor", "engineering"],
  ["corridor", "breakroom"],
  ["control", "reactor"],
  ["reactor", "maintenance"],
  ["engineering", "maintenance"],
];

export const DEPARTMENTS: { id: string; label: string; members: NpcId[] }[] = [
  { id: "ops", label: "Operations", members: ["holt", "elena"] },
  { id: "eng", label: "Engineering", members: ["priya", "marcus"] },
  { id: "maint", label: "Maintenance", members: ["tommy"] },
  { id: "floor", label: "Floor / Cafe", members: ["mabel", "jordan"] },
];

/**
 * Which week of the campaign is on screen (campaign.ts). The game sets it from the shift's flags; sim.ts reads days
 * through dayDef, so a Flux map Friday or a stand-down reads the same everywhere. The default is week 0 at Holt's
 * plant, which is exactly the original week.
 */
let weekCtx: WeekContext = { week: 0, plant: "holt", standDown: false };

export function setWeekContext(ctx: WeekContext) {
  weekCtx = ctx;
}

export function weekContext(): WeekContext {
  return weekCtx;
}

export function dayDef(n: number) {
  return dayVariant(WEEK[Math.max(0, Math.min(WEEK.length - 1, n - 1))], weekCtx);
}

export function incidentOwner(kind: DayDef["incident"]): NpcId {
  if (kind === "lockout") return "tommy";
  if (kind === "dose") return "marcus";
  if (kind === "log") return "holt";
  return "elena";
}

export function incidentRooms(kind: DayDef["incident"]): string[] {
  if (kind === "valve") return ["control", "maintenance"];
  if (kind === "lockout") return ["maintenance"];
  if (kind === "dose") return ["maintenance"];
  if (kind === "log") return ["control"];
  return [];
}

export function eodNpcLine(args: {
  hides: number;
  ended: "a" | "c" | null;
  flags: Record<string, boolean>;
}): string {
  if (args.hides >= 3) return "Mabel: Three things hidden this week. I won't pretend it was honest. But I'll pour you a cup tomorrow.";
  if (args.ended === "a") {
    if (args.flags.elenaSecondEyes) return "Elena: You called me over before you were sure. Thank you. That's how we got here.";
    if (args.flags.holtVolume) return "Holt: Times and places, all week. That's a review I can actually fund. Thank you.";
    if (args.flags.tommySentence) return "Tommy: You did the lockout start to finish. Boring, on purpose. That's respect, and I noticed.";
    if (args.flags.priyaPeak) return "Priya: You walked the peak, not just the screen. Teaching model, not a license, and you treated it that way.";
    return "Mabel: You sat, you looked, and you said it. That's the whole job, love.";
  }
  if (args.flags.delayPrompt) return "Mabel: In the parlor, a dollar now feels like a cliff. That's the trick of it. Real weeks do the same to us.";
  if (args.flags.catchMiss) return "Mabel: Something got left on the glass this week. The week remembers, and so do I. Come and talk to me.";
  if (args.flags.hid) return "Jordan: Something got hidden, and I can't stand next to it. It's not personal. I'm sorry.";
  return "Holt: You're skilled. That was never the question. The question is whether the floor is safe enough to use it.";
}

/** Who comes down to the shore after the last shift, and what it feels like. Voice: docs/characters.md. */
export function shoreLine(ended: "a" | "c" | null, residue: Residue, shuffleDone: boolean, elenaSecondEyes: boolean, whose?: NpcId[]) {
  if (ended !== "a") return NOT_HELD_SHORE;
  const names = ["Mabel"];
  // After week 1 the four days belong to different people each week (flow/plan.ts).
  if (whose) {
    const add = (n: string) => { if (!names.includes(n)) names.push(n); };
    (["valve", "tag", "dose", "log"] as const).forEach((k, i) => { if (residue[k] === "caught") add(whose[i][0].toUpperCase() + whose[i].slice(1)); });
    if (!anyHid(residue)) add("Jordan");
    if (shuffleDone && !anyHid(residue)) add("Priya");
    return shoreWith(names);
  }
  if (residue.log === "caught") names.push("Holt");
  if (residue.valve === "caught" || elenaSecondEyes) names.push("Elena");
  if (!anyHid(residue)) names.push("Jordan");
  if (residue.tag === "caught") names.push("Tommy");
  if (residue.dose === "caught") names.push("Marcus");
  if (shuffleDone && !anyHid(residue)) names.push("Priya");
  return shoreWith(names);
}
function shoreWith(names: string[]) {
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  if (names.length >= 6) return `${who} came down to the shore after shift. Nobody makes a speech. Mabel hands you a cup anyway.`;
  if (names.length >= 3) return `${who} came down to the shore after shift. Nobody makes a speech. Somebody saved you a spot on the rail.`;
  return `${who} came down to the shore after shift. It's quiet. You stand with them a while.`;
}

export const NOT_HELD_SHORE =
  "Only Mabel and Jordan came down to the shore. Neither of them is looking at you. Some of what went unsaid this week is still out there on the floor.";

/** Yesterday's last catch or hide, for the morning brief. Names the object that is still in the room. */
export function yesterdayLine(day: number, log: WeekLogEntry[], residue: Residue): string | null {
  if (day <= 1) return null;
  const prev = day - 1;
  const how = prev === 1 ? residue.valve : prev === 2 ? residue.tag : prev === 3 ? residue.dose : prev === 4 ? residue.log : "open";
  if (how === "hid") {
    if (prev === 1) return "Yesterday you hid. The paper still disagrees with the board.";
    if (prev === 2) return "Yesterday you hid. The tag is still up.";
    if (prev === 3) return "Yesterday you hid. The sticker still says 40.";
    return "Yesterday you hid. The log has your name on a blank.";
  }
  if (how === "caught") {
    if (prev === 1) return "Yesterday the board and the paper agreed.";
    if (prev === 2) return "Yesterday the tag came down.";
    if (prev === 3) return "Yesterday someone said 40 out loud.";
    return "Yesterday the log got a real signature.";
  }
  const yest = log.filter((e) => e.day === day - 1);
  if (!yest.length) return "Yesterday the floor was quiet. Today it will not be.";
  const hide = [...yest].reverse().find((e) => e.kind === "hide");
  const catchish = [...yest].reverse().find((e) => e.kind === "report" || e.kind === "peer");
  if (hide && !catchish) return `Yesterday you hid. ${hide.text}`;
  if (catchish) return `Yesterday · ${catchish.text}`;
  return `Yesterday · ${yest[yest.length - 1].text}`;
}

/**
 * The walk in to a night watch (GameApp, before the shift): 18:00, the day crew gone home. Mabel is behind her
 * counter closing up and Jordan is on the lot with a torch, starting his rounds. Everyone else is off the map.
 * Module state like the week context, because sim.ts (frozen) asks occupancyOverlay and nothing else.
 */
let nightWalk = false;
export function setNightWalk(on: boolean) {
  nightWalk = on;
}
export function nightWalkOn(): boolean {
  return nightWalk;
}
/**
 * Day 1: people who haven't been introduced yet wait in the room their introduction plays in (content.ts
 * ROOM_INTROS). GameApp sets this each frame; like the night walk, it is a side channel because sim.ts is frozen.
 */
let introPins: Partial<Record<NpcId, NpcSlot>> = {};
export function setIntroPins(pins: Partial<Record<NpcId, NpcSlot>>) {
  introPins = pins;
}
export function nightPost(id: NpcId): NpcSlot {
  if (id === "mabel") return { room: "cafe", x: 210, y: 150, face: "down", radius: 8 };
  if (id === "jordan") return { room: "gate", x: 790, y: 236, face: "left", radius: 8 };
  return { room: "parlor", x: -400, y: -400, face: "down", radius: 0 };
}

/** Where to go next on the way to the watch desk, from wherever you are. */
export function nightWalkDirection(room: string): string {
  if (room === "cafe") return "East door to the lot.";
  if (room === "gate") return "East along the lot to the plant door.";
  if (room === "corridor") return "North door: Control.";
  if (room === "control") return "The watch desk.";
  return "Back to the hall, then north to Control.";
}

/**
 * Posts that hold a face. Radius 12 so they do not wander off it.
 * Day posts ignore the clock. The dusk lot ignores the day.
 */
export function occupancyOverlay(
  day: number,
  id: NpcId,
  residue: Residue,
  ending: boolean,
  ended: "a" | "c" | null,
  shuffleDone: boolean,
  elenaSecondEyes: boolean,
): NpcSlot | undefined {
  if (nightWalk) return nightPost(id);
  if (ending) return duskPost(id, residue, ended, shuffleDone, elenaSecondEyes) ?? away(id);
  const pin = introPins[id];
  if (pin) return pin;
  if (id === "jordan" && anyHid(residue)) return { room: "breakroom", x: 248, y: 160, face: "right", radius: 12 };
  if (id === "elena" && residue.valve === "caught") return { room: "gate", x: 400, y: 248, face: "right", radius: 12 };
  if (id === "elena" && (residue.valve === "hid" || day === 1)) return { room: "gate", x: 220, y: 248, face: "right", radius: 12 };
  if (id === "tommy" && residue.tag === "caught") return { room: "maintenance", x: 208, y: 220, face: "down", radius: 12 };
  if (id === "tommy" && (residue.tag === "hid" || day === 2)) return { room: "maintenance", x: 208, y: 160, face: "up", radius: 12 };
  if (id === "marcus" && residue.dose === "caught") return { room: "maintenance", x: 140, y: 200, face: "left", radius: 12 };
  if (id === "marcus" && (residue.dose === "hid" || day === 3)) return { room: "maintenance", x: 232, y: 168, face: "up", radius: 12 };
  if (id === "holt" && residue.log === "caught") return { room: "control", x: 112, y: 140, face: "up", radius: 12 };
  if (id === "holt" && (residue.log === "hid" || day === 4)) return { room: "control", x: 230, y: 210, face: "left", radius: 12 };
  if (day === 5 && id === "priya" && shuffleDone && !anyHid(residue)) {
    return { room: "reactor", x: 88, y: 196, face: "up", radius: 12 };
  }
  return undefined;
}

/** Not on the lot. One person, their own room, not a pile. */
function away(id: NpcId): NpcSlot {
  if (id === "holt") return { room: "control", x: 120, y: 140, face: "up", radius: 12 };
  if (id === "tommy") return { room: "maintenance", x: 180, y: 160, face: "up", radius: 12 };
  if (id === "marcus") return { room: "engineering", x: 160, y: 150, face: "down", radius: 12 };
  if (id === "priya") return { room: "engineering", x: 240, y: 150, face: "left", radius: 12 };
  if (id === "jordan") return { room: "breakroom", x: 140, y: 150, face: "left", radius: 12 };
  if (id === "elena") return { room: "cafe", x: 96, y: 180, face: "right", radius: 12 };
  return { room: "cafe", x: 210, y: 150, face: "down", radius: 12 };
}

/** Along the shore from the plant door to the van, in the order you reach them. Feet on the grass, never under a lamp. */
export const SHORE: Record<NpcId, NpcSlot> = {
  priya: { room: "gate", x: 680, y: 122, face: "up", radius: 12 },
  tommy: { room: "gate", x: 626, y: 112, face: "up", radius: 12 },
  jordan: { room: "gate", x: 552, y: 124, face: "left", radius: 12 },
  marcus: { room: "gate", x: 446, y: 124, face: "right", radius: 12 },
  holt: { room: "gate", x: 392, y: 118, face: "up", radius: 12 },
  mabel: { room: "gate", x: 304, y: 126, face: "down", radius: 12 },
  elena: { room: "gate", x: 372, y: 236, face: "up", radius: 12 },
};
function duskPost(id: NpcId, residue: Residue, ended: "a" | "c" | null, shuffleDone: boolean, elenaSecondEyes: boolean): NpcSlot | undefined {
  const hid = anyHid(residue);
  // They came. They are not looking at you.
  if (ended !== "a") return id === "mabel" || id === "jordan" ? { ...SHORE[id], face: "up" } : undefined;
  const here =
    id === "mabel" ? true
    : id === "holt" ? residue.log === "caught"
    : id === "elena" ? residue.valve === "caught" || elenaSecondEyes
    : id === "tommy" ? residue.tag === "caught"
    : id === "marcus" ? residue.dose === "caught"
    : id === "priya" ? shuffleDone && !hid
    : !hid;
  return here ? SHORE[id] : undefined;
}
