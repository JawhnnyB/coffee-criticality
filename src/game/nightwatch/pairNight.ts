/**
 * The week's pair on nights (aftermath/pairs.ts). Nights 1 to 3: Jordan mentions it on the radio, a little worse each
 * time, and nothing happens. The last night: it happens, unless somebody dealt with the first half by day.
 */
import { LAST_NIGHT, PAIR_START, type FirstHalf, type Pair } from "../aftermath/pairs";
import type { Ledger } from "../aftermath/model";
import type { PairWords } from "../aftermath/pairWords";
import { VALVE_14 } from "./carryover";
import { dealt, timed, type Night } from "./model";

/** When he says it. Clear of the rounds and of the first problem. */
const WHISPER_AT = [96, 104, 88];

export function applyPair(n: Night, pair: Pair, words: PairWords, first: FirstHalf, book: Ledger | null): void {
  n.lastNight = LAST_NIGHT;
  const radio = (at: number, text: string) => n.carriedRadio.push({ at, who: "jordan", text });
  if (n.night < LAST_NIGHT) {
    if (first !== "fixed") radio(WHISPER_AT[n.night - 1], words.whispers[n.night - 1]);
    return;
  }
  if (first === "fixed") {
    radio(150, words.held);
    return;
  }
  // Already settled on an earlier try at this night: called in time, or out and roped off.
  if (book?.second === "caught" || book?.second === "missed") return;
  const id = pair.event[n.site];
  const def = id === VALVE_14.id ? VALVE_14 : n.watch.events.find((e) => e.id === id);
  if (!def) return;
  const blind = Object.keys(n.events[0]?.def.effect ?? { x: 1 }).length === 0;
  const window = n.events[0] ? n.events[0].def.escalate - (blind ? 12 : 0) : n.plan.window;
  const there = n.events.find((e) => e.def.camera === def.camera);
  const grid = there?.def.camera === "yard" && n.events.some((e) => e.chained);
  // In the switchyard it is the grid problem, and takes the feed pump with it. Anywhere else it comes last.
  const start = grid ? there!.start : PAIR_START;
  const free = n.events.filter((e) => !e.chained && e.def.camera !== "yard").sort((a, b) => b.start - a.start)[0];
  const out = there ?? free;
  if (out) n.events.splice(n.events.indexOf(out), 1);
  // The pump only follows the grid if both are still there.
  if (!n.events.some((e) => e.def.camera === "yard") && !grid) for (const e of n.events) delete e.chained;
  n.events.push(dealt(timed(def, window), start, { fromDays: true, spill: true }));
  n.events.sort((a, b) => a.start - b.start);
  n.oddities = n.oddities.filter((o) => o.def.camera !== def.camera);
  // Valve 14's pipe is in the picture all night when it is tonight's problem, or Compare would give it away.
  if (def.id === VALVE_14.id) n.watch = { ...n.watch, cameras: n.watch.cameras.map((c) => (c.id === "aux" ? { ...c, scene: "pwr-5-corridor-valve" } : c)) };
}
