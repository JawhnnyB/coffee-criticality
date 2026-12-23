/**
 * The camera pictures. Every camera has one normal picture, and every problem and oddity has its own picture taken by
 * the same camera (tools/artkit/night_plates.py bakes them; docs/ai-content.md says who drew what). A few have a
 * short loop, which is the same picture with its water or steam moving.
 *
 * A night loads the pictures it needs before the clock starts, so nothing is ever missed for a slow download.
 */
import type { Night } from "./model";

const DIR = "/nightwatch/plates/";
const LOOP_DIR = "/nightwatch/loops/";

/** Pictures that also have a loop, and which file it is. */
export const LOOPS: Record<string, string> = {
  "pwr-6-pool": "pwr-6-pool",
  "pwr-8-intake": "pwr-8-intake",
  "bwr-2-torus": "bwr-2-torus",
  "f-packing": "f-packing",
  "f-poolhaze": "f-poolhaze",
  "f-rcphot": "f-rcphot",
  "f-arc": "f-arc",
  "f-seal": "f-seal",
  "f-recirc-seal": "f-recirc-seal",
  "o-flicker": "pwr-5-corridor",
};

/** Seen only in motion: a still of a flicker is a corridor. */
export const LOOP_ONLY = new Set(["o-flicker"]);

export const DESK_PICTURES = { night: `${DIR}desk-night.webp`, dawn: `${DIR}desk-dawn.webp`, trip: `${DIR}desk-trip.webp` } as const;

/** Eight walk frames, 96×192 each, facing right. */
export const ROVER_SHEET = "/nightwatch/rover.webp";

export function plateUrl(name: string): string {
  return `${DIR}${name}.webp`;
}

export function loopUrl(name: string): string | null {
  const file = LOOPS[name];
  return file ? `${LOOP_DIR}${file}.mp4` : null;
}

/** Everything one night can show. */
export function picturesFor(n: Night): string[] {
  const names = new Set<string>(n.watch.cameras.map((c) => c.scene));
  for (const e of n.events) names.add(e.def.visual);
  for (const o of n.oddities) names.add(o.def.visual);
  return [...names];
}

type Still = ImageBitmap | HTMLImageElement;
const stills = new Map<string, Still>();
const loops = new Map<string, HTMLVideoElement>();
let generation = 0;

function loadStill(key: string, src: string): Promise<boolean> {
  if (stills.has(key)) return Promise.resolve(true);
  const gen = generation;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const keep = (pic: Still) => {
        if (gen !== generation) {
          if ("close" in pic) pic.close();
          resolve(false);
          return;
        }
        stills.set(key, pic);
        resolve(true);
      };
      if (typeof createImageBitmap === "function") createImageBitmap(img).then(keep).catch(() => keep(img));
      else keep(img);
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

function loadLoop(name: string) {
  const src = loopUrl(name);
  if (!src || loops.has(name) || typeof document === "undefined") return;
  const v = document.createElement("video");
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = src;
  loops.set(name, v);
}

/** Load a night's pictures. Returns the names that did not arrive. Loops are extra: the still stands in for one. */
export async function loadPictures(names: readonly string[]): Promise<string[]> {
  if (typeof Image === "undefined") return [];
  void loadStill("rover", ROVER_SHEET);
  for (const name of names) loadLoop(name);
  const wanted = names.filter((x) => !LOOP_ONLY.has(x));
  const ok = await Promise.all(wanted.map((x) => loadStill(x, plateUrl(x))));
  return wanted.filter((_, i) => !ok[i]);
}

export function still(name: string): Still | null {
  return stills.get(name) ?? null;
}

/** The loop, once it can draw a frame. Starts it, and rests the loops of cameras nobody is watching. */
export function moving(name: string): HTMLVideoElement | null {
  const v = loops.get(name);
  if (!v) return null;
  if (v.paused) void v.play().catch(() => undefined);
  return v.readyState >= 2 && v.videoWidth > 0 ? v : null;
}

/** Pause every loop that is not in this frame. */
export function restLoops(inFrame: readonly string[]) {
  for (const [name, v] of loops) if (!v.paused && !inFrame.includes(name)) v.pause();
}

/** Drop decoded pictures when a shift ends. */
export function releasePictures() {
  generation += 1;
  for (const pic of stills.values()) if ("close" in pic) pic.close();
  stills.clear();
  for (const v of loops.values()) {
    v.pause();
    v.removeAttribute("src");
    v.load();
  }
  loops.clear();
}
