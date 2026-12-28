/**
 * Two people talking need to be seen talking. The plant lets you start a talk from very close, and if you walked up
 * from below you stood on top of whoever it was, with your back over their face. So you take half a step to where both
 * of you can be seen. Pure: `solid` says where the furniture is.
 */
const WIDE = 28;
const TALL = 42;

export function roomToTalk(you: { x: number; y: number }, them: { x: number; y: number }, solid: (x: number, y: number) => boolean): { x: number; y: number } | null {
  const dx = you.x - them.x, dy = you.y - them.y;
  if (Math.abs(dx) >= WIDE - 2 || Math.abs(dy) >= TALL - 2) return null;
  const side = dx < 0 ? -1 : 1, way = dy < 0 ? -1 : 1;
  const beside = [side, -side].flatMap((s) => [0, 8, -8].map((up) => ({ x: them.x + s * WIDE, y: them.y + up })));
  const front = [{ x: them.x, y: them.y + way * TALL }];
  const all = Math.abs(dy) > Math.abs(dx) ? [...front, ...beside] : [...beside, ...front];
  return all.find((p) => !solid(p.x, p.y)) ?? null;
}

/** Somebody straight in front of you, a step further off than sim.ts looks. You don't have to walk into them first. */
export function inFront<N extends { x: number; y: number }>(you: { x: number; y: number; facing: string }, people: N[], reach = 48): N | null {
  const [fx, fy] = you.facing === "left" ? [-1, 0] : you.facing === "right" ? [1, 0] : you.facing === "up" ? [0, -1] : [0, 1];
  let best: N | null = null, near = reach;
  for (const n of people) {
    const dx = n.x - you.x, dy = n.y - you.y;
    const ahead = dx * fx + dy * fy, aside = Math.abs(dx * fy) + Math.abs(dy * fx);
    if (ahead > 0 && ahead <= near && aside <= 16) [best, near] = [n, ahead];
  }
  return best;
}
