/**
 * How bad a missed problem is. The owner, 23 December 2026: "Just make it only the worst accidents that spill over.
 * Not every single barrier break."
 *
 * Small: a loose item. Serious: a real fault the day crew has to fix. Accident: the second half of the week's pair
 * (aftermath/pairs.ts), which is marked `spill` when the last night is dealt. Nothing is an accident by its name.
 */
export type Harm = "small" | "serious" | "accident";

const SMALL = new Set(["pool-fme", "pool-sheet", "insulation", "ladder", "tag-sticker"]);

export function harmOf(eventId: string, spill = false): Harm {
  return spill ? "accident" : SMALL.has(eventId) ? "small" : "serious";
}

/** What a miss of each weight takes off a hundred. The accident on its own is a C; anything else with it is not. */
export const HARM_POINTS: Record<Harm, number> = { small: -10, serious: -20, accident: -30 };
