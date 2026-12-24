/**
 * A painting that moves (engine.ts, scenes.ts). The still picture is always there, with its alt text; the moving one is
 * laid exactly over it once it's ready. With reduced motion on, or for a picture with nothing in scenes.ts, it's just
 * the still.
 *
 * `className` and `style` go on both, so it fits wherever an <img> did, as long as they place it (absolute, inset).
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "../reducedMotion";
import { FPS, H, paint, W, type Effect, type Pixels, type Sheet } from "./engine";
import { MOVING } from "./scenes";

interface Ready { src: Pixels; later?: Pixels; effects: Effect[] }
const ready = new Map<string, Promise<Ready>>();
/** When each loop began and was last seen, so a picture that fades out carries on from the same second. */
const clocks = new Map<string, { from: number; seen: number }>();

const idOf = (src: string) => src.slice(src.lastIndexOf("/") + 1).replace(/\.png$/, "");

const pixels = async (url: string): Promise<Pixels> => (await sheet(url)).px;
async function sheet(url: string): Promise<Sheet> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement("canvas"), w = img.naturalWidth, h = img.naturalHeight;
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("no canvas");
  g.drawImage(img, 0, 0);
  return { px: g.getImageData(0, 0, w, h).data, w, h };
}
function load(id: string, still: string): Promise<Ready> {
  const m = MOVING[id], had = ready.get(id);
  if (had) return had;
  const p = Promise.all([pixels(m.base ?? still), pixels(still), m.later ? pixels(m.later) : undefined, m.sheet ? sheet(m.sheet) : undefined]).then(([src, whole, later, cut]) => ({ src, later, effects: m.make(src, whole, cut) }));
  ready.set(id, p);
  p.catch(() => ready.delete(id));
  return p;
}

/** Fetch a painting before it's needed, so the next part of a story doesn't start with a blank. */
export function fetchPainting(src: string) { if (MOVING[idOf(src)]) void load(idOf(src), src).catch(() => {}); else new Image().src = src; }

export function LivePainting({ src, alt, className, style, moving }: { src: string; alt: string; className?: string; style?: CSSProperties; /** Extra classes for the moving copy alone. */ moving?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), id = idOf(src), calm = usePrefersReducedMotion(), moves = !!MOVING[id] && !calm;
  useEffect(() => {
    if (!moves) return;
    let raf = 0, gone = false, last = -1;
    const asked = performance.now();
    load(id, src).then((r) => {
      const el = canvas.current, g = el?.getContext("2d");
      if (gone || !el || !g) return;
      const pic = g.createImageData(W, H), now = performance.now(), had = clocks.get(id);
      // If the still has been up long enough to look at, it's too late to show how it got that way.
      const late = now - asked > 700 ? (MOVING[id].once ?? 0) * 1000 : 0, clock = had && now - had.seen < 3000 ? had : { from: now - late, seen: now };
      clocks.set(id, clock);
      const step = (at: number) => {
        raf = requestAnimationFrame(step);
        clock.seen = at;
        const n = Math.floor(Math.max(0, (at - clock.from) / 1000) * FPS);
        if (n === last || !el.offsetWidth) return;
        last = n;
        paint(pic.data, r.src, r.effects, n / FPS, r.later);
        g.putImageData(pic, 0, 0);
        if (!el.dataset.on) { el.dataset.on = "1"; el.style.visibility = "visible"; }
      };
      raf = requestAnimationFrame(step);
    }).catch(() => { /* the still picture is already there */ });
    return () => { gone = true; cancelAnimationFrame(raf); };
  }, [id, src, moves]);
  return (
    <>
      <img src={src} alt={alt} width={W} height={H} className={className} style={{ imageRendering: "pixelated", ...style }} draggable={false} />
      {moves ? <canvas ref={canvas} width={W} height={H} aria-hidden="true" data-testid="live-painting" data-scene={id} className={[className, moving].filter(Boolean).join(" ")} style={{ imageRendering: "pixelated", ...style, visibility: "hidden" }} /> : null}
    </>
  );
}
