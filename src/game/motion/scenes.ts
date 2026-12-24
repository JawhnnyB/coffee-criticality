/**
 * What moves in each painting (engine.ts has how). Numbers are the painting's own pixels, 320 across and 180 down.
 *
 * `base` is the same picture without the things drawn here (steam, a falling star), and `later` is the picture a moment
 * later (the heron down, the dog awake). Both come from tools/roomkit/outings.py. With reduced motion on, nobody sees
 * either one: the painting stays still, with its steam and its star painted in.
 */
import {
  beacon, birds, blink, bowling, bulbs, crowd, falling, film, fire, flag, glints, green, lamp, mist, moth, motes, net, passing, peaks,
  rain, rect, rings, rustle, screen, shade, stars, steam, swap, sway, warm, water, windowOn,
  type Alley, type Box, type Effect, type Pixels, type Rgb, type Test,
} from "./engine";

export interface Moving {
  base?: string;
  later?: string;
  make: (src: Pixels) => Effect[];
}
const pic = (id: string) => `/art/scenes/${id}.png`;
const pts = (s: string): [number, number][] => s.split(" ").map((p) => p.split(",").map(Number) as [number, number]);
const eyes = (skin: [number, number], ...boxes: Box[]) => boxes.map((eye) => ({ eye, skin }));

const RED: Rgb = [240, 84, 66];
const AMBER: Rgb = [255, 176, 72];
const bright: Test = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) > 62 || r + g + b < 200 || r + g + b > 640;

/** Lanes 4 to 15, on the same ruler the painting was made with. */
const wide = (y: number) => 0.36 + (0.64 * (y - 46)) / 134;
const LANES: Alley = { lane: (n, y) => [160 + (n - 9.5) * 74 * wide(y), wide(y)], foul: 145, pins: 45, pit: (n) => 160 + (n - 9.5) * 26.64, front: [[112, 128, 207, 156]] };

export const MOVING: Record<string, Moving> = {
  // ---- the weekends
  "out-porch": { make: () => [
    rustle([0, 44, 47, 108]), rustle([229, 34, 296, 110]), rustle([0, 124, 320, 180], green, 10, 0.6),
    shade([0, 123, 320, 180], 0.1, 130, 0.2), birds([{ t: 6, y: 16 }, { t: 37, y: 24, n: 3, left: true }], undefined, [[62, 11, 238, 70], [230, 34, 296, 110], [0, 44, 47, 108]]),
  ] },
  "out-league": { make: () => [
    lamp(160, 14, 90, 0.06, 0.35),
    bowling(LANES, [
      { lane: 6, t: 1, col: [62, 106, 154] }, { lane: 13, t: 4.5, col: [58, 122, 90], left: 2 }, { lane: 10, t: 9, col: [200, 72, 60] }, { lane: 8, t: 14, col: [122, 74, 138], left: 1 },
      { lane: 15, t: 17.5, col: [224, 144, 42] }, { lane: 4, t: 21, col: [42, 42, 52], left: 3 }, { lane: 11, t: 25.5, col: [62, 106, 154] }, { lane: 7, t: 30, col: [200, 72, 60], left: 2 },
      { lane: 12, t: 34, col: [122, 74, 138] }, { lane: 9, t: 38.5, col: [42, 42, 52] }, { lane: 5, t: 43, col: [58, 122, 90] }, { lane: 14, t: 47, col: [224, 144, 42], left: 1 }, { lane: 8, t: 52, col: [62, 106, 154] },
    ]),
  ] },
  "out-ballfield": { base: pic("out-ballfield-m"), make: () => [
    rustle([250, 34, 320, 92]), rustle([0, 98, 320, 180], green, 9, 0.55), shade([0, 97, 320, 180], 0.4, 120, 0.18),
    steam(178, 82, { n: 11, rise: 40, lean: 24, r0: 1.6, r1: 9, col: [240, 228, 208], a: 0.6, every: 10 }), birds([{ t: 3, y: 26, left: true }, { t: 33, y: 18, n: 4 }]),
  ] },
  "out-stones": { base: pic("out-stones-m"), make: () => {
    const stream = pts("152,88 178,88 200,104 232,136 262,160 285,180 24,180 62,152 100,118 126,104"), stones: Box[] = [[83, 141, 246, 156]];
    return [water(stream, { amp: 1.8, turns: 26, skip: stones }), rustle([0, 0, 320, 60], green, 11, 0.45), rings(stream, 22, [220, 232, 230], 8, 1.5, stones), mist([0, 56, 320, 116], [196, 202, 196], 0.34, 1, 5), rain(170)];
  } },
  "out-firehall": { base: pic("out-firehall-m"), make: (src) => [
    bulbs(peaks(src, [112, 54, 320, 107], 205, 5), 6, 0.3), fire(pts("14,136 25,135 37,136 49,135 61,136"), 13, 0.42, false),
    steam(38, 130, { n: 15, rise: 84, lean: 40, r0: 3, r1: 14, col: [222, 198, 182], a: 0.42, every: 10, sway: 5 }),
    steam(283, 88, { rise: 30, lean: 7, r1: 5, col: [236, 184, 168], a: 0.4, every: 10 }), beacon(243, 79, 3, RED, 4), birds([{ t: 12, y: 30, n: 3 }], [52, 32, 60], [[0, 0, 120, 180]]),
  ] },
  "out-school": { make: (src) => [
    sway([17, 24, 64, 118], { amp: 1.8, turns: 5 }), sway([251, 24, 303, 118], { amp: 1.8, turns: 4, ph: 0.4 }), sway([193, 30, 225, 61], { amp: 1.4, turns: 6 }),
    stars(peaks(src, [66, 24, 190, 64], 165, 4)), sway([208, 62, 244, 108], { from: "bottom", amp: 2.6, turns: 5, ph: 0.2 }),
    bulbs(pts("45,116 68,116 91,116 114,116 137,116 160,116 183,116 206,116 228,116 251,116 274,116"), 11, 0.14), motes([60, 26, 250, 112], 24, [255, 240, 206], 0.55),
  ] },
  "out-reeds": { base: pic("out-reeds-m"), later: pic("out-reeds-b"), make: () => {
    const lake = rect([0, 87, 320, 180]), posts: Box[] = [[149, 98, 161, 148], [199, 95, 249, 141], [256, 104, 268, 180], [92, 154, 150, 180]];
    return [
      water(lake, { amp: 1.7, turns: 10, skip: posts }), glints(lake, 22, [244, 232, 214], 0.5, posts), sway([0, 100, 88, 180], { from: "bottom", amp: 2, turns: 7 }), sway([244, 100, 320, 180], { from: "bottom", amp: 2, turns: 6, ph: 0.3 }),
      swap([203, 95, 249, 141], [[13, 19.5], [41, 45]]), rings(rect([226, 137, 244, 146]), 2, [236, 232, 220], 9, 3),
      steam(93, 79, { rise: 26, lean: 6, r1: 4.5, col: [236, 212, 208], a: 0.45, every: 10 }), beacon(57, 72, 3, RED, 3), mist([0, 82, 320, 116], [222, 212, 208], 0.5, 1, 8), birds([{ t: 24, y: 34, n: 7, for: 26 }], [70, 72, 88]),
    ];
  } },
  "home-holt": { later: pic("home-holt-b"), make: () => [
    lamp(100, 58, 112, 0.07), lamp(251, 96, 40, 0.14), sway([27, 12, 42, 70], { amp: 1.2, turns: 5 }), swap([70, 142, 142, 177], [[21, 32], [50, 53]]), motes([60, 46, 150, 112], 12), moth(101, 50, 15),
  ] },
  "out-soccer": { make: () => [
    flag([141, 40, 159, 52], warm, { amp: 1.8, turns: 46, f: 0.07 }), flag([58, 86, 69, 94], warm, { amp: 1, turns: 58, f: 0.1 }), rustle([190, 36, 320, 84]), rustle([0, 46, 12, 80]),
    rustle([0, 84, 320, 180], green, 12, 0.55), shade([0, 84, 320, 180], 0.6, 120, 0.2), birds([{ t: 9, y: 18, left: true }, { t: 38, y: 12, n: 3 }]),
  ] },
  "out-pool": { make: () => {
    const p = rect([0, 104, 320, 180]);
    return [net([0, 0, 320, 26], [208, 236, 238], 0.6), net([0, 27, 320, 92], [222, 242, 238], 0.34), water(p, { amp: 2.6, turns: 15 }), glints(p, 40, [226, 246, 244], 0.75)];
  } },
  "out-bucket": { make: (src) => [
    stars(peaks(src, [116, 0, 320, 46], 95, 4)), lamp(56, 86, 62, 0.05), beacon(98, 133, 2, AMBER, 7), beacon(183, 115, 2, AMBER, 6, 0.37), beacon(246, 107, 2, AMBER, 5, 0.7),
    windowOn([{ box: [198, 85, 204, 95], on: 11, off: 46 }, { box: [238, 88, 243, 97], on: 26, off: 52 }, { box: [287, 85, 293, 95], on: 33, off: 57 }]),
    steam(186, 164, { n: 7, rise: 9, lean: 14, r0: 1, r1: 4, col: [170, 174, 190], a: 0.4, every: 3 }), steam(250, 145, { n: 6, rise: 7, lean: 11, r0: 0.8, r1: 3, col: [150, 156, 178], a: 0.35, every: 3 }),
  ] },
  "out-track": { make: () => [
    flag([62, 106, 102, 133], (r, g, b) => r > 176 && g > 128 && b < 236, { amp: 2, turns: 44, f: 0.045 }), sway([14, 47, 178, 58], { amp: 1.2, turns: 13 }), sway([224, 77, 300, 84], { amp: 1, turns: 11 }),
    crowd([20, 50, 170, 88], bright), rustle([0, 92, 320, 180], green, 12, 0.55), shade([0, 92, 320, 180], 0.2, 120, 0.18), birds([{ t: 28, y: 12, n: 4 }], undefined, [[12, 38, 178, 100]]),
  ] },
  "out-library": { make: () => [shade([0, 0, 320, 180], 0.15, 190, 0.17, () => true, 1), motes([34, 36, 290, 160], 46, [255, 244, 212], 0.7)] },
  "out-boatyard": { base: pic("out-boatyard-m"), make: () => {
    const lake = pts("0,89 84,89 92,104 104,120 0,120"), dock: Box[] = [[0, 96, 70, 121]];
    return [water(lake, { amp: 1.6, turns: 14, skip: dock }), glints(lake, 12, [232, 240, 238], 0.7, dock), steam(77, 83, { rise: 22, lean: 5, r1: 4, col: [236, 230, 214], a: 0.5, every: 10 }), shade([0, 119, 320, 180], 0.5, 130, 0.16), birds([{ t: 4, y: 34, n: 2, for: 14 }, { t: 30, y: 22, n: 3, left: true, for: 18 }], [246, 242, 230], [[240, 30, 320, 120], [140, 56, 208, 98]])];
  } },
  "out-study": { make: () => [passing([210, 16, 294, 68], [11, 43]), lamp(165, 64, 100, 0.07), lamp(270, 29, 26, 0.12), steam(190, 126, { n: 6, rise: 15, lean: 3, r0: 0.8, r1: 2.6, a: 0.4, every: 4 }), motes([120, 66, 212, 120], 12), moth(166, 70, 14)] },
  "out-party": { later: pic("out-party-b"), make: (src) => [
    stars(peaks(src, [38, 24, 76, 74], 110, 3)), sway([21, 15, 38, 84], { amp: 1.3, turns: 5 }), sway([75, 15, 92, 84], { amp: 1.3, turns: 6, ph: 0.3 }), bulbs(peaks(src, [0, 9, 320, 23], 150, 8), 9, 0.3),
    swap([144, 34, 163, 70], [[8, 15.5], [31, 37], [50, 56]]), swap([178, 42, 187, 47], [[4, 4.2], [22, 29], [44, 44.2], [58, 58.2]]),
    fire([[104, 42], [200, 42]], 20, 0.3), fire([264, 269.4, 274.8, 280.2, 285.6].map((x) => [Math.round(x), 88]), 10, 0.3),
  ] },
  "out-hill": { base: pic("out-hill-m"), make: (src) => [
    stars(peaks(src, [0, 0, 320, 104], 96, 3, 140)), falling([{ t: 8, from: [232, 20], to: [140, 53] }, { t: 30, from: [52, 10], to: [120, 38] }, { t: 47, from: [306, 24], to: [212, 60] }]),
    water(rect([140, 130, 310, 146]), { amp: 1.6, turns: 12 }), steam(251, 119, { n: 13, rise: 46, lean: 10, r0: 2.4, r1: 9, col: [208, 200, 216], a: 0.6, every: 10 }), beacon(192, 107, 3, RED, 6), rustle([0, 140, 320, 180], (r, g, b) => g >= r && g > b, 9, 0.5),
  ] },
  "out-trailend": { base: pic("out-trailend-m"), make: () => [
    shade([0, 88, 320, 134], 0.3, 90, 0.22), rustle([0, 50, 62, 128]), rustle([276, 44, 320, 136], green, 9, 0.5), rustle([0, 150, 320, 180], green, 12, 0.5),
    glints(pts("218,98 230,98 186,114 160,119 184,133 172,133 143,120 152,112"), 14, [250, 250, 240], 0.9), steam(224, 93, { n: 9, rise: 17, lean: 3, r0: 0.8, r1: 2.2, col: [255, 250, 240], a: 0.8, every: 10, sway: 1 }), birds([{ t: 5, y: 40, n: 2, for: 30 }, { t: 40, y: 28, left: true, for: 19 }], undefined, [[0, 50, 58, 130]]),
  ] },
  "out-supper": { make: (src) => [sway([107, 31, 215, 71], { amp: 1.5, turns: 5 }), bulbs(peaks(src, [0, 16, 320, 29], 165, 6), 6, 0.36), lamp(160, 44, 150, 0.035)] },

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
  "home-mabel": { make: () => [lamp(64, 36, 74, 0.11), steam(221, 93, { rise: 34, lean: 5, r1: 5.5, a: 0.5 }), blink(eyes([153, 41], [145, 34, 151, 38], [156, 34, 161, 38]), [6, 19, 30.5, 43, 54]), motes([40, 50, 110, 100], 10)] },
  // Marcus's eyes are three pixels in shadow. Shutting them reads as a stare, so he only gets the dust.
  "home-marcus": { make: () => [motes([4, 6, 316, 120], 44, [255, 240, 206], 0.6)] },
  "home-priya": { make: () => [blink(eyes([143, 42], [145, 36, 151, 40], [135, 36, 139, 40]), [4.5, 16, 28.5, 41, 55]), motes([70, 10, 260, 120], 40), lamp(200, 40, 170, 0.035)] },
  "home-tommy": { make: () => [lamp(141, 24, 92, 0.12), moth(141, 24, 16), motes([100, 40, 190, 110], 10)] },
  "place-elena": { make: () => [lamp(160, 44, 170, 0.05), motes([40, 100, 290, 170], 14, [230, 214, 178], 0.4)] },
  "place-holt": { make: () => [lamp(205, 44, 70, 0.05), blink(eyes([137, 33], [136, 28, 141, 31]), [7, 22, 37, 53]), motes([100, 40, 240, 120], 14, [214, 210, 220], 0.5)] },
  "place-jordan": { make: () => [lamp(160, 16, 90, 0.08, 0.5), glints(pts("152,70 168,70 178,180 142,180"), 16, [255, 226, 176], 0.4)] },
  "place-mabel": { make: () => [blink(eyes([157, 64], [150, 57, 154, 62], [161, 56, 167, 61]), [5.5, 18, 33, 46.5]), motes([110, 30, 210, 110], 24, [244, 236, 220], 0.6), lamp(160, 60, 180, 0.04)] },
  "place-marcus": { make: () => [motes([4, 6, 316, 170], 44, [255, 236, 200], 0.5)] },
  "place-priya": { make: () => [screen([26, 51, 76, 86], 8, 1), screen([125, 55, 150, 82], 8, 2), screen([199, 53, 247, 84], 8, 3), lamp(105, 60, 58, 0.1), motes([84, 60, 130, 96], 8)] },
  "place-tommy": { make: () => [lamp(156, 18, 120, 0.09), moth(158, 24, 14), motes([96, 30, 220, 112], 16)] },

  // ---- memories: an old film
  ...Object.fromEntries(["mabel", "jordan", "elena", "tommy", "marcus", "priya"].map((n) => [`flash-${n}`, { make: () => [film()] } satisfies Moving])),
};
