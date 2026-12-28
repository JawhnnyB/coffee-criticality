/**
 * What moves in each painting (engine.ts has how). Numbers are the painting's own pixels, 320 across and 180 down.
 *
 * `base` is the same picture without the things drawn here (steam, a falling star), and `later` is the picture a moment
 * later (the heron down, the dog awake). Both come from tools/roomkit/outings.py. With reduced motion on, nobody sees
 * either one: the painting stays still, with its steam and its star painted in.
 */
import {
  beacon, birds, blink, bowling, bulbs, crowd, falling, film, fire, flag, floats, glints, green, lamp, leaf, leaning, mist, moth, motes, net, passing, peaks,
  opening, piece, playing, through, played, race, rain, rect, rings, round, rustle, screen, shade, stars, steam, strung, swap, sway, warm, water, windowOn,
  type Alley, type Box, type Effect, type Is, type Lap, type Pixels, type Rgb, type Shape, type Sheet, type Shot,
} from "./engine";
import karts from "./karts.json";
import raceday from "./raceday.json";

export interface Moving {
  base?: string;
  later?: string;
  /** Things that move about on it, cut out. */
  sheet?: string;
  /** How many seconds go by before it repeats, if something happens only once. */
  once?: number;
  /** `src` is what's drawn on (the base, if there is one). `still` is the picture in the file. */
  make: (src: Pixels, still: Pixels, sheet?: Sheet) => Effect[];
}
const pic = (id: string) => `/art/scenes/${id}.png`;
const pts = (s: string): [number, number][] => s.split(" ").map((p) => p.split(",").map(Number) as [number, number]);
const eyes = (skin: [number, number], ...boxes: Box[]) => boxes.map((eye) => ({ eye, skin }));

const RED: Rgb = [240, 84, 66];
const AMBER: Rgb = [255, 176, 72];
/** Columns of a picture that are tree trunk: darker than the mist between them, all the way down. */
const trunks = (src: Pixels, y0: number, y1: number): Box[] => Array.from({ length: 320 }, (_, x) => x).filter((x) => {
  let n = 0;
  for (let y = y0; y < y1; y++) { const i = (y * 320 + x) * 4; if (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11 < 128) n++; }
  return n > (y1 - y0) * 0.6;
}).map((x) => [x - 1, 0, x + 2, 180]);

/** Lanes 4 to 15, on the same ruler the painting was made with. */
const wide = (y: number) => 0.36 + (0.64 * (y - 46)) / 134;
const LANES: Alley = { lane: (n, y) => [160 + (n - 9.5) * 74 * wide(y), wide(y)], foul: 145, pins: 45, pit: (n) => 160 + (n - 9.5) * 26.64, front: [[112, 128, 207, 156]] };

/** The race track: what's the same whatever is happening on it. */
const LIMP: Box = [61, 106, 77, 137];
const fair = (src: Pixels, still: Pixels): Effect[] => [
  sway([14, 47, 178, 56], { amp: 1.2, turns: 13 }), sway([224, 77, 300, 84], { amp: 1, turns: 11 }), crowd(still, src, [20, 44, 172, 90]), rustle([0, 94, 320, 180], green, 12, 0.55),
  shade([0, 92, 320, 180], 0.2, 120, 0.14), birds([{ t: 28, y: 12, n: 4 }], undefined, [[12, 38, 178, 100]]),
];
/** The broom handle stands on this side of the track, so the karts go behind it. */
const pole = (x: number, y: number) => y >= 106 && y <= 179 && Math.abs(x + 0.5 - (52 + ((178 - y) / 72) * 15)) < 1.5;
const limp = (still: Pixels, src: Pixels, x: number, y: number) => { if (x < LIMP[0] || x >= LIMP[2] || y < LIMP[1] || y >= LIMP[3]) return false; const i = (y * 320 + x) * 4; return Math.abs(still[i] - src[i]) + Math.abs(still[i + 1] - src[i + 1]) + Math.abs(still[i + 2] - src[i + 2]) > 20; };

/** Race day, close up. It was staged in tools/roomkit/raceday.py: this only adds the weather. */
const staged = (id: keyof typeof raceday.shots, base: string, weather: () => Effect[]): Moving => {
  const shot = raceday.shots[id] as unknown as Shot;
  return { base: pic(base), sheet: pic("raceday"), once: opening(shot), make: (_src, _still, sheet) => [...weather(), ...(sheet ? [played(sheet, raceday.cells, shot)] : []), shade([0, 40, 320, 180], 0.16, 130, 0.12)] };
};
const turn = () => [
  sway([0, 31, 74, 36], { amp: 0.8, turns: 13 }), sway([181, 48, 259, 53], { amp: 0.8, turns: 11 }), rustle([0, 140, 320, 180], green, 14, 0.5), rustle([0, 76, 180, 100], green, 8, 0.4),
  birds([{ t: 31, y: 16, n: 4 }], undefined, [[0, 28, 76, 66]]),
];

/** The back of Elena's van, and what goes on outside it: the lake, both towers, and the lamp in the lot. */
const DOORWAY: Shape = pts("65,126 57,100 54,72 58,42 64,30 74,24 88,23 160,21 232,23 246,24 256,30 262,42 266,72 263,100 255,126");
const bay = (src: Pixels, skip: Box[] = [], rise = 30): Effect[] => {
  const lake = rect([0, 88, 320, 109]), things: Box[] = [[80, 44, 84, 118], [195, 78, 320, 93], ...skip];
  return [
    water(lake, { amp: 1.4, turns: 12, skip: things }), glints(lake, 26, [255, 236, 196], 0.7, things), stars(peaks(src, [60, 14, 256, 38], 175, 4, 14)),
    steam(222, 47, { n: 13, rise, lean: 13, r0: 3.4, r1: 9, col: [236, 176, 164], a: 0.5, every: 10 }), steam(246, 40, { n: 13, rise, lean: 13, r0: 4, r1: 10, col: [236, 176, 164], a: 0.5, every: 10 }),
    beacon(222, 48, 3, RED, 4), beacon(246, 41, 3, RED, 4, 0.5), rustle([0, 108, 320, 118], () => true, 12, 0.4, things), birds([{ t: 13, y: 40, n: 3, for: 22 }], [74, 52, 78], [[196, 0, 320, 120], ...skip]),
  ];
};
/** Mabel's counter after hours: two cups steaming, three lamps, and the lake in the window. */
const counter = (): Effect[] => [
  steam(205, 98, { n: 7, rise: 20, lean: 3, r0: 1, r1: 3.6, col: [255, 236, 212], a: 0.5, every: 5, sway: 2 }), steam(92, 98, { n: 7, rise: 20, lean: 3, r0: 1, r1: 3.6, col: [255, 236, 212], a: 0.5, every: 5, sway: 2 }),
  lamp(88, 31, 40, 0.05), lamp(197, 31, 40, 0.05, 0.33), lamp(312, 31, 30, 0.05, 0.6), glints(rect([12, 59, 44, 75]), 7, [255, 214, 176], 0.5), motes([60, 34, 270, 100], 10, [255, 226, 180], 0.4), moth(197, 32, 9),
];
const cabin = (): Effect[] => [bulbs([...strung(52, 16, 160, 7, 4, 7), ...strung(160, 7, 268, 16, 4, 7)], 7, 0.3), motes([70, 126, 250, 178], 9, [255, 224, 176], 0.45)];

export const MOVING: Record<string, Moving> = {
  // ---- the weekends
  "out-porch": { make: () => [
    rustle(pts("0,50 10,48 24,48 35,54 44,64 46,80 40,93 30,105 10,109 0,103"), leaf), rustle(pts("234,42 250,35 280,37 288,50 288,62 295,84 287,93 278,93 262,107 246,105 246,93 234,84 229,60"), leaf),
    rustle([0, 128, 320, 180], green, 10, 0.6), shade([0, 124, 320, 180], 0.1, 130, 0.18, { skip: [[104, 100, 187, 136]], whole: [[201, 112, 233, 126], [237, 128, 266, 143]] }),
    birds([{ t: 6, y: 16 }, { t: 37, y: 24, n: 3, left: true }], undefined, [[62, 11, 238, 70], [230, 34, 296, 110], [0, 44, 47, 108]]),
  ] },
  "out-league": { make: () => [
    lamp(160, 14, 90, 0.06, 0.35),
    bowling(LANES, [
      { lane: 6, t: 1, col: [62, 106, 154] }, { lane: 13, t: 4.5, col: [58, 122, 90], left: 2 }, { lane: 10, t: 9, col: [200, 72, 60] }, { lane: 8, t: 14, col: [122, 74, 138], left: 1 },
      { lane: 15, t: 17.5, col: [224, 144, 42] }, { lane: 4, t: 21, col: [42, 42, 52], left: 3 }, { lane: 11, t: 25.5, col: [62, 106, 154] }, { lane: 7, t: 30, col: [200, 72, 60], left: 2 },
      { lane: 12, t: 34, col: [122, 74, 138] }, { lane: 9, t: 38.5, col: [42, 42, 52] }, { lane: 5, t: 43, col: [58, 122, 90] }, { lane: 14, t: 47, col: [224, 144, 42], left: 1 }, { lane: 8, t: 52, col: [62, 106, 154] },
    ]),
  ] },
  "out-ballfield": { base: pic("out-ballfield-m"), make: () => {
    const seats: Box[] = [[2, 102, 78, 180], [258, 136, 320, 180], [86, 160, 134, 180]];
    return [
      rustle(round(277, 71, 11, 11), leaf), rustle(round(300, 66, 14, 13), leaf), rustle([0, 100, 320, 180], green, 9, 0.55, seats), shade([0, 97, 320, 180], 0.4, 120, 0.16),
      steam(151, 88, { n: 9, rise: 24, lean: 13, r0: 1, r1: 5, col: [240, 228, 208], a: 0.55, every: 10 }), birds([{ t: 3, y: 26, left: true }, { t: 33, y: 18, n: 4 }]),
    ];
  } },
  "out-stones": { base: pic("out-stones-m"), make: (src) => {
    const stream = pts("152,88 178,88 200,104 232,136 262,160 285,180 24,180 62,152 100,118 126,104"), stones = pts("98,151 124,147 150,150 179,146 206,150 231,147").map(([x, y]): Box => [x - 15, y - 6, x + 15, y + 7]);
    const wet: Is = (r, g, b) => g <= b + 4 || r > g;
    return [
      water(stream, { amp: 1.8, turns: 26, skip: stones, src, is: wet }), rustle([0, 0, 320, 60], green, 11, 0.45, trunks(src, 66, 86)), rings(stream, 20, [220, 232, 230], 8, 1.5, stones, src, wet),
      mist([0, 56, 320, 116], [196, 202, 196], 0.34, 1, 5), rain(170),
    ];
  } },
  "out-firehall": { base: pic("out-firehall-m"), make: () => [
    bulbs([...strung(100, 52, 200, 94, 7, 13), ...strung(200, 94, 292, 92, 9, 11), ...strung(112, 93, 200, 94, 8, 11), ...strung(292, 92, 340, 80, 5, 6)], 6, 0.3), fire(pts("14,136 25,135 37,136 49,135 61,136"), 13, 0.42, false),
    steam(38, 131, { n: 13, rise: 60, lean: 24, r0: 3, r1: 10, col: [222, 198, 182], a: 0.42, every: 10, sway: 4 }),
    steam(284, 84, { rise: 28, lean: 7, r1: 5, col: [236, 184, 168], a: 0.45, every: 10 }), beacon(243, 79, 3, RED, 4), birds([{ t: 12, y: 30, n: 3 }], [52, 32, 60], [[0, 0, 120, 180]]),
  ] },
  "out-school": { base: pic("out-school-m"), make: (src, still) => [
    sway([17, 24, 64, 118], { amp: 1.8, turns: 5 }), sway([251, 24, 303, 118], { amp: 1.8, turns: 4, ph: 0.4 }), stars(peaks(src, [68, 26, 190, 64], 165, 4)),
    piece(still, src, [206, 60, 246, 112], leaning([206, 60, 246, 112])), bulbs(Array.from({ length: 11 }, (_, i) => [Math.round(46 + i * 22.8), 116]), 11, 0.14), motes([66, 26, 250, 96], 12, [255, 240, 206], 0.5),
  ] },
  "out-reeds": { base: pic("out-reeds-m"), later: pic("out-reeds-b"), make: (src) => {
    const lake: Shape = [[0, 87], [320, 87], [320, 180], [198, 180], [168, 171], [130, 165], [100, 157], [66, 149], [30, 144], [0, 143]], posts: Box[] = [[149, 98, 161, 148], [199, 95, 249, 141], [256, 104, 268, 180]], firm: Box[] = [[199, 95, 213, 156], [256, 100, 269, 180]];
    // Further down there are reeds in it, and they're nobody's reflection.
    const wet: Is = (_r, g, b, _x, y) => y < 132 || b > g - 2;
    return [
      water(lake, { amp: 1.7, turns: 10, skip: posts, src, is: wet }), glints(lake, 22, [244, 232, 214], 0.5, posts, src, wet),
      sway([0, 98, 88, 145], { from: "bottom", amp: 2, turns: 7 }), sway([176, 144, 244, 180], { from: "bottom", amp: 1.4, turns: 8, ph: 0.6, skip: firm }), sway([244, 100, 320, 180], { from: "bottom", amp: 2, turns: 6, ph: 0.3, skip: firm }),
      swap([203, 95, 249, 141], [[13, 19.5], [41, 45]]), rings(rect([214, 134, 256, 152]), 2, [236, 232, 220], 8, 3, [], src, wet),
      steam(93, 79, { rise: 26, lean: 6, r1: 4.5, col: [236, 212, 208], a: 0.45, every: 10 }), beacon(57, 72, 3, RED, 3), mist([0, 90, 320, 118], [222, 212, 208], 0.45, 1, 8), birds([{ t: 24, y: 34, n: 7, for: 26 }], [70, 72, 88]),
    ];
  } },
  "home-holt": { later: pic("home-holt-b"), make: () => [
    lamp(100, 58, 112, 0.07), lamp(251, 96, 40, 0.14), sway([27, 12, 41, 70], { amp: 1.2, turns: 5 }), sway([82, 12, 97, 70], { amp: 1.2, turns: 4, ph: 0.5 }), swap([70, 142, 142, 177], [[21, 32], [50, 53]]), motes([64, 48, 142, 84], 7), moth(101, 52, 9),
  ] },
  "out-soccer": { make: () => {
    const still: Box[] = [[203, 76, 265, 105], [163, 151, 181, 170], [93, 146, 140, 176]];
    return [
      flag([141, 40, 159, 52], warm, { amp: 1.8, turns: 46, f: 0.07 }), flag([58, 84, 69, 92], warm, { amp: 1, turns: 58, f: 0.1 }),
      ...[round(206, 60, 16, 14), round(236, 56, 18, 18), round(269, 61, 14, 12), round(302, 58, 17, 17), round(2, 62, 10, 15)].map((t) => rustle(t, leaf)),
      rustle([0, 86, 320, 180], green, 12, 0.55, still), shade([0, 84, 320, 180], 0.6, 120, 0.18), birds([{ t: 9, y: 18, left: true }, { t: 38, y: 12, n: 3 }]),
    ];
  } },
  "out-pool": { make: () => {
    const p = rect([0, 105, 320, 180]), ropes = [112, 127, 142, 157, 172].map((y, i): Box => [0, y - 3 - (i >> 1), 320, y + 4 + (i >> 1)]);
    const glass = [0, 1, 2, 3, 4, 5].map((i): Box => [21 + i * 49, 31, 57 + i * 49, 63]), things: Box[] = [[250, 26, 281, 104], [46, 74, 126, 100], [194, 87, 220, 99]];
    return [net([0, 0, 320, 26], [208, 236, 238], 0.6), net([0, 27, 320, 92], [222, 242, 238], 0.34, [...glass, ...things]), water(p, { amp: 2.4, turns: 15, skip: ropes }), floats(ropes), glints(p, 36, [226, 246, 244], 0.75, ropes)];
  } },
  "out-bucket": { make: (src) => [
    stars(peaks(src, [116, 0, 320, 44], 95, 4)), lamp(56, 84, 56, 0.05), beacon(62, 119, 2, AMBER, 8), beacon(197, 107, 2, AMBER, 6, 0.37), beacon(285, 101, 2, AMBER, 5, 0.7),
    windowOn([{ box: [198, 85, 204, 95], on: 11, off: 46 }, { box: [238, 88, 243, 97], on: 26, off: 52 }, { box: [287, 85, 293, 95], on: 33, off: 57 }]),
    steam(191, 167, { n: 7, rise: 8, lean: 13, r0: 1, r1: 4, col: [170, 174, 190], a: 0.4, every: 3 }), steam(293, 142, { n: 6, rise: 7, lean: 11, r0: 0.8, r1: 3, col: [150, 156, 178], a: 0.35, every: 3 }),
  ] },
  // The kart race goes with the story (outings/second.ts): on the line, racing, one in the bales, and somebody going back for him.
  "out-track": { base: pic("out-track-m"), sheet: pic("karts"), make: (src, still, sheet) => [
    ...fair(src, still), piece(still, src, LIMP, (_x, y, t) => [0.9 * ((y - LIMP[1]) / (LIMP[3] - LIMP[1])) * Math.sin((t / 60) * Math.PI * 2 * 9), 0]),
    ...(sheet ? [race(sheet, karts as Lap, [{ row: 0, ahead: 5.4, turns: 3 }, { row: 1, ahead: 3.9, turns: 4 }, { row: 3, ahead: 1.8, turns: 5 }, { row: 2, ahead: 12.6, turns: 3 }, { row: 4, ahead: 10.6, turns: 2 }], 15, [214, 172, 128], (x, y) => !pole(x, y) && !limp(still, src, x, y))] : []),
  ] },
  "out-track-grid": staged("out-track-grid", "out-track-grid-m", () => [
    sway([0, 0, 176, 20], { amp: 0.9, turns: 11 }), sway([178, 0, 243, 20], { amp: 0.9, turns: 13 }), sway([266, 30, 320, 37], { amp: 0.8, turns: 12 }), rustle([0, 128, 320, 180], green, 14, 0.5),
    birds([{ t: 22, y: 8, n: 3 }], undefined, [[228, 0, 320, 24]]), 
  ]),
  "out-track-crash": staged("out-track-crash", "out-track-turn-m", turn),
  "out-track-over": staged("out-track-over", "out-track-turn-m", turn),
  "out-track-help": staged("out-track-help", "out-track-turn-m", turn),
  "out-library": { make: () => [shade([0, 0, 320, 180], 0.15, 190, 0.17, { crossings: 1 }), motes([60, 44, 262, 150], 22, [255, 244, 212], 0.7)] },
  "out-boatyard": { base: pic("out-boatyard-m"), make: () => {
    const lake = pts("0,90 60,90 64,100 69,110 76,120 0,120"), dock: Box[] = [[0, 96, 68, 108], [3, 107, 10, 122], [27, 107, 34, 122], [53, 107, 60, 122]];
    return [water(lake, { amp: 1.6, turns: 14, skip: dock }), glints(lake, 9, [232, 240, 238], 0.7, dock), steam(77, 83, { rise: 22, lean: 5, r1: 4, col: [236, 230, 214], a: 0.5, every: 10 }), birds([{ t: 4, y: 34, n: 2, for: 14 }, { t: 30, y: 22, n: 3, left: true, for: 18 }], [246, 242, 230], [[240, 30, 320, 120], [140, 56, 208, 98]])];
  } },
  "out-study": { make: () => [passing([210, 16, 294, 68], [11, 43]), lamp(166, 66, 100, 0.07), lamp(270, 29, 26, 0.12), steam(190, 125, { n: 6, rise: 14, lean: 3, r0: 0.8, r1: 2.6, a: 0.45, every: 4 }), motes([134, 74, 198, 114], 6), moth(166, 74, 9)] },
  "out-party": { later: pic("out-party-b"), make: (src) => [
    ...([[39, 27, 53, 47], [58, 27, 74, 47], [39, 52, 53, 72], [58, 52, 74, 72]] as Box[]).map((pane) => stars(peaks(src, pane, 92, 3, 5))),
    sway([21, 15, 37, 84], { amp: 1.3, turns: 5 }), sway([76, 15, 92, 84], { amp: 1.3, turns: 6, ph: 0.3 }), bulbs([...strung(-4, 12, 108, 10, 9, 9), ...strung(108, 10, 214, 10, 9, 9), ...strung(214, 10, 326, 12, 8, 9)], 9, 0.3),
    swap([144, 34, 163, 70], [[8, 15.5], [31, 37], [50, 56]]), swap([178, 42, 187, 47], [[4, 4.2], [22, 29], [44, 44.2], [58, 58.2]]),
    fire([[104, 42], [200, 42]], 20, 0.3), fire([264, 269.4, 274.8, 280.2, 285.6].map((x) => [Math.round(x), 88]), 10, 0.3),
  ] },
  "out-hill": { base: pic("out-hill-m"), make: (src) => {
    const wet: Is = (r, g, b) => b >= g || r > 150, laid: Box[] = [[18, 150, 62, 180], [42, 147, 154, 180], [129, 138, 141, 158]];
    return [
      stars(peaks(src, [0, 0, 320, 100], 96, 3, 140)), falling([{ t: 8, from: [232, 20], to: [140, 53] }, { t: 30, from: [52, 10], to: [120, 38] }, { t: 47, from: [306, 24], to: [212, 60] }]),
      water(rect([0, 136, 320, 142]), { amp: 1.6, turns: 12, src, is: wet }), steam(251, 119, { n: 13, rise: 46, lean: 10, r0: 2.4, r1: 9, col: [208, 200, 216], a: 0.6, every: 10 }), beacon(192, 107, 3, RED, 6),
      rustle([0, 144, 320, 180], (r, g, b) => g >= r && g > b, 9, 0.5, laid),
    ];
  } },
  "out-trailend": { base: pic("out-trailend-m"), make: () => [
    shade([0, 97, 320, 127], 0.3, 90, 0.2, { fade: 10 }), rustle(pts("0,56 12,54 36,56 48,66 56,78 55,98 44,104 46,118 30,121 14,112 0,121")), rustle(pts("300,48 306,72 316,96 320,132 278,132 288,104 295,72"), green, 9, 0.5), rustle([0, 154, 320, 180], green, 12, 0.5, [[182, 146, 260, 180], [268, 148, 286, 172], [58, 146, 82, 176]]),
    glints(pts("218,98 230,98 186,114 160,119 184,128 170,128 143,120 152,112"), 12, [250, 250, 240], 0.9), steam(224, 92, { n: 9, rise: 17, lean: 3, r0: 0.8, r1: 2.2, col: [255, 250, 240], a: 0.8, every: 10, sway: 1 }), birds([{ t: 5, y: 40, n: 2, for: 30 }, { t: 40, y: 28, left: true, for: 19 }], undefined, [[0, 50, 58, 130]]),
  ] },
  "out-supper": { make: () => [sway([107, 31, 215, 71], { amp: 1.5, turns: 5 }), bulbs([...strung(-6, 20, 108, 20, 9, 11), ...strung(108, 20, 212, 20, 7, 11), ...strung(212, 20, 326, 20, 9, 11)], 6, 0.36), lamp(160, 44, 150, 0.035)] },

  // ---- the title: your steam, and the plant's
  "title-dawn": { base: pic("title-dawn-m"), make: (src) => {
    const lake = rect([0, 103, 320, 138]), things: Box[] = [[162, 108, 200, 140], [206, 96, 320, 109]];
    return [
      water(lake, { amp: 1.7, turns: 12, skip: things }), glints(lake, 34, [255, 242, 208], 0.75, things), stars(peaks(src, [0, 0, 320, 34], 120, 4, 12)), mist([0, 96, 320, 112], [255, 232, 200], 0.34, 1, 6),
      steam(238, 50, { n: 15, rise: 40, lean: 24, r0: 4.4, r1: 14, col: [244, 226, 208], a: 0.62, every: 10 }), steam(270, 42, { n: 15, rise: 42, lean: 24, r0: 5, r1: 15, col: [248, 232, 214], a: 0.62, every: 10 }),
      steam(177, 111, { n: 14, rise: 44, lean: 10, r0: 2.6, r1: 7, col: [255, 248, 236], a: 0.8, every: 5, sway: 3 }), beacon(238, 51, 3, RED, 4), beacon(270, 43, 3, RED, 4, 0.5), birds([{ t: 9, y: 58, n: 5, for: 34 }], [70, 72, 96], [[150, 60, 200, 140], [206, 44, 320, 110]]),
    ];
  } },
  // ---- where an evening goes (flow/eveningPlaces.ts), painted by tools/roomkit/evenings.py
  "eve-tailgate": { base: pic("eve-tailgate-m"), make: (src) => [through(DOORWAY, bay(src, [[107, 40, 156, 122]])), sway([108, 60, 117, 84], { amp: 1, turns: 9 }), ...cabin()] },
  "eve-van": { base: pic("eve-van-m"), make: (src) => [through(DOORWAY, bay(src)), ...cabin()] },
  "eve-lot": { base: pic("eve-lot-m"), make: (src) => [...bay(src, [[97, 103, 147, 124], [158, 90, 262, 150]], 34), lamp(92, 138, 46, 0.05, 0.34), moth(93, 49, 8), windowOn([{ box: [275, 81, 278, 84], on: 21, off: 44 }])] },
  "eve-cafe": { base: pic("eve-cafe-m"), make: () => counter() },
  "eve-counter": { base: pic("eve-counter-m"), make: () => counter() },
  "eve-parlor": { base: pic("eve-parlor-m"), make: () => [playing([[28, 62, 72, 92], [102, 62, 146, 92], [176, 62, 220, 92], [250, 62, 294, 92]]), lamp(160, 16, 110, 0.06, 0.3), motes([10, 100, 310, 170], 9, [220, 200, 240], 0.4)] },
  "eve-office": { make: () => [lamp(90, 104, 100, 0.07), beacon(129, 33, 3, RED, 4), moth(90, 94, 10), motes([64, 76, 128, 124], 8)] },
  "eve-home": { make: () => [sway([150, 6, 166, 96], { amp: 1.2, turns: 5 }), sway([234, 6, 250, 96], { amp: 1.2, turns: 4, ph: 0.4 }), shade([44, 104, 296, 180], 0.42, 150, 0.14, { crossings: 1 }), motes([120, 40, 236, 160], 16, [255, 236, 190], 0.65)] },

  // ---- the crew's places, painted by Grok
  "crew-together": { make: () => [
    bulbs(pts("12,11 35,16 59,16 82,14 105,9 128,4 188,4 210,9 235,14 259,16 285,14 308,9"), 11, 0.32),
    blink(eyes([33, 74], [37, 70, 42, 74]), [4, 17.5, 32, 48]), blink(eyes([70, 66], [66, 59, 72, 63], [76, 59, 80, 62]), [9, 27, 41, 56]), blink(eyes([106, 70], [104, 64, 109, 67], [113, 64, 116, 67]), [2.5, 13, 29, 44.5]),
    blink(eyes([145, 60], [143, 54, 149, 58], [135, 54, 139, 58]), [6.5, 23, 38, 52]), blink(eyes([190, 60], [187, 54, 192, 58], [182, 55, 184, 58]), [11, 25.5, 46]), blink(eyes([221, 73], [220, 66, 225, 70]), [15, 31, 50.5], [40, 20, 16]), blink(eyes([255, 72], [253, 65, 258, 69]), [7.5, 20, 36, 57.5]),
  ] },
  "home-elena": { make: () => [steam(45, 122, { rise: 30, lean: 5, r1: 5, a: 0.5 }), blink(eyes([160, 36], [156, 29, 163, 33], [149, 28, 152, 33]), [3.5, 12, 21.5, 34, 47, 47.4])] },
  "home-jordan": { make: () => [
    bulbs(pts("7,37 30,37 52,32 72,22 87,10 99,13 114,22 188,29 206,25 225,18 239,10 254,5 272,22 291,36 311,43"), 12, 0.32),
    blink(eyes([150, 52], [144, 42, 153, 48], [161, 42, 168, 47]), [5, 14.5, 26, 38.5, 38.9, 51]),
  ] },
  "home-mabel": { make: () => [lamp(64, 36, 74, 0.11), steam(221, 93, { rise: 34, lean: 5, r1: 5.5, a: 0.5 }), blink(eyes([153, 41], [145, 34, 151, 38], [156, 34, 161, 38]), [6, 19, 30.5, 43, 54]), motes([40, 52, 104, 92], 5)] },
  // Marcus's eyes are three pixels in shadow. Shutting them reads as a stare, so he only gets the dust.
  "home-marcus": { make: () => [motes([4, 6, 316, 112], 26, [255, 236, 196], 0.6, [[40, 6, 154, 90], [160, 4, 274, 118]]), motes([4, 6, 40, 112], 7, [255, 236, 196], 0.6)] },
  "home-priya": { make: () => [blink(eyes([143, 42], [145, 36, 151, 40], [135, 36, 139, 40]), [4.5, 16, 28.5, 41, 55]), motes([186, 8, 262, 104], 8, [240, 222, 184], 0.5), lamp(200, 40, 170, 0.035)] },
  "home-tommy": { make: () => [lamp(141, 24, 92, 0.12), moth(141, 26, 9), motes([106, 44, 174, 92], 6, undefined, 0.5, [[178, 6, 230, 110]])] },
  "place-elena": { make: () => [lamp(160, 44, 170, 0.05), motes([40, 104, 290, 168], 8, [230, 214, 178], 0.4)] },
  "place-holt": { make: () => [lamp(205, 44, 70, 0.05), blink(eyes([137, 33], [136, 28, 141, 31]), [7, 22, 37, 53]), motes([164, 40, 240, 112], 7, [214, 210, 220], 0.5)] },
  "place-jordan": { make: () => [lamp(160, 16, 90, 0.08, 0.5), glints(pts("152,70 168,70 178,180 142,180"), 16, [255, 226, 176], 0.4)] },
  "place-mabel": { make: () => [blink(eyes([157, 64], [150, 57, 154, 62], [161, 56, 167, 61]), [5.5, 18, 33, 46.5]), motes([10, 34, 310, 110], 10, [244, 236, 220], 0.5, [[122, 24, 202, 148]]), lamp(160, 60, 180, 0.04)] },
  "place-marcus": { make: () => [motes([4, 112, 316, 172], 12, [255, 226, 180], 0.5), motes([4, 20, 44, 110], 6, [255, 226, 180], 0.5), motes([276, 20, 316, 110], 6, [255, 226, 180], 0.5)] },
  "place-priya": { make: () => [screen([26, 51, 76, 86], 8, 1), screen([125, 55, 150, 82], 8, 2), screen([199, 53, 247, 84], 8, 3), lamp(105, 60, 58, 0.1), motes([90, 62, 122, 94], 4)] },
  "place-tommy": { make: () => [lamp(156, 18, 120, 0.09), moth(156, 24, 9), motes([110, 34, 206, 96], 8)] },

  // ---- memories: an old film
  ...Object.fromEntries(["mabel", "jordan", "elena", "tommy", "marcus", "priya"].map((n) => [`flash-${n}`, { make: () => [film()] } satisfies Moving])),
};
