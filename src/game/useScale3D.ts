/** Draws the fuel rod, assembly and full-core cards with one shared 3D renderer. The picked card swings slowly. */
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./reducedMotion";
import type { DesignScale, PlantType } from "./plant";

const IDS: DesignScale[] = ["rod", "assembly", "core"];

export function useScale3D(kind: PlantType, picked: DesignScale) {
  const boxes = useRef<Partial<Record<DesignScale, HTMLCanvasElement | null>>>({});
  const now = useRef(picked);
  now.current = picked;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let off = false;
    let stop = () => {};
    import("./scale3dScene")
      .then(({ createScaleScene }) => {
        if (off) return;
        const scene = createScaleScene(kind);
        const calm = prefersReducedMotion();
        const size: Record<string, string> = {};
        const t0 = performance.now();
        let last = 0;
        let raf = 0;
        const tick = (t: number) => {
          raf = requestAnimationFrame(tick);
          if (t - last < 40) return;
          last = t;
          for (const id of IDS) {
            const c = boxes.current[id];
            if (!c?.clientWidth) continue;
            const key = `${c.clientWidth}x${c.clientHeight}`;
            const moving = !calm && now.current === id;
            if (size[id] === key && !moving) continue;
            size[id] = key;
            scene.draw(id, c, moving ? Math.sin((t - t0) / 2600) : 0);
          }
        };
        raf = requestAnimationFrame(tick);
        stop = () => {
          cancelAnimationFrame(raf);
          scene.dispose();
        };
        setReady(true);
      })
      .catch(() => setReady(false)); // no WebGL: the flat drawings stay
    return () => {
      off = true;
      stop();
      setReady(false);
    };
  }, [kind]);

  return { ready, picture: (id: DesignScale) => (el: HTMLCanvasElement | null) => void (boxes.current[id] = el) };
}
