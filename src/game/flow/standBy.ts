/**
 * Where somebody stands to talk to you when you walk in: beside you if there's floor there, face to face, and never on
 * top of you or behind a desk. Pure, so the tests can ask it about every door in the plant.
 */
export type Face = "up" | "down" | "left" | "right";
export interface Spot {
  x: number;
  y: number;
  face: Face;
}
const REACH = [44, 38, 52, 60];
const TILT = [0, -10, 10, -20, 20];

export function standBy(you: { x: number; y: number; facing: string }, solid: (x: number, y: number) => boolean): Spot | null {
  // The way you're walking first, then the other side. Straight ahead or behind only when there's no room beside you.
  const sides = you.facing === "left" ? [-1, 1] : [1, -1];
  const open = (x: number, y: number) => !solid(x, y) && !solid((x + you.x) / 2, (y + you.y) / 2) && !solid(x, y + 4);
  for (const reach of REACH) for (const side of sides) for (const dy of TILT) {
    const x = you.x + side * reach, y = you.y + dy;
    if (open(x, y)) return { x, y, face: side > 0 ? "left" : "right" };
  }
  for (const reach of REACH) for (const way of [-1, 1]) {
    const y = you.y + way * reach;
    if (open(you.x, y)) return { x: you.x, y, face: way < 0 ? "down" : "up" };
  }
  return null;
}

/**
 * They came over to talk, so afterwards they're often standing just where you want to go. Walk at them and they step out
 * of your way: this is where they are after `far` pixels of that, or null if they aren't in it.
 */
export function stepAside(you: { x: number; y: number }, going: { x: number; y: number }, them: { x: number; y: number }, far: number, solid: (x: number, y: number) => boolean): { x: number; y: number } | null {
  const pace = Math.hypot(going.x, going.y);
  if (pace < 0.1) return null;
  const gx = going.x / pace, gy = going.y / pace, dx = them.x - you.x, dy = them.y - you.y;
  const ahead = dx * gx + dy * gy, aside = dx * -gy + dy * gx;
  if (ahead < 0 || ahead > 30 || Math.abs(aside) > 17) return null;
  // Whichever side they're already on. If there's a wall there, the other one, past you.
  const first = aside >= 0 ? 1 : -1;
  for (const side of [first, -first]) {
    const at = (d: number) => ({ x: them.x - gy * side * d, y: them.y + gx * side * d });
    const clear = at(18 + (side === first ? 0 : Math.abs(aside)));
    if (!solid(clear.x, clear.y)) return at(far);
  }
  return null;
}
