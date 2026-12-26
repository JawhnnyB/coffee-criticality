/**
 * Moving touches for the rooms, drawn the same way as the café's clock and steam.
 * Reduced motion holds a single frame. Nothing here is collision.
 */
import { clockHands } from "./cafeLife";
import { daylightAt, moonAt, sunAt } from "./daylight";

type Pen = CanvasRenderingContext2D;

function px(g: Pen, x: number, y: number, c: string, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function hand(g: Pen, x0: number, y0: number, x1: number, y1: number, c: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) px(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
}

/** Board A lamps hold. They blink only while the board is in a warning state. A slip of paper feeds out of the console. */
export function drawControlLife(g: Pen, t: number, still: boolean, alarm = false) {
  const blink = alarm && !still;
  const phase = blink ? Math.floor(t * 2) % 2 : 0;
  const rows = [12, 22, 32];
  for (let row = 0; row < rows.length; row++) {
    for (let i = 0; i < 16; i++) {
      if ((i + row) % 3 === 0) continue;
      const on = blink ? (i + phase) % 2 === 0 : (i + row) % 2 === 0;
      px(g, 64 + 6 + i * 5, 80 + rows[row], on ? "#8cb094" : "#3d5c44", 4, 4);
      px(g, 64 + 6 + i * 5, 80 + rows[row], on ? "#dcc8aa" : "#2a221b", 4, 1);
    }
  }
  const feed = still ? 8 : 3 + Math.floor((t * 1.4) % 12);
  // The Academy's printer. The sheet hangs down the front of the desk while it prints.
  px(g, 262, 97, "#3b2318", 11, feed + 1);
  px(g, 263, 97, "#f3e6d0", 9, feed);
  for (let y = 2; y < feed - 1; y += 3) px(g, 265, 97 + y, "#8a6242", 5, 1);
}

/** One ceiling tube flickers. The wall clock follows the shift. */
export function drawCorridorLife(g: Pen, t: number, minutes: number, still: boolean) {
  const on = still || Math.floor(t * 7) % 9 !== 0;
  px(g, 111, 10, on ? "#fff8e4" : "#3a2818", 16, 4);
  const cx = 255;
  const cy = 30;
  px(g, cx - 6, cy - 6, "#3b2318", 13, 13);
  px(g, cx - 5, cy - 5, "#f3e6d0", 11, 11);
  const [[hx, hy], [mx, my]] = clockHands(minutes, cx, cy);
  hand(g, cx, cy, mx, my, "#6a4a32");
  hand(g, cx, cy, hx, hy, "#3b2318");
  px(g, cx, cy, "#3b2318");
}

/** The microwave's clock, which nobody has ever set, and steam off the kettle. The lake is drawn behind anyone walking. */
export function drawBreakLife(g: Pen, t: number, still: boolean) {
  const lit = still || Math.floor(t * 1.2) % 2 === 0;
  px(g, 188, 31, lit ? "#7fd0a0" : "#24343c", 2, 1);
  const puffs = still ? 2 : 3;
  for (let i = 0; i < puffs; i++) {
    const rise = still ? i * 4 : Math.floor(t * 8 + i * 5) % 14;
    px(g, 108 + (i % 2) * 2, 84 - rise, "#f3e6d0", 2, 2);
  }
}
const PARLOR_CABS: Array<[number, number]> = [
  [13, 64], [77, 64], [141, 64], [205, 64], [269, 64], [333, 64],
  [13, 144], [77, 144], [141, 144], [205, 144], [269, 144], [333, 144],
];

/** The screen already shows its game (cab_screens.py). A block here would cover it.
 *  The button lamp still blinks, under the glass, so the row is not dead. */
export function drawParlorLife(g: Pen, t: number, still: boolean, row: "top" | "bottom") {
  const phase = still ? 0 : Math.floor(t * 2);
  const y0 = row === "top" ? 64 : 144;
  PARLOR_CABS.forEach(([x, y], i) => {
    if (y !== y0) return;
    const on = (phase + i) % 3 !== 2;
    px(g, x + 10, y + 38, on ? "#c9a227" : "#6a4a32", 3, 2);
  });
}

const swing = (t: number, every: number, ph = 0) => Math.sin(((t / every + ph) % 1) * Math.PI * 2);
/** The lake past the lot: light on it, and two ducks who are never in a hurry. */
export function drawLotLake(g: Pen, t: number, still: boolean) {
  const at = still ? 3 : t;
  for (let i = 0; i < 46; i++) {
    const on = (at * 0.35 + ((i * 37) % 23) / 23) % 1;
    if (on > 0.42) continue;
    px(g, ((i * 337) % 1500) + 10 + Math.floor(on * 8), 52 + ((i * 19) % 38), on > 0.12 && on < 0.3 ? "#e6f4f6" : "#b4dce8", 5 + (i % 3) * 2, 1);
  }
  const along = still ? 610 : 470 + 260 * (0.5 - 0.5 * Math.cos((t / 150) * Math.PI * 2)), right = still || Math.sin((t / 150) * Math.PI * 2) > 0;
  for (const [dx, dy, head] of [[0, 78, "#2f6a4a"], [right ? -17 : 17, 82, "#8a6a4a"]] as const) {
    const x = Math.round(along + dx), y = dy + (still ? 0 : Math.round(swing(t, 2.4, dx / 40))), f = (a: number, w: number) => (right ? x + a : x - a - w);
    px(g, f(-10, 6), y + 5, "#cfe8ee", 5, 1);
    px(g, f(-1, 11), y, "#3b2318", 11, 5); px(g, f(0, 9), y + 1, "#b8a488", 9, 3); px(g, f(1, 5), y + 1, "#8a7458", 5, 2);
    px(g, f(7, 5), y - 5, "#3b2318", 5, 6); px(g, f(8, 3), y - 4, head, 3, 4); px(g, f(8, 3), y, "#fff4e0", 3, 1); px(g, f(12, 2), y - 2, "#e8a030", 2, 1);
  }
}
/** Steam off the cooling tower: it's water, and there's a lot of it. */
export function drawTowerSteam(g: Pen, t: number, still: boolean, running: boolean) {
  if (!running) return;
  const at = still ? 4 : t, was = g.globalAlpha;
  for (let i = 0; i < 13; i++) {
    const u = (at / 13 + i / 13) % 1, r = 8 + u * 15, x = 1144 + u * 46 + swing(at, 17, i / 13) * 5 * u, y = 26 - u * 38;
    g.globalAlpha = 0.78 * Math.min(1, u * 7) * (1 - u) ** 0.8;
    for (let q = -Math.floor(r); q <= r; q += 2) { const w = Math.sqrt(Math.max(0, r * r - q * q)); if (w > 1) px(g, x - w, y + q * 0.62, q < -r * 0.1 ? "#fffaf0" : "#dfe6e4", Math.round(w * 2), 2); }
  }
  g.globalAlpha = was;
}
const FLAG_ROWS = 15, FLAG_LONG = 27;
/** Red, cream and blue, on the side of a fold that's turned to the light, flat, and turned away. */
const CLOTH = { red: ["#e05a4c", "#c8403a", "#9c2c30"], cream: ["#ffffff", "#fff4e0", "#d8c8b4"], blue: ["#4668a8", "#33508a", "#243a68"] } as const;
/**
 * The flag in the lot. It waves all the time (the owner, 26 December 2026: "not waving 24/7"). With less movement asked
 * for it goes slower and not as far, but it never stops. Thirteen stripes won't fit in fifteen rows with a border, so
 * there are seven, and the stars are dots.
 */
export function drawFlag(g: Pen, x0: number, y0: number, t: number, calm: boolean) {
  const speed = calm ? 1.3 : 5.4, gust = 0.82 + 0.18 * Math.sin(t * (calm ? 0.3 : 0.8)), far = (calm ? 1.3 : 2.4) * gust;
  // The free end snaps in and out a little as each fold runs off it.
  const long = FLAG_LONG - (Math.sin(FLAG_LONG * 0.36 - t * speed) > 0.3 ? 1 : 0);
  for (let x = 0; x < long; x++) {
    const a = x * 0.36 - t * speed, loose = Math.min(1, x / 9), dy = Math.round(Math.sin(a) * far * loose + loose * 1.2), turn = Math.cos(a) * loose, k = turn > 0.45 ? 2 : turn < -0.45 ? 0 : 1, X = x0 + x, Y = y0 + dy;
    px(g, X, Y - 1, "#3b2318", 1, FLAG_ROWS + 1);
    for (let r = 0; r < 7; r++) px(g, X, Y + r * 2, CLOTH[r % 2 ? "cream" : "red"][k], 1, 2);
    if (x < 12) {
      px(g, X, Y, CLOTH.blue[k], 1, 8);
      if (x % 3 === 1) { px(g, X, Y + 1, CLOTH.cream[k]); px(g, X, Y + 5, CLOTH.cream[k]); }
      else if (x % 3 === 2) px(g, X, Y + 3, CLOTH.cream[k]);
    }
    if (x === long - 1) px(g, X + 1, Y - 1, "#3b2318", 1, FLAG_ROWS + 1);
  }
}
/** Smoke from the two kitchens, the flag, and one lamp that wants a new tube. */
export function drawLotLife(g: Pen, t: number, still: boolean) {
  const was = g.globalAlpha;
  for (const [cx, cy, k] of [[166, 97, 0], [1118, 177, 0.5]] as const) for (let i = 0; i < 5; i++) {
    const u = ((still ? 2 : t) / 4 + i / 5 + k) % 1, r = 2 + u * 4;
    g.globalAlpha = 0.5 * Math.min(1, u * 6) * (1 - u);
    px(g, cx + u * 9 + (still ? 0 : swing(t, 3, i / 5)) * 2 * u - r, cy - u * 24 - r * 0.7, "#f6efe2", Math.round(r * 2), Math.round(r * 1.5));
  }
  g.globalAlpha = was;
  if (!still && Math.floor(t * 5) % 23 === 0) px(g, 579, 82, "#8a7a5a", 10, 4);
  drawFlag(g, 807, 241, t, still);
}
export function drawReactorLife(g: Pen, t: number, still: boolean) {
  const x = still ? 140 : 80 + Math.floor(t * 18) % 160;
  px(g, x, 50, "#3b2318", 14, 6);
  px(g, x + 2, 51, "#fff8e4", 10, 3);
  px(g, x + 5, 56, "#c9a227", 4, 4);
}
export function drawMaintenanceLife(g: Pen, t: number, still: boolean) {
  const on = still || Math.floor(t * 3) % 4 !== 0;
  px(g, 306, 56, on ? "#fff8e4" : "#3a2818", 12, 6);
}
export function drawEngineeringLife(g: Pen, t: number, still: boolean) {
  const shift = still ? 2 : Math.floor(t * 6) % 8;
  px(g, 201, 99, "#243840", 10, 10);
  for (let i = 0; i < 4; i++) {
    px(g, 202, 100 + ((i * 2 + shift) % 8), i % 2 ? "#8cb094" : "#c9a227", 8, 1);
  }
}

/** Lake in a room's own glass, on the same clock as the café window. */
type Glass = { x: number; y: number; w: number; h: number };
export function drawLakeGlass(g: Pen, glass: Glass, minutes: number, t: number, still: boolean) {
  const { x, y, w, h } = glass;
  if (w < 4 || h < 4) return;
  const day = daylightAt(minutes);
  const skyH = Math.max(4, Math.floor(h * 0.45));
  const bands = [day.skyTop, day.skyMid, day.horizon];
  for (let i = 0; i < skyH; i++) px(g, x, y + i, bands[Math.min(bands.length - 1, Math.floor((i / skyH) * bands.length))], w, 1);
  const sun = sunAt(minutes);
  const moon = moonAt(minutes);
  const body = sun ?? moon;
  if (body) {
    const cx = Math.round(x + 2 + body.x * (w - 6));
    const cy = Math.round(y + 2 + (1 - body.h) * (skyH - 3));
    px(g, cx, Math.min(y + skyH - 2, cy), sun ? "#fff2b0" : "#f4f0dc", 2, 2);
  }
  const shore = y + skyH;
  px(g, x, shore, day.hillFar, w, 2);
  px(g, x, shore + 2, day.lake, w, Math.max(2, h - skyH - 2));
  const sparks = still ? 4 : 6;
  for (let i = 0; i < sparks; i++) {
    const on = still || Math.floor(t * 2 + i) % 3 !== 0;
    if (!on) continue;
    const sx = x + 2 + ((i * 11 + Math.floor(still ? 0 : t)) % Math.max(1, w - 4));
    px(g, sx, shore + 3 + (i % 2), day.sparkle, 2, 1);
  }
}
