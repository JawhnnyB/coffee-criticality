/**
 * What people say about it. Called when a conversation opens, before social.ts addScene. Returns true when it took the
 * talk, so nothing else is added: one thing in a conversation, never two.
 */
import type { Line, NpcId } from "../content";
import { HOST, hostWaiting, mendedOn, openOn, saidFlag, SEEN_MENDED, type After } from "./model";
import { ALL_QUIET, DURING, DURING_MOOD, HOST_AFTER, MENDED, NAME, ropeLines, SAVED, TRIPPED } from "./words";

export interface Talk {
  mode: string;
  talkNpc: NpcId | null;
  dialogue: Line[];
  day: number;
  trust: Record<NpcId, number>;
  flags: Record<string, boolean>;
}

export function afterTalk(s: Talk, a: After | null): boolean {
  if (!a || s.mode !== "dialogue" || !s.talkNpc || s.flags.endingWalk) return false;
  const npc = s.talkNpc;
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
    const kind = a.accident.kind;
    const host = HOST[kind].npc;
    if (openOn(a, s.day)) {
      if (npc === host) {
        if (hostWaiting(a, s.day)) {
          // The whole talk is this.
          s.dialogue.splice(0, s.dialogue.length, ...ropeLines(a.accident, s.day, a.dodged.length > 0));
          return true;
        }
        return once(`after-${s.day}`, [a.owned ? HOST_AFTER[kind].owned : HOST_AFTER[kind].dodged], a.owned ? "soft" : "tired");
      }
      const line = DURING[kind][npc];
      return line ? once("during", [line], DURING_MOOD[kind]) : false;
    }
    if (s.day >= mendedOn(a)) {
      const back = MENDED[kind][npc];
      if (back && once("mended", [a.owned ? back.owned : back.slow], a.owned ? "warm" : "tired", a.owned ? 2 : 0)) {
        if (kind === "exposure") s.flags[SEEN_MENDED] = true;
        return true;
      }
    }
    return false;
  }
  for (const kind of a.saves) if (SAVED[kind].npc === npc && once(`saved-${kind}`, SAVED[kind].lines, "warm", 3)) return true;
  if (a.trip && npc === "elena" && s.day === 1) return once("trip", TRIPPED, "even");
  if (a.quiet && npc === "mabel") return once("quiet", [ALL_QUIET], "warm");
  return false;
}
