/**
 * What people say about it. Called when a conversation opens, before social.ts addScene. Returns true when it took the
 * talk, so nothing else is added: one thing in a conversation, never two.
 */
import type { Line, NpcId } from "../content";
import type { SiteKind } from "../plantLoops";
import { hostWaiting, mendedOn, openOn, saidFlag, SEEN_MENDED, type After } from "./model";
import { pairOf, pairWaiting } from "./pairs";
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

/** Last week's second half first, then this week's first half, then what anybody has to say about either. */
export function pairTalk(s: Talk, a: After | null, week: number, site: SiteKind): boolean {
  if (s.mode !== "dialogue" || !s.talkNpc || s.flags.endingWalk) return false;
  if (a && hostWaiting(a, s.day) && s.talkNpc === a.pair.host.npc) {
    // The whole talk is this.
    s.dialogue.splice(0, s.dialogue.length, ...ropeLines(a, s.day));
    return true;
  }
  if (pairWaiting(week, s.day, s.talkNpc, s.flags)) {
    s.dialogue.splice(0, s.dialogue.length, ...seedLines(s.talkNpc, pairWords(week, site)));
    return true;
  }
  return a ? afterTalk(s, a) : false;
}

function afterTalk(s: Talk, a: After): boolean {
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
  if (a.accident) {
    if (openOn(a, s.day)) {
      if (npc === a.pair.host.npc) return once(`after-${s.day}`, [a.owned ? w.rope.after.owned : w.rope.after.dodged], a.owned ? "soft" : "tired");
      const line = w.during[npc];
      return line ? once("during", [line], DURING_MOOD[a.pair.place]) : false;
    }
    const back = s.day >= mendedOn(a) ? w.mended[npc] : undefined;
    if (!back || !once("mended", [a.owned ? back.owned : back.slow], a.owned ? "warm" : "tired", a.owned ? 2 : 0)) return false;
    if (a.pair.place === npc) s.flags[SEEN_MENDED] = true;
    return true;
  }
  // The person whose half it was thanks you for the week they didn't have.
  if (npc === pairOf(a.pair.week).who && (a.second === "never" || a.second === "caught")) {
    if (once("thanks", a.second === "never" ? w.thanks.fixed : w.thanks.caught, "warm", 3)) return true;
  }
  if (a.trip && npc === "elena" && s.day === 1) return once("trip", TRIPPED, "even");
  if (a.quiet && npc === "mabel") return once("quiet", [ALL_QUIET], "warm");
  return false;
}
