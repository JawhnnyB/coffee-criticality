import { ARC } from "../arcadePalette";
import type { Num } from "./openmcChecked";

/** How close a run came. Close is within a tenth, or within what the two errors allow. */
export function verdict(got: Num, real: Num): { mark: string; word: string; color: string } {
  if (got.v * real.v < 0) return { mark: "✕", word: "wrong way", color: ARC.red };
  const off = got.v / real.v - 1;
  const pct = Math.round(Math.abs(off) * 100);
  // A number below zero is a push: more of it is stronger, not higher.
  const [more, less] = real.v < 0 ? ["stronger", "weaker"] : ["high", "low"];
  const word = pct === 0 ? "same" : `${pct}% ${off > 0 ? more : less}`;
  const noise = Math.hypot(got.s ?? 0, real.s ?? 0);
  if (Math.abs(off) <= 0.1) return { mark: "✓", word, color: ARC.green };
  if (Math.abs(got.v - real.v) <= 2 * noise) return { mark: "✓", word: "within its error", color: ARC.green };
  return { mark: off > 0 ? "▲" : "▼", word, color: Math.abs(off) <= 0.25 ? "#b78bff" : "#ff6b6b" };
}
