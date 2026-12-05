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
  px(g, 272, 108, "#3b2318", feed + 2, 10);
  px(g, 273, 109, "#f3e6d0", feed, 8);
  px(g, 274, 111, "#8a6242", Math.max(2, feed - 4), 1);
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

/** Fridge light, and steam off the kettle. The lake is drawn behind anyone walking. */
export function drawBreakLife(g: Pen, t: number, still: boolean) {
  const lit = still || Math.floor(t * 2) % 5 !== 0;
  px(g, 54, 20, lit ? "#fff8e4" : "#c8a878", 26, 10);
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

/** Attract mode: each screen cycles, and they don't all show the same frame. */
export function drawParlorLife(g: Pen, t: number, still: boolean, row: "top" | "bottom") {
  const phase = still ? 0 : Math.floor(t * 2);
  const y0 = row === "top" ? 64 : 144;
  PARLOR_CABS.forEach(([x, y], i) => {
    if (y !== y0) return;
    const on = (phase + i) % 3;
    px(g, x + 8, y + 16, on === 0 ? "#c9a227" : on === 1 ? "#8cb094" : "#f3e6d0", 10, 8);
    px(g, x + 20, y + 18, on === 2 ? "#b85c4a" : "#2a221b", 8, 6);
  });
}

/** One lot lamp flickers. The season tint stays in the renderer. */
export function drawLotLife(g: Pen, t: number, still: boolean) {
  const on = still || Math.floor(t * 5) % 7 !== 0;
  px(g, 320, 198, on ? "#fff8e4" : "#3a2818", 10, 6);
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
