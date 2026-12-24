/**
 * Close-ups for the flow (docs/GAME-FLOW.md), drawn in code at 320 x 180 in the world's warm palette
 * (docs/STYLE-RULES.md): one-pixel outline, three tones a material, light from the top left. No image files.
 */
import { text3, text5, textW3, textW5 } from "../pxFont";
import type { CafeWrong } from "./model";

export type Pen = CanvasRenderingContext2D;
export const VW = 320;
export const VH = 180;

export const O = "#3b2318";
export const r = (g: Pen, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
/** A box with an outline, a lit top edge and a shaded foot. */
export function box(g: Pen, x: number, y: number, w: number, h: number, base: string, light?: string, shade?: string) {
  r(g, x, y, w, h, O);
  r(g, x + 1, y + 1, w - 2, h - 2, base);
  if (light) {
    r(g, x + 1, y + 1, w - 2, 1, light);
    r(g, x + 1, y + 1, 1, h - 2, light);
  }
  if (shade) {
    r(g, x + 1, y + h - 2, w - 2, 1, shade);
    r(g, x + w - 2, y + 1, 1, h - 2, shade);
  }
}
export function disc(g: Pen, cx: number, cy: number, rad: number, c: string, squash = 1) {
  g.fillStyle = c;
  const ry = rad * squash;
  for (let y = -Math.floor(ry); y <= Math.floor(ry); y++) {
    const half = Math.floor(rad * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
    g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}
export function line(g: Pen, x0: number, y0: number, x1: number, y1: number, c: string, t = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n - (t - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n - (t - 1) / 2), t, t);
}
export const mid3 = (g: Pen, cx: number, y: number, s: string, c: string) => text3(g, Math.round(cx - textW3(s) / 2), y, s, c);
export const mid5 = (g: Pen, cx: number, y: number, s: string, c: string, k = 1) => text5(g, Math.round(cx - textW5(s, k) / 2), y, s, c, k);

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ------------------------------------------------------------------ Mabel's wall */

export const CAFE_BOX: Record<string, Box> = {
  chalk: { x: 12, y: 18, w: 104, h: 74 },
  clock: { x: 130, y: 20, w: 46, h: 46 },
  calendar: { x: 190, y: 20, w: 48, h: 50 },
  sign: { x: 252, y: 18, w: 56, h: 60 },
  cake: { x: 212, y: 84, w: 58, h: 46 },
};

function tally(g: Pen, x: number, y: number, n: number, c: string) {
  for (let i = 0; i < Math.min(n, 4); i++) line(g, x + i * 4, y, x + i * 4 + (i % 2), y + 9, c);
  if (n >= 5) line(g, x - 2, y + 8, x + 14, y + 1, c);
}

export function paintCafe(g: Pen, a: { wrong: CafeWrong; t: number; still: boolean; mark: boolean }) {
  // The wall: painted boards, light from the window on the left.
  r(g, 0, 0, VW, 128, "#e0bd8c");
  for (let x = 0; x < VW; x += 16) {
    r(g, x, 0, 1, 128, "#c99f6c");
    r(g, x + 1, 0, 1, 128, "#efd2a6");
  }
  r(g, 0, 0, VW, 7, "#6a4a32");
  r(g, 0, 7, VW, 1, O);
  r(g, 0, 1, VW, 1, "#8a6242");
  // Bulbs on a string.
  for (let i = 0; i < 9; i++) {
    const x = 10 + i * 38;
    const y = 10 + (i % 2) * 2;
    r(g, x, 8, 1, y - 8, O);
    r(g, x - 1, y, 3, 3, "#ffe9a8");
    r(g, x - 1, y + 3, 3, 1, "#e8a860");
  }

  // The chalk: a mark for every catch said out loud.
  box(g, 12, 18, 104, 74, "#6a4a32", "#8a6242", "#4a3424");
  r(g, 16, 22, 96, 66, O);
  r(g, 17, 23, 94, 64, "#33473f");
  r(g, 17, 23, 94, 1, "#4a6257");
  mid5(g, 64, 27, "CATCHES", "#e2dacd");
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) tally(g, 23 + i * 23, 39 + row * 15, row === 2 && i === 3 ? 0 : 5, i % 2 ? "#cfd8cf" : "#e8efe6");
  if (a.mark) {
    // Yours.
    line(g, 92, 69, 93, 78, "#ffd98a");
    line(g, 93, 69, 94, 78, "#ffd98a");
  }
  r(g, 20, 88, 14, 2, "#f3e6d0");
  r(g, 36, 88, 6, 2, "#e8a860");

  // The clock.
  const cx = 153;
  const cy = 43;
  disc(g, cx, cy, 23, O);
  disc(g, cx, cy, 22, "#b4603a");
  disc(g, cx, cy, 20, "#d98a52");
  disc(g, cx, cy, 18, O);
  disc(g, cx, cy, 17, "#f8f0de");
  for (let i = 0; i < 12; i++) {
    const an = (i / 12) * Math.PI * 2;
    const d = i % 3 === 0 ? 13 : 15;
    line(g, cx + Math.sin(an) * d, cy - Math.cos(an) * d, cx + Math.sin(an) * 15, cy - Math.cos(an) * 15, i % 3 === 0 ? O : "#a08a72");
  }
  const [h, m] = a.wrong === "clock" ? [9, 10] : [6, 40];
  const ha = ((h + m / 60) / 12) * Math.PI * 2;
  const ma = (m / 60) * Math.PI * 2;
  line(g, cx, cy, cx + Math.sin(ha) * 8, cy - Math.cos(ha) * 8, O, 2);
  line(g, cx, cy, cx + Math.sin(ma) * 13, cy - Math.cos(ma) * 13, O);
  disc(g, cx, cy, 1, "#c04040");

  // The calendar.
  r(g, 213, 16, 2, 6, "#8d8594");
  box(g, 192, 22, 44, 46, "#f8f0de", "#ffffff", "#d8c6a4");
  r(g, 193, 23, 42, 12, "#c04040");
  r(g, 193, 23, 42, 1, "#e07060");
  mid3(g, 214, 27, "TODAY", "#fff0e0");
  mid5(g, 214, 43, a.wrong === "calendar" ? "FRI" : "MON", O, 2);

  // The sign, in Mabel's chalk.
  r(g, 266, 8, 1, 12, O);
  r(g, 293, 8, 1, 12, O);
  box(g, 254, 20, 52, 56, "#8a4820", "#c4783a", "#6a3418");
  r(g, 257, 23, 46, 50, "#2a221b");
  mid5(g, 280, 28, "TODAY", "#e8c450");
  mid5(g, 280, 42, "LEMON", "#f3e6d0");
  mid5(g, 280, 54, "CAKE", "#f3e6d0");
  r(g, 266, 66, 28, 1, "#e8a860");

  // The counter.
  r(g, 0, 124, VW, 56, O);
  r(g, 0, 125, VW, 9, "#d8a468");
  r(g, 0, 125, VW, 2, "#efc890");
  r(g, 0, 133, VW, 1, "#a87040");
  for (let x = 0; x < VW; x += 64) {
    box(g, x + 2, 137, 60, 40, "#a26238", "#c07c4c", "#7c4626");
    box(g, x + 10, 143, 44, 28, "#94562f", "#7c4626", "#b8744a");
    r(g, x + 29, 155, 5, 4, O);
    r(g, x + 30, 156, 3, 2, "#e8c450");
  }

  // The kettle, always on.
  disc(g, 60, 112, 15, O);
  disc(g, 60, 112, 14, "#c4783a");
  disc(g, 56, 108, 7, "#e8a860");
  r(g, 46, 112, 29, 13, O);
  r(g, 47, 112, 27, 12, "#c4783a");
  r(g, 48, 112, 5, 11, "#e8a860");
  r(g, 69, 112, 4, 11, "#8a4820");
  r(g, 56, 94, 9, 4, O);
  r(g, 57, 95, 7, 2, "#8a4820");
  r(g, 75, 106, 9, 4, O);
  r(g, 75, 107, 8, 2, "#c4783a");
  line(g, 46, 104, 44, 92, O, 2);
  line(g, 44, 92, 76, 92, O, 2);
  line(g, 76, 92, 74, 104, O, 2);
  if (!a.still) for (let i = 0; i < 3; i++) {
    const p = (a.t * 0.5 + i / 3) % 1;
    g.globalAlpha = 0.6 * (1 - p);
    disc(g, 88 + Math.sin(a.t * 2 + i) * 3, 102 - p * 22, 2 + p * 3, "#fff8ec");
    g.globalAlpha = 1;
  }
  // Four cups.
  for (let i = 0; i < 4; i++) {
    const x = 112 + i * 18;
    const c = ["#6b8f71", "#c04040", "#e8c450", "#5a7a84"][i];
    box(g, x, 113, 11, 11, c, "#ffffff", undefined);
    r(g, x + 1, 113, 9, 2, O);
    r(g, x + 11, 116, 3, 1, O);
    r(g, x + 13, 116, 1, 5, O);
    r(g, x + 11, 120, 3, 1, O);
  }

  // The cake under its dome. The glass is painted first, so it never dulls the cake.
  g.globalAlpha = 0.45;
  for (let i = -26; i <= 26; i++) {
    const y = 104 - Math.sqrt(27 * 27 - i * i) * 0.92;
    r(g, 241 + i, y, 1, 121 - y, "#e4f4f4");
  }
  g.globalAlpha = 1;
  const choc = a.wrong === "cake";
  const [cake, lite, dark] = choc ? ["#5a3222", "#7c4a34", "#3e2016"] : ["#f2d25a", "#ffeb9a", "#c99f34"];
  r(g, 214, 121, 54, 3, O);
  r(g, 215, 121, 52, 2, "#f3e6d0");
  r(g, 222, 104, 38, 17, O);
  r(g, 223, 105, 36, 16, cake);
  r(g, 223, 105, 36, 4, lite);
  r(g, 223, 112, 36, 2, choc ? "#8a5a40" : "#fff6d0");
  r(g, 255, 105, 4, 16, dark);
  if (choc) {
    for (let i = 0; i < 4; i++) r(g, 227 + i * 9, 102, 3, 3, "#c04040");
  } else {
    for (let i = 0; i < 4; i++) {
      r(g, 226 + i * 9, 102, 5, 3, "#ffe066");
      r(g, 228 + i * 9, 102, 1, 3, "#fffbe0");
    }
  }
  for (let i = -26; i <= 26; i++) {
    const y = 104 - Math.sqrt(27 * 27 - i * i) * 0.92;
    r(g, 241 + i, y, 1, 1, "#f8ffff");
  }
  r(g, 239, 75, 5, 5, O);
  r(g, 240, 76, 3, 3, "#d8eef0");
  line(g, 222, 92, 226, 84, "#ffffff");
}

/* ------------------------------------------------------------------ two valves on the wall */

export const VALVE_BOX: Record<string, Box> = {
  "14-B": { x: 46, y: 22, w: 92, h: 146 },
  "14-R": { x: 182, y: 22, w: 92, h: 146 },
};

export function wall(g: Pen) {
  r(g, 0, 0, VW, VH, "#8e9eaa");
  for (let y = 0; y < VH; y += 36) {
    r(g, 0, y, VW, 1, "#6e8494");
    r(g, 0, y + 1, VW, 1, "#a6b4be");
    for (let x = (y / 36) % 2 ? 24 : 0; x < VW; x += 48) {
      r(g, x, y, 1, 36, "#6e8494");
      r(g, x + 1, y + 1, 1, 35, "#a6b4be");
    }
  }
  r(g, 0, 0, VW, 12, "#546878");
  r(g, 0, 12, VW, 1, O);
}

function puff(g: Pen, x: number, y: number, t: number, n: number, power: number, dir: number, still: boolean) {
  for (let i = 0; i < n; i++) {
    const p = still ? (i + 0.4) / n : (t * 0.8 + i / n) % 1;
    g.globalAlpha = 0.8 * (1 - p) * Math.min(1, power);
    disc(g, x + dir * p * 34 * power + Math.sin(t * 3 + i * 2) * 2, y - p * p * 26, 2 + p * 6 * power, i % 2 ? "#ffffff" : "#e6eef2");
  }
  g.globalAlpha = 1;
}

/** One valve from the front: the pipe, the body, the yoke, the handwheel edge-on, and the stem that tells the truth. */
function valve(g: Pen, cx: number, tag: string, up: number, t: number, still: boolean, steam: number) {
  // Body and bonnet.
  box(g, cx - 20, 116, 40, 38, "#c4783a", "#e8a860", "#8a4820");
  box(g, cx - 27, 118, 8, 34, "#a26230", "#d59d6b", "#6a3a1a");
  box(g, cx + 19, 118, 8, 34, "#a26230", "#d59d6b", "#6a3a1a");
  box(g, cx - 13, 104, 26, 13, "#a26230", "#d59d6b", "#6a3a1a");
  // Yoke.
  r(g, cx - 10, 78, 4, 27, O);
  r(g, cx - 9, 78, 2, 27, "#8d8594");
  r(g, cx + 6, 78, 4, 27, O);
  r(g, cx + 7, 78, 2, 27, "#8d8594");
  // Stem, threaded. It stands above the wheel by `up` when the valve is open.
  const top = 70 - up;
  r(g, cx - 3, top, 7, 106 - top, O);
  r(g, cx - 2, top + 1, 5, 105 - top, "#e2dacd");
  for (let y = top + 3; y < 104; y += 3) r(g, cx - 2, y, 5, 1, "#a89a8c");
  r(g, cx - 2, top + 1, 1, 105 - top, "#ffffff");
  // Handwheel, seen from the side.
  disc(g, cx, 76, 27, O, 0.26);
  disc(g, cx, 75, 26, "#c04040", 0.24);
  disc(g, cx, 74, 21, "#8a2a2a", 0.2);
  r(g, cx - 24, 73, 49, 2, "#e07060");
  r(g, cx - 4, 70, 9, 9, O);
  r(g, cx - 3, 71, 7, 7, "#d8a84a");
  r(g, cx - 3, top, 7, 72 - top, O);
  r(g, cx - 2, top + 1, 5, 71 - top, "#e2dacd");
  for (let y = top + 3; y < 70; y += 3) r(g, cx - 2, y, 5, 1, "#a89a8c");
  // Tag on a chain.
  line(g, cx + 13, 108, cx + 20, 96, "#5b5560");
  if (steam > 0) puff(g, cx + (tag === "14-B" ? -12 : 12), 104, t, 6, steam, tag === "14-B" ? -1 : 1, still);
  const w = textW5(tag, 2) + 10;
  box(g, cx - w / 2, 128, w, 21, "#e8c450", "#fff0a8", "#a8842a");
  r(g, cx - 1, 130, 2, 1, O);
  mid5(g, cx, 133, tag, O, 2);
}

/** 14-B stands open until it is shut; 14-R is down. */
export function paintValves(g: Pen, a: { t: number; still: boolean; shutB?: boolean }) {
  wall(g);
  // The run both valves sit on.
  r(g, 0, 124, VW, 24, O);
  r(g, 0, 125, VW, 22, "#c4783a");
  r(g, 0, 126, VW, 4, "#e8a860");
  r(g, 0, 142, VW, 5, "#8a4820");
  for (const x of [8, 156, 304]) {
    r(g, x, 120, 9, 32, O);
    r(g, x + 1, 121, 7, 30, "#a26230");
    r(g, x + 1, 121, 2, 30, "#d59d6b");
  }
  valve(g, 92, "14-B", a.shutB ? 5 : 40, a.t, a.still, a.shutB ? 0 : 0.9);
  valve(g, 228, "14-R", 5, a.t, a.still, 0);
  r(g, 0, 168, VW, 12, "#6e8494");
  r(g, 0, 168, VW, 1, O);
}

/* ------------------------------------------------------------------ the handwheel, looking down on it */

export const WHEEL = { cx: 104, cy: 92, r: 66 };

export function paintWheel(g: Pen, a: { t: number; still: boolean; angle: number; steam: number; past: number; done: boolean }) {
  wall(g);
  // The pipe runs under the wheel.
  r(g, 0, 78, 210, 30, O);
  r(g, 0, 79, 210, 28, "#c4783a");
  r(g, 0, 80, 210, 5, "#e8a860");
  r(g, 0, 101, 210, 6, "#8a4820");
  box(g, 200, 72, 10, 42, "#a26230", "#d59d6b", "#6a3a1a");
  const { cx, cy, r: R } = WHEEL;
  disc(g, cx, cy + 3, 30, O);
  disc(g, cx, cy + 3, 29, "#a26230");
  disc(g, cx - 2, cy + 1, 25, "#c4783a");
  if (a.steam > 0.01) {
    puff(g, cx + 26, cy - 14, a.t, 7, Math.min(1, a.steam * 1.1), 1, a.still);
    puff(g, cx - 26, cy - 14, a.t + 0.4, 6, Math.min(1, a.steam), -1, a.still);
  }
  // Rim: an outline, the red, a lit upper left.
  const an = (a.angle * Math.PI) / 180;
  for (let i = 0; i < 540; i++) {
    const q = (i / 540) * Math.PI * 2;
    const c = Math.cos(q);
    const s = Math.sin(q);
    const lit = -c - s;
    r(g, cx + c * R - 1, cy + s * R - 1, 3, 3, O);
    r(g, cx + c * (R - 10) - 1, cy + s * (R - 10) - 1, 3, 3, O);
    for (let k = 2; k <= 8; k++) r(g, cx + c * (R - k), cy + s * (R - k), 1, 1, k <= 3 && lit > 0.3 ? "#f09080" : k >= 7 || lit < -0.8 ? "#8a2a2a" : "#c04040");
  }
  for (let i = 0; i < 540; i++) {
    const q = (i / 540) * Math.PI * 2;
    for (let k = 3; k <= 7; k++) {
      const x = cx + Math.cos(q) * (R - k);
      const y = cy + Math.sin(q) * (R - k);
      const lit = -Math.cos(q) - Math.sin(q);
      r(g, x, y, 2, 2, k <= 3 && lit > 0.3 ? "#f09080" : lit < -0.9 ? "#a03434" : "#c04040");
    }
  }
  // Grip notches turn with it, so you can see it move.
  for (let i = 0; i < 15; i++) {
    const q = an + (i / 15) * Math.PI * 2;
    r(g, cx + Math.cos(q) * (R - 5) - 1, cy + Math.sin(q) * (R - 5) - 1, 3, 3, "#8a2a2a");
  }
  for (let i = 0; i < 5; i++) {
    const q = an + (i / 5) * Math.PI * 2;
    const x0 = cx + Math.cos(q) * 12;
    const y0 = cy + Math.sin(q) * 12;
    const x1 = cx + Math.cos(q) * (R - 9);
    const y1 = cy + Math.sin(q) * (R - 9);
    line(g, x0, y0, x1, y1, O, 9);
    line(g, x0, y0, x1, y1, i === 0 ? "#e8c450" : "#c04040", 7);
    line(g, x0 - 1, y0 - 1, x1 - 1, y1 - 1, i === 0 ? "#fff0a8" : "#e07060", 2);
  }
  disc(g, cx, cy, 15, O);
  disc(g, cx, cy, 14, "#8a6a28");
  disc(g, cx - 1, cy - 1, 12, "#d8a84a");
  disc(g, cx, cy, 6, O);
  disc(g, cx, cy, 5, "#e2dacd");
  // Which way is shut.
  const arrow = a.still ? 0 : Math.floor(a.t * 3) % 3;
  if (!a.done) for (let i = 0; i < 3; i++) {
    const q = -Math.PI / 2 - 0.34 + i * 0.3;
    const x = cx + Math.cos(q) * (R + 9);
    const y = cy + Math.sin(q) * (R + 9);
    disc(g, x, y, 4, O);
    disc(g, x, y, 3, i === arrow ? "#ffe9a8" : "#d59d6b");
  }

  // The gauge.
  const gx = 262;
  const gy = 66;
  disc(g, gx, gy, 47, O);
  disc(g, gx, gy, 46, "#6a4a32");
  disc(g, gx - 1, gy - 1, 44, "#8a6242");
  disc(g, gx, gy, 41, O);
  disc(g, gx, gy, 40, "#f8f0de");
  const at = (v: number) => Math.PI * 0.75 + (v / 40) * Math.PI * 1.5;
  // The green band round zero is where you stop; red is past tight.
  for (let q = at(0) - 0.32; q < at(0); q += 0.02) for (let k = 31; k < 37; k++) r(g, gx + Math.cos(q) * k, gy + Math.sin(q) * k, 2, 2, "#4f8a58");
  for (let q = at(0) - 0.62; q < at(0) - 0.32; q += 0.02) for (let k = 31; k < 37; k++) r(g, gx + Math.cos(q) * k, gy + Math.sin(q) * k, 2, 2, "#c04040");
  for (let v = 0; v <= 40; v += 5) {
    const q = at(v);
    const d = v % 10 === 0 ? 28 : 32;
    line(g, gx + Math.cos(q) * d, gy + Math.sin(q) * d, gx + Math.cos(q) * 36, gy + Math.sin(q) * 36, O, v % 10 === 0 ? 2 : 1);
  }
  mid3(g, gx, gy + 14, "STEAM", "#6a4a32");
  text3(g, gx - 24, gy + 12, "0", O);
  text3(g, gx + 17, gy + 12, "40", O);
  const v = a.past > 0 ? -a.past * 6 : a.steam * 40;
  const nq = at(v) + (a.still || a.done || a.past > 0 ? 0 : Math.sin(a.t * 17) * 0.02 * Math.min(1, a.steam * 3));
  line(g, gx, gy, gx + Math.cos(nq) * 30, gy + Math.sin(nq) * 30, O, 3);
  line(g, gx, gy, gx + Math.cos(nq) * 30, gy + Math.sin(nq) * 30, "#c04040", 1);
  disc(g, gx, gy, 5, O);
  disc(g, gx, gy, 3, "#e8c450");
  // Its tag.
  line(g, gx, 113, gx, 126, "#5b5560");
  box(g, gx - 28, 126, 56, 24, "#e8c450", "#fff0a8", "#a8842a");
  mid5(g, gx, 131, "14-B", O, 2);
}

/** A pencil ring round the thing you mean. */
export function paintRing(g: Pen, b: Box, t: number, still: boolean) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const wob = still ? 0 : Math.floor(t * 4) % 2;
  for (let i = 0; i < 200; i++) {
    const q = (i / 200) * Math.PI * 2 * 1.06 - 1.9;
    const k = 1 + 0.03 * Math.sin(q * 3 + wob);
    const x = cx + Math.cos(q) * (b.w / 2 + 3) * k;
    const y = cy + Math.sin(q) * (b.h / 2 + 3) * k;
    r(g, x, y, 3, 3, O);
  }
  for (let i = 0; i < 200; i++) {
    const q = (i / 200) * Math.PI * 2 * 1.06 - 1.9;
    const k = 1 + 0.03 * Math.sin(q * 3 + wob);
    r(g, cx + Math.cos(q) * (b.w / 2 + 3) * k + 1, cy + Math.sin(q) * (b.h / 2 + 3) * k + 1, 1, 1, "#ffd98a");
  }
}

/* ------------------------------------------------------------------ the letter: four plants at sunrise */

export const CARD_W = 96;
export const CARD_H = 56;

function tower(g: Pen, x: number, y: number, h: number, t: number, still: boolean) {
  for (let i = 0; i < h; i++) {
    const p = i / h;
    const w = Math.round(9 + 7 * Math.abs(p - 0.3) ** 1.4 * 1.9);
    r(g, x - w / 2 - 1, y + i, w + 2, 1, O);
    r(g, x - w / 2, y + i, w, 1, "#e4dcc6");
    r(g, x - w / 2, y + i, w * 0.35, 1, "#f8f2e0");
    r(g, x + w / 2 - w * 0.3, y + i, w * 0.3, 1, "#bcae94");
  }
  for (let i = 0; i < 5; i++) {
    const p = still ? (i + 0.3) / 5 : (t * 0.18 + i / 5) % 1;
    g.globalAlpha = 0.95 * (1 - p * 0.8);
    disc(g, x + p * 16, y - 1 - p * 13, 2 + p * 4, "#ffffff");
  }
  g.globalAlpha = 1;
}
function stack(g: Pen, x: number, y: number, foot: number) {
  r(g, x - 1, y, 5, foot - y, O);
  for (let i = y + 1; i < foot; i++) r(g, x, i, 3, 1, Math.floor((i - y) / 5) % 2 ? "#f8f0de" : "#c04040");
}

export function paintPlantCard(g: Pen, kind: "pwr" | "bwr" | "pebble" | "msr", t: number, still: boolean) {
  const bands = ["#6f98cc", "#8fb0d8", "#c8b8c8", "#f0c4a0", "#f8d898"];
  bands.forEach((c, i) => r(g, 0, i * 8, CARD_W, 8, c));
  disc(g, 14, 36, 6, "#fff0b0");
  for (let x = 0; x < CARD_W; x++) r(g, x, 34 - Math.round(3 * Math.sin(x / 13) + 2 * Math.sin(x / 5)), 1, 12, "#8296b8");
  r(g, 0, 39, CARD_W, 5, "#6b8f5a");
  r(g, 0, 39, CARD_W, 1, "#8cb074");
  r(g, 0, 44, CARD_W, 12, "#4a86a8");
  r(g, 0, 44, CARD_W, 1, "#8cc0d4");
  for (let i = 0; i < 9; i++) r(g, (i * 23 + (still ? 0 : Math.floor(t * 2))) % CARD_W, 46 + ((i * 5) % 9), 6, 1, "#8cc0d4");
  if (kind === "pwr") {
    tower(g, 70, 15, 26, t, still);
    // The round dome.
    disc(g, 38, 30, 10, O);
    disc(g, 38, 30, 9, "#d8d4cc");
    disc(g, 35, 27, 5, "#f4f0e6");
    r(g, 28, 30, 21, 11, O);
    r(g, 29, 30, 19, 10, "#d8d4cc");
    r(g, 29, 30, 5, 10, "#f4f0e6");
    r(g, 44, 30, 4, 10, "#b0a898");
    box(g, 49, 33, 14, 8, "#c89868", "#e0b888", "#a07040");
  }
  if (kind === "bwr") {
    tower(g, 76, 15, 26, t, still);
    // A square building and a tall stack.
    box(g, 32, 17, 22, 24, "#a8b8c0", "#d0dce0", "#7c8c98");
    r(g, 33, 23, 20, 2, "#5a7a84");
    for (let i = 0; i < 4; i++) r(g, 35 + i * 5, 19, 3, 2, "#fff0b0");
    box(g, 53, 31, 15, 10, "#c89868", "#e0b888", "#a07040");
    stack(g, 24, 5, 41);
  }
  if (kind === "pebble") {
    // Two tall vessels feeding one turbine hall.
    for (const x of [30, 46]) {
      r(g, x, 12, 14, 29, O);
      r(g, x + 1, 13, 12, 28, "#7fae92");
      r(g, x + 1, 13, 4, 28, "#a8d0b4");
      r(g, x + 10, 13, 3, 28, "#5a8468");
      r(g, x + 1, 18, 12, 1, "#5a8468");
      r(g, x + 1, 27, 12, 1, "#5a8468");
      disc(g, x + 6.5, 13, 5, O, 0.5);
      disc(g, x + 6.5, 13, 4, "#a8d0b4", 0.5);
    }
    box(g, 62, 30, 24, 11, "#c89868", "#e0b888", "#a07040");
    for (let i = 0; i < 4; i++) r(g, 65 + i * 5, 34, 3, 3, "#fff0b0");
    stack(g, 22, 8, 41);
  }
  if (kind === "msr") {
    // A low building with a warm window, and the drain tanks beside it.
    box(g, 26, 25, 34, 16, "#c89868", "#e0b888", "#a07040");
    r(g, 25, 22, 36, 4, O);
    r(g, 26, 23, 34, 2, "#8a4820");
    r(g, 36, 30, 14, 7, O);
    r(g, 37, 31, 12, 5, "#ff9a4a");
    r(g, 37, 31, 12, 2, "#ffd98a");
    for (let i = 0; i < 3; i++) {
      disc(g, 68 + i * 9, 35, 4, O);
      r(g, 64 + i * 9, 35, 9, 6, O);
      disc(g, 68 + i * 9, 35, 3, "#b8b0a4");
      r(g, 65 + i * 9, 35, 7, 5, "#b8b0a4");
      r(g, 65 + i * 9, 34, 2, 6, "#e2dacd");
    }
    stack(g, 18, 14, 41);
  }
}
