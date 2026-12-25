/** Puts the whole plant round a core that is on the screen, steps the camera back, and keeps its flow moving. */
import { useEffect, useRef, useState, type RefObject } from "react";
import type { CoreKind } from "./core3dModel";
import type { CoreScene } from "./core3dScene";
import type { PlantLook, PlantModel } from "./plant3dModel";
import type { PlantNow } from "./plant3dTemps";

export type PlantState = "off" | "loading" | "on" | "failed";

/**
 * `now` is asked for before every picture, so a live board can hand over whatever its plant is doing. Without it the
 * plant stands at full power. `onBack` hears how far the camera has stepped back, 0 to 1.
 */
export function usePlant3d(o: { scene: RefObject<CoreScene | null>; kind: CoreKind; on: boolean; look: PlantLook; calm: boolean; now?: () => PlantNow; onBack?: (u: number) => void }) {
  const [state, setState] = useState<PlantState>("off");
  const [full, setFull] = useState<PlantNow | null>(null);
  const model = useRef<PlantModel | null>(null);
  const live = useRef(o);
  live.current = o;

  useEffect(() => {
    if (!o.on) return;
    let off = false;
    let raf = 0;
    let last = 0;
    let back = 0;
    setState("loading");
    Promise.all([import("./plant3dModel"), import("./plant3dTemps")])
      .then(async ([{ loadPlant }, { FULL }]) => {
        const made = await loadPlant(live.current.kind);
        const base = FULL[live.current.kind]?.();
        const scene = live.current.scene.current;
        if (off || !scene || !base) return;
        model.current = made;
        made.live(live.current.now?.() ?? base);
        made.set(live.current.look);
        setFull(base);
        setState("on");
        const tick = (t: number) => {
          raf = requestAnimationFrame(tick);
          const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
          const { calm, now, look, onBack } = live.current;
          if (calm && back === 1 && !now) return;
          last = t;
          if (back < 1) {
            back = calm ? 1 : Math.min(1, back + dt / 1.1);
            const u = back * back * (3 - 2 * back);
            scene.plant(made, u);
            onBack?.(u);
          }
          if (now) made.live(now());
          if (look.flow && !calm) made.run(dt);
          scene.touch();
        };
        scene.plant(made, 0);
        raf = requestAnimationFrame(tick);
      })
      .catch(() => !off && setState("failed"));
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      if (model.current) live.current.scene.current?.plant(null, 0);
      model.current = null;
      setState("off");
    };
  }, [o.on, o.kind]);

  useEffect(() => {
    model.current?.set(o.look);
    o.scene.current?.touch();
  }, [o.look, o.scene]);

  return { state, full };
}

export const degrees = (t: number | [number, number]) => `${[t].flat().join(" to ")} °C`;
