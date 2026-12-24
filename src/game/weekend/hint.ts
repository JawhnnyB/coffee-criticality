/** The crew list on the pause screen: who isn't speaking to you, and what it is about. Null when you're all right. */
import { weekOf } from "../campaign";
import type { NpcId } from "../content";
import { plantOf } from "../coltVoice";
import { ABOUT } from "./coldWords";
import { coldOver, readIssues } from "./issues";

export function coldWordsHint(flags: Record<string, boolean>, npc: NpcId): string | null {
  const it = coldOver(readIssues(plantOf(flags), weekOf(flags)), flags, npc);
  return it ? ABOUT[it] : null;
}
