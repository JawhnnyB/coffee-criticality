/**
 * What a day on the flow is made of (docs/GAME-FLOW.md), as data. Week 1 is written out in monday.ts and days.ts. Every
 * day week after it is one file in weeks/, and this turns either kind into the same kit, so the game has one path.
 *
 * The owner, 23 December 2026: "perfect the future weeks like the first week we have honed a ton of detail on", and the
 * mistakes "made to continue on the next day". So every problem has a morning after (`next`), whatever you did about it,
 * and one you left is still there the day after that, until you say it.
 *
 * Pure. Lines are AI-drafted by Claude, for the owner to read (docs/decisions-pending.md, docs/ai-content.md).
 */
import type { IntroBeat, Line, NpcId, RoomId } from "../content";
import type { SiteKind } from "../plantLoops";
import * as D from "./days";
import type { Evening, StopDef } from "./model";
import type { PlantType } from "../plant";
import { two, type Two } from "./two";
import { LATER_WEEKS } from "./weeks";
import type { EveLine } from "./monday";
import { WEEK_ASKS } from "./weekAsks";

// ---------------------------------------------------------------------------------------------------------------
// How a week is written

type Mood = NonNullable<Line["mood"]>;
/** A line of talk: what they say, how, and who, when it isn't the person whose day it is. "you" is the narration. */
export type Said = [text: Text, mood?: Mood, who?: NpcId | "you"][];
/** Anything Holt says is a pair: his, and what Colt says at the other plant. */
export type Text = string | Two;
type Fate = "told" | "wrote" | "hour" | "left";

export interface PickLook {
  kind?: "list";
  /** Printed along the top of the list. */
  head: string;
  place: string;
  title: string;
  ask: string;
  parts: { id: string; name: string; say: string }[];
  right: string;
  no: string;
  yes: string;
}
/** Pens on a strip chart. One of them doesn't move the way it should. */
export interface TrendLook {
  kind: "trend";
  place: string;
  title: string;
  ask: string;
  span: string;
  pens: { id: string; name: string; shape: "flat" | "rise" | "fall" | "wave" | "step" | "late"; say: string }[];
  right: string;
  no: string;
  yes: string;
}
/** A close-up drawn in code (art3.ts). */
export interface PicLook {
  kind: "pic";
  art: "fans" | "panel" | "mat" | "rings" | "rag" | "latch" | "phones";
  place: string;
  title: string;
  ask: string;
  parts: { id: string; name: string; say: string }[];
  right: string;
  no: string;
  yes: string;
}
export type Third = PickLook | TrendLook | PicLook;

/** The hands-on part. Each is a screen in JobScreens.tsx, and most come back later with something new in them. */
export type Opening = Partial<Record<"told" | "wrote" | "hour", string>>;
export interface LockJob {
  kind: "lock";
  title: string;
  open: Opening;
  /** What has to be locked, left to right. */
  points: { id: string; name: string; type: "breaker" | "valve" }[];
  /** She turns over at the first Try: this one isn't on the drawing. */
  hidden?: { id: string; name: string; type: "breaker" | "valve"; twist: string; found: string };
  /** Minutes until somebody else's hands arrive. It never fails you; people just notice. */
  by?: { seconds: number; late: string; early: string };
  words: { pick: string; isolate: string; lock: string; tag: string; early: string; again: string; done: string };
}
export interface OrderJob {
  kind: "order";
  title: string;
  open: Opening;
  ask: string;
  slips: { id: string; time: string; text: string; early: string }[];
  placed: string;
  gap: { ask: string; picks: { id: string; text: string; say: string }[]; right: string };
  sign: { ask: string; lines: { id: string; text: string; say: string; by?: string }[]; right: string };
}
/** Pipes and valves. Cut the water off from one thing without stopping another. */
export interface PipeJob {
  kind: "pipes";
  title: string;
  open: Opening;
  ask: string;
  nodes: { id: string; x: number; y: number; type: "source" | "tank" | "pump" | "job" | "keep" | "drain" | "joint"; name?: string }[];
  pipes: { a: string; b: string; valve?: string; start?: "shut" }[];
  job: string;
  keep: string;
  /** The fewest valves that do it. */
  par: number;
  say: { wet: string; lost: string; extra: string; done: string };
}
/** What went in and what came out. */
export interface CountJob {
  kind: "count";
  title: string;
  open: Opening;
  ask: string;
  tools: string[];
  /** One round for each: the tool that isn't on the mat. */
  rounds: { gone: string; say: string }[];
  no: string;
  clean: string;
  done: string;
}
/** Somebody says something, and you answer it. */
export interface SayJob {
  kind: "say";
  title: string;
  open: Opening;
  steps: { line: string; picks: { text: string; ok?: boolean; say: string }[] }[];
  done: string;
}
/** A meter, and a floor with one hot place on it. */
export interface SurveyJob {
  kind: "survey";
  title: string;
  open: Opening;
  ask: string;
  cols: number;
  rows: number;
  hot: [number, number];
  /** What is there, for the picture and for a tap on it. */
  things: { x: number; y: number; name: string }[];
  /** Strength at one step away, and what is there anyway, in µSv/h. */
  at1: number;
  back: number;
  tries: number;
  say: { colder: string; warmer: string; wrong: string; found: string; spent: string };
}
/** Choose from a few things until every line is green. */
export interface PlanJob {
  kind: "plan";
  title: string;
  open: Opening;
  ask: string;
  picks: { id: string; name: string; note: string }[];
  sum: (on: ReadonlySet<string>) => { rows: { name: string; value: string; ok: boolean }[]; say: string };
  go: string;
  no: string;
  done: string;
}
/** Hold a valve open and stop at the mark. The level lags your hand. */
export interface DrainJob {
  kind: "drain";
  title: string;
  open: Opening;
  ask: string;
  from: number;
  to: number;
  slack: number;
  /** What the stuck gauge says, all the way down. */
  stuck: number;
  say: { half: string; near: string; over: string; done: string };
}
/** Pull a little, wait, count, and plot one over the count. The line tells you where critical is. */
export interface ApproachJob {
  kind: "approach";
  title: string;
  open: Opening;
  ask: string;
  /** Percent withdrawn where k is 1. */
  critical: number;
  say: { first: string; second: string; guess: string; near: string; off: string; over: string; done: string };
}
export type Job = LockJob | OrderJob | PipeJob | CountJob | SayJob | SurveyJob | PlanJob | DrainJob | ApproachJob;

type Stop = [id: string, name: string, room: RoomId, near: string];
type Sheet = [title: string, head: string, foot: string, first: string, ask: string];

export interface DayText {
  who: NpcId;
  room: RoomId;
  /** Who takes the note when you write it up. Holt, unless it's about him. */
  desk?: NpcId;
  /** Where Holt is that morning. The hall unless it says so. */
  holt?: "control";
  mabel: [title: string, ...lines: string[]];
  brief: [title: string, ...lines: Two[]];
  /** Meeting the person whose day it is. A line that starts with ">" is yours. */
  meet: [title: string, ...lines: string[]];
  /** Two lists to read against each other, then a third thing that says why. */
  stops: [Stop, Stop, Stop];
  a: Sheet;
  b: Sheet;
  rows: [id: string, name: string, a: string, b: string][];
  wrong: string;
  got: string;
  same: string;
  /** The button, when "This line doesn't match" isn't what you'd say. */
  button?: string;
  third: Third;
  /** A few words that name it afterwards: "the tag on 2A". */
  thing: string;
  saw: string;
  sign: string;
  ask: string;
  log: string;
  costs: { who: [gain: string, cost: string]; holt: string; hour: string; leave: [title: string, gain: string, cost: string] };
  told: Said;
  wrote: Text[];
  /** Giving them an hour: what they say, and what you find when it's up. */
  give: Said;
  kept: Said;
  lost: Said;
  left: [string, string];
  job: Job;
  /** Where the job is, when it isn't where they are. */
  jobAt?: string;
  jobLine: string;
  later: Record<Fate, string>;
  back: Record<Fate, [plant: string, person: string]>;
  gone: [spent: string, gone: string];
  eve: Partial<Record<Evening, [see: string, line: Text, mood?: Mood]>>;
  tomorrow: string;
  /** The morning after. `left` has one line for each morning it is still out there. */
  next: { fixed: string; left: string[]; own: string; late: Said };
  /** What a night makes of it if it was left. Null for the week's pair, which waits for the last night. */
  night: {
    /** A problem on that night's cameras (nightwatch/sites.ts). */
    event?: string | Record<SiteKind, string>;
    /** Or Jordan is busy with it and walks slower, or nobody made the first pot. */
    slow?: true;
    pot?: true;
    left: string;
    fixed: string;
    /** What Jordan says about it on the radio, if it was left. */
    radio: string;
  } | null;
  /** Their own line, if you stop by. */
  small: Text;
  /** The day the mistake is your own. */
  yours?: YoursText;
}
/**
 * Your own number (docs/GAME-FLOW.md, how it ends). Say that every line matches and nobody stops you, unless the floor is
 * the kind where somebody does: then the person you are closest to walks up with a time, a place and what they saw.
 */
export interface YoursText {
  calls: Record<CallId, [title: string, gain: string]>;
  tells: Record<NpcId, Said>;
  /** Nobody said anything, and you don't know. */
  missed: { talk: Said; later: string; back: [plant: string, person: string]; next: string };
}

export interface FridayText {
  mabel: [title: string, ...lines: string[]];
  brief: [title: string, ...lines: Two[]];
  meet: [title: string, ...lines: string[]];
  /** One thing to read back with Priya before the desk. The machine's mistake, never a person's. */
  check: { title: string; a: [title: string, head: string]; b: [title: string, head: string]; rows: Record<SiteKind, [id: string, name: string, a: string, b: string][]>; wrong: string; ask: string; got: Record<SiteKind, string>; same: string };
  /** An outage: the same core again, or a new one. */
  redesign?: string;
  signed: Said;
  later: string;
  back: [plant: string, person: string];
}

/** Who isn't right this morning. Each has a tell (docs/GAME-FLOW.md), and only one of them has it today. */
export interface TellText {
  ask: string;
  people: { id: NpcId; see: string }[];
  right: NpcId;
  no: string;
  yes: string;
}

export interface WeekText {
  part: number;
  tell: TellText;
  days: Record<1 | 2 | 3 | 4, DayText>;
  friday: FridayText;
  /** A word on the way past: the first time, and after that. */
  small: Record<NpcId, [Text, Text]>;
  /** An evening at Mabel's, one for each you spend there this week. */
  mabels: [see: string, line: string][];
  /** By the lake on Friday, if the week held. */
  lake: Record<NpcId, Text>;
}

// ---------------------------------------------------------------------------------------------------------------
// The kit the game reads

export type CallId = "who" | "holt" | "hour" | "leave";
export interface NoteKit {
  place: string;
  saw: string;
  who: string;
  ask: string;
  log: string;
  calls: { id: CallId; title: string; gain: string; cost: string }[];
  notYou: { who: string; holt: string };
}
export interface DayKit {
  part: number;
  day: number;
  who: NpcId;
  name: string;
  desk: NpcId;
  /** You tell most people. You ask Jordan. */
  verb: "Tell" | "Ask";
  room: RoomId;
  holtRoom: "corridor" | "control";
  beat: { mabel: IntroBeat; holt: IntroBeat; who: IntroBeat };
  scene: string;
  stops: StopDef[];
  lists: (seed: number) => D.DayLists;
  same: string;
  button: string;
  third: Third | null;
  note: NoteKit;
  talk: Record<Fate | "give" | "lost", Line[]>;
  /** Null: this day's job is one of week 1's own screens. */
  job: Job | null;
  jobAt: string;
  jobLine: string;
  later: Record<Fate, string>;
  back: Record<Fate, { plant: string; person: string }>;
  gone: { spent: string; gone: string };
  eves: Evening[];
  tomorrow: string;
  next: { thing: string; fixed: string; left: string[]; own: string; late: Line[] };
  night: DayText["night"];
  small: Partial<Record<NpcId, Line>>;
  yours: { tells: Record<NpcId, Line[]>; missed: { talk: Line[]; later: string; back: { plant: string; person: string }; next: string } } | null;
}

export const NAMES: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };
/** The sign over each painting, whoever is standing in it. */
const SIGN: Record<string, string> = { cafe: "The cafe", lot: "The lot", threshold: "The hall", control: "The board", bench: "The bench", wing: "The wing", break: "The break", core: "The core" };
export const PLACE: Record<RoomId, string> = { cafe: "The café", gate: "The lot", corridor: "The hall", control: "Control", engineering: "Engineering", maintenance: "Maintenance", breakroom: "The break room", reactor: "The reactor hall", parlor: "The parlor" };
/** The painted scene for a meeting in each room (public/art/intro). */
export const SCENE: Record<RoomId, string> = { cafe: "cafe", gate: "lot", corridor: "threshold", control: "control", engineering: "bench", maintenance: "wing", breakroom: "break", reactor: "core", parlor: "cafe" };
/** Somebody in a room that isn't theirs has a painting of their own (tools/artkit/scene_meets.py). */
const VISITS: Partial<Record<string, string>> = { "elena control": "control-elena", "jordan control": "control-jordan", "priya engineering": "bench-priya", "jordan reactor": "core-jordan" };
export const sceneOf = (who: NpcId, room: RoomId): string => VISITS[`${who} ${room}`] ?? SCENE[room];
const face = (id: string) => `/art/ui/portraits/portrait-${id}-talk.png`;
const SHOTS = [
  { focus: "50% 72%", zoom: 1.06, lean: 0 },
  { focus: "44% 34%", zoom: 1.16, lean: 2 },
  { focus: "60% 46%", zoom: 1.12, lean: -1 },
  { focus: "36% 56%", zoom: 1.2, lean: 1 },
];
const quoted = (t: string) => `“${t}”`;

function beat(id: NpcId, scene: string, [title, ...lines]: [string, ...string[]]): IntroBeat {
  return {
    scene: `/art/intro/scene-${scene}.png?v=w4`,
    portrait: face(id),
    kicker: `${SIGN[scene.split("-")[0]] ?? "The hall"}  ·  ${NAMES[id]}`,
    title,
    body: "",
    exchanges: lines.map((l, i) => (l.startsWith(">") ? { you: true as const, line: l.slice(1).trim(), ...SHOTS[(i + 2) % 4] } : { line: quoted(l), ...SHOTS[i % 4] })),
  };
}
const plain = (t: Text): string => (typeof t === "string" ? t : two(t));
export const speak = (who: NpcId, all: Said): Line[] => all.map(([text, mood, by]) => ({ speaker: by === "you" ? "" : NAMES[by ?? who], text: plain(text), mood: mood ?? "even" }));

const COPIED = "Copied into your notebook.";
const PAPER = "It's on paper. Three of those in a week, and Holt can pay for a repair.";
const theirs = (who: NpcId) => (who === "elena" || who === "mabel" || who === "priya" ? "her" : "him");
const they = (who: NpcId) => (who === "elena" || who === "mabel" || who === "priya" ? "she" : "he");

function kitOf(w: WeekText, day: 1 | 2 | 3 | 4): DayKit {
  const t = w.days[day];
  const name = NAMES[t.who];
  const desk = t.desk ?? "holt";
  const holtRoom = t.holt ?? "corridor";
  const verb = t.who === "jordan" ? ("Ask" as const) : ("Tell" as const);
  const sheet = (stop: Stop, s: Sheet): D.ListWords => ({ place: PLACE[stop[2]], title: s[0], head: s[1], foot: s[2], first: s[3], ask: s[4], copied: COPIED });
  const col = (k: 2 | 3) => t.rows.map((r) => ({ id: r[0], name: r[1], value: r[k] }));
  return {
    part: w.part,
    day,
    who: t.who,
    name,
    desk,
    verb,
    room: t.room,
    holtRoom,
    beat: { mabel: beat("mabel", "cafe", t.mabel), holt: beat("holt", holtRoom === "control" ? "control" : "threshold-holt", [t.brief[0], ...(t.brief.slice(1) as Two[]).map(two)]), who: beat(t.who, sceneOf(t.who, t.room), t.meet) },
    scene: sceneOf(t.who, t.room),
    stops: t.stops.map(([id, n, room, near]) => ({ id, name: n, room, near })),
    // The spare lines change places from one run to the next, so it is not a memorised tap.
    lists: (seed) => {
      const at = seed % t.rows.length;
      const turn = <T,>(a: T[]): T[] => [...a.slice(at), ...a.slice(0, at)];
      const keep = t.rows.some((r) => /^\d/.test(r[1]) || /^(Step|Bank|Fan|Line) /.test(r[1]));
      const f = keep ? <T,>(a: T[]) => a : turn;
      return { a: { id: t.stops[0][0], words: sheet(t.stops[0], t.a), rows: f(col(2)) }, b: { id: t.stops[1][0], words: sheet(t.stops[1], t.b), rows: f(col(3)) }, wrong: t.wrong, got: t.got };
    },
    same: t.same,
    button: t.button ?? "This line doesn't match",
    third: t.third,
    note: {
      place: PLACE[t.stops[1][2]],
      saw: t.saw,
      who: t.sign,
      ask: t.ask,
      log: t.log,
      calls: t.yours ? (["who", "holt", "hour", "leave"] as const).map((id) => ({ id, title: t.yours!.calls[id][0], gain: t.yours!.calls[id][1], cost: id === "leave" ? t.costs.leave[2] : id === "who" ? t.costs.who[1] : t.costs[id] })) : [
        { id: "who", title: `${verb} ${name} yourself`, gain: t.costs.who[0], cost: t.costs.who[1] },
        { id: "holt", title: desk === "holt" ? "Write it up for Holt" : `Write it up, and hand it to ${NAMES[desk]}`, gain: PAPER, cost: t.costs.holt },
        { id: "hour", title: `Give ${theirs(t.who)} an hour`, gain: `If ${they(t.who)} trusts you, ${they(t.who)} writes it up with ${theirs(t.who) === "her" ? "her" : "his"} own name on it. Nothing beats that.`, cost: t.costs.hour },
        { id: "leave", title: t.costs.leave[0], gain: t.costs.leave[1], cost: t.costs.leave[2] },
      ],
      notYou: { who: `You're taking this one to ${NAMES[desk]}.`, holt: `You're taking this one to ${name}.` },
    },
    talk: { told: speak(t.who, t.told), wrote: speak(desk, t.wrote.map((x) => [x])), hour: speak(t.who, t.kept), give: speak(t.who, t.give), lost: speak(t.who, t.lost), left: speak(t.who, t.left.map((x) => [x, "even", "you"])) },
    job: t.job,
    jobAt: t.jobAt ?? `${PLACE[t.room]}, with ${name}`,
    jobLine: t.jobLine,
    later: t.later,
    back: Object.fromEntries(Object.entries(t.back).map(([k, [plant, person]]) => [k, { plant, person }])) as DayKit["back"],
    gone: { spent: t.gone[0], gone: t.gone[1] },
    eves: [...(Object.keys(t.eve) as Evening[]), "mabel", "home"],
    tomorrow: t.tomorrow,
    next: { thing: t.thing, fixed: t.next.fixed, left: t.next.left, own: t.next.own, late: speak(t.who, t.next.late) },
    night: t.night,
    small: { [t.who]: { speaker: name, text: plain(t.small), mood: "tired" } },
    yours: t.yours
      ? {
          tells: Object.fromEntries(Object.entries(t.yours.tells).map(([id, said]) => [id, speak(id as NpcId, said)])) as Record<NpcId, Line[]>,
          missed: { talk: speak(t.who, t.yours.missed.talk), later: t.yours.missed.later, back: { plant: t.yours.missed.back[0], person: t.yours.missed.back[1] }, next: t.yours.missed.next },
        }
      : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Week 1, Tuesday to Thursday, as the same kit (days.ts). Monday has screens of its own.

const FIRST_STOPS: Record<2 | 3 | 4, Stop[]> = {
  2: [["sheet", "the job sheet", "maintenance", "flow-bench"], ["pumps", "the pumps", "maintenance", "flow-rail"], ["locks", "the lock board", "maintenance", "maint"]],
  3: [["survey", "the survey sheet", "engineering", "shuffle"], ["stickers", "the wall stickers", "maintenance", "dose"], ["meter", "the meter", "maintenance", "flow-bench"]],
  4: [["log", "the night log", "control", "shift-log"], ["rota", "the night schedule", "breakroom", "coffee-break"], ["door", "the door list", "corridor", "still-hall"]],
};
const FIRST_WHO: Record<2 | 3 | 4, NpcId> = { 2: "tommy", 3: "marcus", 4: "jordan" };
const FIRST_ROOM: Record<2 | 3 | 4, RoomId> = { 2: "maintenance", 3: "engineering", 4: "breakroom" };

/** The morning after, in week 1. Monday's is here too. */
export const FIRST_NEXT: Record<1 | 2 | 3 | 4, { who: NpcId; next: DayText["next"] & { thing: string } }> = {
  1: {
    who: "elena",
    next: {
      thing: "valve 14",
      fixed: "14-B stayed shut all night. The night log says so, and this time the numbers match.",
      left: ["14-B hissed all night. Somebody has put a towel on the floor under it.", "The towel under 14-B is soaked. There's a second towel.", "14-B has a bucket now. Nobody has written down whose bucket it is.", "The bucket under 14-B needs emptying twice a shift."],
      own: "I saw 14-B open on Monday. I should have told you then.",
      late: [["I wondered why there was a towel.", "even"], ["You're late, and you're still the first person to say it. Walk it down with me now. We'll be quick.", "even"], ["Next time, come find me while it's still small. I'd rather be interrupted.", "soft"]],
    },
  },
  2: {
    who: "tommy",
    next: {
      thing: "the tag on 2A",
      fixed: "2A ran all night under her own name. Tommy said good morning to her before he said it to you.",
      left: ["A night rover read IN SERVICE on 2A and reached for the coupling. He heard her hum and let go.", "Nobody will stand near 2A now, and nobody has said why.", "The tag on 2A has a coffee ring on it. People have started leaning on it."],
      own: "That tag on 2A was wrong on Tuesday, and I knew.",
      late: [["You knew. ...Okay. Okay.", "sharp"], ["I'm not mad at you, boss. I'm mad at the card. Give me a second and I'll be mad at the right thing.", "tired"], ["Let's go and take it down. You read it out, I'll cut the tie.", "even"]],
    },
  },
  3: {
    who: "marcus",
    next: {
      thing: "the sticker on the stair",
      fixed: "Two people came down the north stair this morning, talking. Marcus stopped to listen.",
      left: ["Somebody has put a wet floor sign at the top of the north stair. The floor is dry.", "The north stair has been empty for two days. The long way around is getting crowded."],
      own: "The sticker on the north stair is wrong. It's micro, not milli. I saw it on Wednesday.",
      late: [["It's what? Say it again. With the unit.", "sharp"], ["...Micro. It's micro. I sent forty people the long way around for two days over one letter.", "tired"], ["Thank you. I mean it. I'm going to go and be embarrassed, and then I'm going to go and change it.", "soft"]],
    },
  },
  4: {
    who: "holt",
    next: {
      thing: "the log you signed",
      fixed: "The page about 03:00 went to the morning meeting. Holt read it out, and then he turned to the next one.",
      left: ["Holt read last night's log this morning. He stopped at 03:00, and he looked at your initials for a while."],
      own: "Those are my initials at 03:00. I wasn't there. Nobody was.",
      late: [["Yes. I had wondered when you would come.", "even"], ["Cross it out with one line, so it can still be read. Then write what is true, and today's date.", "even"], ["Thank you. A page with a mistake and a correction on it is worth ten clean ones.", "soft"]],
    },
  },
};

const NO_HOUR = { hour: "" };
function firstKit(day: 2 | 3 | 4): DayKit {
  const who = FIRST_WHO[day];
  const n = D.NOTES[day];
  const nx = FIRST_NEXT[day].next;
  return {
    part: 1,
    day,
    who,
    name: NAMES[who],
    desk: "holt",
    verb: day === 4 ? "Ask" : "Tell",
    room: FIRST_ROOM[day],
    holtRoom: day === 4 ? "control" : "corridor",
    beat: D.BEAT[day],
    scene: day === 2 ? "wing" : day === 3 ? "bench" : "break",
    stops: FIRST_STOPS[day].map(([id, name, room, near]) => ({ id, name, room, near })),
    lists: (seed) => D.dayLists(day, seed),
    same: D.ALL_SAME[day],
    button: day === 2 ? "This tag doesn't match" : "This line doesn't match",
    third: null,
    note: n,
    talk: { told: D.TOLD[day], wrote: D.WROTE[day], left: D.LEFT[day], hour: [], give: [], lost: [] },
    job: null,
    jobAt: "",
    jobLine: day === 2 ? "Lock out 2A with Tommy." : day === 3 ? "Marcus wants a number read to him." : "Put the night in order.",
    later: { ...NO_HOUR, ...D.LATER[day] },
    back: { hour: { plant: "", person: "" }, ...D.BACK[day] },
    gone: D.GONE[day],
    eves: day === 2 ? ["tommy", "mabel", "elena", "home"] : day === 3 ? ["marcus", "tommy", "mabel", "home"] : ["jordan", "elena", "holt", "home"],
    tomorrow: D.TOMORROW[day],
    next: { thing: nx.thing, fixed: nx.fixed, left: nx.left, own: nx.own, late: speak(FIRST_NEXT[day].who, nx.late) },
    night: null,
    small: {},
    yours: null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The shelf

const WEEKS = new Map<number, WeekText>(LATER_WEEKS.map((w) => [w.part, w]));
/**
 * Two kinds of plant stop for fuel and two never do, so a week's words can hold both: "{outage|half-power weekend}" is
 * the water plants' word, then the other two's. Four parts are one for each: pwr, bwr, pebble, msr.
 */
const KINDS: PlantType[] = ["pwr", "bwr", "pebble", "msr"];
export function forPlant(t: string, kind: PlantType): string {
  const k = KINDS.indexOf(kind);
  return t.replace(/\{([^{}]*\|[^{}]*)\}/g, (_, all: string) => {
    const parts = all.split("|");
    return parts.length === 4 ? parts[k] : parts[k < 2 ? 0 : 1];
  });
}
function deep<T>(v: T, kind: PlantType): T {
  if (typeof v === "string") return forPlant(v, kind) as T;
  if (Array.isArray(v)) return v.map((x) => deep(x, kind)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, kind)])) as T;
  return v;
}
const shelf = new Map<string, WeekText>();

const kits = new Map<string, DayKit>();
/** A week after the first, in the words of one kind of plant. Null for week 1 and for saves from before the weeks. */
export function weekText(part: number, kind: PlantType = "pwr"): WeekText | null {
  const w = WEEKS.get(part);
  if (!w) return null;
  const k = `${part}:${kind}`;
  if (!shelf.has(k)) shelf.set(k, deep(w, kind));
  return shelf.get(k)!;
}
/** Monday to Thursday, as the game reads it. Null for Friday, for week 1's Monday, and for saves from before the weeks. */
export function dayKit(part: number, day: number, kind: PlantType = "pwr"): DayKit | null {
  if (day < 1 || day > 4) return null;
  const w = weekText(part, kind);
  if (!w && (part > 1 || day === 1)) return null;
  const k = `${part}:${day}:${kind}`;
  const had = kits.get(k);
  if (had) return had;
  const kit = w ? kitOf(w, day as 1) : firstKit(day as 2);
  kits.set(k, kit);
  return kit;
}
export const fridayBeats = (w: WeekText) => ({
  mabel: beat("mabel", "cafe", w.friday.mabel),
  holt: beat("holt", "threshold-holt", [w.friday.brief[0], ...(w.friday.brief.slice(1) as Two[]).map(two)]),
  who: beat("priya", "core", w.friday.meet),
});

/** An evening with somebody: what you see, then what they say. Mabel has one for each night you spend there. */
export function eveLines(w: WeekText, day: number, who: Evening, nth: number): EveLine[] {
  if (who === "home") return [{ who: null, text: HOME[(w.part + day) % HOME.length] }];
  const asks = WEEK_ASKS[w.part];
  const own = w.days[day as 1]?.eve[who];
  // In quotes, it's somebody who isn't one of the crew: Elena's daughter, at the door.
  if (own) { const text = plain(own[1]); return [{ who: null, text: own[0] }, { who: text.startsWith("“") ? null : who, text, mood: own[2] ?? "warm", ask: asks?.eve[day as 1][who] }]; }
  const n = nth % w.mabels.length, [see, line] = w.mabels[n];
  return [{ who: null, text: see }, { who: "mabel", text: line, mood: "warm", ask: asks?.mabels[n] }];
}
const HOME = [
  "You go home while it's still light. You sleep well.",
  "You go home and cook something. It takes longer than it should, and it's worth it.",
  "You go home. You fall asleep with the light on, and the phone doesn't ring.",
  "You go home by the lake road, with the window down.",
];
