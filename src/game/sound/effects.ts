/**
 * Every sound effect in the game, built when it loads. No recordings.
 * `level` is how loud its loudest twentieth of a second is, so a footstep and a shotgun keep their distance whatever
 * else changes. `takes` is how many different ones there are, so nothing that repeats repeats exactly.
 */
import type { Stereo } from "./dsp";
import { celesta, guitar, iron, keys, lead, strings, vibes } from "./instruments";
import { type EffectName, NAMES } from "./names";
import { Pad, type Vowel } from "./pad";

export interface Effect {
  len: number;
  level: number;
  takes?: number;
  make: (p: Pad, take: number) => unknown;
}
type M = [number, number, number][];
const WOOD: M = [[212, 0.6, 0.07], [468, 0.35, 0.05], [910, 0.2, 0.03]];
const STEEL: M = [[523, 0.4, 0.22], [1290, 0.3, 0.16], [2350, 0.2, 0.1], [3870, 0.12, 0.06]];
const PLATE: M = [[186, 0.5, 0.4], [411, 0.35, 0.3], [733, 0.3, 0.22], [1210, 0.2, 0.15], [2070, 0.12, 0.09]];
const CUP: M = [[2480, 0.4, 0.16], [3910, 0.28, 0.1], [5630, 0.18, 0.06]];
const PIN: M = [[1080, 0.5, 0.075], [1730, 0.4, 0.055], [2890, 0.25, 0.035], [4300, 0.12, 0.02]];

/** One shoe. A heel, then the rest of it. */
const step = (thud: number, body: number, scuff: [number, number, number], more?: (p: Pad) => void): Effect => ({
  len: 0.3,
  level: -29,
  takes: 6,
  make: (p) => {
    const at = 0.028 + p.r() * 0.016;
    p.tone({ len: 0.075, f: p.near(thud * 1.7), to: p.near(thud), g: body, drop: 12 });
    p.air({ len: 0.035, lo: 90, hi: p.near(900), g: 0.5 * body });
    p.air({ at, len: p.near(0.055, 0.2), lo: p.near(scuff[0]), hi: scuff[1], g: scuff[2], rise: 0.004 });
    p.tone({ at, len: 0.05, f: p.near(thud * 1.5), to: thud * 1.1, g: body * 0.45 });
    more?.(p);
  },
});
/** A gun is a crack, a push of air, a thump you feel, the works moving, and the room it went off in. */
const gun = (o: { crack: number; bright: number; blast: number; len: number; thump: number; low: number; works?: [number, number, number]; hall: number; big: number; level: number; takes?: number }): Effect => ({
  len: 0.6 + o.hall * 1.1,
  level: o.level,
  takes: o.takes ?? 4,
  make: (p) => {
    p.air({ len: 0.022, lo: 1400, hi: o.bright, g: o.crack, rise: 0.0003 });
    p.air({ len: p.near(o.len, 0.1), lo: 130, hi: p.near(2600), to: 0.45, g: o.blast, rise: 0.0006 });
    p.air({ len: o.len * 0.5, lo: 700, hi: 5200, g: o.crack * 0.55 });
    p.tone({ len: o.len * 1.1, f: p.near(o.low * 3.4), to: o.low, g: o.thump, drop: 16, rise: 0.0006 });
    p.drive(2.6);
    if (o.works) {
      const [at, g, pitch] = o.works;
      p.ring({ at: p.near(at), modes: STEEL, g: g * 0.5, pitch, click: 0.6 });
      p.ring({ at: p.near(at * 1.75), modes: STEEL, g: g * 0.36, pitch: pitch * 1.22, click: 0.5 });
    }
    p.hall(o.hall, o.big, 0.35, 1.25, 0.018);
  },
});
/** Notes from the band, close together. */
const notes = (list: [number, number, number?][], i = celesta, level = -23, len = 1.4, hall = 0.18): Effect => ({ len, level, make: (p) => (list.forEach(([m, at, v]) => p.play(i, m, at, 0.5, v ?? 0.75)), p.hall(1.1, hall)) });

const MADE: Partial<Record<EffectName, Effect>> = {
  // ------------------------------------------------------------------------------------------- walking
  "foot.wood": step(92, 0.5, [500, 2600, 0.16], (p) => p.ring({ at: 0.002, modes: WOOD, g: 0.2, loose: 0.08 })),
  "foot.stone": step(78, 0.42, [900, 5200, 0.2]),
  "foot.metal": step(98, 0.34, [1500, 7000, 0.12], (p) => p.ring({ at: 0.001, modes: PLATE, g: 0.24, loose: 0.05 })),
  "foot.asphalt": step(70, 0.4, [1100, 6200, 0.26]),
  "foot.curb": step(80, 0.44, [900, 5200, 0.2]),
  "foot.stripe": step(72, 0.4, [1000, 5000, 0.2]),
  "foot.grass": { len: 0.3, level: -30, takes: 6, make: (p) => { p.tone({ len: 0.07, f: 110, to: 60, g: 0.35 }); for (let i = 0; i < 9; i++) p.air({ at: p.r() * 0.1, len: 0.02 + p.r() * 0.05, lo: p.near(2200, 0.4), hi: 8000, g: 0.08 + p.r() * 0.12, rise: 0.004 }); } },
  "foot.water": { len: 0.4, level: -27, takes: 5, make: (p) => { p.air({ len: 0.16, lo: 500, hi: 3600, g: 0.4, rise: 0.008 }); for (let i = 0; i < 6; i++) p.bubble(0.03 + p.r() * 0.16, p.near(720, 0.45), 0.04, 0.18); } },
  // ------------------------------------------------------------------------------------------- the building
  door: { len: 1.4, level: -23, takes: 2, make: (p) => { p.ring({ modes: STEEL, g: 0.34, pitch: 0.8, click: 0.7 }); p.air({ at: 0.05, len: 0.32, lo: 160, hi: 1100, g: 0.16, swell: 1.2 }); p.tone({ at: 0.1, len: 0.24, f: 310, to: 365, g: 0.012, shape: "saw", shake: 0.03, shakes: 11 }); p.tone({ at: 0.42, len: 0.2, f: 130, to: 62, g: 0.6, drop: 10 }); p.ring({ at: 0.42, modes: PLATE, g: 0.3 }); p.ring({ at: 0.47, modes: STEEL, g: 0.18, click: 0.6 }); p.hall(1.3, 0.22, 0.45); } },
  sit: { len: 0.5, level: -29, takes: 2, make: (p) => { p.air({ len: 0.24, lo: 200, hi: 1500, g: 0.4, swell: 1 }); p.tone({ at: 0.05, len: 0.14, f: 120, to: 70, g: 0.45 }); p.ring({ at: 0.09, modes: WOOD, g: 0.22, pitch: 0.8 }); p.tone({ at: 0.12, len: 0.12, f: 340, to: 290, g: 0.03, shape: "saw" }); } },
  stand: { len: 0.4, level: -30, takes: 2, make: (p) => { p.air({ len: 0.2, lo: 400, hi: 2600, g: 0.36, swell: 1.2 }); p.ring({ at: 0.03, modes: WOOD, g: 0.26 }); p.tone({ at: 0.02, len: 0.1, f: 280, to: 340, g: 0.03, shape: "saw" }); } },
  hide: { len: 0.7, level: -25, make: (p) => { p.air({ len: 0.3, lo: 300, hi: 2400, g: 0.5, swell: 1.3, to: 0.6 }); p.ring({ at: 0.24, modes: PLATE, g: 0.3 }); p.tone({ at: 0.24, len: 0.16, f: 130, to: 65, g: 0.5 }); } },
  drip: { len: 0.3, level: -34, takes: 5, make: (p) => { p.bubble(0, p.near(1250, 0.25), 0.05, 0.4); p.bubble(0.03, p.near(1900, 0.2), 0.03, 0.14); p.hall(0.5, 0.2); } },
  pour: { len: 2.4, level: -26, make: (p) => { p.air({ len: 2, lo: 700, hi: 4200, g: 0.1, swell: 0.35, flutter: 5 }); for (let i = 0; i < 70; i++) { const u = i / 70; p.bubble(0.08 + u * 1.8 + p.r() * 0.03, p.near(420 + 620 * u, 0.24), 0.045, 0.1 + p.r() * 0.12, p.r() * 0.4 - 0.2); } p.hall(0.4, 0.15); } },
  cups: { len: 0.9, level: -34, takes: 4, make: (p, k) => { p.ring({ modes: CUP, g: 0.5, pitch: p.near(1, 0.14), click: 0.3 }); if (k % 2) p.ring({ at: 0.09 + p.r() * 0.1, modes: CUP, g: 0.3, pitch: p.near(1.1, 0.1), click: 0.2 }); p.hall(0.9, 0.3, 0.4); } },
  clank: { len: 3, level: -34, takes: 4, make: (p) => { p.ring({ modes: PLATE, g: 0.6, pitch: p.near(1, 0.35), click: 0.3 }); if (p.r() < 0.5) p.ring({ at: 0.16 + p.r() * 0.2, modes: STEEL, g: 0.3, pitch: p.near(0.7, 0.2) }); p.hall(2.6, 1.2, 0.55, 1.6, 0.04); p.eq("low", 1900); } },
  bird: { len: 1.3, level: -34, takes: 5, make: (p, k) => { const n = 2 + (k % 3); for (let i = 0; i < n; i++) { const f = p.near([3300, 4200, 2900, 3800, 5000][k], 0.05); p.tone({ at: i * (0.13 + k * 0.012), len: 0.09, f, to: f * (k % 2 ? 1.28 : 0.76), g: 0.3, rise: 0.012, drop: 2, shake: 0.03, shakes: 34, pan: k * 0.35 - 0.7 }); } p.hall(1.6, 0.5, 0.3, 1.4); } },
  page: { len: 3, level: -33, takes: 3, make: (p, k) => { p.play(vibes, 81, 0, 0.3, 0.7).play(vibes, 77, 0.24, 0.5, 0.7); const says: Vowel[][] = [["uh", "a", "e"], ["o", "i", "a"], ["e", "o", "uh"]]; let at = 0.75; for (let i = 0; i < 6 + k; i++) { const len = 0.09 + p.r() * 0.1; p.mouth({ at, len, pitch: [p.near(128, 0.1), p.near(112, 0.1)], says: says[(i + k) % 3], g: 0.6, rise: 0.015, end: 0.03 }); at += len + 0.03 + (p.r() < 0.25 ? 0.12 : 0); } p.eq("high", 480).eq("low", 2300); p.drive(1.6).hall(2.2, 1, 0.5, 1.5, 0.05); } },
  tick: { len: 0.08, level: -31, takes: 2, make: (p) => p.ring({ modes: [[1650, 0.4, 0.025], [2900, 0.2, 0.012]], click: 0.4 }) },
  // ------------------------------------------------------------------------------------------- the menus
  click: { len: 0.12, level: -27, takes: 3, make: (p) => { p.ring({ modes: [[780, 0.4, 0.05], [1720, 0.16, 0.025]], click: 0.25 }); p.tone({ len: 0.04, f: 220, to: 150, g: 0.14 }); } },
  ok: { len: 0.9, level: -25, make: (p) => { p.play(celesta, 77, 0, 0.3, 0.7).play(celesta, 84, 0.07, 0.4, 0.75); p.ring({ modes: WOOD, g: 0.16 }); p.hall(0.8, 0.14); } },
  warn: { len: 0.9, level: -25, make: (p) => { p.play(keys, 56, 0, 0.3, 0.8).play(keys, 53, 0.11, 0.4, 0.8); p.ring({ modes: WOOD, g: 0.2, pitch: 0.7 }); p.hall(0.7, 0.12); } },
  talk: { len: 0.4, level: -29, takes: 2, make: (p) => { p.air({ len: 0.1, lo: 1500, hi: 6000, g: 0.14, swell: 1 }); p.play(celesta, 81, 0.01, 0.2, 0.5); } },
  catch: { len: 1.2, level: -23, make: (p) => { p.play(celesta, 77, 0, 0.3, 0.8).play(celesta, 81, 0.07, 0.3, 0.8).play(celesta, 84, 0.14, 0.5, 0.85); p.air({ len: 0.12, lo: 1800, hi: 7000, g: 0.05, swell: 1 }); p.hall(1.1, 0.2); } },
  report: { len: 1.6, level: -23, make: (p) => { p.tone({ len: 0.12, f: 150, to: 70, g: 0.7 }); p.air({ len: 0.05, lo: 500, hi: 4000, g: 0.4 }); p.play(keys, 65, 0.1, 0.5, 0.6).play(keys, 72, 0.16, 0.6, 0.6).play(vibes, 77, 0.22, 0.7, 0.6); p.hall(1.2, 0.2); } },
  miss: { len: 0.8, level: -24, make: (p) => { p.play(keys, 58, 0, 0.2, 0.9).play(keys, 52, 0.1, 0.4, 0.9); p.tone({ len: 0.14, f: 140, to: 66, g: 0.5 }); } },
  period: { len: 0.2, level: -30, takes: 2, make: (p) => p.ring({ modes: [[430, 0.5, 0.07], [1130, 0.2, 0.04]], click: 0.3 }) },
  chime: { len: 1.8, level: -26, make: (p) => { p.play(vibes, 81, 0, 0.5, 0.7).play(vibes, 77, 0.14, 0.9, 0.7); p.hall(1.4, 0.3); } },
  /** Somebody letting go of the button at the other end. */
  squelch: { len: 0.4, level: -28, takes: 3, make: (p) => { p.ring({ modes: [[1400, 0.3, 0.03]], click: 0.8 }); p.air({ at: 0.01, len: 0.16, lo: 900, hi: 3400, g: 0.5, rise: 0.004 }); p.ring({ at: 0.17, modes: [[900, 0.3, 0.03]], g: 0.5, click: 0.5 }); p.eq("high", 500).eq("low", 3600); } },
  // ------------------------------------------------------------------------------------------- any cabinet. In G, so it sits on the music
  start: notes([[67, 0], [71, 0.08], [74, 0.16], [79, 0.24, 0.9]], lead, -23),
  win: { len: 2.6, level: -20, make: (p) => { [[67, 0], [71, 0.1], [74, 0.2], [79, 0.3], [83, 0.4], [86, 0.5]].forEach(([m, at]) => p.play(lead, m, at, 0.16, 0.7).play(celesta, m + 12, at, 0.5, 0.6)); for (const m of [67, 71, 74, 79]) p.play(keys, m, 0.62, 1.2, 0.8); p.hall(1.3, 0.2); } },
  lose: { len: 2.6, level: -22, make: (p) => { [[67, 0], [66, 0.2], [64, 0.4]].forEach(([m, at]) => p.play(keys, m, at, 0.3, 0.8).play(keys, m - 9, at, 0.3, 0.6)); for (const m of [52, 59, 62, 67]) p.play(keys, m, 0.64, 1.3, 0.62); p.hall(1.4, 0.24); } },
  token: { len: 1, level: -23, takes: 3, make: (p) => { for (const [at, g] of [[0, 0.6], [0.09, 0.4], [0.16, 0.25]]) p.ring({ at, modes: [[3180, 0.4, 0.3], [5240, 0.3, 0.2], [7450, 0.2, 0.12]], g, loose: 0.03, click: 0.3 }); p.play(celesta, 91, 0.12, 0.4, 0.7); p.hall(0.7, 0.14); } },
  tock: { len: 0.14, level: -29, takes: 2, make: (p) => p.ring({ modes: WOOD, g: 0.8, pitch: 1.5, click: 0.4 }) },
  no: { len: 0.45, level: -24, make: (p) => { p.tone({ len: 0.2, f: 196, to: 147, g: 0.3, shape: "pulse", wide: 0.3, drop: 4 }); p.tone({ len: 0.16, f: 110, to: 70, g: 0.4 }); p.eq("low", 2200); } },
  good: notes([[79, 0], [86, 0.07, 0.8]], celesta, -24),
  great: notes([[74, 0], [79, 0.07], [83, 0.14], [86, 0.21], [91, 0.3, 0.9]], celesta, -21, 2),
  // ------------------------------------------------------------------------------------------- Horde: the guns
  pistol: gun({ crack: 0.9, bright: 8200, blast: 0.8, len: 0.13, thump: 0.7, low: 68, works: [0.055, 0.7, 1.15], hall: 0.9, big: 0.2, level: -13, takes: 5 }),
  smg: gun({ crack: 0.55, bright: 6000, blast: 0.8, len: 0.09, thump: 0.72, low: 78, works: [0.036, 0.8, 0.82], hall: 0.6, big: 0.14, level: -16.5, takes: 6 }),
  carbine: gun({ crack: 1, bright: 9000, blast: 0.85, len: 0.14, thump: 0.65, low: 72, works: [0.05, 0.6, 1.35], hall: 1.1, big: 0.24, level: -12.5 }),
  rifle: gun({ crack: 1.15, bright: 11000, blast: 0.7, len: 0.1, thump: 0.55, low: 84, works: [0.045, 0.55, 1.7], hall: 1, big: 0.22, level: -15.5, takes: 6 }),
  ak: gun({ crack: 0.95, bright: 7200, blast: 1.05, len: 0.16, thump: 0.9, low: 62, works: [0.05, 0.9, 0.9], hall: 1.2, big: 0.26, level: -15, takes: 6 }),
  bolt: gun({ crack: 1.2, bright: 9500, blast: 1.1, len: 0.26, thump: 0.9, low: 54, hall: 1.9, big: 0.42, level: -10.5, takes: 3 }),
  shotgun: gun({ crack: 0.8, bright: 6500, blast: 1.5, len: 0.34, thump: 1.1, low: 46, hall: 1.5, big: 0.34, level: -10.5, takes: 3 }),
  lmg: gun({ crack: 0.85, bright: 7000, blast: 1.1, len: 0.13, thump: 1, low: 56, works: [0.045, 0.8, 0.66], hall: 0.9, big: 0.2, level: -14.5, takes: 6 }),
  /** What uranium adds, laid over the gun it came out of. */
  blue: { len: 0.9, level: -18, takes: 4, make: (p) => { p.tone({ len: 0.26, f: p.near(2900), to: 260, g: 0.3, drop: 5, shape: "saw" }); p.tone({ len: 0.34, f: p.near(1450), to: 130, g: 0.4, drop: 4.5, shake: 0.12, shakes: 63 }); for (let i = 0; i < 9; i++) p.air({ at: 0.03 + p.r() * 0.2, len: 0.012, lo: 3000, hi: 11000, g: p.r() * 0.7 }); p.hall(1.2, 0.35, 0.2); } },
  pump: { len: 0.7, level: -21, takes: 3, make: (p) => { p.air({ at: 0.14, len: 0.07, lo: 900, hi: 6000, g: 0.4, swell: 1 }); p.ring({ at: 0.2, modes: STEEL, g: 0.6, pitch: 0.72, click: 0.8 }); p.air({ at: 0.29, len: 0.07, lo: 900, hi: 6500, g: 0.4, swell: 1 }); p.ring({ at: 0.36, modes: STEEL, g: 0.75, pitch: 0.6, click: 1 }); p.tone({ at: 0.36, len: 0.06, f: 190, to: 100, g: 0.5 }); p.hall(0.6, 0.12); } },
  reload: { len: 1, level: -23, takes: 2, make: (p) => { p.ring({ modes: STEEL, g: 0.4, pitch: 0.9, click: 0.8 }); p.air({ at: 0.04, len: 0.12, lo: 700, hi: 5000, g: 0.24, swell: 1 }); p.tone({ at: 0.32, len: 0.07, f: 170, to: 95, g: 0.5 }); p.ring({ at: 0.32, modes: STEEL, g: 0.6, pitch: 0.7, click: 1 }); p.hall(0.5, 0.1); } },
  ready: { len: 0.5, level: -23, takes: 2, make: (p) => { p.ring({ modes: STEEL, g: 0.5, pitch: 1.05, click: 0.9 }); p.ring({ at: 0.075, modes: STEEL, g: 0.7, pitch: 0.78, click: 1 }); p.tone({ at: 0.075, len: 0.05, f: 200, to: 120, g: 0.4 }); } },
  empty: { len: 0.15, level: -27, takes: 2, make: (p) => p.ring({ modes: [[1980, 0.4, 0.03], [3300, 0.3, 0.02], [820, 0.3, 0.03]], click: 0.8 }) },
  knife: { len: 0.5, level: -22, takes: 3, make: (p) => { p.air({ len: 0.13, lo: 900, hi: 5500, to: 1.9, g: 0.4, swell: 1.6 }); p.ring({ at: 0.02, modes: [[4100, 0.2, 0.2], [6300, 0.14, 0.14]], g: 0.4 }); p.air({ at: 0.09, len: 0.08, lo: 180, hi: 1500, g: 0.8 }); p.tone({ at: 0.09, len: 0.08, f: 170, to: 80, g: 0.5 }); } },
  throw: { len: 0.4, level: -26, takes: 2, make: (p) => { p.ring({ modes: [[2900, 0.3, 0.09], [4700, 0.2, 0.06]], g: 0.5, click: 0.6 }); p.air({ at: 0.05, len: 0.24, lo: 500, hi: 3000, to: 1.5, g: 0.5, swell: 1.4 }); } },
  clink: { len: 0.5, level: -25, takes: 4, make: (p) => { p.ring({ modes: STEEL, g: 0.7, pitch: p.near(1.25), click: 0.6 }); p.hall(0.8, 0.2); } },
  boom: { len: 3.4, level: -8, takes: 3, make: (p) => { p.air({ len: 0.04, lo: 900, hi: 9000, g: 1, rise: 0.0004 }); p.air({ len: 0.75, lo: 40, hi: 1500, to: 0.22, g: 2.4, rise: 0.002 }); p.tone({ len: 0.9, f: 130, to: 34, g: 1.5, drop: 9 }); p.drive(3); for (let i = 0; i < 26; i++) { const at = 0.22 + p.r() ** 1.6 * 1.3; p.ring({ at, modes: p.r() < 0.5 ? WOOD : STEEL, g: 0.09 * (1 - at / 2), pitch: p.near(1.2, 0.5), pan: p.r() * 1.6 - 0.8, click: 0.5 }); } p.hall(2.4, 0.5, 0.45, 1.6, 0.02); } },
  // ------------------------------------------------------------------------------------------- Horde: them, and you
  groan: { len: 2.6, level: -23, takes: 8, make: (p, k) => { const f = [68, 82, 74, 96, 61, 88, 104, 72][k], len = 0.85 + (k % 4) * 0.22, S: Vowel[][] = [["uh", "o", "u"], ["o", "a", "uh"], ["u", "uh", "r"], ["uh", "a", "o"], ["r", "o", "u"], ["a", "uh", "r"], ["e", "uh", "o"], ["u", "o", "uh"]]; p.mouth({ len, pitch: [f, f * (k % 2 ? 1.32 : 1.1), f * 1.05, f * 0.78], says: S[k], rough: 0.85, breath: 0.4, rise: 0.14, end: 0.3, size: 0.86 + (k % 3) * 0.06 }); p.drive(1.8).hall(1.7, 0.4, 0.5, 1.2); } },
  /** It has seen you. Shorter, higher, nearer. */
  snarl: { len: 1.5, level: -21, takes: 5, make: (p, k) => { const f = 118 + k * 13; p.mouth({ len: 0.46 + k * 0.05, pitch: [f * 0.8, f * 1.5, f * 1.1], says: k % 2 ? ["r", "a", "e"] : ["uh", "e", "r"], rough: 1, breath: 0.6, rise: 0.05, end: 0.14 }); p.drive(2.6).hall(0.9, 0.2, 0.45); } },
  thud: { len: 0.4, level: -21, takes: 5, make: (p) => { p.tone({ len: 0.1, f: p.near(190), to: 72, g: 0.8, drop: 10 }); p.air({ len: 0.06, lo: 200, hi: p.near(1700), g: 0.9 }); p.air({ at: 0.012, len: 0.07, lo: 900, hi: 4200, g: 0.16 }); } },
  drop: { len: 1.6, level: -21, takes: 5, make: (p, k) => { p.mouth({ len: 0.34, pitch: [120 + k * 9, 84, 60], says: ["a", "uh", "u"], rough: 0.9, breath: 0.6, rise: 0.02, end: 0.16, g: 0.5 }); p.tone({ at: 0.27, len: 0.2, f: 120, to: 48, g: 1, drop: 8 }); p.air({ at: 0.27, len: 0.16, lo: 80, hi: 900, g: 0.9 }); p.air({ at: 0.36, len: 0.12, lo: 300, hi: 1900, g: 0.18, swell: 1 }); p.hall(1.1, 0.2, 0.5); } },
  hurt: { len: 0.9, level: -15, takes: 4, make: (p, k) => { p.tone({ len: 0.14, f: 180, to: 58, g: 1.1, drop: 10 }); p.air({ len: 0.07, lo: 150, hi: 2200, g: 0.9 }); p.mouth({ at: 0.03, len: 0.24, pitch: [190 + k * 8, 158, 126], says: k % 2 ? ["uh", "a"] : ["a", "uh"], rough: 0.25, breath: 0.25, rise: 0.012, end: 0.1, g: 0.7 }); p.hall(0.6, 0.12); } },
  howl: { len: 4.6, level: -19, make: (p) => { p.mouth({ len: 2.1, pitch: [260, 430, 520, 505, 470, 300], says: ["u", "o", "u", "u", "o"], rough: 0.12, breath: 0.12, rise: 0.25, end: 0.5, size: 1.1, pan: -0.45 }); p.mouth({ at: 0.75, len: 1.9, pitch: [310, 560, 640, 610, 380], says: ["u", "o", "u", "o"], rough: 0.16, breath: 0.12, rise: 0.2, end: 0.5, size: 1.2, g: 0.45, pan: 0.5 }); p.hall(3.2, 0.9, 0.4, 1.7, 0.04); } },
  bark: { len: 0.8, level: -18, takes: 5, make: (p, k) => { const f = 300 + k * 24; p.mouth({ len: 0.15, pitch: [f, f * 1.7, f * 0.9], says: ["o", "a", "uh"], rough: 0.7, breath: 0.45, rise: 0.008, end: 0.05, size: 1.08 }); p.drive(2.4).hall(0.8, 0.2); } },
  yelp: { len: 0.9, level: -19, takes: 3, make: (p, k) => { p.mouth({ len: 0.2, pitch: [620 + k * 50, 940, 520], says: ["a", "i", "e"], rough: 0.2, breath: 0.2, rise: 0.008, end: 0.09, size: 1.15 }); p.tone({ at: 0.17, len: 0.14, f: 130, to: 60, g: 0.5 }); p.hall(0.9, 0.2); } },
  crack: { len: 0.7, level: -19, takes: 4, make: (p) => { for (let i = 0; i < 5; i++) p.ring({ at: i * 0.016 + p.r() * 0.02, modes: WOOD, g: 0.7 - i * 0.1, pitch: p.near(1.7, 0.4), click: 1.6 }); p.air({ len: 0.14, lo: 600, hi: 5200, g: 0.5 }); p.tone({ len: 0.09, f: 190, to: 90, g: 0.5 }); p.hall(0.7, 0.16); } },
  hammer: { len: 0.7, level: -19, takes: 4, make: (p) => { p.ring({ modes: WOOD, g: 1.1, pitch: p.near(1.05), click: 1.2 }); p.ring({ modes: [[2650, 0.3, 0.1], [4020, 0.2, 0.06]], g: 0.5 }); p.tone({ len: 0.09, f: 210, to: 100, g: 0.6 }); p.hall(0.9, 0.2); } },
  doorway: { len: 3, level: -15, make: (p) => { for (let i = 0; i < 6; i++) p.ring({ at: i * 0.05 + p.r() * 0.03, modes: STEEL, g: 0.5, pitch: p.near(0.8, 0.2), click: 0.8, pan: p.r() - 0.5 }); p.air({ at: 0.1, len: 0.9, lo: 90, hi: 900, g: 0.7, swell: 1.4 }); p.tone({ at: 0.15, len: 0.7, f: 96, to: 74, g: 0.14, shape: "saw", shake: 0.05, shakes: 13, hold: true }); p.ring({ at: 0.95, modes: PLATE, g: 1.1, pitch: 0.6, click: 0.6 }); p.tone({ at: 0.95, len: 0.4, f: 120, to: 42, g: 1.2, drop: 8 }); p.hall(2, 0.35, 0.5, 1.5); } },
  till: { len: 1.2, level: -22, takes: 2, make: (p) => { p.ring({ modes: STEEL, g: 0.4, pitch: 0.9, click: 0.7 }); p.ring({ at: 0.09, modes: [[2093, 0.5, 0.55], [4190, 0.24, 0.3], [6270, 0.14, 0.16]], g: 0.8, loose: 0.004 }); p.air({ at: 0.03, len: 0.1, lo: 700, hi: 5000, g: 0.16, swell: 1 }); p.hall(0.6, 0.12); } },
  sip: { len: 1.6, level: -21, make: (p) => { p.ring({ modes: CUP, g: 0.4, click: 0.2 }); p.air({ at: 0.08, len: 0.3, lo: 1500, hi: 7000, to: 1.4, g: 0.2, swell: 1.4 }); p.play(celesta, 74, 0.36, 0.4, 0.8).play(celesta, 77, 0.43, 0.4, 0.8).play(celesta, 81, 0.5, 0.6, 0.9); p.hall(0.9, 0.16); } },
  heart: { len: 1.4, level: -23, make: (p) => { for (const at of [0, 0.17]) p.tone({ at, len: 0.16, f: 105, to: 52, g: at ? 0.6 : 0.8 }); p.play(celesta, 77, 0.3, 0.4, 0.6).play(celesta, 81, 0.38, 0.6, 0.6); p.hall(0.9, 0.16); } },
  round: { len: 4.6, level: -17, make: (p) => { for (const [m, at] of [[45, 0], [46, 0.42], [50, 0.84]]) p.play(iron, m, at, 1.4, 1).play(strings, m, at, 0.5, 0.9); for (const m of [38, 45, 53]) p.play(strings, m, 1.26, 1.6, 1); p.play(iron, 53, 1.26, 2, 1); for (const at of [0, 0.42, 0.84, 1.26]) p.tone({ at, len: 0.6, f: 110, to: 42, g: 0.9, drop: 8 }); p.hall(3, 0.6, 0.45, 1.6); } },
  roundend: { len: 3, level: -22, make: (p) => { [[62, 0], [65, 0.16], [69, 0.32], [74, 0.5]].forEach(([m, at]) => p.play(vibes, m, at, 1, 0.7)); for (const m of [50, 57, 62, 65]) p.play(strings, m, 0.4, 1.1, 0.5); p.hall(2, 0.4); } },
  power: { len: 5, level: -14, make: (p) => { p.ring({ modes: PLATE, g: 1, pitch: 0.7, click: 1 }); p.tone({ len: 0.4, f: 130, to: 45, g: 1.1 }); p.tone({ at: 0.35, len: 2.8, f: 34, to: 120, g: 0.3, shape: "saw", drop: 2, hold: true, fade: 0.9, rise: 0.8 }); p.tone({ at: 0.35, len: 2.8, f: 180, to: 960, g: 0.05, drop: 2, hold: true, fade: 0.8, rise: 1 }); for (let i = 0; i < 5; i++) p.ring({ at: 0.7 + i * 0.4, modes: PLATE, g: 0.5, pitch: 0.9 + i * 0.06, click: 0.8, pan: i * 0.4 - 0.8 }); for (const m of [50, 57, 62, 66, 69, 74]) p.play(strings, m, 1.9, 1.7, 1).play(strings, m, 1.9, 1.7, 1); p.eq("low", 5200); p.hall(2.4, 0.4, 0.5, 1.6); } },
  powerup: { len: 1.8, level: -20, make: (p) => { [74, 77, 81, 86, 89].forEach((m, i) => p.play(lead, m, i * 0.055, 0.1, 0.8).play(celesta, m, i * 0.055, 0.5, 0.7)); p.air({ len: 0.4, lo: 2500, hi: 9000, to: 1.6, g: 0.06, swell: 1 }); p.hall(1.1, 0.22); } },
  spin: { len: 1, level: -24, make: (p) => [74, 77, 79, 81, 84, 86].forEach((m, i) => p.play(celesta, m, i * 0.085, 0.14, 0.6)) },
  bench: { len: 3.6, level: -19, make: (p) => { p.ring({ modes: PLATE, g: 0.7, click: 1 }); p.tone({ at: 0.1, len: 2.3, f: 70, to: 420, g: 0.16, shape: "saw", drop: 1.6, hold: true, rise: 0.4 }); p.tone({ at: 0.1, len: 2.3, f: 420, to: 2300, g: 0.07, drop: 1.6, hold: true, rise: 0.6, shake: 0.04, shakes: 17 }); for (let i = 0; i < 60; i++) p.air({ at: 0.2 + (i / 60) ** 0.7 * 2.1, len: 0.01, lo: 2600, hi: 11000, g: 0.2 + p.r() * 0.5, pan: p.r() - 0.5 }); p.hall(1.6, 0.35, 0.35); } },
  steam: { len: 1.8, level: -18, takes: 2, make: (p) => { p.air({ len: 1.2, lo: 1100, hi: 9500, g: 0.9, rise: 0.02 }); p.tone({ len: 0.5, f: 100, to: 48, g: 0.6 }); p.hall(1.4, 0.24); } },
  puff: { len: 0.25, level: -28, takes: 4, make: (p) => p.air({ len: 0.13, lo: 1400, hi: 7000, g: 0.5, swell: 1 }) },
  // ------------------------------------------------------------------------------------------- mini golf
  putt: { len: 0.3, level: -23, takes: 3, make: (p) => { p.ring({ modes: [[1450, 0.5, 0.05], [3300, 0.3, 0.03], [610, 0.3, 0.06]], click: 0.9 }); p.air({ at: 0.02, len: 0.12, lo: 900, hi: 3000, g: 0.05, swell: 1 }); } },
  knock: { len: 0.3, level: -25, takes: 4, make: (p) => p.ring({ modes: WOOD, g: 0.9, pitch: p.near(2.1), click: 0.7 }) },
  kettle: { len: 0.9, level: -24, takes: 3, make: (p) => { p.ring({ modes: [[1175, 0.5, 0.4], [2690, 0.3, 0.26], [4180, 0.16, 0.14]], loose: 0.012, click: 0.5 }); p.hall(0.5, 0.1); } },
  cup: { len: 2, level: -21, make: (p) => { [0, 0.06, 0.105, 0.14, 0.165, 0.185].forEach((at, i) => p.ring({ at, modes: WOOD, g: 0.7 - i * 0.09, pitch: 2.4 + i * 0.12, click: 0.5 })); [[79, 0.26], [83, 0.34], [86, 0.42]].forEach(([m, at]) => p.play(celesta, m, at, 0.6, 0.8)); p.hall(0.9, 0.18); } },
  splash: { len: 1.2, level: -20, takes: 3, make: (p) => { p.tone({ len: 0.1, f: 260, to: 90, g: 0.4 }); p.air({ len: 0.4, lo: 500, hi: 6500, to: 0.7, g: 0.7, rise: 0.008 }); for (let i = 0; i < 16; i++) p.bubble(0.08 + p.r() ** 1.4 * 0.6, p.near(850, 0.5), 0.05, 0.16 * p.r() + 0.05, p.r() * 1.2 - 0.6); p.hall(0.7, 0.14); } },
  sand: { len: 0.4, level: -26, takes: 3, make: (p) => { p.air({ len: 0.2, lo: 1500, hi: 7500, g: 0.6, rise: 0.006 }); p.tone({ len: 0.07, f: 120, to: 60, g: 0.4 }); } },
  // ------------------------------------------------------------------------------------------- bowling
  roll: { len: 1.8, level: -23, takes: 2, make: (p) => { p.tone({ len: 0.16, f: 140, to: 62, g: 0.8 }); p.ring({ modes: WOOD, g: 0.5, pitch: 0.7 }); p.air({ at: 0.04, len: 1.6, lo: 60, hi: 420, g: 1.2, swell: 0.5, flutter: 9 }); p.air({ at: 0.04, len: 1.6, lo: 500, hi: 1500, g: 0.1, swell: 0.5, flutter: 14 }); } },
  pin: { len: 0.35, level: -22, takes: 6, make: (p) => p.ring({ modes: PIN, g: 1, pitch: p.near(1, 0.12), click: 0.8 }) },
  crash: { len: 1.8, level: -15, takes: 3, make: (p) => { p.tone({ len: 0.18, f: 170, to: 66, g: 0.9 }); for (let i = 0; i < 24; i++) { const at = p.r() ** 1.7 * 0.6; p.ring({ at, modes: PIN, g: 1 - at, pitch: p.near(1, 0.18), click: 0.9, pan: p.r() * 1.2 - 0.6 }); } p.hall(0.9, 0.18); } },
  gutter: { len: 1.2, level: -23, make: (p) => { p.ring({ modes: PLATE, g: 0.8, pitch: 0.7, click: 0.6 }); p.air({ at: 0.03, len: 0.9, lo: 90, hi: 700, g: 0.8, swell: 0.5, flutter: 14 }); } },
  sweep: { len: 1.2, level: -26, make: (p) => { p.tone({ len: 0.9, f: 84, to: 98, g: 0.09, shape: "saw", hold: true, rise: 0.08 }); p.air({ len: 0.9, lo: 500, hi: 2600, g: 0.24, swell: 0.7 }); p.ring({ at: 0.9, modes: PLATE, g: 0.4, click: 0.6 }); } },
  strike: { len: 2.6, level: -19, make: (p) => { [[67, 0], [74, 0.07], [79, 0.14], [83, 0.21], [86, 0.28], [91, 0.35]].forEach(([m, at]) => p.play(lead, m, at, 0.1, 0.7)); for (const m of [67, 71, 74, 79, 83]) p.play(lead, m, 0.5, 0.7, 0.5).play(celesta, m + 12, 0.5, 1, 0.7); p.hall(1.2, 0.24); } },
  // ------------------------------------------------------------------------------------------- fishing
  cast: { len: 0.9, level: -24, takes: 2, make: (p) => { p.air({ len: 0.3, lo: 700, hi: 4600, to: 1.7, g: 0.6, swell: 1.8 }); for (let i = 0; i < 34; i++) p.ring({ at: 0.16 + i * 0.016 * (1 + i * 0.012), modes: [[2700, 0.3, 0.008]], g: 0.24 * (1 - i / 40), click: 0.4 }); } },
  plop: { len: 0.6, level: -24, takes: 3, make: (p) => { p.bubble(0, p.near(360), 0.12, 0.7); p.air({ len: 0.08, lo: 700, hi: 4200, g: 0.24 }); p.bubble(0.09, p.near(640), 0.06, 0.25); p.hall(0.8, 0.14); } },
  nibble: { len: 0.25, level: -27, takes: 4, make: (p) => { p.bubble(0, p.near(760), 0.05, 0.5); p.bubble(0.05, p.near(980), 0.04, 0.24); } },
  bite: { len: 1, level: -18, takes: 2, make: (p) => { p.air({ len: 0.24, lo: 500, hi: 6000, g: 0.6, rise: 0.005 }); p.ring({ at: 0.02, modes: [[2350, 0.5, 0.3], [4720, 0.24, 0.2]], g: 0.7 }); p.ring({ at: 0.13, modes: [[2350, 0.5, 0.3], [4720, 0.24, 0.2]], g: 0.7 }); for (let i = 0; i < 8; i++) p.bubble(0.05 + p.r() * 0.3, p.near(700, 0.4), 0.05, 0.16); } },
  reel: { len: 0.05, level: -31, takes: 5, make: (p) => p.ring({ modes: [[2300, 0.4, 0.016], [3900, 0.3, 0.01]], g: p.near(1, 0.2), click: 0.7 }) },
  runs: { len: 0.9, level: -21, takes: 2, make: (p) => { for (let i = 0; i < 46; i++) p.ring({ at: i * 0.0125, modes: [[1900 + i * 14, 0.4, 0.01]], g: 0.4, click: 0.6 }); p.air({ len: 0.5, lo: 600, hi: 3600, g: 0.3, swell: 1 }); } },
  snap: { len: 0.8, level: -18, make: (p) => { p.air({ len: 0.02, lo: 1500, hi: 11000, g: 1 }); p.play(guitar, 76, 0, 0.35, 1); p.tone({ len: 0.2, f: 1700, to: 300, g: 0.24, drop: 8 }); } },
  // ------------------------------------------------------------------------------------------- the garden
  dig: { len: 0.45, level: -24, takes: 4, make: (p) => { p.tone({ len: 0.08, f: 130, to: 64, g: 0.6 }); for (let i = 0; i < 12; i++) p.air({ at: p.r() * 0.18, len: 0.03, lo: p.near(700, 0.4), hi: 4200, g: 0.2 + p.r() * 0.3 }); } },
  water: { len: 0.9, level: -25, takes: 3, make: (p) => { p.air({ len: 0.55, lo: 1700, hi: 7500, g: 0.2, swell: 0.7 }); for (let i = 0; i < 22; i++) p.bubble(p.r() * 0.6, p.near(1500, 0.4), 0.03, 0.07 + p.r() * 0.1, p.r() - 0.5); } },
  fill: { len: 1.2, level: -23, make: (p) => { p.air({ len: 0.95, lo: 600, hi: 5200, g: 0.14, swell: 0.4, flutter: 5 }); for (let i = 0; i < 40; i++) p.bubble(0.02 + (i / 40) * 0.9, p.near(340 + i * 17, 0.18), 0.05, 0.13); } },
  cut: { len: 0.8, level: -23, takes: 3, make: (p) => { p.ring({ modes: [[3600, 0.3, 0.04], [5400, 0.2, 0.03]], click: 1 }); p.ring({ at: 0.055, modes: [[3100, 0.4, 0.05], [4800, 0.2, 0.03]], click: 1.2 }); p.play(celesta, 79, 0.08, 0.4, 0.7); } },
  shoo: { len: 0.6, level: -23, takes: 2, make: (p) => { p.air({ len: 0.03, lo: 700, hi: 5000, g: 0.9 }); for (let i = 0; i < 12; i++) p.air({ at: 0.06 + i * 0.022, len: 0.016, lo: 900, hi: 4200, g: 0.4 * (1 - i / 13) }); } },
  munch: { len: 0.2, level: -28, takes: 5, make: (p) => { for (let i = 0; i < 4; i++) p.air({ at: p.r() * 0.07, len: 0.02, lo: p.near(900, 0.3), hi: 5000, g: 0.5 }); } },
  // ------------------------------------------------------------------------------------------- the reactor cabinets
  stamp: { len: 0.4, level: -21, takes: 3, make: (p) => { p.tone({ len: 0.11, f: 170, to: 66, g: 0.9, drop: 10 }); p.ring({ modes: WOOD, g: 0.6, click: 0.8 }); p.air({ len: 0.05, lo: 300, hi: 2600, g: 0.6 }); } },
  slide: { len: 0.4, level: -28, takes: 3, make: (p) => p.air({ len: 0.24, lo: 1100, hi: 6200, to: 1.3, g: 0.4, swell: 1.2 }) },
  step: { len: 0.14, level: -28, takes: 5, make: (p) => { p.ring({ modes: [[620, 0.4, 0.04], [1750, 0.3, 0.025]], g: 0.8, click: 0.8 }); p.tone({ len: 0.04, f: 180, to: 110, g: 0.3 }); } },
  /** A counter. One click for one count. */
  count: { len: 0.03, level: -30, takes: 5, make: (p) => p.ring({ modes: [[2600, 0.5, 0.006], [4300, 0.3, 0.004]], g: p.near(1, 0.25), click: 1.4 }) },
  alarm: { len: 2.2, level: -18, make: (p) => { for (let i = 0; i < 4; i++) p.tone({ at: i * 0.26, len: 0.24, f: i % 2 ? 587 : 784, g: 0.24, shape: "pulse", wide: 0.4, hold: true, rise: 0.006 }); p.eq("low", 3200); p.hall(1.3, 0.24, 0.4, 1.3); } },
  peg: { len: 0.4, level: -27, takes: 7, make: (p, k) => p.play(celesta, [79, 81, 83, 86, 88, 91, 93][k], 0, 0.1, 0.8) },
  gate: { len: 0.4, level: -23, takes: 2, make: (p) => { p.ring({ modes: PLATE, g: 0.8, pitch: 1.5, click: 1 }); p.tone({ len: 0.08, f: 200, to: 90, g: 0.5 }); } },
  bin: { len: 0.7, level: -24, takes: 2, make: (p) => { p.tone({ len: 0.09, f: 210, to: 90, g: 0.5 }); p.play(celesta, 74, 0.01, 0.3, 0.7).play(celesta, 79, 0.07, 0.4, 0.7); } },
  core: { len: 2, level: -20, make: (p) => { [74, 79, 83, 86, 91].forEach((m, i) => p.play(vibes, m, i * 0.05, 0.9, 0.75)); p.tone({ len: 0.6, f: 90, to: 180, g: 0.2 }); p.hall(1.4, 0.3); } },
  lift: { len: 0.9, level: -26, takes: 2, make: (p) => { p.air({ len: 0.6, lo: 600, hi: 3200, to: 2.1, g: 0.4, swell: 0.9 }); p.tone({ len: 0.6, f: 170, to: 420, g: 0.12, drop: 2, hold: true, rise: 0.06 }); } },
};

/**
 * Voices: one short round syllable at a time, a few to a word, with no words in it. Pitch, the size of the head, and
 * how much air is what makes ten people out of one throat.
 */
type Who = Extract<EffectName, `voice.${string}`> extends `voice.${infer W}` ? W : never;
const SPEAK: Record<Who, { f: number; size: number; breath: number; rough: number; says: Vowel[]; level?: number }> = {
  mabel: { f: 196, size: 1.08, breath: 0.1, rough: 0.05, says: ["a", "uh", "o", "e", "u"] },
  holt: { f: 104, size: 0.92, breath: 0.08, rough: 0.12, says: ["uh", "o", "a", "e", "uh"] },
  colt: { f: 118, size: 0.95, breath: 0.12, rough: 0.05, says: ["a", "o", "uh", "e", "a"] },
  elena: { f: 232, size: 1.14, breath: 0.08, rough: 0, says: ["e", "a", "i", "o", "uh"] },
  tommy: { f: 128, size: 0.98, breath: 0.1, rough: 0.2, says: ["a", "uh", "a", "o", "e"] },
  marcus: { f: 146, size: 1, breath: 0.14, rough: 0.04, says: ["uh", "e", "a", "i", "o"] },
  priya: { f: 256, size: 1.18, breath: 0.1, rough: 0, says: ["i", "e", "a", "uh", "i"] },
  jordan: { f: 178, size: 1.08, breath: 0.12, rough: 0.03, says: ["o", "a", "e", "uh", "i"] },
  player: { f: 160, size: 1.04, breath: 0.1, rough: 0.02, says: ["uh", "a", "o", "e", "uh"] },
  kid: { f: 330, size: 1.34, breath: 0.1, rough: 0, says: ["a", "i", "e", "o", "a"] },
  narrator: { f: 150, size: 1, breath: 0.3, rough: 0, says: ["uh", "u", "uh", "o", "uh"], level: -30 },
};
for (const who of Object.keys(SPEAK) as Who[]) {
  const v = SPEAK[who];
  MADE[`voice.${who}`] = {
    len: 0.14,
    level: v.level ?? -26,
    takes: 5,
    make: (p, k) => p.mouth({ len: 0.082, pitch: [v.f * (1.04 + (k % 3) * 0.03), v.f * (0.94 + (k % 2) * 0.05)], says: [v.says[k], v.says[(k + 1) % 5]], g: 0.7, rough: v.rough, breath: v.breath, rise: 0.012, end: 0.034, size: v.size, open: 0.8 }).eq("low", 3600),
  };
}
export const EFFECTS = MADE as Record<string, Effect | undefined>;
export const EFFECT_IDS: string[] = [...NAMES];

export function makeEffect(id: string, rate: number): Stereo[] {
  const e = EFFECTS[id];
  if (!e) throw new Error(`no effect called ${id}`);
  let seed = 7;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return Array.from({ length: e.takes ?? 1 }, (_, k) => {
    const p = new Pad(rate, e.len, seed + k * 7919);
    e.make(p, k);
    return p.done(e.level);
  });
}
