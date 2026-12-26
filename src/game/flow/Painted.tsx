"use client";

/**
 * A screen with a painting behind it: the whole view on a wide screen, and on a phone held upright either the whole
 * painting above the words (`words`) or a crop of it behind a card.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { PlayerLook } from "../artSpec";
import { H, W } from "../motion/engine";
import { LivePainting } from "../motion/LivePainting";
import { tintA6 } from "../pixel";
import type { Backdrop } from "../socialPlaces";

/** Where you sit down beside Elena: the left and top of the cut-out (tools/roomkit/evenings.py `you`). */
const SEAT = [163, 39] as const;
/** The low sun on your near edge. Everything else on you is in shadow. */
const RIM = [0xff, 0xd0, 0x90];

/** You, from behind, in your own hoodie. Laid over a painting on the same grid, so it lands on the same pixels. */
export function Beside({ look, className, style }: { look: PlayerLook; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    let gone = false;
    const im = new Image();
    im.onload = () => {
      if (gone) return;
      g.clearRect(0, 0, W, H);
      g.imageSmoothingEnabled = false;
      g.drawImage(tintA6(im, look), SEAT[0], SEAT[1]);
      const px = g.getImageData(SEAT[0], SEAT[1], im.naturalWidth, im.naturalHeight), d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] === RIM[0] && d[i + 1] === RIM[1] && d[i + 2] === RIM[2]) continue;
        d[i] *= 0.72;
        d[i + 1] *= 0.6;
        d[i + 2] *= 0.7;
      }
      g.putImageData(px, SEAT[0], SEAT[1]);
    };
    im.src = "/art/scenes/eve-you.png";
    return () => {
      gone = true;
      im.onload = null;
    };
  }, [look]);
  return <canvas ref={ref} width={W} height={H} aria-hidden="true" data-testid="beside" className={className} style={{ imageRendering: "pixelated", ...style }} />;
}

/** Behind a card. On a phone it's cropped to `at` (0 is the left edge, 100 the right). */
export function Backing({ place, at = 50 }: { place: Backdrop; at?: number }) {
  return <LivePainting key={place.id} src={place.src} alt={place.alt} className="cc-backdrop-in pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${at}% 50%` }} />;
}

/** Behind words. `top` is the same painting, whole, for a phone held upright; put it above the words. */
export function painted(place: Backdrop, look?: PlayerLook): { back: ReactNode; top: ReactNode } {
  const wide = "pointer-events-none absolute inset-0 h-full w-full object-cover", tall = "absolute inset-0 h-full w-full";
  return {
    back: (
      <>
        <LivePainting key={place.id} src={place.src} alt={place.alt} className={`cc-backdrop-in ${wide} portrait:scale-125 portrait:blur-xl portrait:brightness-50`} moving="portrait:hidden" />
        {look ? <Beside look={look} className={`cc-backdrop-in ${wide} portrait:hidden`} /> : null}
      </>
    ),
    top: (
      <div className="relative -mx-3 my-auto hidden w-[calc(100%+1.5rem)] max-w-none portrait:block" style={{ aspectRatio: "16 / 9" }}>
        <LivePainting key={place.id} src={place.src} alt="" className={`cc-backdrop-in ${tall}`} />
        {look ? <Beside look={look} className={`cc-backdrop-in ${tall}`} /> : null}
      </div>
    ),
  };
}
