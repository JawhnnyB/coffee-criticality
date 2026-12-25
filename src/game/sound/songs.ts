/**
 * The music, written out. One tune runs through all of it: four notes climbing, C D F A. It is on the title, it is a
 * waltz at the cafe, a bossa at the weekend and slow at the end of the day. On the night watch the second note
 * drops half a step, and in the zombie game it never finds its way home.
 *
 * Drafts by Claude. Every one is logged in docs/ai-content.md and waits for the owner's ears.
 */
import { bass, blip, celesta, chipbass, flute, growl, guitar, iron, keys, lead, muted, reed, strings, vibes } from "./instruments";
import { broken, chords, comp, held, kit, roots, total, tune, walk, type Note, type Part, type Song } from "./score";

const at = (notes: Note[], from: number): Note[] => notes.map(([b, d, m, v]) => [b + from, d, m, v]);
const softer = (notes: Note[], k: number): Note[] => notes.map(([b, d, m, v]) => [b, d, m, v * k]);

/** The tune, in F. */
const HOME_A = "C5:1.5 D5:.5 F5:1 A5:1 | G5:1.5 F5:.5 E5:2 | D5:1.5 E5:.5 F5:1 A5:1 | G5:3 r:1 | C5:1.5 D5:.5 F5:1 A5:1 | C6:1.5 A5:.5 G5:1 F5:1 | D5:1 F5:1 E5:1 G5:1 | F5:3 r:1";
const HOME_B = "D5:2 F5:1 A5:1 | Ab5:2 F5:1 D5:1 | C5:1.5 E5:.5 G5:2 | F#5:2 A5:1 C6:1 | Bb5:1.5 A5:.5 G5:1 D5:1 | E5:2 A5:2 | G5:1 E5:1 F#5:1 C5:1 | D5:1 F5:1 E5:2";
const HOME_CA = "Fmaj9 | Dm9 | Gm9 | C13 | Fmaj9 | Dm9 | Gm9 C7b9 | F6";
const HOME_CB = "Bbmaj7 | Bdim7 | Am7 | D7b9 | Gm9 | C13 | Am7 D7b9 | Gm9 C7";

function title(): Song {
  const A = chords(HOME_CA);
  const B = chords(HOME_CB);
  const all = chords([HOME_CA, HOME_CA, HOME_CB, HOME_CA].join(" | "));
  const swell: [number, number, number][] = [[0, 2.45, 0.42], [2.5, 1.5, 0.34]];
  return {
    title: "First Pot",
    bpm: 84,
    beats: 128,
    swing: 0.6,
    room: { size: 1.5, dark: 0.45, scale: 1, level: 0.8 },
    level: -20,
    tilt: [1, 1],
    parts: [
      { name: "keys", play: keys, notes: comp(all, swell, 4, { lo: 53, hi: 70, roll: 0.02 }), gain: 0.62, wide: 0.6, send: 0.2, tone: [["high", 130], ["highshelf", 3000, 1.5]] },
      { name: "bass", play: bass, notes: [...roots(A, [[0, 1.98, 0, 0.72], [2, 1.95, 1, 0.6]], 4), ...roots(A, [[0, 1.8, 0, 0.74], [2, 1.4, 1, 0.64], [3.5, 0.45, 0, 0.5]], 4, 32), ...walk(B, 0.74, 64), ...roots(A, [[0, 1.8, 0, 0.74], [2, 1.4, 1, 0.64], [3.5, 0.45, 0, 0.5]], 4, 96)], gain: 0.95, send: 0.03, lay: 0.006 },
      { name: "tune", play: vibes, notes: [...tune(HOME_A, 4, 0.66), ...tune(HOME_A, 4, 0.7, 32), ...tune(HOME_A, 4, 0.72, 96)], gain: 0.92, pan: -0.12, wide: 0.3, send: 0.34 },
      { name: "answer", play: flute, notes: [...tune("r:4 | r:2 C6:1 A5:1 | r:4 | r:1 E5:1 G5:1 Bb5:1 | A5:2 r:2 | r:4 | r:4 | r:1 A5:1 G5:1 C6:1", 4, 0.42, 32), ...tune(HOME_B, 4, 0.66, 64), ...tune("r:4 | r:2 C6:1 A5:1 | r:4 | r:1 E5:1 G5:1 Bb5:1 | A5:2 r:2 | r:4 | r:4 | r:4", 4, 0.4, 96)], gain: 0.8, pan: 0.2, send: 0.4 },
      { name: "strings", play: strings, notes: [...held(A, 57, 72, 0.2), ...held(A, 57, 74, 0.34, 32), ...held(B, 57, 74, 0.42, 64), ...held(A, 57, 74, 0.36, 96)], gain: 0.62, send: 0.4 },
      ...kit(["w x.......x.......", "b ....o.......o..."], 0.25, 8, 4, 0, 1.1),
      ...kit(["w x.......x.......", "b ....x.......x.o.", "y o...o...o..oo...", "k o.......o......."], 0.25, 8, 4, 32, 1),
      ...kit(["b ....x.......x...", "y x...x..ox...x..o", "k o.....o...o.....", "w x.......x......."], 0.25, 8, 4, 64, 1),
      ...kit(["w x.......x.......", "b ....x.......x.o.", "y o...o...o..oo...", "k o.......o......."], 0.25, 8, 4, 96, 1),
    ],
  };
}

function cafe(): Song {
  const CA = "Gmaj7 | Em7 | Am7 | D9 | Bm7 | E7b9 | Am9 | D13";
  const CB = "G9 | Cmaj7 | Cm6 | Gmaj7 | Em7 | A9 | Am7 | D13";
  const CC = "G9 | Cmaj7 | Cm6 | Bm7 | E7b9 | A9 | D13 | G6";
  const all = chords([CA, CB, CA, CC].join(" | "), 3);
  const round = total(all);
  const A = "D5:1.5 E5:.5 G5:1 | B5:2 G5:1 | C5:1.5 E5:.5 A5:1 | F#5:3 | D5:1.5 F#5:.5 A5:1 | G#5:2 E5:1 | C5:1 E5:1 G5:1 | F#5:2 E5:1";
  const B = "F5:1.5 G5:.5 B5:1 | E5:2 G5:1 | Eb5:1.5 G5:.5 A5:1 | B5:2 D5:1 | G5:1.5 F#5:.5 E5:1 | C#5:2 E5:1 | C5:1 D5:1 E5:1 | F#5:2 r:1";
  const C = "F5:1.5 G5:.5 B5:1 | C6:2 B5:1 | A5:1.5 G5:.5 Eb5:1 | D5:2 F#5:1 | E5:1.5 G#5:.5 B5:1 | A5:1 G5:1 E5:1 | D5:1 E5:1 F#5:1 | G5:2 r:1";
  const song = tune([A, B, A, C].join(" | "), 3, 0.68);
  const two = (n: Note[]) => [...n, ...at(n, round)];
  return {
    title: "Mabel's Waltz",
    bpm: 132,
    beats: round * 2,
    swing: 0.58,
    room: { size: 0.9, dark: 0.5, scale: 0.8, level: 0.8 },
    level: -20,
    tilt: [1, 0.5],
    parts: [
      { name: "guitar", play: guitar, notes: two(comp(all, [[1, 0.8, 0.44], [2, 0.7, 0.36]], 3, { lo: 55, hi: 71, roll: 0.03 })), gain: 0.56, pan: 0.32, wide: 0.2, send: 0.16, tone: [["high", 140], ["peak", 240, 2]] },
      { name: "bass", play: bass, notes: [...roots(all, [[0, 2.4, 0, 0.7]], 3), ...walk(all, 0.62, round)], gain: 0.9, send: 0.03 },
      // The first time through, the reed in the corner. The second time the keys have it, and the reed only answers.
      { name: "reed", play: reed, notes: [...song, ...tune([A, B].map(() => "r:3 | r:3 | r:3 | A5:1 F#5:1 D5:1 | r:3 | r:3 | r:3 | r:1 A5:1 C6:1").join(" | "), 3, 0.4, round), ...tune("r:3 | r:3 | r:3 | A5:1 F#5:1 D5:1 | r:3 | r:3 | r:3 | r:3 | r:3 | E6:2 D6:1 | r:3 | r:3 | r:3 | r:3 | r:3 | r:1 B5:1 G5:1", 3, 0.42, round + 48)], gain: 0.72, pan: -0.24, send: 0.26 },
      { name: "keys", play: keys, notes: [...softer(comp(all, [[0, 2.6, 0.3]], 3, { lo: 52, hi: 68, roll: 0.02 }), 1), ...at(song, round)], gain: 0.62, wide: 0.4, send: 0.2, tone: [["high", 150], ["highshelf", 3000, 2]] },
      ...kit(["b ..x.o.", "w x.....", "y - o....."], 0.5, 32, 3, 0, 1),
      ...kit(["b ..x.x. ..x.o.", "w x.....", "y x.o.o. x...oo", "k o....."], 0.5, 32, 3, round, 0.95),
    ],
  };
}

function plant(): Song {
  const CA = "Dm9 | G13 | Cmaj9 | Am9 | Dm9 | G13 | Cmaj9 | Am9";
  const CB = "Fmaj9 | Em7 | Dm9 | G7sus G13 | Fmaj9 | Em7 A7b9 | Dm9 | G13";
  const all = chords([CA, CA, CB, CA].join(" | "));
  const A = chords(CA);
  const B = chords(CB);
  const TA = "r:1 G4:.5 A4:.5 C5:1 E5:1 | D5:3 r:1 | r:1 G4:.5 A4:.5 C5:1 G5:1 | E5:3 r:1 | r:1 G4:.5 A4:.5 C5:1 E5:1 | D5:1.5 E5:.5 B4:2 | r:1 G4:.5 B4:.5 D5:1 E5:1 | C5:3 r:1";
  const TB = "A5:1.5 G5:.5 E5:2 | G5:1.5 E5:.5 D5:2 | F5:1.5 E5:.5 C5:2 | D5:1 C5:1 B4:2 | A5:1.5 G5:.5 E5:2 | G5:1 E5:1 C#5:2 | D5:1 E5:1 F5:1 A5:1 | G5:2 B4:2";
  const run = [0, -1, 2, 1, -1, 3, -1, 2, 1, -1, 2, -1, 3, 2, -1, 1];
  return {
    title: "On Shift",
    bpm: 88,
    beats: 128,
    swing: 0.57,
    per: 0.5,
    room: { size: 1.3, dark: 0.5, scale: 1, level: 0.75 },
    level: -21,
    tilt: [0.5, 1],
    parts: [
      { name: "keys", play: keys, notes: comp(all, [[0, 1.3, 0.46], [2.5, 1.2, 0.38]], 4, { lo: 53, hi: 70, roll: 0.018 }), gain: 0.62, wide: 0.6, send: 0.2, tone: [["high", 140], ["highshelf", 3000, 1]] },
      { name: "picking", play: muted, notes: [...broken(A, run, 0.25, 0.5, { lo: 60, hi: 76, from: 0, hold: 0.25 }), ...broken(A, run, 0.25, 0.52, { lo: 60, hi: 76, from: 32, hold: 0.25 }), ...broken(A, run, 0.25, 0.52, { lo: 60, hi: 76, from: 96, hold: 0.25 })], gain: 0.95, pan: 0.38, wide: 0.3, send: 0.3 },
      { name: "bass", play: bass, notes: roots(all, [[0, 1.4, 0, 0.78], [1.5, 0.45, 0, 0.5], [2.5, 0.9, 1, 0.64], [3.5, 0.4, 2, 0.5]], 4), gain: 0.95, send: 0.02, lay: 0.008 },
      { name: "tune", play: vibes, notes: [...tune(TA, 4, 0.6, 32), ...tune(TA, 4, 0.62, 96)], gain: 0.86, pan: -0.2, wide: 0.3, send: 0.4 },
      { name: "bridge", play: flute, notes: tune(TB, 4, 0.56, 64), gain: 0.62, pan: -0.1, send: 0.42 },
      { name: "strings", play: strings, notes: [...held(B, 57, 74, 0.36, 64), ...held(A, 57, 72, 0.26, 96)], gain: 0.6, send: 0.4 },
      ...kit(["k x.....o.x.......", "r ....x.......x...", "j x.o.x.o.x.o.x.oo"], 0.25, 16, 4, 0, 0.6, 0.12, 0.004),
      ...kit(["b ....x.......x...", "j x.o.x.o.x.o.x.o.", "k x.......x......."], 0.25, 8, 4, 64, 0.58),
      ...kit(["k x.....o.x.....o.", "r ....x.......x..o", "j x.o.x.o.x.o.x.oo"], 0.25, 8, 4, 96, 0.6, 0.12, 0.004),
    ],
  };
}

function lot(): Song {
  const CA = "Dadd9 | Gmaj7 | Dadd9 | A7sus | Bm7 | Gmaj7 | Em7 | A7sus";
  const CB = "Gmaj7 | A7sus A7 | F#m7 | Bm7 | Em7 | Gm6 | Dadd9 | A7sus";
  const all = chords([CA, CB, CA].join(" | "));
  const TA = "A4:1.5 B4:.5 D5:1 F#5:1 | F#5:2 D5:2 | A4:1.5 B4:.5 D5:1 A5:1 | E5:4 | F#5:1.5 E5:.5 D5:2 | B4:1.5 D5:.5 F#5:2 | G5:1 F#5:1 E5:2 | E5:3 r:1";
  const TB = "D5:2 G5:2 | D5:1 E5:1 C#5:2 | A5:2 F#5:2 | D5:2 F#5:2 | G5:1.5 F#5:.5 E5:2 | Bb4:2 D5:1 E5:1 | F#5:3 E5:1 | E5:2 r:2";
  return {
    title: "The Long Way In",
    bpm: 74,
    beats: 96,
    room: { size: 2.2, dark: 0.35, scale: 1.2, level: 0.85 },
    level: -21,
    tilt: [0, 1],
    parts: [
      { name: "guitar", play: guitar, notes: broken(all, [9, 0, 1, 2, 3, 2, 1, 2], 0.5, 0.6, { lo: 55, hi: 74, hold: 1.7 }), gain: 0.78, pan: -0.15, wide: 0.5, send: 0.28, tone: [["high", 70], ["peak", 200, 1.5]] },
      { name: "strings", play: strings, notes: [...held(chords(CA), 55, 72, 0.22), ...held(chords(CB), 57, 76, 0.4, 32), ...held(chords(CA), 57, 74, 0.32, 64)], gain: 0.7, send: 0.5 },
      { name: "tune", play: flute, notes: [...tune(TB, 4, 0.52, 32), ...tune(TA, 4, 0.58, 64)], gain: 0.58, pan: 0.15, send: 0.5 },
      { name: "bells", play: celesta, notes: [...tune(TA, 4, 0.4), ...softer(tune("r:2 A5:1 F#5:1 | r:4 | r:2 D6:1 A5:1 | r:4 | r:2 F#5:1 A5:1 | r:4 | r:2 B5:1 G5:1 | r:4", 4, 0.4, 32), 0.8)], gain: 0.85, pan: 0.3, send: 0.6 },
      { name: "bass", play: bass, notes: roots(all, [[0, 3.6, 0, 0.6]], 4, 0, 33), gain: 0.62, send: 0.05 },
    ],
  };
}

function arcade(): Song {
  const CA = "Am7 | D9 | Gmaj7 | Em7 | Am7 | D9 | Gmaj7 | E7b9";
  const CB = "Cmaj7 | D | Bm7 | Em7 | Cmaj7 | D | Em7 | E7b9";
  const all = chords([CA, CA, CB, CA].join(" | "));
  const TA = "C5:.75 D5:.25 E5:.5 G5:.5 A5:1 G5:.5 E5:.5 | F#5:.75 E5:.25 D5:.5 F#5:.5 A5:1 r:1 | B5:.75 A5:.25 G5:.5 F#5:.5 D5:1 G5:.5 A5:.5 | B5:1 G5:1 E5:1 r:1 | C5:.75 D5:.25 E5:.5 G5:.5 A5:1 C6:.5 A5:.5 | F#5:.75 E5:.25 D5:.5 F#5:.5 A5:1 r:1 | G5:.75 A5:.25 B5:.5 D6:.5 B5:1 G5:1 | G#5:1 B5:1 E6:1 r:1";
  const TB = "E5:.5 G5:.5 B5:1 G5:.5 E5:.5 C5:1 | F#5:.5 A5:.5 D6:1 A5:.5 F#5:.5 D5:1 | B5:1 A5:.5 F#5:.5 D5:1 F#5:1 | G5:1.5 F#5:.5 E5:2 | E5:.5 G5:.5 C6:1 B5:.5 G5:.5 E5:1 | D6:1 A5:.5 F#5:.5 D5:1 A5:1 | B5:3 r:1 | B5:1 G#5:1 E5:2";
  const roll = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 3, 2, 1, 2];
  const line: [number, number, 0 | 1 | 2, number][] = [[0, 0.4, 0, 0.9], [0.75, 0.22, 0, 0.6], [1, 0.4, 2, 0.75], [1.75, 0.22, 0, 0.6], [2.25, 0.22, 0, 0.7], [2.5, 0.4, 2, 0.8], [3, 0.4, 1, 0.75], [3.5, 0.4, 2, 0.65]];
  return {
    title: "One More Token",
    bpm: 122,
    beats: 128,
    swing: 0.53,
    per: 0.5,
    room: { size: 0.8, dark: 0.35, scale: 0.8, level: 0.6 },
    level: -20,
    parts: [
      { name: "chip", play: lead, notes: [...tune(TA, 4, 0.7, 32), ...tune(TB, 4, 0.7, 64), ...tune(TA, 4, 0.74, 96)], gain: 0.72, pan: -0.08, send: 0.3 },
      { name: "echo", play: lead, notes: [...at(softer(tune(TB, 4, 0.7, 64), 0.32), 0.75), ...at(softer(tune(TA, 4, 0.7, 96), 0.32), 0.75)], gain: 0.62, pan: 0.5, send: 0.3 },
      { name: "run", play: blip, notes: broken(all, roll, 0.25, 0.42, { lo: 64, hi: 80, hold: 0.2 }), gain: 0.6, pan: 0.36, wide: 0.6, send: 0.25, tone: [["high", 300]] },
      { name: "bass", play: chipbass, notes: roots(all, line, 4), gain: 0.66, send: 0.02 },
      { name: "keys", play: keys, notes: comp(all, [[0.5, 0.4, 0.5], [1.5, 0.4, 0.5], [2.75, 0.8, 0.55]], 4, { lo: 55, hi: 72 }), gain: 0.32, pan: -0.3, wide: 0.4, send: 0.16, tone: [["high", 200], ["highshelf", 3000, 2]] },
      ...kit(["k X...x...X...x...", "h ..x...x...x...x."], 0.25, 8, 4, 0, 0.5),
      ...kit(["k X...x...X...x.o.", "c ....x.......x...", "h x.xox.xox.xox.xo", "o - ..............x."], 0.25, 24, 4, 32, 0.52),
    ],
  };
}

/** Horde keeps its calm half and its loud half as two takes of the same bars, so the game can lean from one to the other. */
const HOUR = "Dm | Dm | Dm | Dm | Eb/D | Eb/D | Dm | Dm | Gm6/D | Gm6/D | Dm | Dm | A7b9 | A7b9 | Dm | Dm";
function hordeCalm(): Song {
  const cs = chords([HOUR, HOUR].join(" | "));
  const slow = "A3:1.5 Bb3:.5 D4:1 F4:1 | E4:4 | r:4 | r:4 | G4:1.5 F4:.5 Eb4:2 | Bb3:4 | r:4 | r:4 | Bb3:1.5 D4:.5 E4:1 G4:1 | F4:2 E4:2 | r:4 | r:4 | C#4:1.5 E4:.5 G4:1 Bb4:1 | A4:4 | r:4 | r:4";
  return {
    title: "Hour Four",
    bpm: 96,
    beats: 128,
    room: { size: 3.6, dark: 0.5, scale: 1.5, level: 1 },
    level: -23,
    tilt: [1, 0],
    parts: [
      { name: "bars", play: iron, notes: [...tune(slow, 4, 0.56), ...tune(slow, 4, 0.6, 64, 12)], gain: 0.62, pan: -0.1, wide: 0.5, send: 0.7 },
      { name: "drone", play: strings, notes: [...held(cs, 45, 60, 0.36), ...Array.from({ length: 16 }, (_, i): Note => [i * 8, 8, 26 + (i % 2) * 12, 0.36])], gain: 0.75, send: 0.4 },
      { name: "high", play: strings, notes: [[16, 14, 87, 0.12], [48, 14, 85, 0.13], [80, 14, 87, 0.14], [112, 15, 86, 0.14]], gain: 0.5, pan: 0.4, send: 0.9 },
      { name: "pulse", play: bass, notes: roots(cs, [[0, 0.9, 0, 0.7], [0.5, 0.6, 0, 0.42]], 4, 0, 26), gain: 0.8, send: 0.12 },
      ...kit(["q x.....o.........", "p - - - o..............."], 0.25, 32, 4, 0, 0.42, 0.7),
    ],
  };
}
function hordeLoud(): Song {
  const cs = chords([HOUR, HOUR].join(" | "));
  const drive: [number, number, 0 | 1 | 2, number][] = [[0, 0.24, 0, 1], [0.5, 0.2, 0, 0.6], [0.75, 0.2, 0, 0.7], [1.25, 0.2, 0, 0.7], [1.5, 0.3, 2, 0.85], [2, 0.24, 0, 0.9], [2.5, 0.2, 0, 0.6], [2.75, 0.2, 0, 0.7], [3.25, 0.2, 0, 0.7], [3.5, 0.3, 1, 0.8]];
  const tense = "D4:1 r:.5 D4:.5 Eb4:1 D4:1 | F4:1 r:.5 F4:.5 E4:1 D4:1 | A4:2 G4:1 F4:1 | E4:3 r:1 | G4:1 r:.5 G4:.5 Bb4:1 G4:1 | Eb4:1 r:.5 Eb4:.5 G4:1 Bb4:1 | A4:2 F4:1 D4:1 | E4:3 r:1 | Bb4:1 r:.5 Bb4:.5 G4:1 E4:1 | D4:1 r:.5 D4:.5 E4:1 G4:1 | A4:2 F4:2 | D4:3 r:1 | C#4:1 r:.5 E4:.5 G4:1 Bb4:1 | A4:1 G4:1 E4:1 C#4:1 | D4:2 A4:2 | D5:3 r:1";
  return {
    title: "Hour Four, at the windows",
    bpm: 96,
    beats: 128,
    room: { size: 1.7, dark: 0.45, scale: 1.3, level: 0.8 },
    level: -20,
    tilt: [0.5, 1.5],
    parts: [
      { name: "growl", play: growl, notes: roots(cs, drive, 4, 0, 26), gain: 0.8, send: 0.04, tone: [["peak", 700, 3]] },
      { name: "stabs", play: strings, notes: [...tune(tense, 4, 0.62), ...tune(tense, 4, 0.68, 64)], gain: 0.9, pan: -0.15, send: 0.4 },
      { name: "octave", play: strings, notes: tune(tense, 4, 0.56, 64, 12), gain: 0.55, pan: 0.25, send: 0.45 },
      ...kit(["t X.....x.x.....x. X.....x.x...x.xx", "u ...x......x.x..."], 0.25, 32, 4, 0, 0.52, 0.34),
      ...kit(["s ....X.......X..o ....X..o....X.xx", "h x.x.x.x.x.x.x.x."], 0.25, 32, 4, 0, 0.6, 0.24),
    ],
  };
}

function night(): Song {
  const CA = "Dm9 | Bbmaj7 | Gm9 | A7sus A7 | Dm9 | Fmaj7 | Bbmaj7 | A7sus";
  const CB = "Gm9 | C9 | Fmaj7 | Bbmaj7 | Em7b5 | A7b9 | Dm9 | Dm6";
  const all = chords([CA, CB, "Dm9 | Bbmaj7 | Gm9 | A7sus"].join(" | "));
  const T = "A4:1.5 Bb4:.5 D5:1 F5:1 | A5:2 F5:2 | Bb4:1.5 D5:.5 F5:1 A5:1 | E5:2 C#5:2 | F5:1.5 E5:.5 D5:2 | C5:1.5 A4:.5 E5:2 | D5:1 F5:1 A5:2 | E5:3 r:1 | D5:1 F5:1 A5:2 | G5:1.5 E5:.5 D5:2 | C5:1 E5:1 A5:2 | F5:1.5 D5:.5 A4:2 | G4:1 Bb4:1 D5:2 | C#5:1.5 E5:.5 Bb4:2 | A4:3 r:1 | r:4 | r:4 | r:2 F5:1 A5:1 | r:4 | r:4";
  return {
    title: "Rounds",
    bpm: 62,
    beats: 80,
    room: { size: 3.2, dark: 0.45, scale: 1.3, level: 0.9 },
    level: -23,
    tilt: [1, 0.5],
    parts: [
      { name: "tune", play: celesta, notes: tune(T, 4, 0.5), gain: 0.82, pan: 0.12, wide: 0.4, send: 0.6 },
      { name: "keys", play: keys, notes: comp(all, [[0, 3.6, 0.3]], 4, { lo: 50, hi: 66, roll: 0.04 }), gain: 0.6, wide: 0.5, send: 0.3, tone: [["high", 110]] },
      { name: "strings", play: strings, notes: held(all, 52, 69, 0.24), gain: 0.62, send: 0.5 },
      { name: "bass", play: bass, notes: roots(all, [[0, 3.6, 0, 0.55]], 4, 0, 29), gain: 0.62, send: 0.06 },
      ...kit(["q o.......o......."], 0.25, 20, 4, 0, 0.16, 0.8),
    ],
  };
}

function weekend(): Song {
  const CA = "Cmaj9 | Cmaj9 | Dm9 | G13 | Em7 | A7b9 | Dm9 | G13";
  const CB = "Cmaj9 | C9 | Fmaj7 | Fm6 | Em7 | A7 | D9 | Dm7 G7";
  const all = chords([CA, CB].join(" | "));
  const T = "G4:1.5 A4:.5 C5:1 E5:1 | D5:3 r:1 | F5:1.5 E5:.5 D5:1 A4:1 | B4:3 r:1 | G4:1.5 B4:.5 D5:1 G5:1 | E5:1.5 C#5:.5 Bb4:2 | A4:1 C5:1 F5:1 E5:1 | D5:3 r:1 | G4:1.5 A4:.5 C5:1 E5:1 | G5:1.5 E5:.5 Bb4:2 | A4:1.5 C5:.5 E5:1 A5:1 | G#5:1.5 F5:.5 D5:2 | G5:1 E5:1 D5:1 B4:1 | C#5:1.5 E5:.5 G5:2 | F#5:1 E5:1 D5:1 A4:1 | C5:2 B4:2";
  const strum: [number, number, number][] = [[0, 0.8, 0.5], [1.5, 0.8, 0.46], [3, 0.7, 0.5], [4.5, 0.4, 0.44], [5.5, 1, 0.5], [7, 0.6, 0.42]];
  const two = (n: Note[]) => [...n, ...at(n, 64)];
  return {
    title: "Saturday, No Pager",
    bpm: 128,
    beats: 128,
    room: { size: 1.1, dark: 0.4, scale: 0.9, level: 0.75 },
    level: -20,
    tilt: [0.5, 0.5],
    parts: [
      { name: "guitar", play: guitar, notes: two(comp(all, strum, 8, { lo: 53, hi: 70, roll: 0.016 })), gain: 0.85, pan: 0.28, wide: 0.2, send: 0.18, tone: [["high", 120]] },
      { name: "bass", play: bass, notes: two(roots(all, [[0, 1.4, 0, 0.76], [1.5, 0.45, 1, 0.56], [2, 1.4, 1, 0.7], [3.5, 0.45, 0, 0.56]], 4)), gain: 0.95, send: 0.02 },
      { name: "flute", play: flute, notes: [...tune(T, 4, 0.62), ...tune("r:4 | r:1 E5:1 G5:1 B5:1 | A5:2 r:2 | r:1 D5:1 F5:1 A5:1 | G5:2 r:2 | r:4 | r:4 | r:1 B5:1 A5:1 G5:1 | r:4 | r:2 C6:1 Bb5:1 | A5:3 r:1 | r:2 C6:1 G#5:1 | G5:2 r:2 | r:4 | r:4 | r:2 G5:1 F5:1", 4, 0.42, 64)], gain: 0.7, pan: -0.12, send: 0.32 },
      { name: "vibes", play: vibes, notes: tune(T, 4, 0.7, 64), gain: 0.86, pan: -0.05, wide: 0.3, send: 0.28 },
      { name: "keys", play: keys, notes: comp(all, [[0, 3.4, 0.3]], 4, { lo: 55, hi: 70, from: 64 }), gain: 0.5, wide: 0.5, send: 0.2, tone: [["high", 160]] },
      ...kit(["j x.o.x.o.x.o.x.o.", "r x.....x.....x... ....x.....x.....", "k x.....x.x.....x."], 0.25, 32, 4, 0, 0.5),
      ...kit(["y o...x...o...x.o."], 0.25, 16, 4, 64, 0.42),
    ],
  };
}

function evening(): Song {
  const all = chords([HOME_CA, HOME_CB, HOME_CA].join(" | "));
  return {
    title: "Clock Out",
    bpm: 66,
    beats: 96,
    room: { size: 2.4, dark: 0.45, scale: 1.2, level: 0.85 },
    level: -21,
    tilt: [0.5, 3],
    parts: [
      { name: "keys", play: keys, notes: [...tune(HOME_A, 4, 0.6), ...tune(HOME_B, 4, 0.62, 32), ...broken(all, [0, 2, 1, 3, 2, 1, 3, 2], 0.5, 0.32, { lo: 48, hi: 64, hold: 1.4 })], gain: 0.8, wide: 0.5, send: 0.34, tone: [["high", 90], ["highshelf", 3000, 1.5]] },
      { name: "flute", play: flute, notes: tune(HOME_A, 4, 0.56, 64), gain: 0.62, pan: 0.12, send: 0.45 },
      { name: "strings", play: strings, notes: [...held(chords(HOME_CB), 55, 74, 0.32, 32), ...held(chords(HOME_CA), 55, 74, 0.4, 64)], gain: 0.72, send: 0.5 },
      { name: "bass", play: bass, notes: roots(all, [[0, 3.4, 0, 0.56]], 4, 0, 29), gain: 0.72, send: 0.04 },
    ] satisfies Part[],
  };
}

export const SONGS = { title, cafe, plant, lot, arcade, hordeCalm, hordeLoud, night, weekend, evening } as const;
export type SongId = keyof typeof SONGS;
export const SONG_IDS = Object.keys(SONGS) as SongId[];
