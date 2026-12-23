/**
 * How bad a missed problem is. The owner, 23 December 2026: "Just make it only the worst accidents that spill over.
 * Not every single barrier break."
 *
 * Small: a loose item. Serious: a real fault the day crew has to fix. Accident: one of four kinds that changes the
 * place you work in (src/game/aftermath). Everything a night can deal is one of the three, and the grade uses them too.
 */
export type AccidentKind = "leak" | "fire" | "spill" | "exposure";
export type Harm = "small" | "serious" | "accident";

/** Worst first. Only one is ever open: a worse one takes its place. */
export const ACCIDENTS: readonly AccidentKind[] = ["leak", "fire", "spill", "exposure"];

const KIND: Record<string, AccidentKind> = {
  // Coolant out of its piping inside the reactor building.
  "rcp-seal": "leak",
  "recirc-seal": "leak",
  "dw-floor": "leak",
  moisture: "leak",
  "freeze-air": "leak",
  "fan-down": "leak",
  "xfmr-fire": "fire",
  // Radioactive water where people walk.
  "radwaste-leak": "spill",
  "valve-14": "spill",
  // The door Jordan shuts himself if nobody else sees to it.
  "lhra-door": "exposure",
};

const SMALL = new Set(["pool-fme", "pool-sheet", "insulation", "ladder", "tag-sticker"]);

export function accidentOf(eventId: string): AccidentKind | null {
  return KIND[eventId] ?? null;
}

export function harmOf(eventId: string): Harm {
  return accidentOf(eventId) ? "accident" : SMALL.has(eventId) ? "small" : "serious";
}

/** What a miss of each weight takes off a hundred. One accident on its own is a C; anything else with it is not. */
export const HARM_POINTS: Record<Harm, number> = { small: -10, serious: -20, accident: -30 };
