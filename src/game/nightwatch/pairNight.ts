/**
 * The last night's accident (aftermath/pairs.ts), and what you hear before it. Nights 1 to 3: Jordan mentions the week's
 * pair on the radio, a little worse each time, and nothing happens. The last night: it happens. If somebody dealt with
 * the first half by day, he says so, and the week has an accident of its own instead, with one line of warning.
 */
import { LAST_NIGHT, PAIR_START, spillOf, type FirstHalf } from "../aftermath/pairs";
import type { Ledger } from "../aftermath/model";
import { ownWords } from "../aftermath/ownWords";
import { pairWords } from "../aftermath/pairWords";
import { VALVE_14 } from "./carryover";
import { dealt, timed, type Night } from "./model";

/** When he says it. Clear of the rounds and of the first problem. */
const WHISPER_AT = [96, 104, 88];
/** The good news, then the warning: early enough to look, late enough that he can't fix it on his own. */
const HELD_AT = 150;
const SIGN_AT = 182;

export function applyPair(n: Night, week: number, first: FirstHalf, book: Ledger | null): void {
  const words = pairWords(week, n.site);
  n.lastNight = LAST_NIGHT;
  const radio = (at: number, text: string) => n.carriedRadio.push({ at, who: "jordan", text });
  if (n.night < LAST_NIGHT) {
    if (first !== "fixed") radio(WHISPER_AT[n.night - 1], words.whispers[n.night - 1]);
    return;
  }
  if (first === "fixed") radio(HELD_AT, words.held);
  // Already settled on an earlier try at this night: called in time, or out and roped off.
  if (book?.second === "caught" || book?.second === "missed") return;
  if (first === "fixed") radio(SIGN_AT, ownWords(week, n.site).sign);
  const id = spillOf(week, first).event[n.site];
  const def = id === VALVE_14.id ? VALVE_14 : n.watch.events.find((e) => e.id === id);
  if (!def) return;
  const blind = Object.keys(n.events[0]?.def.effect ?? { x: 1 }).length === 0;
  const window = n.events[0] ? n.events[0].def.escalate - (blind ? 12 : 0) : n.plan.window;
  // It takes the last place tonight. If its camera already has something on it, that goes instead, and the last problem
  // moves up into the gap, so two never start together.
  const last = [...n.events].sort((a, b) => b.start - a.start)[0];
  const there = n.events.find((e) => e.def.camera === def.camera) ?? last;
  if (last && there) {
    last.start = there.start;
    n.events.splice(n.events.indexOf(there), 1);
  }
  n.events.push(dealt(timed(def, window), PAIR_START, { fromDays: true, spill: true }));
  n.events.sort((a, b) => a.start - b.start);
  n.oddities = n.oddities.filter((o) => o.def.camera !== def.camera);
  // Valve 14's pipe is in the picture all night when it is tonight's problem, or Compare would give it away.
  if (def.id === VALVE_14.id) n.watch = { ...n.watch, cameras: n.watch.cameras.map((c) => (c.id === "aux" ? { ...c, scene: "pwr-5-corridor-valve" } : c)) };
}
