type Pair = readonly [number, number];
export const RUNS: {
  made: { by: string; code: string; neutrons: number; cases: number };
  rack: Record<string, Pair>;
  rodsIn: Pair;
  stuck: Record<string, Pair>;
  eject: Record<string, { pcm: Pair; hot: number; weight: number }>;
  glass?: Record<string, { k: number; pcmK: Pair }>;
} = { made: { by: "placeholder", code: "x", neutrons: 0, cases: 0 }, rack: { "50": [0.98, 0.0004], "50_boron": [0.782, 0.0004], "50_nopanels": [1.2, 0.001], "50_nopanels_boron": [0.93, 0.001], "31": [0.87, 0.001] }, rodsIn: [6900, 70], stuck: { "1-0": [1500, 70] }, eject: { "4-0": { pcm: [700, 60], hot: 4, weight: 1.8 } } };
