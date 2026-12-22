/** Pure check for the "Skip to the afternoon" button. */
import type { GameState } from "./sim";
import { UI } from "./uiStrings";

export function canSkipAhead(s: GameState): boolean {
  if (s.period === "afternoon") return false;
  if (s.flags.endingWalk || s.flags["rot:nights"]) return false;
  if (s.objective === UI.jobsDoneEarly) return true;
  if (s.day === 5 && s.shuffleDone && s.flags.priyaMap) return true;
  return false;
}
