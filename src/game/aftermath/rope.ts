/**
 * The rope across a door. Yellow and magenta with a trefoil where something radioactive got out, red and white with a
 * bolt where the power is off, yellow and black with a cone where people are working in there. Drawn in room pixels, over the doorway, like the badge readers in flow/world.ts.
 */
import type { Rect } from "../content";

export type RopeLook = "rad" | "power" | "work";

type Pen = CanvasRenderingContext2D;
const px = (g: Pen, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

const INK = "#3b2318";
const LOOK: Record<RopeLook, { a: string; b: string; sign: string; mark: string }> = {
  rad: { a: "#f0c22e", b: "#b01f6e", sign: "#f0c22e", mark: "#b01f6e" },
  power: { a: "#f3e6d0", b: "#c23a2c", sign: "#f3e6d0", mark: "#c23a2c" },
  work: { a: "#f0c22e", b: "#4a3626", sign: "#f0c22e", mark: "#4a3626" },
};

const TREFOIL = [
  "..###...###..",
  ".####...####.",
  "#####...#####",
  "#####...#####",
  ".####.#.####.",
  "...#.###.#...",
  ".....###.....",
  "......#......",
  "....#####....",
  "...#######...",
  "....#####....",
];
const CONE = ["....##....", "....##....", "...####...", "..........", "..######..", ".########.", "..........", "##########", "##########"];
const BOLT = ["....###", "...###.", "..###..", ".######", "...###.", "..##...", ".##....", "##....."];

function sign(g: Pen, x: number, y: number, look: RopeLook) {
  const c = LOOK[look];
  const art = look === "rad" ? TREFOIL : look === "power" ? BOLT : CONE;
  const w = art[0].length + 6;
  const h = art.length + 6;
  const left = Math.round(x - w / 2);
  px(g, left, y, w, h, INK);
  px(g, left + 1, y + 1, w - 2, h - 2, c.sign);
  px(g, left + 1, y + 1, w - 2, 1, "#fff6dc");
  art.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && px(g, left + 3 + i, y + 3 + j, 1, 1, c.mark)));
}

function post(g: Pen, x: number, y: number) {
  px(g, x - 4, y + 17, 9, 4, INK);
  px(g, x - 3, y + 17, 7, 2, "#8d8594");
  px(g, x - 2, y - 1, 5, 19, INK);
  px(g, x - 1, y, 3, 17, "#c9bfb0");
  px(g, x - 1, y, 1, 17, "#f3e6d0");
  px(g, x - 2, y + 3, 5, 3, "#5a4a3c");
}

/** Bands along the rope, sagging in the middle. */
function rope(g: Pen, x0: number, x1: number, y: number, look: RopeLook, sag: number) {
  const n = Math.max(1, Math.round(x1 - x0));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const dy = Math.round(4 * k * (1 - k) * sag);
    px(g, x0 + i, y + dy - 1, 1, 4, INK);
    px(g, x0 + i, y + dy, 1, 2, Math.floor((i + dy) / 4) % 2 ? LOOK[look].a : LOOK[look].b);
  }
}

/** What stops you: a strip of floor under the rope, a step in front of the door. `base` is where its posts stand. */
export function ropeStrip(r: Rect, muralH: number): { rect: Rect; base: number } {
  if (r.h > r.w) {
    const x = r.x < 40 ? r.x + r.w + 12 : r.x - 12;
    return { rect: { x: x - 4, y: r.y, w: 8, h: r.h }, base: r.y + r.h + 2 };
  }
  const y = r.y < muralH ? muralH + 22 : r.y - 14;
  return { rect: { x: r.x - 4, y: y - 6, w: r.w + 8, h: 6 }, base: y };
}

export function paintRope(g: Pen, r: Rect, muralH: number, look: RopeLook, t: number, still: boolean): void {
  const breeze = still ? 0 : Math.sin(t * 1.1) * 0.8;
  const strip = ropeStrip(r, muralH);
  if (r.h > r.w) {
    // A door in a side wall: the rope runs down the floor in front of it, posts at each jamb.
    const x = strip.rect.x + 4;
    const y0 = r.y + 2;
    const y1 = r.y + r.h - 18;
    post(g, x, y0);
    for (let y = y0 + 4; y < y1 + 4; y++) {
      px(g, x - 2, y, 5, 1, INK);
      px(g, x - 1, y, 3, 1, Math.floor(y / 4) % 2 ? LOOK[look].a : LOOK[look].b);
    }
    sign(g, x, Math.round((y0 + y1) / 2) + 2, look);
    post(g, x, y1);
    return;
  }
  const y = strip.base - 21;
  const x0 = r.x + 3;
  const x1 = r.x + r.w - 4;
  rope(g, x0, x1, y + 4, look, 5 + breeze);
  sign(g, (x0 + x1) / 2, y + 8 + Math.round(breeze / 2), look);
  post(g, x0, y);
  post(g, x1, y);
}

/** Once Engineering is put right: new floor inside the door. One square if somebody said when it began, wide if not. */
let floor: "none" | "square" | "wide" = "none";
export function setNewFloor(f: typeof floor): void {
  floor = f;
}
export function paintNewFloor(g: Pen, roomW: number, muralH: number): void {
  if (floor === "none") return;
  // Clean tiles from the foot of the wall, brighter than the old floor, with fresh seams.
  const cols = floor === "wide" ? Math.floor((roomW - 48) / 16) : 4;
  const rows = floor === "wide" ? 3 : 2;
  const x = floor === "wide" ? 24 : 144;
  const y = muralH + 16;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      g.globalAlpha = (r + c) % 2 ? 0.2 : 0.3;
      px(g, x + c * 16, y + r * 16, 15, 15, "#fff2d0");
      g.globalAlpha = 0.28;
      px(g, x + c * 16 + 15, y + r * 16, 1, 16, INK);
      px(g, x + c * 16, y + r * 16 + 15, 15, 1, INK);
    }
  }
  g.globalAlpha = 1;
}
