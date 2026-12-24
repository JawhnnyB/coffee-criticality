/**
 * What people say about it. Called when a conversation opens, before social.ts addScene. Returns true when it took the
 * talk, so nothing else is added: one thing in a conversation, never two.
 */
import type { Line, NpcId } from "../content";
import type { SiteKind } from "../plantLoops";
import { caughtInTime, hostOf, hostWaiting, mendedOn, openOn, saidFlag, SEEN_MENDED, type After } from "./model";
import { pairWaiting } from "./pairs";
import { pairWords } from "./pairWords";
import { afterWords, ALL_QUIET, DURING_MOOD, NAME, ropeLines, seedLines, TRIPPED } from "./words";

export interface Talk {
  mode: string;
  talkNpc: NpcId | null;
  dialogue: Line[];
  day: number;
  trust: Record<NpcId, number>;
  flags: Record<string, boolean>;
}

/** Somebody has been waiting to talk to you about the last night. It comes before anything else, and it is the whole talk. */
export function hostTalk(s: Talk, a: After | null): boolean {
  if (s.mode !== "dialogue" || !s.talkNpc || s.flags.endingWalk) return false;
  if (!a || !hostWaiting(a, s.day) || s.talkNpc !== hostOf(a).npc) return false;
  s.dialogue.splice(0, s.dialogue.length, ...ropeLines(a, s.day));
  return true;
}

/** The last night first, then this week's first half, then what anybody has to say about either. */
export function pairTalk(s: Talk, a: After | null, week: number, site: SiteKind): boolean {
  if (s.mode !== "dialogue" || !s.talkNpc || s.flags.endingWalk) return false;
  if (hostTalk(s, a)) return true;
  if (pairWaiting(week, s.day, s.talkNpc, s.flags)) {
    s.dialogue.splice(0, s.dialogue.length, ...seedLines(s.talkNpc, pairWords(week, site)));
    return true;
  }
  return a ? afterTalk(s, a) : false;
}

/** One thing about it, once a person. It opens the talk. */
export function afterTalk(s: Talk, a: After): boolean {
  const npc = s.talkNpc!;
  const w = afterWords(a);
  const once = (beat: string, texts: string[], mood: Line["mood"], trust = 0): boolean => {
    const flag = saidFlag(npc, beat);
    if (s.flags[flag]) return false;
    s.flags[flag] = true;
    // It opens the talk, and what they would have said anyway follows it.
    s.dialogue.unshift(...texts.map((text) => ({ speaker: NAME[npc], text, mood })));
    if (trust) s.trust[npc] = Math.min(100, (s.trust[npc] ?? 0) + trust);
    return true;
  };
  // The person whose half it was thanks you for putting it right by day. That is news whatever else happened.
  if (npc === a.pair.who && a.first === "fixed" && once("thanks", pairWords(a.pair.week, a.site).thanks.fixed, "warm", 3)) return true;
  if (a.accident) {
    if (openOn(a, s.day)) {
      if (npc === hostOf(a).npc) return once(`after-${s.day}`, [a.owned ? w.rope.after.owned : w.rope.after.dodged], a.owned ? "soft" : "tired");
      const line = w.during[npc];
      return line ? once("during", [line], DURING_MOOD[a.spill.place]) : false;
    }
    const back = s.day >= mendedOn(a) ? w.mended[npc] : undefined;
    if (!back || !once("mended", [a.owned ? back.owned : back.slow], a.owned ? "warm" : "tired", a.owned ? 2 : 0)) return false;
    if (a.spill.place === npc) s.flags[SEEN_MENDED] = true;
    return true;
  }
  if (caughtInTime(a)) return false;
  if (a.trip && npc === "elena" && s.day === 1) return once("trip", TRIPPED, "even");
  if (a.quiet && npc === "mabel") return once("quiet", [ALL_QUIET], "warm");
  return false;
}
