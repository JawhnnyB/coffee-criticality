/**
 * CORE CAM: the core of the plant on the desk, live. The shape of the power comes from the OpenMC runs
 * (core3dScene.ts); how bright it is, where the rods stand and how fast the coolant moves come from Reactor Control.
 * Without WebGL it falls back to the flat drawing in camDraw.ts.
 */
import { useEffect, useRef, useState } from "react";
import { CAM_H, CAM_W, COL, drawCamScene } from "./camDraw";
import { CORES, type CoreKind } from "./core3dModel";
import type { CoreScene } from "./core3dScene";
import { KNOB, runOf } from "./neutrons/model";
import { DEFAULT_PLANT, DT_BAND, plantTitle, type PlantDesign } from "./plant";
import { bubbleCount, camFrame, cellCount, easeScram, glowColor, particleCount, stepFlow, type FlowDot } from "./reactorReadout";
import { healthOf } from "./ResultsApp";
import { prefersReducedMotion } from "./reducedMotion";
import { HeatScale } from "./screens";
import type { GameState } from "./sim";
import { TeachReadout } from "./TeachFrame";

const VIEWS = [
  { id: "angle", label: "Angled", tilt: 24 },
  { id: "side", label: "Side", tilt: 4 },
  { id: "top", label: "From above", tilt: 78 },
] as const;
const FLOW: Record<CoreKind, string> = {
  pwr: "Specks are water going up past the fuel, warming as it goes.",
  bwr: "Specks are water going up. White ones are steam.",
  msr: "Specks are fuel salt going up between the graphite.",
  pebble: "Specks are helium blowing down through the pebbles.",
};

/** The OpenMC case nearest to where the rods stand now. The pebble bed is shown full, at 175 cm. */
export function caseFor(kind: CoreKind, inserted: number): number {
  const from = kind === "pebble" ? 5 : 0;
  let best = from;
  CORES[kind].states.forEach((s, i) => {
    if (i >= from && Math.abs(s.rod - inserted) < Math.abs(CORES[kind].states[best].rod - inserted) - 1e-9) best = i;
  });
  return best;
}

export function CoreCamApp({ s }: { s: GameState }) {
  const plant = s.plant ?? DEFAULT_PLANT;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState(false);
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("angle");
  const [top, setTop] = useState(100);
  const [, beat] = useState(0);
  const calm = s.desktop.reducedMotion || prefersReducedMotion();
  // Before the unit has ever run there is nothing live to show, so the picture is the core at full power, and says so.
  const idle = s.run.powerPct === 0 && !s.run.scram && s.run.history.length === 0;
  const run = idle ? { powerPct: 100, flowPct: plant.flow, rodsWithdrawnPct: 100, scram: false } : s.run;
  const live = useRef({ plant, run, view, top, calm });
  live.current = { plant, run, view, top, calm };

  // The numbers beside the picture follow the run even when nothing else redraws this window.
  useEffect(() => {
    const id = window.setInterval(() => beat((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let off = false;
    let raf = 0;
    let scene: CoreScene | null = null;
    let ro: ResizeObserver | null = null;
    import("./core3dScene")
      .then(({ createCoreScene }) => {
        if (off) return;
        scene = createCoreScene(el, live.current.calm);
        ro = new ResizeObserver(() => scene?.resize());
        ro.observe(el);
        let last = performance.now();
        let swing = 0;
        let factor = live.current.run.scram ? 0.15 : 1;
        let shown = "";
        let cut = -1;
        let tilt = 24;
        const tick = (now: number) => {
          raf = requestAnimationFrame(tick);
          const dt = Math.min(0.1, (now - last) / 1000);
          if (dt < 0.03 || el.offsetParent === null || !scene) return;
          last = now;
          const { plant: p, run, view: v, top: t, calm: still } = live.current;
          factor = easeScram(factor, !!run.scram, dt);
          const inserted = run.scram ? 1 : 1 - Math.max(0, Math.min(100, run.rodsWithdrawnPct)) / 100;
          const si = caseFor(p.type, inserted);
          scene.live((run.powerPct / 100) * factor, inserted);
          if (shown !== `${p.type}${si}`) {
            shown = `${p.type}${si}`;
            scene.show(p.type, si);
          }
          if (cut !== t) {
            cut = t;
            scene.shape({ cut: 90, hot: 0, top: t, vessel: true });
          }
          const want = VIEWS.find((x) => x.id === v)?.tilt ?? 24;
          tilt = still ? want : tilt + (want - tilt) * Math.min(1, dt * 5);
          if (!still) swing += dt;
          scene.pose({ x: 0, y: 0, z: -45 + (still ? 0 : 24 * Math.sin(swing * 0.35)) }, tilt, 1, true);
          const f = camFrame(p, run, factor);
          const stop = still || f.scram;
          scene.flow(dt, 0.12 + f.speed / 420, particleCount(f.count, stop) * 1.4, p.type === "bwr" ? 0.25 + 0.45 * f.voidFrac : 0);
        };
        raf = requestAnimationFrame(tick);
      })
      .catch(() => !off && setFlat(true));
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      scene?.dispose();
    };
  }, []);

  const f = camFrame(plant, run);
  const inserted = run.scram ? 1 : 1 - Math.max(0, Math.min(100, run.rodsWithdrawnPct)) / 100;
  const shot = CORES[plant.type].states[caseFor(plant.type, inserted)];
  const band = DT_BAND[plant.type];
  const [word, say, tone] = idle
    ? ["PREVIEW", "Unit 1 has not run yet, so this is the core at full power. Open Reactor Control and the picture follows you.", "text-warn"]
    : f.scram
    ? ["TRIPPED", "The rods are in and the power is falling. Reset in Reactor Control to restart.", "text-bad"]
    : f.band === "high"
      ? ["ABOVE BAND", "Pull back on power or add flow.", "text-bad"]
      : f.band === "low"
        ? ["BELOW BAND", `Core ΔT is ${f.dT.toFixed(1)} °C and the hold starts at ${band.lo}. Raise power in Reactor Control.`, "text-warn"]
        : ["IN BAND", "Hold it here.", "text-good"];
  const caseName = shot.label.replace(/^(Rods|Blades) /, (m) => m.toLowerCase());
  return (
    <div className="plant-screen ps-cq p-4" data-testid="app-cam">
      <div className="mx-auto w-full max-w-[88rem]">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="ps-title">{plantTitle(plant)}</p>
          <p className={`ps-h ${tone}`} data-testid="cam-band">{word}</p>
        </div>
        <div className="ps-grid ps-main mt-3">
          <div className="min-w-0">
            <div className="relative border border-border-strong" style={{ height: "clamp(280px, min(calc(100vh - 270px), 115cqw), 760px)" }}>
              {flat ? <FlatCam run={run} plant={plant} /> : <canvas ref={canvas} className="absolute inset-0 h-full w-full" data-testid="cam-3d" aria-label={`The ${plant.type.toUpperCase()} core, cut open, with its live power.`} />}
              <p className="pointer-events-none absolute left-3 top-2 m-0 text-[13px] text-fg" style={{ textShadow: "0 1px 3px #000" }}>
                <span aria-hidden className="mr-2 inline-block h-2 w-2" style={{ background: idle ? "#a032ff" : f.scram ? "#ff1e2d" : "#1eff46" }} />
                {idle ? "PREVIEW" : "LIVE"} · UNIT 1 CORE
              </p>
              <p className="pointer-events-none absolute right-3 top-2 m-0 text-[13px] text-fg ps-num" style={{ textShadow: "0 1px 3px #000" }}>{Math.round(run.powerPct)}% power</p>
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="View">
                {VIEWS.map((v) => (
                  <button key={v.id} type="button" className="ps-tab" aria-pressed={view === v.id} data-testid={`cam-view-${v.id}`} onClick={() => setView(v.id)}>
                    {v.label}
                  </button>
                ))}
              </div>
              <label className="block min-w-[180px] flex-1 text-[13px] text-muted">
                Slice off the top {100 - top}%
                <input type="range" min={0} max={90} step={5} value={100 - top} data-testid="cam-slice" className="block w-full" onChange={(e) => setTop(100 - Number(e.target.value))} />
              </label>
            </div>
          </div>
          <div className="min-w-0">
            <p className="ps-p" style={{ marginTop: 0 }} data-testid="cam-say">{say}</p>
            <div className="mt-3 grid grid-cols-2 gap-2" data-testid="cam-readings">
              <TeachReadout k="Core ΔT" v={`${f.dT.toFixed(1)} °C`} />
              <TeachReadout k="Hold band" v={`${band.lo} to ${band.hi} °C`} />
              <TeachReadout k="Hot leg" v={`${f.tHot.toFixed(0)} °C`} />
              <TeachReadout k="Cold leg" v={`${f.tCold.toFixed(0)} °C`} />
              <TeachReadout k="Fuel, about" v={`${Math.round(f.tFuel / 10) * 10} °C`} />
              <TeachReadout k="Flow" v={`${Math.round(run.flowPct)}%`} />
              <TeachReadout k={plant.type === "bwr" ? "Blades in" : "Rods in"} v={`${Math.round(inserted * 100)}%`} />
              {plant.type === "bwr" ? <TeachReadout k="Boiling, proxy" v={f.voidFrac.toFixed(2)} /> : <TeachReadout k="Core health" v={String(healthOf(s, plant).score)} />}
            </div>
            <HeatScale />
            <p className="ps-note">
              Teaching view. The pattern is the OpenMC case nearest your rods ({caseName}). How bright it is follows your power. {FLOW[plant.type]}
            </p>
            <p className="ps-note">Your signed core: k {runOf(plant).k.toFixed(3)} at {runOf(plant).x} {KNOB[plant.type].unit} ({KNOB[plant.type].name.toLowerCase()}), from OpenMC.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The flat pixel drawing, for a device that cannot draw 3D. One frame, repainted twice a second. */
function FlatCam({ run, plant }: { run: { powerPct: number; flowPct: number; scram: boolean }; plant: PlantDesign }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const dots: FlowDot[] = [];
    const bubbles: FlowDot[] = [];
    const paint = () => {
      const g = ref.current?.getContext("2d");
      if (!g) return;
      const f = camFrame(plant, run);
      stepFlow(dots, particleCount(f.count, f.scram), f.speed, plant.type, 0.5, f.scram);
      bubbles.length = 0;
      for (let i = 0; i < (plant.type === "bwr" ? bubbleCount(f.voidFrac, f.scram) : 0); i += 1) bubbles.push({ x: 30 + ((i * 23) % 100), y: 74 - ((i * 11) % 56), lane: 0 });
      drawCamScene(g, {
        type: plant.type,
        kind: plant.scale === "rod" ? "rod" : plant.scale === "assembly" ? "assembly" : "core",
        cells: cellCount(plant.scale, plant.sizeClass, plant.fullCore),
        glow: glowColor(f.glow),
        edge: f.scram ? COL.steel : f.band === "in" ? COL.gold : f.band === "low" ? COL.steel : COL.copper,
        dots,
        bubbles,
      });
    };
    paint();
    const id = window.setInterval(paint, 500);
    return () => window.clearInterval(id);
  }, [plant, run.powerPct, run.flowPct, run.scram]);
  return <canvas ref={ref} width={CAM_W} height={CAM_H} aria-hidden data-testid="cam-flat" className="absolute inset-0 h-full w-full object-contain" style={{ imageRendering: "pixelated" }} />;
}
