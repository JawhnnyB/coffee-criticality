/**
 * Close-ups and hands-on pictures for the weeks after the first, drawn in code at 320 x 180 like art.ts and art2.ts:
 * one-pixel outline, three tones a material, light from the top left. No image files, no image model.
 */
import { text3, textW3 } from "../pxFont";
import { box, disc, line, mid3, mid5, O, r, VH, VW, wall, type Box, type Pen } from "./art";
import { padlock } from "./art2";
import type { PipeJob, TrendLook } from "./plan";

const floor = (g: Pen) => {
  r(g, 0, 150, VW, 30, "#6e8494");
  r(g, 0, 150, VW, 1, O);
  r(g, 0, 151, VW, 2, "#a6b4be");
  for (let x = 10; x < VW; x += 40) for (let y = 160; y < VH; y += 12) r(g, x + ((y / 12) % 2) * 20, y, 3, 1, "#546878");
};
const bench = (g: Pen) => {
  r(g, 0, 0, VW, VH, "#8a5a34");
  for (let y = 0; y < VH; y += 22) {
    r(g, 0, y, VW, 1, "#6a4224");
    r(g, 0, y + 1, VW, 1, "#a8703f");
    for (let x = (y * 7) % 90; x < VW; x += 90) r(g, x, y, 1, 22, "#6a4224");
  }
};
const FELT = "#3d5c50";

// ---------------------------------------------------------------------------------------------------------------
// Tools

/** Each about 34 x 30, round the middle. */
export function tool(g: Pen, id: string, x: number, y: number): void {
  const steel = "#b8c0c8", hi = "#e8eef2", lo = "#78828c", red = "#c04040", yel = "#e8b84a", blue = "#4a78a8";
  switch (id) {
    case "wrench":
      line(g, x - 10, y + 10, x + 7, y - 7, O, 7);
      line(g, x - 10, y + 10, x + 7, y - 7, steel, 4);
      disc(g, x + 9, y - 9, 8, O);
      disc(g, x + 9, y - 9, 6, steel);
      r(g, x + 9, y - 17, 5, 9, O);
      r(g, x + 10, y - 17, 3, 8, FELT);
      return;
    case "hammer":
      line(g, x - 9, y + 12, x + 5, y - 6, O, 6);
      line(g, x - 9, y + 12, x + 5, y - 6, "#a8703f", 3);
      box(g, x - 6, y - 16, 24, 11, lo, hi, "#4a525a");
      return;
    case "tape":
      disc(g, x, y, 13, O);
      disc(g, x, y, 11, blue);
      disc(g, x, y, 6, O);
      disc(g, x, y, 5, "#d8c6a4");
      disc(g, x, y, 3, FELT);
      r(g, x + 6, y + 8, 10, 4, O);
      r(g, x + 6, y + 9, 9, 2, "#6a98c8");
      return;
    case "light":
      box(g, x - 15, y - 4, 20, 9, "#2a2a30", "#5a5a64");
      box(g, x + 4, y - 8, 10, 17, yel, "#ffe08a", "#a87820");
      r(g, x + 14, y - 6, 3, 13, "#fff8d8");
      return;
    case "mirror":
      line(g, x - 14, y + 12, x + 2, y - 2, O, 4);
      line(g, x - 14, y + 12, x + 2, y - 2, steel, 2);
      disc(g, x + 8, y - 7, 9, O);
      disc(g, x + 8, y - 7, 7, "#a8d0e0");
      line(g, x + 4, y - 5, x + 10, y - 11, "#ffffff", 2);
      return;
    case "gloves":
      for (const d of [-7, 6]) {
        box(g, x + d - 6, y - 2, 12, 14, "#d8a04a", "#f0c878", "#a87028");
        for (let i = 0; i < 4; i++) box(g, x + d - 6 + i * 3, y - 11 + (i % 3), 4, 11, "#d8a04a", "#f0c878");
      }
      return;
    case "marker":
      line(g, x - 12, y + 9, x + 9, y - 7, O, 7);
      line(g, x - 12, y + 9, x + 4, y - 3, "#f3e6d0", 4);
      line(g, x + 4, y - 3, x + 9, y - 7, red, 4);
      return;
    case "camera":
      box(g, x - 13, y - 8, 26, 18, "#3a3a44", "#6a6a78", "#22222a");
      box(g, x - 5, y - 12, 10, 5, "#3a3a44", "#6a6a78");
      disc(g, x, y + 1, 6, O);
      disc(g, x, y + 1, 5, "#4a78a8");
      r(g, x - 2, y - 2, 2, 2, "#ffffff");
      return;
    case "socket":
      box(g, x - 8, y - 9, 16, 18, steel, hi, lo);
      disc(g, x, y - 4, 5, O);
      disc(g, x, y - 4, 3, "#2a2a30");
      r(g, x - 7, y + 3, 14, 1, lo);
      return;
    case "pliers":
      line(g, x - 9, y + 13, x - 1, y - 2, O, 6);
      line(g, x + 9, y + 13, x + 1, y - 2, O, 6);
      line(g, x - 9, y + 13, x - 2, y, red, 3);
      line(g, x + 9, y + 13, x + 2, y, red, 3);
      box(g, x - 5, y - 15, 10, 14, steel, hi, lo);
      r(g, x, y - 15, 1, 11, O);
      return;
    case "driver":
      line(g, x - 1, y + 1, x + 13, y - 13, O, 4);
      line(g, x - 1, y + 1, x + 13, y - 13, steel, 2);
      line(g, x - 11, y + 11, x - 2, y + 2, O, 9);
      line(g, x - 11, y + 11, x - 2, y + 2, yel, 6);
      return;
    case "magnet":
      for (const d of [-8, 3]) {
        box(g, x + d, y - 8, 6, 18, red, "#e87868", "#8a2a2a");
        r(g, x + d + 1, y + 5, 4, 4, hi);
      }
      box(g, x - 8, y - 12, 17, 7, red, "#e87868", "#8a2a2a");
      return;
    default:
      box(g, x - 9, y - 7, 18, 14, "#d8c6a4", "#ffffff", "#a89a8c");
  }
}
export const TOOL_NAME: Record<string, string> = {
  wrench: "Torque wrench", hammer: "Soft hammer", tape: "Blue tape", light: "Flashlight", mirror: "Mirror on a stick", gloves: "Gloves, one pair", marker: "Paint marker",
  camera: "Camera", socket: "13 mm socket", pliers: "Pliers", driver: "Screwdriver", magnet: "Magnet on a string", rag: "Lint-free rag",
};

/** What is on the mat, in the order it was put down. */
export function paintMat(g: Pen, a: { on: readonly string[]; t: number; still: boolean }) {
  bench(g);
  box(g, 14, 12, 292, 156, FELT, "#5a7c6c", "#2a4238");
  for (let x = 20; x < 300; x += 6) r(g, x, 16, 3, 1, "#5a7c6c");
  a.on.forEach((id, i) => {
    const n = a.on.length > 8 ? 5 : 4;
    const x = 14 + (292 / n) * ((i % n) + 0.5);
    const y = 12 + (156 / Math.ceil(a.on.length / n)) * (Math.floor(i / n) + 0.5);
    disc(g, x + 2, y + 13, 15, "#2a4238", 0.3);
    tool(g, id, Math.round(x), Math.round(y - 2));
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Looks

const across = (ids: string[], x: number, w: number, y: number, h: number): Record<string, Box> => Object.fromEntries(ids.map((id, i) => [id, { x: x + i * w, y, w: w - 4, h }]));
export const PIC_BOX: Record<string, Record<string, Box>> = {
  mat: across(["s8", "s10", "s11", "s13", "s16", "s19"], 24, 46, 52, 76),
  fans: across(["f1", "f2", "f3", "f4", "f5"], 12, 60, 44, 74),
  rings: across(["bench", "box", "shelf"], 14, 98, 30, 118),
  panel: across(["p1", "p2", "p3", "p4", "p5"], 14, 59, 40, 104),
  rag: across(["a", "b", "c", "d"], 16, 73, 40, 100),
  latch: { hinge: { x: 74, y: 24, w: 30, h: 118 }, sign: { x: 118, y: 34, w: 84, h: 40 }, latch: { x: 200, y: 82, w: 46, h: 34 }, floor: { x: 106, y: 138, w: 112, h: 30 } },
  phones: across(["one", "two", "three"], 14, 98, 34, 112),
};
export type PicName = keyof typeof PIC_BOX | "mat" | "fans" | "rings" | "panel" | "rag" | "latch" | "phones";

export function paintPic(g: Pen, art: string, t: number, still: boolean): void {
  const b = PIC_BOX[art];
  if (art === "mat") {
    bench(g);
    box(g, 12, 34, 296, 112, "#2a2a34", "#4a4a5a", "#16161e");
    mid5(g, 160, 40, "SOCKETS, MM", "#e8b84a");
    for (const [id, q] of Object.entries(b)) {
      const cx = q.x + q.w / 2;
      disc(g, cx, 82, 17, "#101018");
      disc(g, cx, 82, 15, "#1c1c26");
      const n = Number(id.slice(1));
      if (id === "s13") {
        // Somebody has pressed tape into the gap.
        box(g, cx - 11, 72, 22, 19, "#4a78a8", "#6a98c8", "#2e5680");
        line(g, cx - 9, 88, cx + 8, 75, "#3a6894");
        r(g, cx + 9, 70, 4, 5, "#6a98c8");
      } else {
        disc(g, cx, 82, 6 + n / 3, O);
        disc(g, cx, 82, 5 + n / 3, "#b8c0c8");
        disc(g, cx - 1, 81, 3 + n / 4, "#e8eef2");
        disc(g, cx, 82, 2 + n / 5, "#2a2a30");
      }
      mid5(g, cx, 112, String(n), "#f3e6d0", 2);
    }
    return;
  }
  if (art === "fans") {
    // The big transformer through the hall window: rain on the glass, five fans on her side.
    r(g, 0, 0, VW, VH, "#4a5c74");
    r(g, 0, 118, VW, 62, "#5a5a48");
    for (let x = 0; x < VW; x += 26) line(g, x, 0, x - 8, 20, "#6a7c94");
    box(g, 4, 34, 312, 104, "#6e7e70", "#98a898", "#4a584c");
    for (let x = 12; x < 312; x += 9) r(g, x, 122, 3, 15, "#4a584c");
    for (const cx of [60, 160, 260]) {
      for (let i = 0; i < 4; i++) box(g, cx - 7 + i, 8 + i * 6, 14 - i * 2, 6, i % 2 ? "#a26230" : "#c4783a", "#e8a860");
    }
    let i = 0;
    for (const [id, q] of Object.entries(b)) {
      const cx = q.x + q.w / 2, cy = 80;
      const bad = id === "f3";
      disc(g, cx, cy, 26, O);
      disc(g, cx, cy, 24, "#2c342e");
      const spin = still ? 0.4 : bad ? Math.floor(t * 3 + Math.sin(t * 2.4) * 1.2) * 0.32 : t * 9 + i;
      const wob = bad && !still ? Math.round(Math.sin(t * 17)) : 0;
      if (!bad && !still) {
        disc(g, cx, cy, 20, "#54645a");
        disc(g, cx, cy, 14, "#5e6e64");
      }
      for (let k = 0; k < 4; k++) {
        const q2 = spin + (k * Math.PI) / 2;
        line(g, cx + wob, cy, cx + wob + Math.cos(q2) * 20, cy + Math.sin(q2) * 20, bad ? "#c8d0c8" : "#8a9a8e", bad ? 6 : 3);
      }
      disc(g, cx + wob, cy, 5, bad ? "#c06040" : "#98a898");
      for (let k = 0; k < 3; k++) line(g, cx - 24, cy - 12 + k * 12, cx + 24, cy - 12 + k * 12, "#1c241e");
      if (bad) for (let p = 0; p < 3; p++) {
        g.globalAlpha = 0.4 - p * 0.1;
        const up = still ? p * 8 : (t * 14 + p * 9) % 28;
        disc(g, cx + 14 + p * 2, cy - 20 - up, 4 + p, "#d8d8d8");
      }
      g.globalAlpha = 1;
      mid5(g, cx, 109, id.slice(1), "#f3e6d0");
      i += 1;
    }
    box(g, 0, 0, VW, 6, "#5b4a3a", "#8a6a4a");
    box(g, 0, 174, VW, 6, "#5b4a3a", "#8a6a4a");
    // The bar goes between two fans, never over one.
    r(g, 181, 0, 5, VH, O);
    r(g, 182, 0, 3, VH, "#6a4a32");
    return;
  }
  if (art === "rings") {
    bench(g);
    const cols: [string, string, string, string][] = [["bench", "ON THE BENCH", "N-70", "#2c2c34"], ["box", "ON THE ORDER", "E-70", "#5a3a6a"], ["shelf", "THE OLD ONE", "E-70", "#5a3a6a"]];
    for (const [id, where, mark, c] of cols) {
      const cx = b[id].x + b[id].w / 2;
      box(g, b[id].x + 2, 34, b[id].w - 4, 110, "#e8d5b8", "#ffffff", "#c9a870");
      disc(g, cx, 78, 32, O);
      disc(g, cx, 78, 30, c);
      disc(g, cx, 78, 22, O);
      disc(g, cx, 78, 21, "#e8d5b8");
      line(g, cx - 22, 64, cx - 14, 54, "#8a8a98", 2);
      mid5(g, cx, 74, mark, "#8a2a2a", 1);
      mid3(g, cx, 122, where, O);
      if (id === "shelf") line(g, cx + 24, 66, cx + 30, 72, "#e8d5b8", 2);
    }
    return;
  }
  if (art === "panel") {
    wall(g);
    box(g, 8, 22, 304, 132, "#5a7a84", "#8cb4bc", "#3e5860");
    const names = ["POOL LEVEL", "SUMP", "VENT RAD", "DIESEL", "FIRE"];
    Object.entries(b).forEach(([id, q], i) => {
      const cx = q.x + q.w / 2;
      box(g, q.x + 2, 30, q.w - 4, 14, "#f0d89a", "#fff0c0", "#c9a052");
      mid3(g, cx, 35, names[i], O);
      box(g, cx - 14, 56, 28, 52, "#2b2630", "#5b5560");
      const down = id === "p3";
      box(g, cx - 10, down ? 86 : 60, 20, 18, down ? "#c04040" : "#d8d0c4", down ? "#e87868" : "#ffffff", down ? "#8a2a2a" : "#a89a8c");
      text3(g, cx - Math.round(textW3("LIVE") / 2), 112, "LIVE", down ? "#3e5860" : "#c8f0c8");
      text3(g, cx - Math.round(textW3("OFF") / 2), 120, "OFF", down ? "#ffb0a0" : "#3e5860");
      const lit = !down && (still || Math.floor(t * 1.5 + i) % 7 !== 0);
      disc(g, cx, 136, 6, O);
      disc(g, cx, 136, 5, lit ? "#7ad07a" : "#3a4a3a");
    });
    floor(g);
    return;
  }
  if (art === "rag") {
    wall(g);
    r(g, 0, 78, VW, 26, O);
    r(g, 0, 79, VW, 24, "#a8b0b8");
    r(g, 0, 81, VW, 4, "#dfe6ea");
    r(g, 0, 98, VW, 5, "#78828c");
    for (const [id, q] of Object.entries(b)) {
      const cx = q.x + q.w / 2;
      box(g, cx - 9, 62, 18, 58, "#8d8594", "#c8c0d0", "#5b5560");
      for (const y of [66, 84, 108]) for (const d of [-13, 9]) box(g, cx + d, y, 5, 7, "#c9a227", "#ffe08a", "#8a6a10");
      if (id === "c") {
        // A shop rag, tied on neatly.
        box(g, cx - 15, 58, 30, 66, "#b8483c", "#d87868", "#7c2c24");
        for (let y = 64; y < 120; y += 9) line(g, cx - 13, y, cx + 12, y + 5, "#9c3a30");
        disc(g, cx + 13, 90, 5, O);
        disc(g, cx + 13, 90, 4, "#d87868");
        line(g, cx + 15, 92, cx + 24, 102, "#b8483c", 4);
        const d = still ? 10 : (t * 26) % 44;
        r(g, cx - 2, 126 + Math.min(d, 22), 3, 4, "#6ab0d8");
        disc(g, cx, 156, still ? 9 : 8 + Math.round(Math.sin(t * 3)), "#5a90b0", 0.3);
      }
      mid5(g, cx, 44, id.toUpperCase(), O, 1);
    }
    floor(g);
    disc(g, b.c.x + b.c.w / 2, 158, 12, "#5a90b0", 0.3);
    return;
  }
  if (art === "latch") {
    wall(g);
    // The same big red door the night camera has.
    box(g, 100, 18, 120, 132, "#b8483c", "#d87868", "#7c2c24");
    r(g, 104, 22, 112, 124, "#a83e34");
    for (const y of [32, 78, 124]) box(g, 94, y, 14, 14, "#8d8594", "#c8c0d0", "#5b5560");
    box(g, 118, 34, 84, 40, "#f0d040", "#fff0a0", "#b89a20");
    mid5(g, 160, 40, "LOCKED HIGH", "#8a2a2a");
    mid5(g, 160, 50, "RADIATION", "#8a2a2a");
    mid5(g, 160, 60, "AREA", "#8a2a2a");
    box(g, 204, 86, 24, 26, "#5b5560", "#8d8594", "#443d49");
    r(g, 196, 96, 16, 5, O);
    r(g, 197, 97, 14, 3, "#e8eef2");
    // The bolt stops short of its hole.
    box(g, 230, 90, 14, 18, "#443d49", "#5b5560");
    r(g, 233, 95, 8, 7, "#101018");
    r(g, 226, 97, 3, 3, "#e8eef2");
    const c = still ? 0 : Math.round(Math.sin(t * 2) * 1);
    r(g, 220, 20, 3 + c, 128, "#1c1c26");
    floor(g);
    for (let i = 0; i < 5; i++) r(g, 110 + i * 22, 151, 12, 3, "#e8c450");
    return;
  }
  // Three phones on a desk, one of them off the hook.
  bench(g);
  for (const [id, q] of Object.entries(b)) {
    const cx = q.x + q.w / 2;
    const c = id === "one" ? "#c04040" : id === "two" ? "#3a3a44" : "#d8c6a4";
    box(g, cx - 32, 78, 64, 48, c, "#e8e0d8", "#22222a");
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) box(g, cx - 16 + x * 9, 90 + y * 10, 7, 7, "#f3e6d0", "#ffffff");
    if (id === "two") {
      box(g, cx - 40, 134, 60, 12, c, "#5a5a68");
      line(g, cx + 20, 140, cx + 30, 110, "#22222a", 2);
    } else {
      box(g, cx - 38, 66, 76, 12, c, "#e8e0d8", "#22222a");
      box(g, cx - 38, 64, 16, 18, c, "#e8e0d8");
      box(g, cx + 22, 64, 16, 18, c, "#e8e0d8");
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Strip charts

const PENS = ["#e8b84a", "#7ab8d8", "#d87868", "#8ac88a", "#c8a0d8"];
/** One pen's value from 0 to 1 at `x` from 0 to 1. */
function pen(shape: TrendLook["pens"][number]["shape"], x: number, k: number): number {
  const j = 0.012 * Math.sin(x * 61 + k * 5) + 0.008 * Math.sin(x * 143 + k);
  if (shape === "flat") return 0.55;
  if (shape === "rise") return 0.22 + 0.5 * x + j;
  if (shape === "fall") return 0.78 - 0.5 * x + j;
  if (shape === "step") return (x < 0.55 ? 0.35 : 0.68) + j;
  if (shape === "late") return 0.3 + 0.42 * Math.max(0, x - 0.55) * 2.2 + j;
  return 0.5 + 0.16 * Math.sin(x * 12 + k) + j;
}
export function paintTrend(g: Pen, a: { look: TrendLook; on: string | null; t: number; still: boolean }) {
  r(g, 0, 0, VW, VH, "#5b4a3a");
  box(g, 6, 6, 308, 168, "#f6ecd4", "#ffffff", "#c9b48a");
  const n = a.look.pens.length;
  const h = 146 / n;
  for (let x = 74; x < 306; x += 19) r(g, x, 12, 1, 146, "#e4d3ac");
  a.look.pens.forEach((p, i) => {
    const top = 12 + i * h;
    const here = a.on === p.id;
    if (here) r(g, 9, top + 1, 302, h - 2, "#f0dca4");
    r(g, 9, top + h - 1, 302, 1, "#d8c396");
    text3(g, 13, Math.round(top + h / 2 - 3), p.name.toUpperCase().slice(0, 14), O);
    const c = PENS[i % PENS.length];
    let was = 0;
    for (let x = 0; x < 230; x++) {
      const v = pen(p.shape, x / 230, i);
      const y = Math.round(top + 4 + (1 - v) * (h - 9));
      const from = x ? Math.min(was, y) : y;
      r(g, 74 + x, from, 2, Math.abs(y - was) * (x ? 1 : 0) + 2, c);
      was = y;
    }
    const tick = a.still ? 0 : Math.floor(a.t * 3) % 2;
    box(g, 303, was - 4 - (p.shape === "flat" ? 0 : tick), 8, 8, c, "#ffffff", O);
  });
  text3(g, 74, 164, a.look.span.toUpperCase(), "#8a6a4a");
  text3(g, 306 - textW3("NOW"), 164, "NOW", "#8a6a4a");
}

// ---------------------------------------------------------------------------------------------------------------
// Pipes and valves

export const pipeMid = (job: PipeJob, i: number): { x: number; y: number } => {
  const at = (id: string) => job.nodes.find((n) => n.id === id)!;
  const p = job.pipes[i];
  const a = at(p.a), b = at(p.b);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
/** Which places have water: everything a source can reach through what is open. */
export function wetFrom(job: PipeJob, shut: ReadonlySet<string>): Set<string> {
  const wet = new Set(job.nodes.filter((n) => n.type === "source").map((n) => n.id));
  for (let more = true; more; ) {
    more = false;
    for (const p of job.pipes) {
      if (p.valve && shut.has(p.valve)) continue;
      for (const [x, y] of [[p.a, p.b], [p.b, p.a]]) if (wet.has(x) && !wet.has(y)) {
        wet.add(y);
        more = true;
      }
    }
  }
  return wet;
}
export function paintPipes(g: Pen, a: { job: PipeJob; shut: ReadonlySet<string>; on: string | null; t: number; still: boolean }) {
  r(g, 0, 0, VW, VH, "#e8dcc0");
  for (let x = 0; x < VW; x += 16) r(g, x, 0, 1, VH, "#dccba6");
  for (let y = 0; y < VH; y += 16) r(g, 0, y, VW, 1, "#dccba6");
  const wet = wetFrom(a.job, a.shut);
  const at = (id: string) => a.job.nodes.find((n) => n.id === id)!;
  a.job.pipes.forEach((p, i) => {
    const m = at(p.a), n = at(p.b);
    const mid = pipeMid(a.job, i);
    const closed = !!p.valve && a.shut.has(p.valve);
    for (const [x0, y0, x1, y1, w] of [[m.x, m.y, mid.x, mid.y, wet.has(p.a)], [n.x, n.y, mid.x, mid.y, wet.has(p.b)]] as [number, number, number, number, boolean][]) {
      line(g, x0, y0, x1, y1, O, 9);
      line(g, x0, y0, x1, y1, w ? "#4a90c0" : "#b0a48c", 7);
      line(g, x0, y0 - (x0 === x1 ? 0 : 2), x1, y1 - (x0 === x1 ? 0 : 2), w ? "#8cc8ec" : "#d0c4ac", 1);
      if (w && !closed) {
        const len = Math.hypot(x1 - x0, y1 - y0);
        for (let d = a.still ? 6 : (a.t * 26) % 14; d < len; d += 14) disc(g, x0 + ((x1 - x0) * d) / len, y0 + ((y1 - y0) * d) / len, 1.5, "#ffffff");
      }
    }
  });
  for (const n of a.job.nodes) {
    const w = wet.has(n.id);
    if (n.type === "joint") disc(g, n.x, n.y, 5, w ? "#4a90c0" : "#b0a48c");
    else if (n.type === "source") {
      box(g, n.x - 13, n.y - 17, 26, 34, "#4a90c0", "#8cc8ec", "#2e6890");
      r(g, n.x - 11, n.y - 9 + (a.still ? 0 : Math.round(Math.sin(a.t * 2))), 22, 2, "#d8f0ff");
    } else {
      const c = n.type === "job" ? ["#c04040", "#e87868", "#8a2a2a"] : n.type === "keep" ? ["#4a8a5a", "#8ac88a", "#2e5c3a"] : n.type === "drain" ? ["#8d8594", "#c8c0d0", "#5b5560"] : ["#c4783a", "#e8a860", "#8a4820"];
      box(g, n.x - 17, n.y - 14, 34, 28, c[0], c[1], c[2]);
      if (n.type === "pump" || n.type === "job") {
        disc(g, n.x, n.y, 9, O);
        disc(g, n.x, n.y, 8, w ? "#8cc8ec" : "#e8dcc0");
        const q = w && !a.still ? a.t * 7 : 0.5;
        for (let k = 0; k < 3; k++) line(g, n.x, n.y, n.x + Math.cos(q + k * 2.09) * 7, n.y + Math.sin(q + k * 2.09) * 7, O, 2);
      }
    }
    if (n.name) {
      const w3 = textW3(n.name.toUpperCase());
      const y = n.y > 90 ? n.y + 19 : n.y - 26;
      r(g, n.x - w3 / 2 - 2, y - 1, w3 + 4, 9, "#f6ecd4");
      mid3(g, n.x, y + 1, n.name.toUpperCase(), O);
    }
  }
  a.job.pipes.forEach((p, i) => {
    if (!p.valve) return;
    const { x, y } = pipeMid(a.job, i);
    const closed = a.shut.has(p.valve);
    if (a.on === p.valve) disc(g, x, y, 14, "#ffd98a");
    disc(g, x, y, 11, O);
    disc(g, x, y, 10, closed ? "#c04040" : "#7ab88a");
    disc(g, x - 2, y - 2, 6, closed ? "#d86858" : "#98d0a4");
    if (closed) {
      line(g, x - 5, y - 5, x + 5, y + 5, "#fff0e0", 3);
      line(g, x + 5, y - 5, x - 5, y + 5, "#fff0e0", 3);
    } else r(g, x - 6, y - 1, 13, 3, "#1c3c28");
    const w3 = textW3(p.valve);
    r(g, x - w3 / 2 - 2, y + 12, w3 + 4, 8, "#f6ecd4");
    mid3(g, x, y + 13, p.valve, O);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Locks, on two, three or four things

export const lockBoxes = (n: number): Box[] => Array.from({ length: n }, (_, i) => ({ x: 6 + (i * 244) / n, y: 24, w: 244 / n - 4, h: 126 }));
export const START_BOX: Box = { x: 254, y: 44, w: 62, h: 86 };
export function paintLockPoints(g: Pen, a: { points: { id: string; name: string; type: "breaker" | "valve" }[]; done: Record<string, number>; pushed: boolean; over: boolean; twist: boolean; t: number; still: boolean }) {
  wall(g);
  floor(g);
  const boxes = lockBoxes(a.points.length);
  a.points.forEach((p, i) => {
    const b = boxes[i];
    const cx = Math.round(b.x + b.w / 2);
    const n = a.done[p.id] ?? 0;
    const off = n >= 1;
    box(g, b.x + 2, 26, b.w - 4, 13, "#f0d89a", "#fff0c0", "#c9a052");
    mid3(g, cx, 30, p.name.toUpperCase(), O);
    if (p.type === "breaker") {
      box(g, cx - 19, 44, 38, 66, "#443d49", "#5b5560", "#2b2630");
      text3(g, cx - 16, 47, "ON", off ? "#8d8594" : "#7ad07a");
      text3(g, cx - 16, 102, "OFF", off ? "#ff8a7a" : "#8d8594");
      r(g, cx - 2, 56, 5, 42, "#2b2630");
      box(g, cx - 13, off ? 84 : 57, 27, 12, "#c04040", "#e07060", "#8a2a2a");
    } else {
      r(g, b.x + 2, 98, b.w - 4, 16, O);
      r(g, b.x + 2, 99, b.w - 4, 14, "#c4783a");
      r(g, b.x + 2, 100, b.w - 4, 3, "#e8a860");
      box(g, cx - 13, 88, 26, 32, "#a26230", "#d59d6b", "#6a3a1a");
      const up = off ? 5 : 19;
      r(g, cx - 3, 70 - up, 7, 22 + up, O);
      r(g, cx - 2, 71 - up, 5, 20 + up, "#e2dacd");
      disc(g, cx, 74, 19, O, 0.3);
      disc(g, cx, 73, 18, "#c04040", 0.27);
      disc(g, cx, 72, 13, "#8a2a2a", 0.22);
    }
    if (n >= 2) padlock(g, cx, 70, "#d8a84a", "#ffe08a", "#9a6a20");
    if (n >= 3) {
      box(g, cx - 20, 98, 41, 21, "#c04040", "#e07060", "#8a2a2a");
      mid3(g, cx, 102, "DANGER", "#fff0e0");
      mid3(g, cx, 110, "DO NOT RUN", "#ffd8c8");
    }
  });
  const sx = 285;
  box(g, 256, 46, 58, 66, "#6a6472", "#8d8594", "#443d49");
  mid5(g, sx, 51, "START", "#f3e6d0");
  const d = a.pushed && !a.still ? 2 : 0;
  disc(g, sx, 82, 18, O);
  disc(g, sx, 82, 17, "#443d49");
  disc(g, sx, 81 + d, 14, O);
  disc(g, sx, 80 + d, 13, a.over ? "#4a7a4a" : "#5aa85a");
  disc(g, sx - 3, 77 + d, 5, "#9ad89a");
  // What is behind the button. It should not move.
  const shake = a.twist && !a.still ? Math.round(Math.sin(a.t * 40)) : 0;
  box(g, 258 + shake, 122, 54, 24, a.twist ? "#c06040" : "#5a7a84", a.twist ? "#e8a080" : "#8cb4bc", "#3e5860");
  for (let i = 0; i < 6; i++) r(g, 262 + i * 8 + shake, 125, 2, 18, "#4a6670");
}

// ---------------------------------------------------------------------------------------------------------------
// A tank, a window in its side, and a gauge that lies

export const DRAIN_BOX: Box = { x: 206, y: 96, w: 74, h: 70 };
export function paintDrain(g: Pen, a: { level: number; to: number; slack: number; stuck: number; open: number; t: number; still: boolean }) {
  wall(g);
  floor(g);
  box(g, 22, 22, 118, 128, "#a8b0b8", "#dfe6ea", "#78828c");
  for (let y = 40; y < 150; y += 26) r(g, 23, y, 116, 1, "#8a949c");
  // The window.
  box(g, 92, 30, 26, 112, "#2b2630", "#5b5560");
  const y = (v: number) => 138 - (v / 100) * 104;
  const top = y(a.level) + (a.still ? 0 : Math.sin(a.t * 3) * 0.8);
  r(g, 95, top, 20, 139 - top, "#4a90c0");
  r(g, 95, top, 20, 2, "#c8ecff");
  for (let v = 0; v <= 100; v += 20) {
    r(g, 118, y(v), 6, 1, O);
    text3(g, 126, Math.round(y(v)) - 2, String(v), O);
  }
  r(g, 92, y(a.to + a.slack), 26, y(a.to - a.slack) - y(a.to + a.slack), "#7ad07a");
  g.globalAlpha = 0.75;
  if (a.level > a.to - a.slack) r(g, 95, Math.max(top, y(a.to + a.slack)), 20, Math.max(0, y(a.to - a.slack) - Math.max(top, y(a.to + a.slack))), "#4a90c0");
  g.globalAlpha = 1;
  // The stuck one.
  box(g, 32, 48, 48, 42, "#f3e6d0", "#ffffff", "#c9a870");
  mid3(g, 56, 53, "GAUGE", "#8a4820");
  mid5(g, 56, 64, `${a.stuck}`, O, 2);
  // The drain.
  r(g, 140, 128, 76, 14, O);
  r(g, 140, 129, 76, 12, "#c4783a");
  r(g, 140, 130, 76, 3, "#e8a860");
  if (a.open > 0.03) for (let i = 0; i < 6; i++) r(g, 142 + ((a.still ? i * 12 : a.t * 60 * a.open + i * 12) % 72), 134, 6, 2, "#8cc8ec");
  box(g, 212, 116, 62, 38, "#a26230", "#d59d6b", "#6a3a1a");
  const q = a.open * 4;
  disc(g, 243, 112, 27, O, 0.55);
  disc(g, 243, 111, 26, "#c04040", 0.52);
  disc(g, 243, 111, 18, "#8a2a2a", 0.48);
  for (let k = 0; k < 4; k++) line(g, 243, 111, 243 + Math.cos(q + (k * Math.PI) / 2) * 25, 111 + Math.sin(q + (k * Math.PI) / 2) * 13, "#e07060", 3);
  disc(g, 243, 111, 5, "#e2dacd", 0.6);
}

// ---------------------------------------------------------------------------------------------------------------
// One over the count, against the rods

export function paintApproach(g: Pen, a: { points: { x: number; y: number }[]; at: number; guess: number | null; t: number; still: boolean }) {
  r(g, 0, 0, VW, VH, "#5b4a3a");
  box(g, 6, 6, 308, 168, "#f6ecd4", "#ffffff", "#c9b48a");
  const X = (v: number) => 36 + v * 2.7;
  const Y = (v: number) => 146 - v * 120;
  for (let v = 0; v <= 100; v += 10) {
    r(g, X(v), 26, 1, 120, v % 50 ? "#e4d3ac" : "#d0ba88");
    if (v % 20 === 0) text3(g, Math.round(X(v)) - 4, 150, String(v), "#8a6a4a");
  }
  for (let v = 0; v <= 1.001; v += 0.25) r(g, 36, Y(v), 270, 1, "#e4d3ac");
  r(g, 36, 26, 1, 121, O);
  r(g, 36, 146, 270, 1, O);
  text3(g, 12, 16, "1 / COUNT", "#8a4820");
  text3(g, 206, 161, "RODS OUT, PERCENT", "#8a4820");
  text3(g, 14, Math.round(Y(1)) - 2, "1", O);
  text3(g, 14, Math.round(Y(0)) - 2, "0", O);
  if (a.guess !== null && a.points.length > 1) {
    const p = a.points[a.points.length - 1];
    const gx = Math.min(100, a.guess);
    const gy = a.guess > 100 ? p.y - ((p.y - 0) * (100 - p.x)) / (a.guess - p.x) : 0;
    const n = 26;
    for (let i = 0; i < n; i += 2) line(g, X(p.x + ((gx - p.x) * i) / n), Y(p.y + ((gy - p.y) * i) / n), X(p.x + ((gx - p.x) * (i + 1)) / n), Y(p.y + ((gy - p.y) * (i + 1)) / n), "#c04040", 2);
    if (a.guess <= 100) {
      disc(g, X(a.guess), Y(0), 5, O);
      disc(g, X(a.guess), Y(0), 4, "#e87868");
    }
  }
  for (let i = 1; i < a.points.length; i++) line(g, X(a.points[i - 1].x), Y(a.points[i - 1].y), X(a.points[i].x), Y(a.points[i].y), "#4a78a8", 2);
  for (const p of a.points) {
    disc(g, X(p.x), Y(p.y), 4, O);
    disc(g, X(p.x), Y(p.y), 3, "#4a78a8");
  }
  const blink = a.still || Math.floor(a.t * 2) % 2 === 0;
  if (blink) r(g, X(a.at), 26, 1, 120, "#e8a860");
}
