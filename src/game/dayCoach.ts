/**
 * Day 1 teaches one control at a time. The line goes away when the player does it.
 * Later days say nothing. Story text stays where it is.
 */

export interface CoachInput {
  day: number;
  mode: string;
  moved: boolean;
  mabel: boolean;
  entered: boolean;
  holt: boolean;
  resolved: boolean;
}

// Day 1 meets people as you walk into their rooms (content.ts ROOM_INTROS), so the coach points at doors, not at E.
// The valve card names who each key goes to (content.ts VALVE_CALL); the coach line says the same, shorter.
export function coachLine(s: CoachInput): string | null {
  if (s.day !== 1) return null;
  if (s.mode === "incident") return "P fetches Elena. R writes it up for Holt. H leaves it.";
  if (s.mode !== "play") return null;
  if (!s.moved) return "Walk. WASD or the arrows.";
  if (!s.mabel) return "E sits with Mabel.";
  if (!s.entered) return "Walk east to the gate.";
  if (!s.holt) return "Walk north into Control.";
  if (!s.resolved) return "E on Board A. Read it against the paper log.";
  return null;
}
