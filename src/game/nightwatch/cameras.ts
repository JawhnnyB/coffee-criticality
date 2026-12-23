/**
 * The camera feed: one photo of a room, what is wrong in it, who is walking through it, and then everything a cheap
 * camera does to a picture. Drawn at 480×270 logical pixels on a 960×540 canvas.
 */
import { cameraPass } from "./cameraPass";
import { moving, restLoops, still } from "./plates";

export const CAM_W = 480;
export const CAM_H = 270;
/** Backing pixels per logical pixel. */
export const CAM_PX = 2;
const W = CAM_W;
const H = CAM_H;

type G = CanvasRenderingContext2D;
type Surface = HTMLCanvasElement | OffscreenCanvas;

export interface Layer {
  name: string;
  at: number;
}

export function parseVisual(v: string): Layer {
  const [name, at] = v.split(":");
  return { name, at: at === undefined ? 1 : Number(at) };
}

/**
 * Where a person walks in each picture: the line of their feet, how tall they stand there, and how far across they go.
 * Measured against the doors and rails in the photos. Rooms nobody enters while the plant runs are not here.
 */
const WALK: Record<string, { y: number; h: number; from: number; to: number }> = {
  "pwr-3-msiv": { y: 262, h: 104, from: -40, to: 520 },
  "pwr-4-turbine": { y: 256, h: 62, from: -30, to: 510 },
  "pwr-5-corridor": { y: 190, h: 96, from: 96, to: 372 },
  "pwr-5-corridor-valve": { y: 190, h: 96, from: 96, to: 372 },
  "pwr-6-pool": { y: 262, h: 78, from: -30, to: 150 },
  "pwr-7-yard": { y: 238, h: 62, from: -30, to: 510 },
  "pwr-8-intake": { y: 196, h: 46, from: -20, to: 74 },
  "bwr-2-torus": { y: 266, h: 96, from: 104, to: 156 },
  "pebble-2-blower": { y: 262, h: 96, from: -40, to: 520 },
  "pebble-3-discharge": { y: 266, h: 96, from: -40, to: 420 },
  "salt-2-freeze": { y: 262, h: 100, from: 120, to: 520 },
  "salt-3-offgas": { y: 264, h: 92, from: -40, to: 520 },
};

const NO_COLOUR = new Set(["pwr-8-intake", "bwr-1-drywell", "pebble-1-cavity"]);

export function canWalk(scene: string): boolean {
  return scene in WALK;
}

function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rad(g: G, x: number, y: number, r: number, stops: [number, string][]) {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) s.addColorStop(o, c);
  return s;
}

/** A person on rounds: hard hat, coveralls, a torch on the floor ahead. p: 0..1 along their path. */
function rover(g: G, scene: string, p: number, t: number) {
  const path = WALK[scene];
  if (!path) return;
  const x = path.from + p * (path.to - path.from);
  const s = path.h / 78;
  // They come in out of the dark and leave the same way.
  const fade = Math.min(1, p / 0.12, (1 - p) / 0.12);
  g.save();
  g.globalAlpha = Math.max(0, fade);
  g.globalCompositeOperation = "lighter";
  g.save();
  g.translate(x + 22 * s, path.y);
  g.scale(1, 0.25);
  g.fillStyle = rad(g, 18 * s, 0, 24 * s, [[0, "rgba(255,250,220,0.24)"], [1, "rgba(0,0,0,0)"]]);
  g.fillRect(-8 * s, -26 * s, 52 * s, 52 * s);
  g.restore();
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(x, path.y, 14 * s, 3 * s, 0, 0, Math.PI * 2);
  g.fill();
  const sheet = still("rover");
  if (sheet) {
    const cell = sheet.width / 8;
    const frame = Math.floor(t * 8) % 8;
    g.filter = NO_COLOUR.has(scene) ? "grayscale(1) brightness(0.8)" : "brightness(0.82) saturate(0.8)";
    g.drawImage(sheet, frame * cell, 0, cell, sheet.height, x - path.h / 4, path.y - path.h, path.h / 2, path.h);
    g.filter = "none";
  } else {
    g.fillStyle = "#24364a";
    g.fillRect(x - 8 * s, path.y - path.h, 16 * s, path.h);
  }
  g.restore();
}

/** Elena's van on the access road behind the fence: two headlights, coming in before six. */
function van(g: G, p: number) {
  if (p >= 1) return;
  const x = 492 - p * 290;
  const y = 151;
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const dx of [0, 7]) {
    g.fillStyle = rad(g, x + dx, y, 15, [[0, "rgba(255,240,200,0.95)"], [0.12, "rgba(255,226,170,0.5)"], [1, "rgba(0,0,0,0)"]]);
    g.fillRect(x + dx - 15, y - 15, 30, 30);
  }
  g.fillStyle = rad(g, x - 40, y + 8, 60, [[0, "rgba(255,226,170,0.16)"], [1, "rgba(0,0,0,0)"]]);
  g.fillRect(x - 100, y - 20, 120, 60);
  g.restore();
}

function makeSurface(): Surface | null {
  try {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(W * CAM_PX, H * CAM_PX);
    if (typeof document !== "undefined") {
      const c = document.createElement("canvas");
      c.width = W * CAM_PX;
      c.height = H * CAM_PX;
      return c;
    }
  } catch {
    // No canvas here (tests).
  }
  return null;
}

let noise: Surface[] | null = null;
let noiseTried = false;
function noiseFrames(): Surface[] | null {
  if (noise || noiseTried) return noise;
  noiseTried = true;
  const frames: Surface[] = [];
  for (let f = 0; f < 4; f++) {
    const c = makeSurface();
    const g = c?.getContext("2d") as G | null | undefined;
    if (!c || !g) return null;
    const img = g.createImageData(W * CAM_PX, H * CAM_PX);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.floor(hash(i, f + 1) * 255);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    frames.push(c);
  }
  noise = frames;
  return noise;
}

let lens: Surface | null | undefined;
/** Scanlines and vignette, one image for every feed. */
function lensOverlay(): Surface | null {
  if (lens !== undefined) return lens;
  const c = makeSurface();
  const g = c?.getContext("2d") as G | null | undefined;
  lens = c && g ? c : null;
  if (!g) return null;
  g.setTransform(CAM_PX, 0, 0, CAM_PX, 0, 0);
  g.fillStyle = "rgba(0,0,0,0.07)";
  for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 1);
  g.fillStyle = rad(g, W / 2, H / 2, W * 0.62, [[0.62, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.55)"]]);
  g.fillRect(0, 0, W, H);
  return lens;
}

/** Drop cached frames when a shift ends. */
export function resetFrameCaches() {
  for (const c of [...(noise ?? []), ...(lens ? [lens] : [])]) {
    c.width = 0;
    c.height = 0;
  }
  noise = null;
  noiseTried = false;
  lens = undefined;
}

export interface FeedOptions {
  /** 0..1 static while changing feed. */
  switching?: number;
  tripped?: boolean;
  fatigue?: number;
  /** Reduced motion: stills only, less static. */
  calm?: boolean;
  /** Photo mode: no camera effects. */
  photo?: boolean;
  /** Show the normal picture: nothing wrong, nobody there. */
  normal?: boolean;
}

/** Draw one camera frame. visuals: the model's layers for this camera, each "name:strength". */
export function paintCamera(g: G, scene: string, visuals: readonly string[], t: number, opts: FeedOptions = {}) {
  g.save();
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  const layers = opts.normal ? [] : visuals.map(parseVisual);
  const still_ = !!opts.calm || !!opts.normal;
  const inFrame = still_ ? [] : [scene, ...layers.map((l) => l.name)];
  restLoops(inFrame);
  const picture = (name: string) => (still_ ? null : moving(name)) ?? still(name);
  const base = picture(scene);
  g.fillStyle = "#0b0a0c";
  g.fillRect(0, 0, W, H);
  if (base) g.drawImage(base, 0, 0, W, H);
  else {
    g.fillStyle = "#b8b0a4";
    g.font = "12px monospace";
    g.textAlign = "center";
    g.fillText("NO PICTURE", W / 2, H / 2);
  }
  for (const l of layers) {
    if (l.name === "rover" || l.name === "van") continue;
    const pic = picture(l.name);
    if (!pic) continue;
    g.globalAlpha = Math.max(0, Math.min(1, l.at));
    g.drawImage(pic, 0, 0, W, H);
    g.globalAlpha = 1;
  }
  const walk = layers.find((l) => l.name === "rover");
  if (walk) rover(g, scene, walk.at, t);
  const lights = layers.find((l) => l.name === "van");
  if (lights) van(g, lights.at);
  if (opts.tripped) {
    g.fillStyle = "rgba(0,0,0,0.5)";
    g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(200,20,10,${0.14 + 0.06 * Math.sin(t * 2)})`;
    g.fillRect(0, 0, W, H);
  }
  const pass = cameraPass(opts);
  const frames = noiseFrames();
  const tick = Math.floor(t * 24);
  if (pass.breathe && !opts.calm) {
    // Exposure breathing, the auto-gain hunting in the dark.
    g.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * Math.sin(t * 0.7)})`;
    g.fillRect(0, 0, W, H);
  }
  if (pass.grain && frames) {
    g.globalAlpha = 0.1;
    g.globalCompositeOperation = "overlay";
    g.drawImage(frames[opts.calm ? 0 : tick % frames.length] as CanvasImageSource, 0, 0, W, H);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }
  if (pass.bar && !opts.calm) {
    const bar = ((t * 22) % (H + 60)) - 30;
    const fill = g.createLinearGradient(0, bar - 20, 0, bar + 20);
    fill.addColorStop(0, "rgba(255,255,255,0)");
    fill.addColorStop(0.5, "rgba(255,255,255,0.035)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, bar - 20, W, 40);
  }
  if (pass.vignette) {
    const shade = lensOverlay();
    if (shade) g.drawImage(shade as CanvasImageSource, 0, 0, W, H);
  }
  if (!opts.calm && opts.fatigue && opts.fatigue > 0) {
    g.globalAlpha = 0.15 * Math.min(1, opts.fatigue);
    g.fillStyle = "#8a8a8a";
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
  }
  if (opts.switching && opts.switching > 0) {
    // Feed change: torn bands and snow. Reduced motion keeps a third of it.
    const s = opts.switching * (opts.calm ? 0.3 : 1);
    for (let k = 0; k < 10; k++) {
      const c = hash(k, 3) > 0.5 ? 230 : 20;
      g.fillStyle = `rgba(${c},${c},${c},${0.5 * s})`;
      g.fillRect(0, hash(k, Math.floor(t * 30)) * H, W, 2 + hash(k, 5) * 12);
    }
    if (frames) {
      g.globalAlpha = 0.85 * s;
      g.drawImage(frames[Math.floor(t * 60) % frames.length] as CanvasImageSource, 0, 0, W, H);
      g.globalAlpha = 1;
    }
  }
  g.restore();
}
