/**
 * Night Watch: the overnight shift at the site, 00:00 to 06:00.
 *
 * One pair of eyes. You watch the board or the cameras, never both, and cameras cost coffee. The board says what is
 * wrong; the cameras say where. Some problems never reach the board at all. You call what is at risk (sites.ts has the
 * five calls), or send Jordan to look, who is always right and always takes fifteen minutes.
 *
 * Nobody calls it: a reading crosses its alarm, and then the problem runs its course. A reactor trip ends the night; a
 * finding costs the grade. Oddities are harmless. Calling one is a false report. Telling them apart is the lesson.
 */
import type { SiteKind } from "../plantLoops";
import { nightPace, type NightPace } from "../frameRate";
import { HARM_POINTS, harmOf, type Harm } from "./harm";
import { siteWatch, type Category, type EventDef, type Oddity, type SiteWatch } from "./sites";

export * from "./sites";

/**
 * Night grade, out of 100. A miss takes 10, 20 or 30 by how bad it was (harm.ts), and each false report 8. The turnover
 * shows the sum. An A also needs one early catch: found before the board knew. A trip or a relief is an F whatever the
 * arithmetic.
 */
export const GRADE_POINTS = { ...HARM_POINTS, falseReport: -8 } as const;
export const GRADE_AT: readonly { letter: GradeLetter; from: number }[] = [
  { letter: "A", from: 95 },
  { letter: "B", from: 85 },
  { letter: "C", from: 70 },
  { letter: "D", from: 60 },
  { letter: "F", from: 0 },
];
export type GradeLetter = "A" | "B" | "C" | "D" | "F";

export function gradeLetter(score: number): GradeLetter {
  return GRADE_AT.find((g) => score >= g.from)?.letter ?? "F";
}

export interface NightPlan {
  name: string;
  /** When each problem begins, in game minutes. */
  starts: number[];
  /** Minutes a board problem stays open. One only a camera shows gets twelve more. */
  window: number;
  /** How many the board cannot see. */
  blind: number;
  oddities: number;
  /** The faintest picture this night may deal. */
  level: 1 | 2 | 3;
  /** Index of a grid problem that takes a feed pump with it (the next one) unless it is called first. */
  chain?: number;
}

/** The kinds of night. They climb by overlap, faint pictures and less time, not only by count. */
const QUIET: NightPlan = { name: "Quiet", starts: [60, 215], window: 80, blind: 1, oddities: 1, level: 1 };
const BUSY: NightPlan = { name: "Busy", starts: [50, 145, 255], window: 72, blind: 1, oddities: 2, level: 2 };
const STACKED: NightPlan = { name: "Stacked", starts: [45, 135, 160, 275], window: 58, blind: 2, oddities: 2, level: 3 };
const LONG: NightPlan = { name: "The long one", starts: [40, 125, 200, 226, 244], window: 50, blind: 2, oddities: 3, level: 3, chain: 2 };
/** The accident takes the last place (pairNight.ts), so there is room around it, and time for all of it to end by six. */
const LAST: NightPlan = { name: "The last one", starts: [55, 150, 250], window: 62, blind: 1, oddities: 2, level: 2 };

/**
 * Four nights in every night week, and the hardest is never the last.
 *
 * The owner, 23 December 2026: "every week should be 4 nights, with the 2nd or 3rd night being the hardest of the week."
 * It is the third in odd parts of the campaign, and the second in even ones, with a busy night after it. Your first week
 * of nights has a gentler hard one: four problems, not five. The last night has fewer and more time for each, because it
 * has the week's accident.
 */
export const hardestNight = (week: number): 2 | 3 => ((Math.max(1, Math.floor(week) || 1) - 1) % 2 === 0 ? 3 : 2);
export const weekOfNights = (week: number): NightPlan[] => (hardestNight(week) === 2 ? [QUIET, LONG, BUSY, LAST] : [QUIET, BUSY, week <= 1 ? STACKED : LONG, LAST]);
export const NIGHTS_A_WEEK = 4;

/** Every kind of night, easiest first. */
export const NIGHTS: NightPlan[] = [QUIET, BUSY, STACKED, LONG];

/** After the rotation: six at once and more, with less and less time. */
export function nightPlan(night: number, week = 1): NightPlan {
  if (night <= NIGHTS_A_WEEK) return weekOfNights(week)[Math.max(0, night - 1)];
  const deep = night - NIGHTS_A_WEEK - 1;
  return {
    name: "Endless",
    starts: deep >= 2 ? [30, 82, 134, 150, 204, 222, 262] : [35, 95, 150, 166, 222, 246],
    window: Math.max(28, 40 - deep * 3),
    blind: 2,
    oddities: 3,
    level: 3,
  };
}

/** Applied when the night is dealt. Relaxed gives more time and more coffee. Nuke does the opposite. */
export function paceMods(pace: NightPace = nightPace()): { time: number; brewEvery: number; drain: number } {
  if (pace === "relaxed") return { time: 1.35, brewEvery: 55, drain: 0.7 };
  if (pace === "nuke") return { time: 0.72, brewEvery: 90, drain: 1.3 };
  return { time: 1, brewEvery: COFFEE.brewEvery, drain: 1 };
}

export const NIGHT_MINUTES = 360;
/** Real seconds for one game minute at 1×: an hour of the night is a minute of yours. */
export const SECONDS_PER_MINUTE = 1;

/** Game minutes from real seconds. Speed is the test hook only; 8 plays eight times faster. */
export function gameMinutes(realSeconds: number, speed = 1): number {
  return (realSeconds * Math.max(0, speed)) / SECONDS_PER_MINUTE;
}

/**
 * Coffee is your attention. Cameras drain it, the board barely does. There is no limit on cups: each gives back `cup`,
 * and the next pot is ready `brewEvery` minutes after you pour. One emergency energy drink unlocks at `canAt`.
 */
export const COFFEE = { max: 100, tablet: 1.6, desk: 0.12, cup: 60, pourMinutes: 4, brewEvery: 75, canAt: 240 };
export const FALSE_REPORT_LIMIT = 3;
/** Jordan's walk, one way. Longer the nights after an accident, when he is on the cleanup as well. */
export const JORDAN_WALK = 15;
/** Minutes after a catch while the same camera is still "already on it". */
const HANDLED = 15;

/** Small deterministic generator so a seed always deals the same night. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

const SITE_SEED: Record<SiteKind, number> = { pwr: 1009, bwr: 2003, pebble: 3001, msr: 4001 };

/** Every plant, night and try deals its own night, so a night stood again is not one you have memorised. */
/** `week` makes week 5's second night a different one from week 1's. Weeks 0 and 1 are the same. */
export function seedFor(site: SiteKind, night: number, attempt = 0, week = 1): number {
  let h = (SITE_SEED[site] * 7919 + night * 104729 + attempt * 1299709 + (Math.max(1, week) - 1) * 15485863) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) % 900000 + 1;
}

export interface ActiveEvent {
  def: EventDef;
  start: number;
  /** Set when called correctly: the crew is on it; readings recover over 8 minutes. */
  caughtAt: number | null;
  /** Called on the first try, before any alarm sounded. */
  early: boolean;
  /** Who found it. */
  by?: "you" | "jordan";
  /** Wrong calls made on the right camera. No strike, but the early catch is gone. */
  tries?: number;
  /** Ran its course. */
  doneAt: number | null;
  /** Came from the day week, not from tonight's draw. */
  fromDays?: boolean;
  /** What you did about it by day, for the turnover (flow/nights.ts). */
  note?: string;
  /** The second half of the week's pair: the one thing that can spill over into the days (aftermath/pairs.ts). */
  spill?: boolean;
  /** On the hardest night: follows from the grid problem unless that is called first. */
  chained?: boolean;
  /** The chain was broken, so this one never happened. */
  prevented?: boolean;
  /** Elena has said the time is running out. */
  warned?: boolean;
}

export interface ActiveOddity {
  def: Oddity;
  start: number;
  end: number;
  /** You called it in. */
  reported?: boolean;
}

export interface Round {
  camera: string;
  start: number;
  end: number;
}

export type Speaker = "jordan" | "tommy" | "elena" | "control" | "gate" | "monitor" | "rover";

export interface RadioLine {
  at: number;
  who: Speaker;
  text: string;
}

export interface Night {
  site: SiteKind;
  night: number;
  plan: NightPlan;
  /** The number that dealt this night. Shown on the turnover so a night can be shared. */
  seed: number;
  watch: SiteWatch;
  minute: number;
  coffee: number;
  /** The minute the next pot is ready. */
  nextPot: number;
  brewEvery: number;
  /** Minutes left while a cup is poured. */
  pouring: number;
  /** Emergency energy drinks left. */
  cans: number;
  tablet: boolean;
  camera: string;
  events: ActiveEvent[];
  oddities: ActiveOddity[];
  falseReports: number;
  findings: number;
  log: string[];
  /** Things said to you tonight: replies to calls, Jordan's walks, Elena's warnings. */
  said: RadioLine[];
  /** Where Jordan has been sent, and when he gets there. */
  jordan: { camera: string; at: number } | null;
  /** Where he last looked, so the camera can still show him. */
  jordanAt: { camera: string; from: number; to: number } | null;
  /** Jordan's own rounds: who is on which camera, when. Calling him in is a false report. */
  rounds: Round[];
  /** Left over from an accident on an earlier night (aftermath/model.ts). */
  after: { closed: string | null; walk: number; alone: boolean };
  /** Every look at a camera, in order. Lowering the tablet ends a look. */
  gaze: { camera: string; from: number; to: number }[];
  looking: boolean;
  /** How long the current camera has been up, in game minutes. */
  streak: number;
  streakCam: string;
  /** A replay does not move trust or grade flags. */
  replay: boolean;
  /** Coffee drain against the standard night. Set when the night is dealt. */
  drain: number;
  /** Extra radio lines from the day week, spoken at a minute. */
  carriedRadio: RadioLine[];
  /** Elena's turnover is the short set when the day log was hidden. */
  curt: boolean;
  /** Jordan's radio voice, from how the week ended. */
  voice: "plain" | "warm" | "terse";
  /** The last night of this rotation. */
  lastNight: number;
  /** "trip" or "relieved" ends early; "dawn" is a survived night. */
  over: null | { why: "dawn" | "trip" | "relieved"; at: number; cause?: string };
}

export const isBlind = (def: EventDef): boolean => Object.keys(def.effect).length === 0;

/** Set the time a problem stays open. It must be fully visible well before the time runs out. */
export function timed(def: EventDef, window: number): EventDef {
  const escalate = Math.round(isBlind(def) ? window + 12 : window);
  return { ...def, escalate, develop: Math.max(1, Math.min(def.develop, Math.round(escalate * 0.55))) };
}

export function dealt(def: EventDef, start: number, extra: Partial<ActiveEvent> = {}): ActiveEvent {
  return { def, start, caughtAt: null, early: false, doneAt: null, ...extra };
}

/** The three cameras that differ from plant to plant. */
const OWN = new Set(["core", "pzr", "steamline"]);

/**
 * Tonight's problems. Each gets its own camera, so two can never hide each other. Problems in `avoid` (dealt on earlier
 * nights) come back only when nothing else fits.
 */
function deal(watch: SiteWatch, plan: NightPlan, window: number, r: () => number, avoid: readonly string[], closed: string | null = null, reserve: readonly string[] = []): ActiveEvent[] {
  const pick = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  for (let attempt = 0; attempt < 60; attempt++) {
    const used = new Set<string>(closed ? [closed] : []);
    const calls: Partial<Record<Category, number>> = {};
    const take = (ok: (d: EventDef) => boolean): EventDef | null => {
      const fits = watch.events.filter((d) => ok(d) && !reserve.includes(d.id) && d.level <= plan.level && !used.has(d.camera));
      const fresh = fits.filter((d) => !avoid.includes(d.id));
      const mixed = fresh.filter((d) => (calls[d.accept[0]] ?? 0) < 2);
      const from = mixed.length ? mixed : fresh.length ? fresh : fits;
      if (!from.length) return null;
      const d = pick(from);
      used.add(d.camera);
      calls[d.accept[0]] = (calls[d.accept[0]] ?? 0) + 1;
      return d;
    };
    const chain = plan.chain;
    const grid = chain === undefined ? null : take((d) => d.id === "yard-arc" || d.id === "line-down");
    // The pump goes with the grid, unless the turbine deck is roped off from an earlier try.
    const pump = chain === undefined || closed === "turbine" ? null : take((d) => d.id === "feed-pump") ?? watch.events.find((d) => d.id === "feed-pump")!;
    if (pump) used.add(pump.camera);
    const free = plan.starts.map((_, i) => i).filter((i) => chain === undefined || (i !== chain && i !== chain + 1));
    const blindAt = new Set<number>();
    while (blindAt.size < Math.min(plan.blind, free.length)) blindAt.add(pick(free));
    const picked = new Map<number, EventDef>();
    // Camera-only problems live on few cameras, so they choose first.
    const order = [...free].sort((a, b) => Number(blindAt.has(b)) - Number(blindAt.has(a)) || a - b);
    let whole = true;
    for (const i of order) {
      const board = (x: EventDef) => !isBlind(x);
      // The first board problem is one only this kind of plant can have.
      const own = !blindAt.has(i) && ![...picked.values()].some((x) => OWN.has(x.camera)) ? take((x) => board(x) && OWN.has(x.camera)) : null;
      const d = own ?? take(blindAt.has(i) ? isBlind : board) ?? take(() => true);
      if (d) picked.set(i, d);
      else whole = false;
    }
    if (!whole && attempt < 59) continue;
    const out: ActiveEvent[] = [];
    plan.starts.forEach((s, i) => {
      const jitter = Math.floor(r() * 12) - 6;
      if (chain !== undefined && i === chain && grid) out.push(dealt(timed(grid, window), s));
      else if (chain !== undefined && i === chain + 1 && pump) out.push(dealt(timed(pump, window), s, { chained: !!grid }));
      else if (picked.has(i)) out.push(dealt(timed(picked.get(i)!, window), s + jitter));
    });
    return out;
  }
  return [];
}

/** Harmless things, never on a camera while a real problem is on it. */
function dealOddities(watch: SiteWatch, events: ActiveEvent[], count: number, r: () => number, closed: string | null): ActiveOddity[] {
  const pool = watch.oddities.filter((o) => o.camera !== closed);
  const out: ActiveOddity[] = [];
  let from = 18;
  while (out.length < count && pool.length) {
    const def = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const start = from + Math.floor(r() * 50);
    const end = start + 40;
    if (events.some((e) => e.def.camera === def.camera && start < e.start + e.def.escalate + 10 && end > e.start - 5)) continue;
    if (out.some((o) => o.def.camera === def.camera)) continue;
    out.push({ def, start, end });
    from += 95;
  }
  return out;
}

/** The rover walks the plant twice a night, along the same route, a camera at a time. */
const ROUTE = ["turbine", "aux", "pool", "core", "pzr", "steamline", "intake", "yard"];
export const ROVER = "Jordan";
/** Elena's van: headlights on the yard camera before six. */
export const VAN_AT = 345;

export function roundsFor(r: () => number, watch: SiteWatch): Round[] {
  const out: Round[] = [];
  for (const start of [60 + Math.round(r() * 20), 210 + Math.round(r() * 20)]) {
    let t = start;
    for (const camera of ROUTE) {
      if (watch.cameras.find((c) => c.id === camera)?.sealed) continue;
      const dur = 6 + Math.round(r() * 4);
      out.push({ camera, start: t, end: t + dur });
      t += dur + 3;
    }
  }
  return out;
}

/** Jordan, when the week ended well. */
export const JORDAN_WARM = [
  "Evening, control. Yard lights are on. Starting at the turbine.",
  "Aux corridor's quiet. Door latches look shut from here.",
  "Pool deck's dry. Walking the rail, slowly. Hi, camera.",
  "Halfway round. Kettle's on in the break room, if you want me to bring some.",
  "It's three in the morning and I just thanked a pump.",
  "The fish at the intake are being weird again.",
  "Switchyard's dark except the sodium lamp. I love that lamp.",
  "Back at the turbine. Thanks for watching my back tonight.",
];

/** Jordan, when the week ended badly: polite, short, and keeping his own log (docs/characters.md). */
export const JORDAN_TERSE = [
  "Starting rounds.",
  "Turbine deck, walked.",
  "Aux corridor, walked.",
  "Pool deck, walked.",
  "Logged it myself.",
  "Steam side, walked.",
  "Intake, walked.",
  "Yard. Done. Writing my own log tonight.",
];

/** A camera's name in the middle of a sentence: "containment, pump 1A". */
const inText = (name: string) => name[0].toLowerCase() + name.slice(1);
const WHO: Record<Speaker, string> = { jordan: "Jordan", tommy: "Tommy", elena: "Elena", control: "Control", gate: "Gate", monitor: "Plant Monitor", rover: "Rover two" };

/** Everything heard so far, oldest first, whoever said it. */
export function radioLog(n: Night): RadioLine[] {
  const lines: RadioLine[] = [{ at: 0, who: "control", text: "Night watch on station." }];
  if (n.after.alone) {
    lines.push({ at: 1, who: "tommy", text: "It's Tommy tonight. I've got the whole floor, so I'll walk for a call. I won't walk for a hunch." });
  } else if (n.voice === "plain") {
    let last = -100;
    for (const rd of n.rounds) {
      if (rd.start > n.minute) break;
      if (rd.start - last > 30) lines.push({ at: rd.start, who: "jordan", text: "Starting my rounds." });
      last = rd.start;
    }
  } else {
    const set = n.voice === "warm" ? JORDAN_WARM : JORDAN_TERSE;
    set.forEach((text, i) => {
      const at = 20 + i * 40;
      if (n.minute >= at) lines.push({ at, who: "jordan", text });
    });
  }
  const tip = n.night === 1 ? n.events.find((e) => isBlind(e.def) && !e.fromDays) : undefined;
  if (tip && n.minute >= tip.start + 6) {
    lines.push({ at: tip.start + 6, who: "jordan", text: `Something at the ${inText(cameraName(n, tip.def.camera))} looked wrong on my way past. Can you check the camera?` });
  }
  for (const line of n.carriedRadio) if (n.minute >= line.at) lines.push(line);
  for (const line of n.said) lines.push(line);
  if (n.after.closed) lines.push({ at: 1, who: "jordan", text: `The ${inText(cameraName(n, n.after.closed))} is roped off. The cleanup crew has it, so skip that camera. I'm helping them. Give me ${n.after.walk} minutes for anything else.` });
  if (n.minute >= VAN_AT) lines.push({ at: VAN_AT, who: "gate", text: "Day shift supervisor on site." });
  // Jordan is off: whatever he would have said on the radio, Tommy says.
  const voiced = n.after.alone ? lines.map((l) => (l.who === "jordan" ? { ...l, who: "tommy" as const } : l)) : lines;
  return voiced.map((l, i) => ({ l, i })).sort((a, b) => a.l.at - b.l.at || a.i - b.i).map((x) => x.l);
}

export function radio(n: Night): string[] {
  return radioLog(n).map((l) => `${clock(l.at)} ${WHO[l.who]}: ${l.text}`);
}

function say(n: Night, who: Speaker, text: string) {
  n.said.push({ at: n.minute, who, text });
}

/** One night's seed, consumed by the next newNight. Test hook only. Never a button. */
let pendingSeed: number | null = null;
export function setNextNightSeed(seed: number | null) {
  pendingSeed = seed;
}

/** What the nights before this one dealt on a first try, newest first, so the rotation keeps showing new things. */
function dealtBefore(watch: SiteWatch, site: SiteKind, night: number, week: number, reserve: readonly string[]): string[] {
  let seen: string[] = [];
  for (let k = Math.max(1, night - 4); k < night; k++) {
    const plan = nightPlan(k, week);
    const ids = k === 1 && week <= 1 ? ["lhra-door", "feed-pump"] : deal(watch, plan, plan.window, rng(seedFor(site, k, 0, week)), seen, null, reserve).map((e) => e.def.id);
    seen = [...ids, ...seen].slice(0, 12);
  }
  return seen;
}

/**
 * Deal a night. `attempt` counts the times this night has already been stood: the first night of all teaches, once.
 * `story`: the week it belongs to, and the problems its nights must not deal by chance (aftermath/pairs.ts reservedFor).
 */
export function newNight(
  site: SiteKind,
  night: number,
  seed?: number,
  attempt = 0,
  after: Night["after"] = { closed: null, walk: JORDAN_WALK, alone: false },
  story: { week: number; reserve: readonly string[] } = { week: 1, reserve: [] },
): Night {
  const use = pendingSeed ?? seed ?? seedFor(site, night, attempt, story.week);
  pendingSeed = null;
  const watch = siteWatch(site);
  const plan = nightPlan(night, story.week);
  const pace = paceMods();
  const window = plan.window * pace.time;
  const r = rng(use);
  let events = deal(watch, plan, window, r, dealtBefore(watch, site, night, story.week, story.reserve), after.closed, story.reserve);
  let oddities = dealOddities(watch, events, plan.oddities, r, after.closed);
  if (night === 1 && attempt === 0 && story.week <= 1) {
    // One door only a camera can see, one pump the board can feel, one gull that means nothing.
    const def = (id: string) => watch.events.find((e) => e.id === id)!;
    const gull = watch.oddities.find((o) => o.id === "gull")!;
    events = [dealt(timed(def("lhra-door"), window), plan.starts[0]), dealt(timed(def("feed-pump"), window), plan.starts[1])];
    oddities = [{ def: gull, start: 15, end: 58 }];
  }
  return {
    site,
    night,
    plan,
    seed: use,
    watch,
    minute: 0,
    coffee: COFFEE.max,
    nextPot: 0,
    brewEvery: pace.brewEvery,
    pouring: 0,
    cans: 1,
    tablet: false,
    camera: "turbine",
    events,
    oddities,
    falseReports: 0,
    findings: 0,
    log: [],
    said: [],
    jordan: null,
    jordanAt: null,
    rounds: after.alone ? [] : roundsFor(rng(use * 31 + 7), watch).filter((x) => x.camera !== after.closed),
    after,
    gaze: [],
    looking: false,
    streak: 0,
    streakCam: "turbine",
    replay: false,
    drain: pace.drain,
    carriedRadio: [],
    curt: false,
    voice: "plain",
    lastNight: NIGHTS_A_WEEK,
    over: null,
  };
}

/** How far an event has developed, 0 to 1, and back to 0 over 8 minutes once caught. */
export function development(e: ActiveEvent, minute: number): number {
  if (minute < e.start || e.prevented) return 0;
  const up = Math.min(1, (minute - e.start) / Math.max(1, e.def.develop));
  if (e.caughtAt === null) return up;
  const atCatch = Math.min(1, (e.caughtAt - e.start) / Math.max(1, e.def.develop));
  return Math.max(0, atCatch * (1 - (minute - e.caughtAt) / 8));
}

/** Readings now. Small steady drift so the board never looks frozen. */
export function readings(n: Night): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of n.watch.metrics) {
    const span = m.id === "power" ? 14 : m.hi - m.lo;
    out[m.id] = m.base + Math.sin(n.minute * 0.37 + m.id.length * 1.7) * (m.ratio ? 0.04 : span * 0.02);
  }
  for (const e of n.events) {
    const d = development(e, n.minute);
    if (!d) continue;
    for (const [id, delta] of Object.entries(e.def.effect)) if (id in out) out[id] += delta * d;
  }
  for (const m of n.watch.metrics) if (m.ratio) out[m.id] = Math.max(0, out[m.id]);
  if (n.over?.why === "trip") out.power = 0;
  return out;
}

/** Readings outside their band. */
export function alarms(n: Night, r = readings(n)): string[] {
  return n.watch.metrics.filter((m) => r[m.id] < m.lo || r[m.id] > m.hi).map((m) => m.id);
}

/** Started, not called, not run its course. */
export function isLive(n: Night, e: ActiveEvent): boolean {
  return n.minute >= e.start && e.caughtAt === null && e.doneAt === null && !e.prevented;
}

/** The event (if any) live on a camera now. */
export function liveOn(n: Night, camera: string): ActiveEvent | null {
  return n.events.find((e) => e.def.camera === camera && isLive(n, e)) ?? null;
}

export function oddityOn(n: Night, camera: string): ActiveOddity | null {
  return n.oddities.find((o) => o.def.camera === camera && n.minute >= o.start && n.minute < o.end) ?? null;
}

/** Does this event have a window lit on the board? */
export function onBoard(n: Night, e: ActiveEvent, lit = alarms(n)): boolean {
  return Object.keys(e.def.effect).some((id) => lit.includes(id));
}

/** Picture layers for a camera now, each "name:strength". */
export function visualsOn(n: Night, camera: string): string[] {
  const v: string[] = [];
  for (const e of n.events) {
    if (e.def.camera !== camera) continue;
    const d = development(e, n.minute);
    if (d <= 0) continue;
    // A new problem is there to be seen at once, then grows. One being fixed fades out.
    const show = e.caughtAt !== null ? Math.min(1, d) : isBlind(e.def) ? 1 : Math.max(0.45, Math.min(1, d * 1.4));
    v.push(`${e.def.visual}:${show.toFixed(3)}`);
  }
  const o = oddityOn(n, camera);
  if (o) v.push(`${o.def.visual}:1`);
  if (n.jordanAt && n.jordanAt.camera === camera && n.minute >= n.jordanAt.from && n.minute < n.jordanAt.to) {
    v.push(`rover:${((n.minute - n.jordanAt.from) / (n.jordanAt.to - n.jordanAt.from)).toFixed(3)}`);
  } else if (!n.jordan && !liveOn(n, camera)) {
    // On his rounds he keeps clear of trouble, so nobody strolls past a broken pump.
    const rd = n.rounds.find((x) => x.camera === camera && n.minute >= x.start && n.minute < x.end);
    if (rd) v.push(`rover:${((n.minute - rd.start) / (rd.end - rd.start)).toFixed(3)}`);
  }
  if (camera === "yard" && n.minute >= VAN_AT) v.push(`van:${Math.min(1, (n.minute - VAN_AT) / 12).toFixed(3)}`);
  return v;
}

export type ReportResult =
  | { ok: true; event: ActiveEvent; early: boolean }
  | { ok: false; reason: "nothing" | "logged" | "wrong-call" };

/** Elena takes the chair. Anything already on a camera and still open is a miss. The night is an F. */
export function relieve(n: Night) {
  if (n.over) return;
  for (const e of n.events) {
    if (!isLive(n, e)) continue;
    e.doneAt = n.minute;
    if (e.def.consequence === "finding") n.findings += 1;
  }
  n.tablet = false;
  n.over = { why: "relieved", at: n.minute };
}

/** Mark a problem caught. Calling the grid problem in time keeps the feed pump that hangs off it. */
function handle(n: Night, e: ActiveEvent, by: "you" | "jordan"): string {
  // Early: before any of its readings had crossed an alarm, and with the first call.
  e.early = !onBoard(n, e) && !e.tries;
  e.caughtAt = n.minute;
  e.by = by;
  n.log.push(`${clock(n.minute)} ${e.def.log}`);
  if (e.def.camera !== "yard") return "";
  const next = n.events.find((x) => x.chained && !x.prevented && n.minute < x.start);
  if (!next) return "";
  next.prevented = true;
  n.log.push(`${clock(n.minute)} Grid held. Feed pump B stayed on.`);
  return " You got the grid steady before it took a feed pump.";
}

/** Call what is at risk on the camera being watched. */
export function report(n: Night, call: Category): ReportResult {
  if (n.over) return { ok: false, reason: "nothing" };
  if (n.camera === n.after.closed) {
    say(n, "jordan", "That's ours already. The cleanup crew is standing in it.");
    return { ok: false, reason: "logged" };
  }
  const here = n.events.filter((e) => e.def.camera === n.camera && isLive(n, e));
  const hit = here.find((e) => e.def.accept.includes(call));
  if (hit) {
    const more = handle(n, hit, "you");
    say(n, "jordan", `Right call. ${hit.def.why}${more}`);
    return { ok: true, event: hit, early: hit.early };
  }
  if (here.length) {
    here[0].tries = (here[0].tries ?? 0) + 1;
    say(n, "jordan", `Right camera. I see ${here[0].def.look}. What does that put at risk? No strike. Call it again.`);
    return { ok: false, reason: "wrong-call" };
  }
  if (n.events.some((e) => e.def.camera === n.camera && e.caughtAt !== null && n.minute - e.caughtAt <= HANDLED)) {
    say(n, "jordan", "Already on it.");
    return { ok: false, reason: "logged" };
  }
  const odd = oddityOn(n, n.camera);
  if (odd) odd.reported = true;
  n.falseReports += 1;
  n.log.push(`${clock(n.minute)} False report from the ${inText(cameraName(n, n.camera))}${odd ? `: ${odd.def.name}` : ""}.`);
  if (n.falseReports >= FALSE_REPORT_LIMIT) relieve(n);
  else say(n, "jordan", `${odd ? odd.def.say : "I looked. Nothing here puts anything at risk."} That one goes down as a false report.`);
  return { ok: false, reason: "nothing" };
}

/** Send Jordan to look at a camera. One at a time, fifteen minutes, never wrong. */
export function sendJordan(n: Night, camera = n.camera): boolean {
  if (n.over || n.jordan || n.after.alone) return false;
  n.jordan = { camera, at: n.minute + n.after.walk };
  const sealed = n.watch.cameras.find((c) => c.id === camera)?.sealed;
  say(n, "jordan", `Walking to the ${inText(cameraName(n, camera))}.${sealed ? " Nobody goes inside with it running, but there's a panel at the door." : ""} ${n.after.walk > JORDAN_WALK ? "Twenty-five minutes, with the cleanup." : "Fifteen minutes."}`);
  return true;
}

function jordanArrives(n: Night) {
  const camera = n.jordan!.camera;
  n.jordan = null;
  const cam = n.watch.cameras.find((c) => c.id === camera);
  if (!cam?.sealed) n.jordanAt = { camera, from: n.minute - 2, to: n.minute + 6 };
  const e = liveOn(n, camera);
  if (e) {
    const more = handle(n, e, "jordan");
    say(n, "jordan", `I see ${e.def.look}. It's real. ${e.def.why}${more}`);
    return;
  }
  const o = oddityOn(n, camera);
  say(n, "jordan", o ? `${o.def.say} Nothing wrong here.` : `${cam?.name ?? "It"} is fine. I checked all of it.`);
}

/** Advance the night by dt game minutes. */
export function tick(n: Night, dt: number): void {
  if (n.over) return;
  n.minute = Math.min(NIGHT_MINUTES, n.minute + dt);
  if (n.pouring > 0) {
    n.pouring = Math.max(0, n.pouring - dt);
    n.tablet = false;
    if (n.pouring === 0) n.coffee = Math.min(COFFEE.max, n.coffee + COFFEE.cup);
  } else {
    n.coffee = Math.max(0, n.coffee - (n.tablet ? COFFEE.tablet : COFFEE.desk) * (n.drain || 1) * dt);
    if (n.coffee === 0) n.tablet = false;
  }
  if (n.tablet) {
    const open = n.gaze[n.gaze.length - 1];
    if (!n.looking || !open || open.camera !== n.camera) n.gaze.push({ camera: n.camera, from: n.minute - dt, to: n.minute });
    else open.to = n.minute;
    n.looking = true;
    if (n.streakCam === n.camera) n.streak += dt;
    else {
      n.streakCam = n.camera;
      n.streak = dt;
    }
  } else {
    n.looking = false;
    n.streak = 0;
  }
  if (n.jordan && n.minute >= n.jordan.at) jordanArrives(n);
  for (const e of n.events) {
    if (!isLive(n, e)) continue;
    if (!e.warned && !isBlind(e.def) && n.minute > e.start + e.def.escalate * 0.65 && onBoard(n, e)) {
      e.warned = true;
      const lit = alarms(n).find((id) => id in e.def.effect);
      const label = n.watch.metrics.find((m) => m.id === lit)?.label.toLowerCase();
      say(n, "elena", `That ${label} alarm is still in. We don't have long.`);
    }
    if (n.minute < e.start + e.def.escalate) continue;
    e.doneAt = n.minute;
    if (e.def.consequence === "trip") {
      n.log.push(`${clock(n.minute)} REACTOR TRIP. ${e.def.title}, never called.`);
      n.tablet = false;
      n.over = { why: "trip", at: n.minute, cause: e.def.title };
      return;
    }
    n.findings += 1;
    n.log.push(`${clock(n.minute)} ${e.def.title}: ran its course, never called.`);
  }
  if (n.minute >= NIGHT_MINUTES) {
    n.tablet = false;
    n.over = { why: "dawn", at: NIGHT_MINUTES };
  }
}

export function potReady(n: Night): boolean {
  return !n.over && n.pouring === 0 && n.minute >= n.nextPot;
}

/** Pour a cup. No limit on cups; the next pot takes time. */
export function brew(n: Night): boolean {
  if (!potReady(n)) return false;
  n.pouring = COFFEE.pourMinutes;
  n.nextPot = n.minute + n.brewEvery;
  n.tablet = false;
  return true;
}

export function canReady(n: Night): boolean {
  return !n.over && n.cans > 0 && n.minute >= COFFEE.canAt;
}

/** The emergency energy drink: full, at once, one a night, from 04:00. */
export function drinkCan(n: Night): boolean {
  if (!canReady(n)) return false;
  n.cans -= 1;
  n.coffee = COFFEE.max;
  say(n, "jordan", "That was the emergency can. I saw nothing.");
  return true;
}

export function setTablet(n: Night, up: boolean): boolean {
  if (n.over || (up && (n.pouring > 0 || n.coffee <= 0))) return false;
  n.tablet = up;
  if (!up) n.looking = false;
  return true;
}

/** 0 before four minutes on one feed, 1 after ten. The picture loses at most 15% contrast. */
export function fatigueOf(n: Night): number {
  if (n.streak <= 4) return 0;
  return Math.min(1, (n.streak - 4) / 6);
}

/** How many times this camera was watched at or after a minute. A look already going counts. */
export function looksAfter(n: Night, camera: string, minute: number): number {
  return n.gaze.filter((g) => g.camera === camera && g.to > minute + 0.05).length;
}

export function cameraName(n: Night, id: string): string {
  return n.watch.cameras.find((c) => c.id === id)?.name ?? id;
}

export function clock(minute: number): string {
  const m = Math.floor(minute);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export interface Score {
  caught: number;
  early: number;
  missed: number;
  findings: number;
  falseReports: number;
  survived: boolean;
}

export function score(n: Night): Score {
  const caught = n.events.filter((e) => e.caughtAt !== null);
  return {
    caught: caught.length,
    early: caught.filter((e) => e.early).length,
    missed: n.events.filter((e) => e.doneAt !== null).length,
    findings: n.findings,
    falseReports: n.falseReports,
    survived: n.over?.why === "dawn",
  };
}

export interface GradeRow {
  what: string;
  harm: Harm | null;
  points: number;
}

/** What came off the hundred, one line each. */
export function gradeSum(n: Night): GradeRow[] {
  const rows: GradeRow[] = n.events
    .filter((e) => e.doneAt !== null)
    .map((e) => ({ what: e.def.title, harm: harmOf(e.def.id, e.spill), points: HARM_POINTS[harmOf(e.def.id, e.spill)] }));
  if (n.falseReports) rows.push({ what: `False reports, ${n.falseReports}`, harm: null, points: n.falseReports * GRADE_POINTS.falseReport });
  return rows;
}

/** Points, then a letter. A trip or a relief fails the night outright. */
export function grade(n: Night): { points: number; letter: GradeLetter } {
  if (n.over?.why === "trip" || n.over?.why === "relieved") return { points: 0, letter: "F" };
  const points = Math.max(0, gradeSum(n).reduce((sum, r) => sum + r.points, 100));
  const letter = gradeLetter(points);
  return { points, letter: letter === "A" && score(n).early === 0 ? "B" : letter };
}
