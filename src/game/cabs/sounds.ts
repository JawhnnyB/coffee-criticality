/** Every sound in the parlor, made on the spot from notes and noise (audio.ts). No files, no speech. */
import { playHiss as hiss, playNote as note } from "../audio";

const later = (ms: number, fn: () => void) => void setTimeout(fn, ms);
const run = (notes: number[], every: number, gain = 0.05, type: OscillatorType = "triangle", dur = 0.14) => notes.forEach((f, i) => later(i * every, () => note(f, dur, gain, type)));
const wob = () => 0.94 + Math.random() * 0.12;

const SOUNDS: Record<string, () => void> = {
  start: () => run([330, 440, 554, 660], 70),
  win: () => run([523, 659, 784, 1047], 95, 0.055, "triangle", 0.22),
  lose: () => run([330, 294, 247], 150, 0.05, "triangle", 0.26),
  token: () => run([988, 1319], 70, 0.045, "sine", 0.18),
  tick: () => note(620, 0.04, 0.025, "sine"),
  tock: () => note(410, 0.05, 0.03, "sine"),
  no: () => note(180, 0.16, 0.06, "triangle", 120),
  good: () => run([587, 784], 60, 0.05, "sine"),
  great: () => run([587, 740, 880, 1175], 65, 0.05, "sine", 0.2),
  // Horde
  pistol: () => { hiss(0.09, 0.09, 1500 * wob()); note(210 * wob(), 0.08, 0.05, "square", 70); },
  shotgun: () => { hiss(0.22, 0.15, 700 * wob()); note(120, 0.18, 0.09, "triangle", 45); },
  rifle: () => { hiss(0.07, 0.08, 1900 * wob()); note(170 * wob(), 0.06, 0.045, "square", 80); },
  pump: () => { later(150, () => hiss(0.05, 0.05, 2400)); later(260, () => hiss(0.05, 0.06, 1700)); },
  reload: () => { hiss(0.05, 0.05, 2600); later(280, () => hiss(0.06, 0.06, 1800)); },
  ready: () => note(720, 0.05, 0.035, "square"),
  empty: () => note(900, 0.03, 0.02, "square"),
  thud: () => { hiss(0.06, 0.05, 500 * wob()); note(130 * wob(), 0.07, 0.04, "triangle", 80); },
  drop: () => { note(150 * wob(), 0.24, 0.05, "triangle", 48); hiss(0.18, 0.05, 420); },
  groan: () => note(92 * wob(), 0.42, 0.035, "sawtooth", 62),
  hurt: () => { note(260, 0.2, 0.08, "square", 110); hiss(0.1, 0.06, 900); },
  sip: () => run([440, 554, 740], 55, 0.05, "sine"),
  heart: () => run([523, 784], 80, 0.05, "sine"),
  round: () => run([220, 220, 330], 130, 0.06, "square", 0.1),
  bolt: () => { hiss(0.16, 0.13, 1100 * wob()); note(150, 0.16, 0.08, "square", 46); },
  carbine: () => { hiss(0.09, 0.09, 1700 * wob()); note(190 * wob(), 0.08, 0.05, "square", 74); },
  smg: () => { hiss(0.05, 0.07, 1500 * wob()); note(150 * wob(), 0.05, 0.04, "square", 84); },
  lmg: () => { hiss(0.08, 0.1, 1000 * wob()); note(108 * wob(), 0.08, 0.06, "square", 52); },
  steam: () => { hiss(0.5, 0.11, 2600); note(70, 0.3, 0.04, "triangle", 50); },
  knife: () => { hiss(0.06, 0.06, 3400); later(50, () => hiss(0.05, 0.05, 700)); },
  puff: () => hiss(0.07, 0.035, 2400),
  throw: () => { hiss(0.12, 0.04, 1600); note(420, 0.1, 0.02, "sine", 620); },
  clink: () => note(1650 * wob(), 0.04, 0.035, "sine", 1300),
  boom: () => { hiss(0.5, 0.2, 380); note(74, 0.5, 0.13, "triangle", 28); later(60, () => hiss(0.4, 0.08, 1300)); },
  howl: () => { note(330, 0.9, 0.05, "sawtooth", 520); later(420, () => note(500, 0.9, 0.045, "sawtooth", 260)); },
  yelp: () => { note(640, 0.12, 0.05, "sawtooth", 300); hiss(0.08, 0.04, 900); },
  roundend: () => run([392, 494, 587], 130, 0.05, "triangle", 0.24),
  crack: () => { hiss(0.09, 0.1, 900 * wob()); note(210 * wob(), 0.07, 0.05, "square", 120); },
  hammer: () => { note(480 * wob(), 0.04, 0.07, "square", 240); hiss(0.03, 0.06, 2200); },
  doorway: () => { hiss(0.6, 0.12, 500); for (let i = 0; i < 4; i++) later(i * 110, () => note(150 - i * 18, 0.12, 0.07, "triangle", 60)); },
  till: () => { run([1319, 1760], 60, 0.045, "sine", 0.12); hiss(0.04, 0.03, 4000); },
  power: () => { note(48, 1.4, 0.12, "sawtooth", 98); later(500, () => run([196, 262, 330, 392], 110, 0.05, "triangle", 0.3)); hiss(0.4, 0.05, 700); },
  powerup: () => run([523, 784, 1047, 1319], 60, 0.055, "square", 0.12),
  spin: () => run([392, 440, 494, 523, 587, 659], 90, 0.04, "triangle", 0.1),
  blue: () => note(1500 * wob(), 0.09, 0.018, "sine", 520),
  bench: () => { note(120, 2.2, 0.05, "sawtooth", 480); hiss(1.6, 0.04, 3000); },
  // Golf
  putt: () => { note(520, 0.05, 0.06, "triangle", 300); hiss(0.03, 0.05, 3000); },
  knock: () => note(300 * wob(), 0.05, 0.05, "triangle", 200),
  kettle: () => note(1180 * wob(), 0.22, 0.04, "sine", 1240),
  cup: () => { run([880, 700, 560], 45, 0.05, "sine", 0.07); later(170, () => run([659, 988], 80, 0.05, "sine")); },
  splash: () => { hiss(0.32, 0.12, 900); note(320, 0.2, 0.03, "sine", 120); },
  sand: () => hiss(0.16, 0.06, 1400),
  // Bowling
  roll: () => { note(74, 0.9, 0.05, "triangle", 62); hiss(0.8, 0.03, 260); },
  pin: () => { note(1050 * wob(), 0.07, 0.05, "square", 700); hiss(0.05, 0.05, 2600 * wob()); },
  crash: () => { hiss(0.3, 0.14, 2000); for (let i = 0; i < 6; i++) later(i * 34 + Math.random() * 30, () => note((820 + Math.random() * 500), 0.07, 0.04, "square", 560)); },
  gutter: () => note(110, 0.5, 0.06, "triangle", 70),
  sweep: () => hiss(0.4, 0.04, 700),
  strike: () => run([523, 659, 784, 1047, 1319], 75, 0.055, "triangle", 0.2),
  // Fishing
  cast: () => { hiss(0.3, 0.05, 1900); note(300, 0.25, 0.02, "sine", 900); },
  plop: () => { note(420, 0.09, 0.05, "sine", 210); hiss(0.08, 0.04, 1200); },
  nibble: () => note(520, 0.05, 0.035, "sine", 430),
  bite: () => { run([740, 988], 55, 0.07, "square", 0.08); hiss(0.14, 0.08, 1100); },
  reel: () => note(1500 * wob(), 0.02, 0.018, "square"),
  runs: () => { hiss(0.25, 0.07, 1000); note(260, 0.2, 0.04, "sawtooth", 420); },
  snap: () => { note(1400, 0.05, 0.08, "square", 300); hiss(0.08, 0.08, 3000); },
  // The garden
  dig: () => hiss(0.08, 0.07, 480 * wob()),
  water: () => { hiss(0.26, 0.05, 2300); later(90, () => note(900 * wob(), 0.05, 0.02, "sine", 1300)); },
  fill: () => { hiss(0.5, 0.06, 1500); note(300, 0.45, 0.03, "sine", 620); },
  cut: () => { hiss(0.04, 0.07, 3200); later(60, () => note(784 * wob(), 0.1, 0.05, "sine")); },
  shoo: () => { note(500, 0.07, 0.05, "square", 900); hiss(0.05, 0.04, 2000); },
  munch: () => hiss(0.05, 0.045, 800 * wob()),
  // The reactor cabinets
  stamp: () => { note(140, 0.09, 0.09, "triangle", 70); hiss(0.05, 0.08, 900); },
  slide: () => hiss(0.16, 0.04, 900),
  step: () => { note(240 * wob(), 0.035, 0.03, "square"); hiss(0.02, 0.03, 2600); },
  count: () => hiss(0.012, 0.05, 3600),
  alarm: () => run([880, 660, 880, 660], 120, 0.05, "square", 0.1),
  peg: () => note(900 + Math.random() * 700, 0.06, 0.03, "sine"),
  gate: () => note(240, 0.07, 0.05, "square", 160),
  bin: () => run([440, 587], 60, 0.05, "sine"),
  core: () => run([523, 659, 880, 1047], 60, 0.055, "sine", 0.2),
  lift: () => { hiss(0.4, 0.05, 1300); note(260, 0.4, 0.03, "sine", 700); },
};
/** The loudest few of a frame. Ten pins falling at once is one noise, not ten. */
export function playCues(cues: string[]): void {
  const seen = new Set<string>();
  for (const c of cues) {
    if (seen.has(c) || seen.size > 4) continue;
    seen.add(c);
    SOUNDS[c]?.();
  }
}
export const hasSound = (cue: string): boolean => cue in SOUNDS;
