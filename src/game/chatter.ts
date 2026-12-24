/** Letter-reveal gate. Sim and the typewriter share this so a click can finish a line without advancing it. */

let revealing = false;
const subs = new Set<() => void>();
const revealSubs = new Set<(v: boolean) => void>();

export function isRevealing() {
  return revealing;
}

export function setRevealing(v: boolean) {
  revealing = v;
  for (const fn of revealSubs) fn(v);
}

export function subscribeReveal(fn: (v: boolean) => void) {
  revealSubs.add(fn);
  fn(revealing);
  return () => {
    revealSubs.delete(fn);
  };
}

export function requestSkip() {
  if (!revealing) return;
  setRevealing(false);
  for (const fn of subs) fn();
}

export function subscribeSkip(fn: () => void) {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

/** What a mouth is doing: wide for an "a", half for most things, round for an "o", shut for an "m" and between words. */
export type Mouth = "shut" | "half" | "wide" | "round";
/** Letters come faster than a mouth can move, so it takes them three at a time and says the one you'd see. */
export const MOUTHFUL = 3;
function shape(text: string, at: number): Mouth {
  const raw = text.slice(at, at + MOUTHFUL).toLowerCase(), turn = Math.floor(at / MOUTHFUL) % 2 === 1;
  // It closes for a full stop or a comma, and for some of the gaps between words. People run words together.
  if (/^[^a-z0-9' ]/.test(raw) || !/[a-z0-9]/.test(raw) || (raw[0] === " " && turn)) return "shut";
  const bit = raw.trimStart();
  if (/^[mbp]/.test(bit)) return "shut";
  const vowel = /[aeiouy]/.exec(bit.split(/[^a-z']/)[0] ?? "");
  if (/^w/.test(bit) || (vowel && /[ou]/.test(vowel[0]))) return "round";
  if (!vowel) return turn ? "shut" : "half";
  // An "e" is somewhere in between, so it takes turns, or the mouth would stick.
  return vowel[0] === "a" || (vowel[0] === "e" && turn) ? "wide" : "half";
}
/** The shape for the letters from `at`. Every third one alike becomes the next nearest: a mouth that's moving moves. */
export function mouthFor(text: string, at: number): Mouth {
  const it = shape(text, at);
  if (it === "shut" && !/[a-z0-9]/i.test(text.slice(at, at + 1))) return it;
  let alike = 0;
  for (let k = at - MOUTHFUL; k >= 0 && shape(text, k) === it; k -= MOUTHFUL) alike++;
  return alike % 3 === 2 ? (it === "half" ? "wide" : "half") : it;
}
let mouth: Mouth = "shut";
const mouthSubs = new Set<(m: Mouth) => void>();
export function setMouth(m: Mouth) {
  if (m === mouth) return;
  mouth = m;
  for (const fn of mouthSubs) fn(m);
}
export const mouthNow = () => mouth;
export function subscribeMouth(fn: (m: Mouth) => void) {
  mouthSubs.add(fn);
  fn(mouth);
  return () => { mouthSubs.delete(fn); };
}
