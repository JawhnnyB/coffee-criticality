/**
 * The floor's culture, from what the player does, and the floor's k.
 *
 * The owner, 25 November 2026: the culture and the way people talk to each other should change with every choice,
 * toward more trust or toward more calling each other out, and show fear, respect and distrust.
 *
 * The owner, 27 December 2026: "the perfect K-eff is 1.0000 so we should make it easier to stay steady and keep it
 * without seeing something and saying nothing or lying. Because we need it to be balanced it can't reach exponential
 * growth. We need a balance of nice and harsh personality."
 *
 * So k is a balance, and 1.000 is the middle of it:
 *   - Being straight with people heats it (criticality). Too much, and it spreads faster than anybody can cool it.
 *   - Being kind to people cools it (coffee). Too much, and nobody says the hard thing.
 *   - Hiding something shuts it down, and it stays down until you say it.
 *   - It comes halfway back to 1.000 overnight, the way a reactor's own feedback holds it.
 *   - It can't run away. At 1.006 Mabel stops it, the way a reactor trips.
 *
 * Five cultures, read off the same number, so what people say and what k says can't disagree:
 *   guarded   near 1.000, but nobody's sure of each other yet (where a first week starts)
 *   respect   near 1.000, and it has been for a while: people call each other out because they trust each other
 *   comfort   well below: everyone's kind, and nobody says the hard thing
 *   distrust  well above: calling out becomes blame, and people keep receipts
 *   fear      things hidden: heads down, nobody says it
 */
export type Culture = "guarded" | "respect" | "comfort" | "distrust" | "fear";

export const CULTURE_INFO: Record<Culture, { name: string; line: string }> = {
  guarded: { name: "Guarded", line: "Nobody's sure of each other yet. People are polite and careful." },
  respect: { name: "Respect", line: "People call each other out because they trust each other. It lands, and nobody holds a grudge." },
  comfort: { name: "Comfort", line: "Everyone's kind. Nobody says the hard thing. It feels good, and that's the danger." },
  distrust: { name: "Distrust", line: "People say what's wrong, but as blame. Everyone keeps receipts." },
  fear: { name: "Fear", line: "Heads down. Things go unsaid, and people go quiet when someone walks in." },
};

/**
 * What each choice says about the floor you're building. Choice ids are the ones in content.ts,
 * socialScenes.ts and floorTalks.ts; sim's pickChoice records each as a "choice:<id>" flag.
 * t: kind, c: straight. A choice moves k by the difference, so one that is both doesn't push it either way.
 * Choices not listed lean neither way.
 */
export const CHOICE_AXES: Record<string, { t?: number; c?: number }> = {
  // First meetings and everyday talk.
  "mabel-sit": { t: 1 },
  // The flow (flow/model.ts): how you told someone, and who you spent the evening with.
  "flow-told": { c: 1 },
  "flow-wrote": { c: 2 },
  "flow-eve-mabel": { t: 1 },
  "flow-eve-elena": { t: 1 },
  "flow-eve-holt": { t: 1 },
  "mabel-catch": { c: 1 },
  "holt-line": { c: 1 },
  "holt-later": { c: -1 },
  "elena-seat": { t: 1 },
  "elena-whose": { t: 1 },
  "tommy-four": { c: 1 },
  "tommy-leave": { c: -1 },
  "marcus-forty": { c: 1 },
  "priya-walk": { t: 1, c: 1 },
  "priya-sheet": { c: -1 },
  "jordan-out": { c: 1 },
  "jordan-quiet": { c: -1 },
  "jordan-say": { c: 1 },
  // Trust scenes.
  "soc-mabel-1a": { t: 1 },
  "soc-mabel-2a": { t: 1, c: 1 },
  "soc-mabel-2b": { c: -1 },
  "soc-mabel-3a": { c: 1 },
  "soc-holt-1a": { c: 1 },
  "soc-holt-3b": { c: 1 },
  "soc-elena-1a": { t: 1, c: 1 },
  "soc-elena-1b": { t: -1 },
  "soc-elena-2a": { t: 2 },
  "soc-elena-3a": { c: 1 },
  "soc-elena-3b": { t: 1 },
  "soc-tommy-1a": { c: 1 },
  "soc-tommy-2a": { t: 1 },
  "soc-tommy-3a": { t: 1 },
  "soc-marcus-1a": { c: 1 },
  "soc-marcus-2a": { c: 2 },
  "soc-marcus-2b": { t: 1, c: -2 },
  "soc-marcus-3a": { t: 1, c: 1 },
  "soc-priya-1a": { t: 1 },
  "soc-jordan-1a": { c: 1 },
  "soc-jordan-2a": { t: 2 },
  "soc-jordan-3a": { t: 1 },
  // Owning up, or not (crewMoments.ts), and the first half of a pair (aftermath/words.ts). These counted for nothing until
  // the owner asked what raises and lowers k (27 December 2026).
  "mom-valve-hid-a": { t: 1, c: 1 },
  "mom-valve-hid-b": { t: -1, c: -1 },
  "mom-tag-moved-a": { t: 1, c: 1 },
  "mom-tag-moved-b": { t: -1, c: -1 },
  "mom-jordan-distance-a": { t: 1, c: 1 },
  "mom-jordan-distance-b": { t: -1 },
  "mom-marcus-check-a": { c: 1 },
  "pair-speak": { c: 1 },
  "pair-let": { c: -1 },
};

/** Floor-talk choices: every "-t" backs someone up, every "-c" names the problem. */
function floorChoice(id: string): { t?: number; c?: number } | null {
  if (!id.startsWith("floor-")) return null;
  if (id.endsWith("-t")) return { t: 1 };
  if (id.endsWith("-c")) return { c: 1 };
  return null;
}

export interface CultureInput {
  flags: Record<string, boolean>;
  reports: number;
  catches: number;
  hides: number;
}

// How you handled each day's problem, and who you spent the evening with. Telling somebody to their face is straight and
// kind, so it's only a little warm. Writing it up goes over their head. Giving them an hour leaves it to them: no push.
for (const d of [2, 3, 4]) {
  CHOICE_AXES[`flow-told-${d}`] = { c: 1 };
  CHOICE_AXES[`flow-wrote-${d}`] = { c: 2 };
}
for (const who of ["mabel", "elena", "holt", "tommy", "marcus", "jordan", "priya"]) for (const d of ["", "-2", "-3", "-4"]) CHOICE_AXES[`flow-eve-${who}${d}`] = { t: 1 };

/** Saying it wasn't you when it was, or owning up. Not a matter of kind or straight. */
const TRUTH: Record<string, number> = { "mom-valve-hid-a": 2, "mom-valve-hid-b": -3, "mom-tag-moved-a": 2, "mom-tag-moved-b": -3, "mom-jordan-distance-a": 1, "mom-jordan-distance-b": -1 };

/** What one choice is, or null when it leans neither way. */
export const choiceAxes = (id: string): { t?: number; c?: number } | null => CHOICE_AXES[id] ?? floorChoice(id);
/** What one choice does to k, in steps of 0.001. */
export const pushOf = (id: string): number => {
  if (id in TRUTH) return TRUTH[id];
  const w = choiceAxes(id);
  return w ? (w.c ?? 0) - (w.t ?? 0) : 0;
};

type Flags = Record<string, boolean>;
export const FLOOR = {
  /** One step of k. */
  step: 0.001,
  /** This close to 1.000 is steady. */
  band: 1,
  /** From here people start to act differently. */
  far: 3,
  /** Mabel stops it here. A uranium core runs away at about 1.0065, when the delayed neutrons can't hold it back. */
  trip: 6,
  /** Where it is after she has. */
  after: -2,
  /** What hiding something does. You get all of it back when you say it. */
  hide: -4,
  /** Mornings in a row that start steady before people trust it. */
  days: 2,
  lo: -12,
} as const;
/** Colt's floor holds itself better: that's what a good boss does. It settles twice as far, and starts with a day behind it. */
const COLT = { hide: -3, days: 1, hides: 3 } as const;
const colt = (flags: Flags): boolean => !!flags["plant:colt"];

const BASE = "flow:base:";
const DAWN = "flow:dawn:";
const HAD = "flow:had:";
const TRIP = "flow:trip:";
const counts = (k: string): boolean => k.startsWith("gift:") || (k.startsWith("choice:") && pushOf(k.slice(7)) !== 0);
const num = (flags: Flags, prefix: string): number | null => {
  const k = Object.keys(flags).find((x) => flags[x] && x.startsWith(prefix));
  return k ? Number(k.slice(prefix.length)) : null;
};

/** Everything done this week, added up, with no memory and no limits. */
export function rawPush(s: CultureInput): number {
  let x = s.hides * (colt(s.flags) ? COLT.hide : FLOOR.hide);
  for (const k of Object.keys(s.flags)) if (s.flags[k]) x += k.startsWith("gift:") ? -1 : k.startsWith("choice:") ? pushOf(k.slice(7)) : 0;
  return x;
}

/** Where the week began, in steps from 1.000, and how many mornings it had been steady. */
export function weekStart(flags: Flags): { x: number; days: number } {
  const x = num(flags, `${BASE}x:`), days = num(flags, `${BASE}days:`) ?? (colt(flags) ? COLT.days : 0);
  if (x !== null) return { x, days };
  // A save from when k was the lower of two rows, and four was 1.00.
  const a = num(flags, `${BASE}coffee:`), b = num(flags, `${BASE}criticality:`);
  return a === null || b === null ? { x: 0, days } : floorKept({ coffee: a, criticality: b });
}
export interface Dawn {
  /** Where the day starts. */
  x: number;
  /** What `rawPush` said this morning, so today is the difference. */
  raw: number;
  /** Mornings in a row that started steady, this one with them. */
  days: number;
  /** Where last night left it. */
  eve: number;
}
/** How the day began, or null on a save from before days were kept apart. */
export function dawnOf(flags: Flags): Dawn | null {
  for (const k of Object.keys(flags)) {
    const m = flags[k] ? /^flow:dawn:x(-?\d+):(-?\d+):(\d+):(-?\d+)$/.exec(k) : null;
    if (m) return { x: Number(m[1]), raw: Number(m[2]), days: Number(m[3]), eve: Number(m[4]) };
  }
  return null;
}
/** Halfway back to 1.000, this many times over. The further out it is, the harder it's pulled, like a reactor's own feedback. */
const settle = (x: number, times: number): number => Math.trunc(x / 2 ** times) + 0;
export const steady = (x: number): boolean => Math.abs(x) <= FLOOR.band;

/** A new day: it settles, unless something's hidden, and today starts from here. */
export function stampDawn(s: CultureInput, monday = false): void {
  const was = dawnOf(s.flags), eve = monday ? weekStart(s.flags).x : floorX(s), raw = rawPush(s);
  const x = monday || s.hides > 0 ? eve : settle(eve, colt(s.flags) ? 2 : 1);
  const before = monday || !was ? weekStart(s.flags).days : was.days;
  const days = monday ? before : steady(x) && s.hides === 0 && !trippedBy(s.flags) ? before + 1 : 0;
  for (const k of Object.keys(s.flags)) if (k.startsWith(DAWN) || k.startsWith(HAD) || k.startsWith(TRIP)) delete s.flags[k];
  s.flags[`${DAWN}x${x}:${raw}:${days}:${eve}`] = true;
  for (const k of Object.keys(s.flags)) if (s.flags[k] && counts(k)) s.flags[HAD + k] = true;
}
/** The things done since this morning that push it one way or the other: `choice:` and `gift:` flags. */
export const sinceDawn = (flags: Flags): string[] => Object.keys(flags).filter((k) => flags[k] && !flags[HAD + k] && counts(k));
/** How far Mabel brought it down today, when she had to. */
export const trippedBy = (flags: Flags): number => num(flags, TRIP) ?? 0;

/** Where the floor is now, in steps of 0.001 from 1.000. */
export function floorX(s: CultureInput): number {
  const at = dawnOf(s.flags), from = at?.x ?? weekStart(s.flags).x;
  return Math.max(FLOOR.lo, from + rawPush(s) - (at?.raw ?? 0) + trippedBy(s.flags));
}
/** After anything that pushes it. It can't run away: at 1.006 everybody is sat down. True when that has just happened. */
export function tripFloor(s: CultureInput): boolean {
  const x = floorX(s);
  if (x < FLOOR.trip) return false;
  const all = trippedBy(s.flags) + FLOOR.after - x;
  for (const k of Object.keys(s.flags)) if (k.startsWith(TRIP)) delete s.flags[k];
  s.flags[TRIP + all] = true;
  return true;
}
/** Mornings in a row that started steady. */
export const steadyDays = (flags: Flags): number => dawnOf(flags)?.days ?? weekStart(flags).days;

/** What a finished week hands to the next one. */
export interface FloorBase {
  /** Where Monday starts. */
  x: number;
  days: number;
  /** Where Friday ended, so that Monday can say so. Not kept before 27 December 2026. */
  was?: number;
}
/** What the profile kept, whichever way it was kept: it used to be two rows, where four was 1.00. */
export function floorKept(b: { x?: number; days?: number; was?: number; coffee?: number; criticality?: number }): FloorBase {
  if (typeof b.x === "number") return { x: b.x, days: b.days ?? 0, was: b.was };
  const low = Math.min(b.coffee ?? 4, b.criticality ?? 4);
  return { x: Math.max(-4, Math.min(0, low - 4)), days: low >= 4 ? FLOOR.days : 0 };
}
/** A weekend is worth two nights, or one with something hidden. */
export function overWeekend(s: CultureInput): FloorBase {
  const was = floorX(s);
  return { x: settle(was, s.hides > 0 ? 1 : 2), days: steady(was) && s.hides === 0 ? steadyDays(s.flags) + 1 : 0, was };
}
export function stampBase(flags: Flags, b: FloorBase): void {
  for (const k of Object.keys(flags)) if (k.startsWith(BASE)) delete flags[k];
  flags[`${BASE}x:${b.x}`] = flags[`${BASE}days:${b.days}`] = true;
  if (typeof b.was === "number") flags[`${BASE}was:${b.was}`] = true;
}
/** Where last Friday left it, or null. */
export const fridayX = (flags: Flags): number | null => num(flags, `${BASE}was:`);

export function cultureOf(s: CultureInput): Culture {
  const x = floorX(s), c = colt(s.flags);
  // At Colt's plant one more thing can go unsaid before heads go down, as it would anywhere people feel safe.
  if (s.hides >= (c ? COLT.hides : 2)) return "fear";
  if (x <= -FLOOR.far) return s.hides > 0 ? "guarded" : "comfort";
  if (x >= FLOOR.far) return "distrust";
  if (s.hides > 0) return "guarded";
  if (dawnOf(s.flags)) return steadyDays(s.flags) >= FLOOR.days ? "respect" : "guarded";
  // No mornings on record (a first Monday, or a shift outside the story's weeks): enough of both will do.
  let kind = 0, straight = 0;
  for (const k of Object.keys(s.flags)) {
    const w = s.flags[k] && k.startsWith("choice:") ? choiceAxes(k.slice(7)) : null;
    if (w) (kind += Math.max(0, w.t ?? 0)), (straight += Math.max(0, w.c ?? 0));
  }
  return Math.min(kind, straight) >= (c ? 1 : 3) ? "respect" : "guarded";
}
