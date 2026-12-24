/** Your own face, in the hoodie and hair you picked, for the talk box. It's the opening's portrait (introPaint.ts). */
import { useEffect, useRef } from "react";
import type { PlayerLook } from "./artSpec";
import { playerPortrait } from "./introPaint";

export function PlayerFace({ look, size = 48 }: { look: PlayerLook; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const im = playerPortrait(look, "smile"), g = ref.current?.getContext("2d");
      // It's a picture that may still be on its way.
      if (!im || !g) { raf = requestAnimationFrame(draw); return; }
      g.imageSmoothingEnabled = false;
      g.drawImage(im, 0, 0);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [look]);
  return (
    <canvas ref={ref} width={48} height={48} role="img" aria-label="You" data-testid="talk-you" className="hidden shrink-0 border border-[#3b2318] sm:block" style={{ width: size, height: size, imageRendering: "pixelated" }} />
  );
}
