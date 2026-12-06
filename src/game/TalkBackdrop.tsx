/**
 * A painted place behind a talk (socialPlaces.ts): the memory a gift brings back, where a close scene happens, an
 * evening at someone's home. It fills the game view behind the talk box and fades over the room, and back out when a
 * line takes it away. On a phone held upright it sits at the top, whole, above the talk box, and the caption moves
 * into the talk box's header (GameApp passes it as the room).
 */
import { useEffect, useRef, useState } from "react";
import type { Backdrop } from "./socialPlaces";
import { prefersReducedMotion } from "./reducedMotion";
import { freshPages } from "./album";

const FADE_MS = 650;

export function TalkBackdrop({ backdrop }: { backdrop?: Backdrop }) {
  const [shown, setShown] = useState<Backdrop | undefined>(backdrop);
  const [leaving, setLeaving] = useState<Backdrop | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (backdrop?.id === shown?.id) return;
    if (timer.current) clearTimeout(timer.current);
    const calm = prefersReducedMotion();
    setLeaving(calm ? undefined : shown);
    setShown(backdrop);
    if (!calm) timer.current = setTimeout(() => setLeaving(undefined), FADE_MS);
  }, [backdrop, shown]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (!shown && !leaving) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20" data-testid="talk-backdrop" data-backdrop={shown?.id ?? ""} data-kind={shown?.kind ?? ""}>
      {leaving ? <Painting key={`out-${leaving.id}`} b={leaving} className="cc-backdrop-out" /> : null}
      {shown ? <Painting key={`in-${shown.id}`} b={shown} className="cc-backdrop-in" caption /> : null}
    </div>
  );
}

function Painting({ b, className, caption }: { b: Backdrop; className: string; caption?: boolean }) {
  return (
    <div className={"absolute inset-0 bg-[#1a120c] " + className} data-kind={b.kind}>
      <img
        src={b.src}
        alt={b.alt}
        width={320}
        height={180}
        className="absolute inset-0 h-full w-full object-cover portrait:h-auto portrait:object-contain"
        style={{ imageRendering: "pixelated" }}
        draggable={false}
      />
      {caption ? (
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-4 sm:top-4">
          <p
            className="border-2 border-[#3b2318] bg-[#f3e6d0] px-2 py-1 font-mono text-[10px] tracking-widest text-[#3b2318] portrait:hidden"
            data-testid="talk-backdrop-caption"
          >
            {b.caption}
          </p>
          {freshPages.has(b.id) ? (
            <p className="border-2 border-[#3b2318] bg-[#e0b030] px-2 py-0.5 font-mono text-[10px] tracking-widest text-[#3b2318]" data-testid="talk-backdrop-new">
              NEW PAGE · SCRAPBOOK
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
