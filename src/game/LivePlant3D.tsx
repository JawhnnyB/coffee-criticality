"use client";

/**
 * The boiling water reactor's board, with its plant in 3D: the same model as "The whole plant" on the design screen,
 * run by the plant on the board. Pump speed moves the recirculation loops, core flow and voids move the water in the
 * core, power lights the fuel, and the vessel's water line stands where the level gauge says.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { caseFor } from "./core3dCase";
import { RAMP_CSS } from "./core3dModel";
import type { CoreScene, Turn } from "./core3dScene";
import type { PlantLook } from "./plant3dModel";
import { bwrNow, type PlantNow } from "./plant3dTemps";
import { bwrReadings, type BwrState } from "./plantModel/bwr";
import { prefersReducedMotion } from "./reducedMotion";
import { degrees, usePlant3d } from "./usePlant3d";

const HELP = "Drag to turn. Tap a part to see what it does.";
/** Cold shutdown to full steam, so that a heatup shows. */
const RANGE: [number, number] = [40, 290];
const NEAR = [
  { id: "all", label: "Whole plant", zoom: 1 },
  { id: "vessel", label: "Closer", zoom: 0.45 },
] as const;

export function BwrPlant3D({ plantRef }: { plantRef: RefObject<BwrState> }) {
  const [on, setOn] = useState(false);
  return (
    <div className="mt-3 border border-good/30 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tracking-widest">THE PLANT IN 3D</p>
        <button type="button" className="btn-ghost text-xs" aria-expanded={on} data-testid="lp-3d" onClick={() => setOn((v) => !v)}>
          {on ? "Put it away" : "Show the plant"}
        </button>
      </div>
      {on ? <View plantRef={plantRef} /> : <p className="mt-1 text-[11px] text-good/60">Watch the loops, the core and the water level follow your board.</p>}
    </div>
  );
}

function View({ plantRef }: { plantRef: RefObject<BwrState> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CoreScene | null>(null);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const [calm] = useState(prefersReducedMotion);
  const [look, setLook] = useState<PlantLook>({ open: true, heat: true, flow: !calm });
  const [near, setNear] = useState<(typeof NEAR)[number]["id"]>("all");
  const [line, setLine] = useState(HELP);
  const turn = useRef<Turn>({ x: 0, y: 0, z: -14 });
  const tilt = useRef(12);
  const held = useRef<{ x: number; y: number; far: number } | null>(null);
  const zoom = NEAR.find((n) => n.id === near)!.zoom;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let off = false;
    let ro: ResizeObserver | null = null;
    import("./core3dScene")
      .then(({ createCoreScene }) => {
        if (off) return;
        const made = createCoreScene(el, calm);
        scene.current = made;
        made.shape({ cut: 90, hot: 0, top: 100, vessel: true });
        made.show("bwr", 0);
        ro = new ResizeObserver(() => made.resize());
        ro.observe(el);
        setReady(true);
      })
      .catch(() => !off && setBroken(true));
    return () => {
      off = true;
      ro?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [calm]);

  const shown = useRef(0);
  const last = useRef(0);
  const beat = (): PlantNow => {
    const s = plantRef.current;
    const now = bwrNow(s, RANGE);
    const sc = scene.current;
    if (sc) {
      const r = bwrReadings(s);
      const si = caseFor("bwr", now.rods);
      sc.live(Math.min(1.5, now.power), now.rods);
      if (si !== shown.current) sc.show("bwr", (shown.current = si));
      const t = performance.now();
      const dt = last.current ? Math.min(0.1, (t - last.current) / 1000) : 0;
      last.current = t;
      // The specks in the core: water going up, white where it is steam
      sc.flow(calm ? 0 : dt, (0.5 * r.coreFlowPct) / 100, 110, Math.min(0.85, (r.voidPct / 100) * 1.6));
    }
    return now;
  };
  const plant = usePlant3d({ scene, kind: "bwr", on: ready, look, calm, now: beat });
  useEffect(() => scene.current?.pose(turn.current, tilt.current, zoom), [zoom, plant.state]);

  const s = plantRef.current;
  const r = bwrReadings(s);
  const words =
    broken ? "This device cannot draw 3D graphics."
    : plant.state === "failed" ? "The plant didn't load. Put it away and show it again."
    : plant.state !== "on" ? "Fetching the plant…"
    : line;
  const btn = (id: string, label: string, pressed: boolean, go: () => void) => (
    <button key={id} type="button" className="btn-ghost px-2 py-1 text-xs" aria-pressed={pressed} data-testid={`lp-3d-${id}`} onClick={go}>
      {label}
    </button>
  );
  return (
    <div className="mt-2">
      <div className="relative h-[340px] border border-border bg-[#100c14] sm:h-[440px]">
        <canvas
          ref={canvas}
          data-testid="lp-3d-canvas"
          data-state={plant.state}
          className="absolute inset-0 h-full w-full cursor-grab"
          style={{ touchAction: "pan-y" }}
          aria-label={`The boiling water plant in 3D. ${HELP}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = { x: e.clientX, y: e.clientY, far: 0 };
          }}
          onPointerMove={(e) => {
            const h = held.current;
            if (!h) return;
            const dx = e.clientX - h.x;
            const dy = e.clientY - h.y;
            held.current = { x: e.clientX, y: e.clientY, far: h.far + Math.abs(dx) + Math.abs(dy) };
            if (h.far < 6) return;
            turn.current = { x: 0, y: 0, z: turn.current.z + dx * 0.45 };
            tilt.current = Math.max(-20, Math.min(90, tilt.current + dy * 0.35));
            scene.current?.pose(turn.current, tilt.current, zoom);
          }}
          onPointerCancel={() => (held.current = null)}
          onPointerUp={(e) => {
            const far = held.current?.far ?? 99;
            held.current = null;
            if (far >= 6) return;
            const part = scene.current?.pickPart(e.clientX, e.clientY);
            setLine(part ? `${part.part}${look.heat && part.temp !== null ? `, ${degrees(part.temp)}` : ""}. ${part.tell}` : HELP);
          }}
        />
        <p className="pointer-events-none absolute left-2 right-2 top-1 text-[12px] text-fg" style={{ textShadow: "0 1px 3px #000" }} data-testid="lp-3d-now">
          Pumps {r.pumpSpeedPct.toFixed(0)} % · core flow {r.coreFlowPct.toFixed(0)} % · voids {r.voidPct.toFixed(0)} % · power {r.aprm < 1 ? "under 1" : r.aprm.toFixed(0)} %
        </p>
      </div>
      <p className="mt-1 min-h-[2.6em] text-[12px] leading-snug text-fg" aria-live="polite" data-testid="lp-3d-line">
        {words}
      </p>
      <div className="mt-1 flex flex-wrap gap-1" role="group" aria-label="The plant in 3D">
        {NEAR.map((n) => btn(n.id, n.label, near === n.id, () => setNear(n.id)))}
        {btn("open", look.open ? "Close it up" : "Open it up", look.open, () => setLook((l) => ({ ...l, open: !l.open })))}
        {btn("heat", "Temperature", look.heat, () => setLook((l) => ({ ...l, heat: !l.heat })))}
        {btn("flow", "Flow", look.flow, () => setLook((l) => ({ ...l, flow: !l.flow })))}
      </div>
      {look.heat ? (
        <div className="mt-2">
          <div className="h-2" style={{ background: RAMP_CSS }} />
          <p className="flex justify-between text-[11px] text-good/70">
            <span>{RANGE[0]} °C</span>
            <span>Pipes, by temperature</span>
            <span>{RANGE[1]} °C</span>
          </p>
        </div>
      ) : null}
      <p className="mt-1 text-[11px] leading-snug text-good/60">
        Slow the recirculation pumps and the steam bubbles stay in the core longer, so power falls. Rods here move together; on the board they move in groups. Teaching model: main sizes from public documents, layout by eye.
      </p>
    </div>
  );
}
