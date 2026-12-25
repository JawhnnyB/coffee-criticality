/**
 * How people walk and stand, worked out from where they are and the clock. pixel.ts draws it from <who>_move.png
 * (tools/artkit/chibi.py): eight pictures of a stride in each of three rows, then a row of standing still.
 *
 * sim.ts says who is walking and steps their `phase`, but it moves some people without saying so (someone going back
 * to their post slid there), and it steps a stroll as fast as a walk, so feet ran on the spot. So the crew's steps
 * are measured on the floor here: a foot goes forward when the person does.
 */
export type Facing = "left" | "right" | "up" | "down";
export interface Pose { /** Column and row on the sheet, in 32x64 cells. */ col: number; row: number }

const ROW: Record<Facing, number> = { down: 0, left: 1, right: 1, up: 2 };
/** Pixels of floor in one stride, two steps: about as far apart as the drawn feet get. */
export const STRIDE = 24;

/** The player. `phase` goes up four to a stride, and playFoot (audio.ts) sounds on the odd ones, so that's when a foot lands. */
export const stepAt = (phase: number) => ((Math.floor((phase + 3) * 2) % 8) + 8) % 8;

const seedOf = (who: string) => { let n = 7; for (const c of who) n = (n * 31 + c.charCodeAt(0)) % 9973; return n; };
const roll = (n: number) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

/** Standing: a breath every three or four seconds, a blink now and then, and nobody in time with anybody else. */
export function standing(who: string, facing: Facing, now: number, still: boolean): Pose {
  const side = facing === "left" || facing === "right", back = facing === "up", rest = { col: side ? 6 : back ? 7 : 5, row: 3 };
  if (still) return rest;
  const seed = seedOf(who), every = 3.1 + (seed % 9) * 0.1, t = now + (seed % 37) * 0.7;
  if (!back) {
    const beat = 3.7 + (seed % 5) * 0.3, k = Math.floor(t / beat), at = 0.3 + roll(k + seed) * (beat - 1), into = t - k * beat - at;
    // One in five is a double blink.
    if ((into >= 0 && into < 0.13) || (roll(k * 3 + seed) < 0.2 && into >= 0.26 && into < 0.38)) return { col: side ? 3 : 1, row: 3 };
  }
  return (t / every) % 1 < 0.46 ? { col: side ? 2 : back ? 4 : 0, row: 3 } : rest;
}
/** In the middle of a word: the head goes down a pixel, the way it does when they breathe in. */
export const nodding = (facing: Facing): Pose => ({ col: facing === "up" ? 4 : facing === "down" ? 0 : 2, row: 3 });
export const walking = (facing: Facing, step: number): Pose => ({ col: step, row: ROW[facing] });

interface Track { x: number; y: number; room: string; gone: number; at: number }
const tracks = new Map<string, Track>();
/** Watch somebody move across the floor. Null when they're standing. */
export function strideOf(who: string, room: string, x: number, y: number, now: number): number | null {
  const was = tracks.get(who);
  if (!was || was.room !== room || now < was.at || Math.hypot(x - was.x, y - was.y) > 14) { tracks.set(who, { x, y, room, gone: 0, at: -9 }); return null; }
  const d = Math.hypot(x - was.x, y - was.y);
  if (d > 0.01) { was.gone += d; was.at = now; was.x = x; was.y = y; }
  // A frame or two without moving isn't stopping.
  return now - was.at < 0.09 ? Math.floor((was.gone / STRIDE) * 8) % 8 : null;
}

/** A shadow on the ground out of doors: which way the sun throws it, and how far. In pixels from the feet. */
export function sunShadow(sun: { x: number; h: number } | null): { dx: number; dy: number; dark: number } | null {
  if (!sun) return null;
  const long = Math.min(24, 5 / Math.max(0.12, sun.h));
  // The sun goes over from left to right, as it does in the café's window, so morning shadows fall to the right.
  return { dx: Math.round((0.5 - sun.x) * 2 * long), dy: Math.round(2 + 2 * sun.h), dark: 0.16 + 0.12 * Math.min(1, sun.h * 2) };
}
