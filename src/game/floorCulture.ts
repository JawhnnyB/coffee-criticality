/**
 * The floor's culture, from what the player does.
 *
 * The owner, 25 November 2026: the culture and the way people talk to each other should change with every choice,
 * toward more trust or toward more calling each other out, and show fear, respect and distrust.
 *
 * Two axes, worked out fresh from the shift's state each time (nothing new is saved):
 *   - trust: people feel safe with each other. Sitting with people, peer checks, backing someone up, gifts.
 *   - candor: people say the hard thing out loud. Reports, catches, naming a problem, telling someone they're wrong.
 * Hiding something costs both.
 *
 * Five cultures:
 *   guarded   nobody's sure of each other yet (where every week starts)
 *   respect   high trust, high candor: people call each other out because they trust each other
 *   comfort   high trust, low candor: everyone's kind, and nobody says the hard thing
 *   distrust  high candor, low trust: calling out becomes blame, and people keep receipts
 *   fear      low on both, or things hidden: heads down, nobody says it
 *
 * Comfort is the fifth one the owner didn't name: too much trust without candor is its own hazard on a plant floor.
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
 * t: trust, c: candor. Choices not listed lean neither way.
 */
export const CHOICE_AXES: Record<string, { t?: number; c?: number }> = {
  // First meetings and everyday talk.
  "mabel-sit": { t: 1 },
  // The flow (flow/model.ts): how you told someone, and who you spent the evening with.
  "flow-told": { t: 1 },
  "flow-wrote": { t: -1 },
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

// Tuesday to Thursday on the flow: told and wrote again each day, and an evening counts each night it is spent.
// Giving somebody an hour that they use is the best there is. Saying it late still counts for something.
for (const d of [1, 2, 3, 4]) {
  CHOICE_AXES[`flow-hour-${d}`] = { t: 1, c: 1 };
  CHOICE_AXES[`flow-late-${d}`] = { c: 1 };
}
for (const who of ["tommy", "marcus", "jordan", "priya"]) CHOICE_AXES[`flow-eve-${who}`] = { t: 1 };
for (const d of [2, 3, 4]) {
  CHOICE_AXES[`flow-told-${d}`] = { t: 1 };
  CHOICE_AXES[`flow-wrote-${d}`] = { t: -1 };
  for (const who of ["mabel", "elena", "holt", "tommy", "marcus", "jordan", "priya"]) CHOICE_AXES[`flow-eve-${who}-${d}`] = { t: 1 };
}

/** What one choice is worth, or null when it leans neither way. */
export const choiceAxes = (id: string): { t?: number; c?: number } | null => CHOICE_AXES[id] ?? floorChoice(id);

/** Trust and candor, from everything done this week, with no limits and no memory. `floorRows` is what the floor feels. */
export function cultureAxes(s: CultureInput): { trust: number; candor: number } {
  let trust = 0;
  let candor = 0;
  for (const key of Object.keys(s.flags)) {
    if (!s.flags[key]) continue;
    if (key.startsWith("choice:")) {
      const w = choiceAxes(key.slice(7));
      if (w) {
        trust += w.t ?? 0;
        candor += w.c ?? 0;
      }
    } else if (key.startsWith("gift:")) {
      trust += 1;
    }
  }
  candor += 2 * s.reports;
  trust += s.catches;
  candor += s.catches;
  trust -= 2 * s.hides;
  candor -= 2 * s.hides;
  return { trust, candor };
}

/** How far ahead Colt's floor starts on both axes: goodwill to spare (coltVoice.ts). A couple of good choices reach Respect. */
export const COLT_HEADSTART = 3;

/**
 * The two rows, Coffee (trust) and Criticality (candor), and the same sum for the floor's k and for how people talk.
 *
 * They used to be two sums. A row could climb to 17, so after three good days nothing you did could lower k; and how
 * people talked forgot last week while k remembered half of it, so on a Monday the crew went cold on a floor at 1.00.
 * Now a row stops at both ends, each day starts from where the last one finished, and there is one answer.
 */
export const ROW = { lo: -6, hi: 6, /** Both rows here is k = 1.00, and Respect. */ line: 4, /** A new week never starts lower. */ monday: -1 } as const;
export interface Rows {
  coffee: number;
  criticality: number;
}
type Flags = Record<string, boolean>;
const BASE = "flow:base:";
const DAWN = "flow:dawn:";
const HAD = "flow:had:";
const SPILT = "flow:spilt:";
const hold = (n: number) => Math.max(ROW.lo, Math.min(ROW.hi, n));
const restOf = (flags: Flags): number => (flags["plant:colt"] ? COLT_HEADSTART : 0);

/** Where the week began: what the last one left, or a floor nobody has touched. */
export function weekStartRows(flags: Flags): Rows {
  const out = { coffee: restOf(flags), criticality: restOf(flags) };
  for (const k of Object.keys(flags)) {
    const m = flags[k] ? /^flow:base:(coffee|criticality):(-?\d+)$/.exec(k) : null;
    if (m) out[m[1] as "coffee"] = Number(m[2]);
  }
  return { coffee: hold(out.coffee), criticality: hold(out.criticality) };
}

export interface Dawn extends Rows {
  /** What `cultureAxes` said this morning, so today is the difference. */
  trust: number;
  candor: number;
}
/** How the day began, or null on a save from before days were kept apart. */
export function dawnOf(flags: Flags): Dawn | null {
  for (const k of Object.keys(flags)) {
    const m = flags[k] ? /^flow:dawn:(-?\d+):(-?\d+):(-?\d+):(-?\d+)$/.exec(k) : null;
    if (m) return { coffee: Number(m[1]), criticality: Number(m[2]), trust: Number(m[3]), candor: Number(m[4]) };
  }
  return null;
}
/** A new day: today starts from here. On a week's first morning, whatever is already in the flags came from before it. */
export function stampDawn(s: CultureInput, monday = false): void {
  const rows = monday ? weekStartRows(s.flags) : floorRows(s), raw = cultureAxes(s);
  for (const k of Object.keys(s.flags)) if (k.startsWith(DAWN) || k.startsWith(HAD) || k.startsWith(SPILT)) delete s.flags[k];
  s.flags[`${DAWN}${rows.coffee}:${rows.criticality}:${raw.trust}:${raw.candor}`] = true;
  for (const k of Object.keys(s.flags)) if (s.flags[k] && (k.startsWith("gift:") || (k.startsWith("choice:") && choiceAxes(k.slice(7))))) s.flags[HAD + k] = true;
}
/** The things done since this morning that lean one way or the other: `choice:` and `gift:` flags. */
export const sinceDawn = (flags: Flags): string[] => Object.keys(flags).filter((k) => flags[k] && !flags[HAD + k] && (k.startsWith("gift:") || (k.startsWith("choice:") && !!choiceAxes(k.slice(7)))));

/** What went past the end of a row today and was lost: a full row doesn't save it up for later. */
function spiltOf(flags: Flags): Rows {
  for (const k of Object.keys(flags)) {
    const m = flags[k] ? /^flow:spilt:(-?\d+):(-?\d+)$/.exec(k) : null;
    if (m) return { coffee: Number(m[1]), criticality: Number(m[2]) };
  }
  return { coffee: 0, criticality: 0 };
}
function unheld(s: CultureInput): Rows {
  const at = dawnOf(s.flags), from = at ?? weekStartRows(s.flags), raw = cultureAxes(s), spilt = spiltOf(s.flags);
  return { coffee: from.coffee + raw.trust - (at?.trust ?? 0) - spilt.coffee, criticality: from.criticality + raw.candor - (at?.candor ?? 0) - spilt.criticality };
}
export function floorRows(s: CultureInput): Rows {
  const now = unheld(s);
  return { coffee: hold(now.coffee), criticality: hold(now.criticality) };
}
/** After anything that moves a row, so the next thing counts in full: at 1.10, one more good deed and then a hidden one is still a drop of 0.10. */
export function capRows(s: CultureInput): void {
  const now = unheld(s), over = { coffee: now.coffee - hold(now.coffee), criticality: now.criticality - hold(now.criticality) };
  if (!over.coffee && !over.criticality) return;
  const spilt = spiltOf(s.flags);
  for (const k of Object.keys(s.flags)) if (k.startsWith(SPILT)) delete s.flags[k];
  s.flags[`${SPILT}${spilt.coffee + over.coffee}:${spilt.criticality + over.criticality}`] = true;
}

/** What a finished week hands to the next one. `k` is only so that Monday can say where it came from. */
export interface FloorBase extends Rows {
  k?: number;
}
/**
 * Over a weekend. "Below 1.00, honesty fades when you stop pushing. At 1.00, it keeps itself going" is what the game says,
 * so that is what happens: a floor at 1.00 or more is at 1.00 on Monday, and one below it is halfway back to where it began.
 */
export function overWeekend(rows: Rows, colt = false): Rows {
  const rest = colt ? COLT_HEADSTART : 0;
  if (Math.min(rows.coffee, rows.criticality) >= ROW.line) return { coffee: ROW.line, criticality: ROW.line };
  const half = (n: number) => Math.max(ROW.monday, Math.min(ROW.line, rest + Math.round((n - rest) / 2)));
  return { coffee: half(rows.coffee), criticality: half(rows.criticality) };
}
export function stampBase(flags: Flags, b: FloorBase): void {
  for (const k of Object.keys(flags)) if (k.startsWith(BASE)) delete flags[k];
  flags[`${BASE}coffee:${b.coffee}`] = true;
  flags[`${BASE}criticality:${b.criticality}`] = true;
  if (typeof b.k === "number") flags[`${BASE}k:${b.k.toFixed(2)}`] = true;
}
/** The floor's k last Friday, or null. */
export function fridayK(flags: Flags): number | null {
  const k = Object.keys(flags).find((x) => flags[x] && x.startsWith(`${BASE}k:`));
  return k ? Number(k.slice(BASE.length + 2)) : null;
}

export function cultureOf(s: CultureInput): Culture {
  const { coffee, criticality } = floorRows(s);
  // At Colt's plant one hide doesn't send heads down: it takes three, as it would anywhere people feel safe.
  const hideLimit = s.flags["plant:colt"] ? 3 : 2;
  if (s.hides >= hideLimit || coffee <= -2 || criticality <= -2) return "fear";
  if (coffee >= 4 && criticality >= 4) return "respect";
  if (coffee >= 4 && criticality <= 1) return "comfort";
  if (criticality >= 4 && coffee <= 1) return "distrust";
  return "guarded";
}
