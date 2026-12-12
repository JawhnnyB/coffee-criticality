/**
 * The walking prompt names people the way the rest of the game does. sim.ts (frozen) builds "Meet Quinn" from
 * the last word of the name, while the coach, the task list and the talk box all say "Mabel". The crew go by
 * their first names; Holt goes by his surname. Pure, so the node tests can load it.
 */
const TITLES = new Set(["Dr.", "Mr.", "Mrs.", "Ms."]);

export function callName(id: string, fullName: string): string {
  if (id === "holt") return "Holt";
  const words = fullName.split(" ").filter((w) => w && !TITLES.has(w));
  return words[0] ?? fullName;
}

export function nearPrompt(label: string, npc: string | null, fullName: string | undefined): string {
  if (!npc || !fullName) return label;
  const m = /^(Meet|Greet) (.+)$/.exec(label);
  if (!m) return label;
  const last = fullName.split(" ").slice(-1)[0];
  if (m[2] !== last) return label;
  return `${m[1]} ${callName(npc, fullName)}`;
}

type Box = { x: number; y: number; w: number; h: number };
const TALK_R2 = 784; // sim.ts: an NPC is in reach inside 28 units

function distToBox(px: number, py: number, r: Box) {
  const nx = Math.max(r.x, Math.min(r.x + r.w, px));
  const ny = Math.max(r.y, Math.min(r.y + r.h, py));
  return Math.hypot(px - nx, py - ny);
}

/**
 * sim.ts (frozen) lets any object in reach win E over a person in reach, so standing next to Holt at the board
 * said "E - Board A" while the task said "E talks to Holt". Here the player's facing decides: whichever is
 * nearer the spot just in front of the player wins. Returns the person to talk to instead, or null to leave the
 * sim's choice alone.
 */
export function npcOverObject(
  player: { x: number; y: number; facing: string },
  object: Box | null,
  npcs: Array<{ id: string; x: number; y: number }>,
): string | null {
  if (!object) return null;
  const inReach = npcs.filter((n) => (player.x - n.x) ** 2 + (player.y - n.y) ** 2 < TALK_R2);
  if (!inReach.length) return null;
  const step = 12;
  const fx = player.facing === "left" ? -step : player.facing === "right" ? step : 0;
  const fy = player.facing === "up" ? -step : player.facing === "down" ? step : 0;
  const px = player.x + fx;
  const py = player.y + fy;
  let best: { id: string; d: number } | null = null;
  for (const n of inReach) {
    const d = Math.hypot(px - n.x, py - n.y);
    if (!best || d < best.d) best = { id: n.id, d };
  }
  return best && best.d < distToBox(px, py, object) ? best.id : null;
}
