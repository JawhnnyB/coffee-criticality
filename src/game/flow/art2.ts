/**
 * Close-ups for Tuesday to Friday (docs/GAME-FLOW.md), drawn in code at 320 x 180 like Monday's (art.ts): one-pixel
 * outline, three tones a material, light from the top left. No image files, no image model.
 */
import { box, disc, line, mid3, mid5, O, r, VH, VW, wall, type Box, type Pen } from "./art";
import { text3, text5 } from "../pxFont";

/** Units keep their capitals: an M is a million times an m. The pixel fonts are capitals only, so these six are drawn here. */
const UNIT: Record<string, string[]> = {
  "\u00b5": ["00000", "00000", "10001", "10001", "10011", "11101", "10000", "10000"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  h: ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
};
export function unit(g: Pen, cx: number, y: number, s: string, c: string) {
  let x = Math.round(cx - (s.length * 6 - 1) / 2);
  for (const ch of s) {
    (UNIT[ch] ?? []).forEach((row, j) => [...row].forEach((on, i) => on === "1" && r(g, x + i, y + j, 1, 1, c)));
    x += 6;
  }
}

const floor = (g: Pen) => {
  r(g, 0, 150, VW, 30, "#6e8494");
  r(g, 0, 150, VW, 1, O);
  r(g, 0, 151, VW, 2, "#a6b4be");
  for (let x = 10; x < VW; x += 40) for (let y = 160; y < VH; y += 12) r(g, x + ((y / 12) % 2) * 20, y, 3, 1, "#546878");
};

/* ------------------------------------------------------------------ three pumps behind the rail */

export const PUMP_BOX: Record<string, Box> = {
  "2A": { x: 8, y: 30, w: 98, h: 142 },
  "2B": { x: 111, y: 30, w: 98, h: 142 },
  "2C": { x: 214, y: 30, w: 98, h: 142 },
};

/** Motor, coupling, pump. The coupling turns when she runs; that part never lies. */
function pump(g: Pen, x: number, name: string, tag: string, runs: boolean, t: number, still: boolean) {
  const shake = runs && !still ? Math.round(Math.sin(t * 40) * 0.6) : 0;
  const y = shake;
  // Suction and discharge pipes.
  box(g, x + 74, 34, 14, 58, "#c4783a", "#e8a860", "#8a4820");
  box(g, x + 70, 84, 22, 6, "#a26230", "#d59d6b", "#6a3a1a");
  // Base.
  box(g, x + 4, 124, 90, 12, "#5b5560", "#8d8594", "#443d49");
  box(g, x + 12, 136, 10, 14, "#443d49");
  box(g, x + 74, 136, 10, 14, "#443d49");
  // Motor, finned.
  box(g, x + 6, 88 + y, 40, 36, "#5a7a84", "#8cb4bc", "#3e5860");
  for (let i = 0; i < 6; i++) r(g, x + 10 + i * 6, 91 + y, 2, 30, i % 2 ? "#4a6670" : "#7298a2");
  box(g, x + 17, 82 + y, 16, 7, "#3e5860", "#5a7a84");
  // Coupling: painted stripes, so you can see it turn.
  box(g, x + 46, 99 + y, 14, 14, "#e2dacd", "#ffffff", "#a89a8c");
  const at = runs && !still ? Math.floor(t * 14) % 7 : 2;
  for (let i = -1; i < 3; i++) {
    const sy = 100 + i * 7 + at;
    if (sy >= 100 && sy < 111) r(g, x + 47, sy + y, 12, 2, "#c04040");
  }
  // Pump casing.
  disc(g, x + 77, 106 + y, 19, O);
  disc(g, x + 77, 106 + y, 18, "#a03434");
  disc(g, x + 75, 104 + y, 14, "#c04040");
  disc(g, x + 77, 106 + y, 6, O);
  disc(g, x + 77, 106 + y, 5, "#8a2a2a");
  if (runs && !still) for (let i = 0; i < 2; i++) {
    const q = (t * 2 + i / 2) % 1;
    g.globalAlpha = 0.5 * (1 - q);
    r(g, x + 2 - q * 6, 92 + i * 18, 3, 1, "#ffffff");
    g.globalAlpha = 1;
  }
  // Name plate on the wall.
  box(g, x + 14, 36, 44, 22, "#e8c450", "#fff0a8", "#a8842a");
  mid5(g, x + 36, 41, name, O, 2);
  // The tag, hung on the rail.
  line(g, x + 49, 146, x + 49, 152, O);
  const inService = tag === "IN SERVICE";
  box(g, x + 14, 151, 70, 19, inService ? "#f3e6d0" : "#c04040", "#ffffff", inService ? "#c9b48c" : "#8a2a2a");
  mid5(g, x + 49, 157, inService ? "IN SERVICE" : "OUT", inService ? "#2f4a36" : "#fff0e0");
}
export function paintPumps(g: Pen, a: { t: number; still: boolean; tags: Record<string, string>; runs: Record<string, boolean> }) {
  wall(g);
  floor(g);
  for (const id of ["2A", "2B", "2C"]) pump(g, PUMP_BOX[id].x, id, a.tags[id], a.runs[id], a.t, a.still);
  r(g, 0, 143, VW, 5, O);
  r(g, 0, 144, VW, 3, "#e8c450");
  r(g, 0, 144, VW, 1, "#fff0a8");
}

/* ------------------------------------------------------------------ the lock board */

export const LOCK_BOX: Record<string, Box> = {
  "2A": { x: 34, y: 38, w: 76, h: 122 },
  "2B": { x: 122, y: 38, w: 76, h: 122 },
  "2C": { x: 210, y: 38, w: 76, h: 122 },
};
export function padlock(g: Pen, cx: number, y: number, body: string, light: string, shade: string, k = 1) {
  const w = 22 * k;
  for (let i = 0; i < 60; i++) {
    const q = Math.PI + (i / 60) * Math.PI;
    r(g, cx + Math.cos(q) * 7 * k - 1, y + Math.sin(q) * 8 * k - 1, 3 * k + 1, 3 * k + 1, O);
  }
  for (let i = 0; i < 60; i++) {
    const q = Math.PI + (i / 60) * Math.PI;
    r(g, cx + Math.cos(q) * 7 * k, y + Math.sin(q) * 8 * k, 2 * k, 2 * k, "#d8d0c4");
  }
  r(g, cx - 8 * k, y - 1, 3 * k + 1, 5 * k, O);
  r(g, cx + 6 * k, y - 1, 3 * k + 1, 5 * k, O);
  box(g, cx - w / 2, y + 3 * k, w, 18 * k, body, light, shade);
  r(g, cx - 2 * k, y + 9 * k, 4 * k, 4 * k, O);
  r(g, cx - k, y + 12 * k, 2 * k, 5 * k, O);
}
export function paintLocks2(g: Pen, a: { t: number; still: boolean }) {
  wall(g);
  box(g, 22, 18, 276, 154, "#c04040", "#e07060", "#8a2a2a");
  box(g, 28, 24, 264, 142, "#f3e6d0", "#ffffff", "#d8c6a4");
  mid5(g, 160, 28, "LOCKS NOT IN USE", "#8a2a2a");
  const cols: [string, string][] = [["2A", "JOB TODAY"], ["2B", ""], ["2C", ""]];
  for (const [id, card] of cols) {
    const b = LOCK_BOX[id];
    const cx = b.x + b.w / 2;
    mid5(g, cx, 44, id, O, 2);
    r(g, cx - 2, 62, 5, 4, O);
    r(g, cx - 1, 66, 3, 8, "#8d8594");
    const sway = a.still ? 0 : Math.round(Math.sin(a.t * 1.6 + b.x) * 1);
    padlock(g, cx + sway, 78, "#d8a84a", "#ffe08a", "#9a6a20", 1.5);
    box(g, b.x + 6, 128, b.w - 12, 24, card ? "#ffe9a8" : "#e8d5b8", "#ffffff", "#c9a870");
    if (card) mid5(g, cx, 137, card, "#8a2a2a");
    else r(g, cx - 14, 140, 28, 1, "#c9a870");
  }
}

/* ------------------------------------------------------------------ the meter, held up beside the sticker */

export const METER_BOX: Record<string, Box> = {
  screen: { x: 128, y: 44, w: 84, h: 40 },
  switch: { x: 128, y: 92, w: 58, h: 30 },
  battery: { x: 190, y: 92, w: 24, h: 30 },
  sticker: { x: 14, y: 40, w: 88, h: 62 },
};
export function paintMeter(g: Pen, a: { t: number; still: boolean }) {
  wall(g);
  // The stair, going up behind.
  for (let i = 0; i < 6; i++) {
    r(g, 236 + i * 14, 150 - i * 20, 84, 20, O);
    r(g, 237 + i * 14, 151 - i * 20, 83, 5, "#c9a227");
    r(g, 237 + i * 14, 156 - i * 20, 83, 14, "#6a6472");
  }
  line(g, 232, 132, 320, 6, O, 4);
  line(g, 232, 131, 320, 5, "#e8c450", 2);
  // The sticker.
  box(g, 14, 40, 88, 62, "#e8c450", "#fff0a8", "#a8842a");
  const [tx, ty] = [58, 52];
  disc(g, tx, ty, 3, O);
  for (let i = 0; i < 3; i++) {
    const q = (i / 3) * Math.PI * 2 + Math.PI / 2;
    for (let k = 4; k < 9; k++) for (let w = -k / 2.4; w <= k / 2.4; w++) r(g, tx + Math.cos(q) * k + Math.cos(q + Math.PI / 2) * w, ty + Math.sin(q) * k + Math.sin(q + Math.PI / 2) * w, 1, 1, O);
  }
  mid5(g, 58, 66, "40", O, 3);
  unit(g, 58, 90, "mSv/h", O);
  // The meter, in your hand.
  r(g, 144, 160, 56, 20, "#d8a078");
  r(g, 143, 158, 58, 3, O);
  box(g, 116, 30, 108, 122, "#5a7a84", "#8cb4bc", "#3e5860");
  box(g, 146, 18, 48, 13, "#3e5860", "#5a7a84");
  r(g, 154, 21, 32, 6, "#2a3a40");
  box(g, 128, 44, 84, 40, "#bcd8b0", "#e4f4d8", "#8aa880");
  mid5(g, 170, 51, "40", "#26361f", 4);
  // The unit switch: a slider with two marks.
  mid3(g, 157, 95, "UNIT", "#e4f4f4");
  box(g, 132, 104, 50, 9, "#2a3a40");
  box(g, 133, 102, 16, 13, "#e8c450", "#fff0a8", "#a8842a");
  unit(g, 144, 115, "\u00b5Sv", "#ffffff");
  unit(g, 174, 115, "mSv", "#9ab0b6");
  // Battery light.
  mid3(g, 202, 95, "BAT", "#e4f4f4");
  disc(g, 202, 109, 5, O);
  disc(g, 202, 109, 4, a.still || Math.floor(a.t * 1.4) % 5 ? "#7ad07a" : "#4a8a4a");
  // Speaker slots.
  for (let i = 0; i < 4; i++) r(g, 134, 130 + i * 4, 72, 1, "#3e5860");
}

/* ------------------------------------------------------------------ isolate, lock, tag, try */

export type Point = "breaker" | "valve";
export const LOCKOUT_BOX: Record<Point | "start", Box> = {
  breaker: { x: 16, y: 26, w: 74, h: 120 },
  valve: { x: 118, y: 26, w: 78, h: 120 },
  start: { x: 238, y: 52, w: 58, h: 66 },
};
export function paintLockout(g: Pen, a: { t: number; still: boolean; done: Record<Point, number>; pressed: boolean; pushed: boolean }) {
  wall(g);
  floor(g);
  // The breaker: a panel with a big handle. Up is on.
  box(g, 18, 30, 70, 112, "#6a6472", "#8d8594", "#443d49");
  box(g, 24, 36, 58, 18, "#e8c450", "#fff0a8", "#a8842a");
  mid5(g, 53, 41, "2A", O, 1);
  const off = a.done.breaker >= 1;
  box(g, 34, 60, 38, 62, "#443d49", "#5b5560", "#2b2630");
  text3(g, 37, 63, "ON", off ? "#8d8594" : "#7ad07a");
  text3(g, 37, 114, "OFF", off ? "#ff8a7a" : "#8d8594");
  r(g, 51, 70, 5, 42, "#2b2630");
  const hy = off ? 98 : 70;
  box(g, 40, hy, 27, 12, "#c04040", "#e07060", "#8a2a2a");
  // The valve: a pipe, a wheel, and a stem that drops when it is shut.
  r(g, 100, 110, 116, 22, O);
  r(g, 100, 111, 116, 20, "#c4783a");
  r(g, 100, 112, 116, 4, "#e8a860");
  r(g, 100, 126, 116, 5, "#8a4820");
  const shut = a.done.valve >= 1;
  box(g, 139, 96, 36, 42, "#a26230", "#d59d6b", "#6a3a1a");
  const up = shut ? 6 : 26;
  r(g, 153, 70 - up, 8, 30 + up, O);
  r(g, 154, 71 - up, 6, 28 + up, "#e2dacd");
  for (let y = 73 - up; y < 96; y += 3) r(g, 154, y, 6, 1, "#a89a8c");
  disc(g, 157, 76, 27, O, 0.26);
  disc(g, 157, 75, 26, "#c04040", 0.24);
  disc(g, 157, 74, 21, "#8a2a2a", 0.2);
  r(g, 133, 73, 49, 2, "#e07060");
  // Locks and tags, once they are on.
  const hang = (cx: number, y: number, n: number) => {
    if (n >= 2) padlock(g, cx, y, "#d8a84a", "#ffe08a", "#9a6a20");
    if (n >= 3) {
      line(g, cx + 4, y + 20, cx + 10, y + 26, O);
      box(g, cx - 12, y + 24, 44, 24, "#c04040", "#e07060", "#8a2a2a");
      mid3(g, cx + 10, y + 28, "DANGER", "#fff0e0");
      mid3(g, cx + 10, y + 37, "DO NOT RUN", "#ffd8c8");
    }
  };
  hang(53, 82, a.done.breaker);
  hang(157, 84, a.done.valve);
  // START.
  box(g, 238, 52, 58, 66, "#6a6472", "#8d8594", "#443d49");
  mid5(g, 267, 57, "START", "#f3e6d0");
  const d = a.pushed && !a.still ? 2 : 0;
  disc(g, 267, 88, 18, O);
  disc(g, 267, 88, 17, "#443d49");
  disc(g, 267, 87 + d, 14, O);
  disc(g, 267, 86 + d, 13, a.pressed ? "#4a7a4a" : "#5aa85a");
  disc(g, 264, 83 + d, 5, "#9ad89a");
  // The pump under it, still.
  box(g, 232, 126, 70, 22, "#5a7a84", "#8cb4bc", "#3e5860");
  for (let i = 0; i < 8; i++) r(g, 236 + i * 8, 129, 2, 16, "#4a6670");
  text5(g, 254, 134, "2A", "#f3e6d0");
}

/* ------------------------------------------------------------------ the door with the blue light */

/** `open` goes from 0 (shut, light on the floor) to 1 (wide open). */
export function paintDoor(g: Pen, a: { t: number; still: boolean; open: number }) {
  const o = Math.max(0, Math.min(1, a.open));
  r(g, 0, 0, VW, VH, "#1c2430");
  for (let y = 0; y < 150; y += 30) {
    r(g, 0, y, VW, 1, "#121822");
    for (let x = (y / 30) % 2 ? 20 : 0; x < VW; x += 40) r(g, x, y, 1, 30, "#121822");
  }
  r(g, 0, 150, VW, 30, "#141a24");
  const cx = 160;
  const half = 62;
  // What is behind it.
  r(g, cx - half, 24, half * 2, 126, "#0a1a3a");
  const pulse = a.still ? 0 : Math.sin(a.t * 1.4) * 0.06;
  for (let i = 10; i > 0; i--) {
    g.globalAlpha = 0.16 + pulse * 0.2;
    disc(g, cx, 104, i * 7, i > 6 ? "#1e4fa0" : i > 3 ? "#2f86e0" : "#8cd2fa", 0.8);
  }
  g.globalAlpha = 1;
  // The pool of light, the core's ring, the rail.
  disc(g, cx, 112, 34, "#06122a", 0.42);
  disc(g, cx, 112, 31, "#2f86e0", 0.4);
  disc(g, cx, 111, 25, "#8cd2fa", 0.38);
  disc(g, cx, 110, 15, "#e4f8ff", 0.34);
  for (let i = 0; i < 9; i++) r(g, cx - 46 + i * 11, 126, 2, 16, "#c9a227");
  r(g, cx - 48, 126, 96, 2, "#e8c450");
  r(g, cx - 48, 134, 96, 1, "#c9a227");
  // Light on the floor, wider as it opens.
  const spill = 8 + o * 90;
  for (let y = 0; y < 30; y++) {
    g.globalAlpha = (0.55 + pulse) * (1 - y / 34) * (0.45 + 0.55 * o);
    const w = spill + half * 0.3 + y * (1 + o * 2.4);
    r(g, cx - w, 150 + y, w * 2, 1, y < 6 ? "#8cd2fa" : "#2f86e0");
  }
  g.globalAlpha = 1;
  // Two leaves sliding apart.
  const go = Math.round(o * half);
  for (const side of [-1, 1]) {
    const x = side < 0 ? cx - half - go : cx + go;
    box(g, x, 24, half, 126, "#5a7a84", "#8cb4bc", "#3e5860");
    r(g, x + 6, 34, half - 12, 44, "#3e5860");
    r(g, x + 7, 35, half - 14, 42, "#4a6670");
    for (let s = 0; s < 7; s++) for (let k = 0; k < 8; k++) if ((s + Math.floor(k / 3)) % 2 === 0) r(g, x + 2 + s * 9, 128 + k, 8, 1, "#e8c450");
    r(g, side < 0 ? x + half - 2 : x, 25, 2, 124, o > 0.02 ? "#8cd2fa" : "#2f86e0");
  }
  // The frame, and the walls the leaves slide behind.
  r(g, 0, 20, cx - half, 130, "#1c2430");
  r(g, cx + half, 20, VW, 130, "#1c2430");
  for (let y = 30; y < 150; y += 30) {
    r(g, 0, y, cx - half, 1, "#121822");
    r(g, cx + half, y, VW, 1, "#121822");
  }
  r(g, cx - half - 6, 18, half * 2 + 12, 7, O);
  r(g, cx - half - 5, 19, half * 2 + 10, 5, "#c9a227");
  for (let i = 0; i < 12; i++) r(g, cx - half - 3 + i * 11, 19, 5, 5, "#2a221b");
  r(g, cx - half - 6, 24, 6, 126, O);
  r(g, cx + half, 24, 6, 126, O);
  r(g, cx - half - 5, 24, 3, 126, "#c9a227");
  r(g, cx + half + 2, 24, 3, 126, "#c9a227");
  box(g, cx + half + 14, 78, 12, 18, "#2a221b", "#6a4a32");
  r(g, cx + half + 18, 82, 4, 4, o > 0 ? "#7ad07a" : "#ff5a4a");
}
