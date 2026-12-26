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
import { SEATS } from "./eveningPlaces";

/** The light on your near edge. Everything else on you is in shadow (eveningPlaces.ts SEATS). */
const RIM = [0xff, 0xd0, 0x90];

/** You, from behind, in your own hoodie. Laid over a painting on the same grid, so it lands on the same pixels. */
export function Beside({ look, seat, className, style }: { look: PlayerLook; seat: (typeof SEATS)[string]; className?: string; style?: CSSProperties }) {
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
      g.drawImage(tintA6(im, look), seat.x, seat.y);
      const px = g.getImageData(seat.x, seat.y, im.naturalWidth, im.naturalHeight), d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] === RIM[0] && d[i + 1] === RIM[1] && d[i + 2] === RIM[2]) continue;
        d[i] *= seat.light[0];
        d[i + 1] *= seat.light[1];
        d[i + 2] *= seat.light[2];
      }
      g.putImageData(px, seat.x, seat.y);
    };
    im.src = "/art/scenes/eve-you.png";
    return () => {
      gone = true;
      im.onload = null;
    };
  }, [look, seat]);
  return <canvas ref={ref} width={W} height={H} aria-hidden="true" data-testid="beside" className={className} style={{ imageRendering: "pixelated", ...style }} />;
}

/** Behind a card. On a phone it's cropped to `at` (0 is the left edge, 100 the right). */
export function Backing({ place, at = 50 }: { place: Backdrop; at?: number }) {
  return <LivePainting key={place.id} src={place.src} alt={place.alt} className="cc-backdrop-in pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${at}% 50%` }} />;
}

/** Behind words. `look`: you've sat down, if there's a seat for you in this one. `top` is the same painting, whole, for a phone held upright; put it above the words. */
export function painted(place: Backdrop, look?: PlayerLook): { back: ReactNode; top: ReactNode } {
  const seat = SEATS[place.id], you = look && seat ? { look, seat } : null;
  const wide = "pointer-events-none absolute inset-0 h-full w-full object-cover", tall = "absolute inset-0 h-full w-full";
  return {
    back: (
      <>
        <LivePainting key={place.id} src={place.src} alt={place.alt} className={`cc-backdrop-in ${wide} portrait:scale-125 portrait:blur-xl portrait:brightness-50`} moving="portrait:hidden" />
        {you ? <Beside {...you} className={`cc-backdrop-in ${wide} portrait:hidden`} /> : null}
      </>
    ),
    top: (
      <div className="relative -mx-3 my-auto hidden w-[calc(100%+1.5rem)] max-w-none portrait:block" style={{ aspectRatio: "16 / 9" }}>
        <LivePainting key={place.id} src={place.src} alt="" className={`cc-backdrop-in ${tall}`} />
        {you ? <Beside {...you} className={`cc-backdrop-in ${tall}`} /> : null}
      </div>
    ),
  };
}
