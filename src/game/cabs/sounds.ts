/**
 * What a cabinet plays. A game only says a name, like "putt". It can say where as well: "groan@-0.6,0.4" is a groan
 * well over to the left and some way off. The sounds are made in sound/effects.ts. No files, no speech.
 */
import { playEffect } from "../audio";
import { type EffectName, isEffect } from "../sound/names";

/** Shots, steps and blows: anything that's struck comes out a little different every time. Notes don't. */
const DRIFT: Partial<Record<EffectName, number>> = {
  pistol: 0.03, smg: 0.025, carbine: 0.03, rifle: 0.025, ak: 0.03, bolt: 0.03, shotgun: 0.04, lmg: 0.025, blue: 0.05, pump: 0.03, clink: 0.06, boom: 0.06,
  groan: 0.09, snarl: 0.08, thud: 0.08, drop: 0.08, hurt: 0.04, bark: 0.08, yelp: 0.07, crack: 0.08, hammer: 0.05,
  knock: 0.06, pin: 0.06, crash: 0.04, splash: 0.06, dig: 0.08, munch: 0.1, step: 0.04, count: 0.08, reel: 0.05, nibble: 0.08, puff: 0.06,
};
const plain = (cue: string) => (cue.includes("@") ? cue.slice(0, cue.indexOf("@")) : cue);
/** The loudest few of a frame. Ten pins falling at once is one noise, not ten. */
export function playCues(cues: string[]): void {
  const seen = new Set<string>();
  for (const c of cues) {
    const name = plain(c);
    if (seen.has(name) || seen.size > 5 || !isEffect(name)) continue;
    seen.add(name);
    const [pan = 0, gain = 1] = name === c ? [] : c.slice(name.length + 1).split(",").map(Number);
    playEffect(name, { pan, gain, wander: DRIFT[name] ?? 0 });
  }
}
export const hasSound = (cue: string): boolean => isEffect(plain(cue));
