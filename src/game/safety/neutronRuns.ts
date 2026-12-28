/* Made by tools/openmc/safety/to_game.py. Don't edit by hand. pcm values are [value, one sigma]. */
type Pair = readonly [number, number];
export const RUNS: {
  made: { by: string; code: string; neutrons: number; cases: number };
  rack: Record<string, Pair>;
  rodsIn: Pair;
  stuck: Record<string, Pair>;
  eject: Record<string, { pcm: Pair; hot: number; weight: number }>;
  glass?: Record<string, { k: number; pcmK: Pair }>;
} = {
 "made": {
  "by": "Claude's workspace, 27 December 2026",
  "code": "OpenMC 0.16.0",
  "neutrons": 41000000,
  "cases": 23
 },
 "rack": {
  "31": [
   0.88422,
   0.00075
  ],
  "50": [
   0.97946,
   0.00081
  ],
  "50_boron": [
   0.7817,
   0.00076
  ],
  "50_nopanels": [
   1.25251,
   0.00077
  ],
  "50_nopanels_boron": [
   0.89898,
   0.0007
  ]
 },
 "rodsIn": [
  6934,
  68
 ],
 "stuck": {
  "0-0": [
   76,
   93
  ],
  "2-0": [
   242,
   99
  ],
  "2-2": [
   40,
   97
  ],
  "3-3": [
   133,
   84
  ],
  "4-0": [
   -67,
   96
  ],
  "4-2": [
   29,
   95
  ],
  "4-4": [
   986,
   89
  ],
  "5-0": [
   116,
   91
  ],
  "5-3": [
   1162,
   86
  ],
  "6-0": [
   637,
   86
  ],
  "6-2": [
   1081,
   88
  ]
 },
 "eject": {
  "0-0": {
   "pcm": [
    132,
    57
   ],
   "hot": 2.962,
   "weight": 1.393
  },
  "2-2": {
   "pcm": [
    241,
    71
   ],
   "hot": 3.335,
   "weight": 1.573
  },
  "4-0": {
   "pcm": [
    253,
    67
   ],
   "hot": 3.062,
   "weight": 1.47
  },
  "6-0": {
   "pcm": [
    407,
    69
   ],
   "hot": 3.564,
   "weight": 1.571
  }
 }
} as unknown as never;
