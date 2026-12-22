/**
 * The Academy's 3D core: spin it, tip it, look down on it, cut it open, move the rods, tap a piece to read its power.
 * Opens over any lesson. While it is open it keeps the keyboard, so arrow keys move sliders and do not page lessons.
 */
import { useEffect, useRef, useState } from "react";
import { CORES, kWord, RAMP_CSS, type CoreKind, type Piece } from "./core3dModel";
import { createCoreScene, type Axis, type CoreScene, type Turn } from "./core3dScene";

const INFO: Record<CoreKind, { name: string; what: string; unit: string; note: string }> = {
  pwr: { name: "Pressurized water", what: "193 fuel assemblies. Rods drop in from the top.", unit: "Assembly", note: "The rods shown are bank D, one of nine banks." },
  bwr: { name: "Boiling water", what: "740 fuel bundles. Cross-shaped blades push up from below.", unit: "Bundle", note: "Steam voids are fixed at 0, 40 and 70% going up." },
  msr: { name: "Molten salt", what: "Graphite columns with liquid fuel flowing between them.", unit: "Column", note: "The power is made in the salt around each graphite column." },
  pebble: { name: "Pebble bed", what: "Fuel pebbles 6 cm across, mixed with plain graphite ones (grey).", unit: "Pebble", note: "Pebbles sit on a regular grid here. In a real bed they pile up at random." },
};
const AXES: { id: Axis; label: string; tip: string }[] = [
  { id: "x", label: "X", tip: "tips it toward you" },
  { id: "y", label: "Y", tip: "leans it sideways" },
  { id: "z", label: "Z", tip: "spins it upright" },
];
const VIEWS = [
  { id: "angle", label: "Angled", tilt: 24, top: 100 },
  { id: "side", label: "Side", tilt: 0, top: 100 },
  { id: "top", label: "Top down", tilt: 90, top: 50 },
] as const;
const HELP = "Drag to turn. Scroll or pinch to zoom. Tap a piece to read its power.";
const HOME: Turn = { x: 0, y: 0, z: -75 };
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

function reading(kind: CoreKind, si: number, c: Piece | null) {
  if (!c) return HELP;
  if (!c.fuel) return "Plain graphite pebble: no fuel. It slows neutrons down.";
  const p = CORES[kind];
  const unit = INFO[kind].unit;
  let out = `${unit}, ${Math.round(c.z)} cm up: ${c.v.toFixed(2)}× average power.`;
  if (kind !== "pebble") out += ` Whole ${unit.toLowerCase()}: ${p.states[si].r?.[c.col].toFixed(2)}×.`;
  if (kind === "pwr") out += ` Fuel is ${p.tag?.[c.col]}% enriched.`;
  return out;
}

export default function Core3D({ start, onClose }: { start: CoreKind; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CoreScene | null>(null);
  const [broken, setBroken] = useState(false);
  const [kind, setKind] = useState<CoreKind>(start);
  const [si, setSi] = useState(start === "pebble" ? 2 : 0);
  const [turn, setTurn] = useState<Turn>(HOME);
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [auto, setAuto] = useState<Record<Axis, boolean>>({ x: false, y: false, z: !calm });
  const [tilt, setTilt] = useState<number>(VIEWS[0].tilt);
  const [zoom, setZoom] = useState(1);
  const [cut, setCut] = useState(90);
  const [top, setTop] = useState(100);
  const [hot, setHot] = useState(0);
  const [vessel, setVessel] = useState(true);
  const [line, setLine] = useState(HELP);
  const held = useRef(new Map<number, [number, number]>());
  const moved = useRef(0);
  const gap = useRef(0);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let made: CoreScene;
    try {
      made = createCoreScene(el, calm);
    } catch {
      setBroken(true);
      return;
    }
    scene.current = made;
    const ro = new ResizeObserver(() => made.resize());
    ro.observe(el);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.max(0.3, Math.min(2.2, z * Math.exp(e.deltaY * 0.001))));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", wheel);
      made.dispose();
      scene.current = null;
    };
  }, [calm]);

  // The game listens on window. Capture first, so its paging and Escape do not fire behind this view.
  useEffect(() => {
    const own = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.type === "keydown" && e.code === "Escape") {
        e.preventDefault();
        close.current();
      }
    };
    document.addEventListener("keydown", own, true);
    return () => document.removeEventListener("keydown", own, true);
  }, []);

  useEffect(() => scene.current?.shape({ cut, hot, top, vessel }), [cut, hot, top, vessel]);
  useEffect(() => {
    scene.current?.show(kind, si);
  }, [kind, si]);
  useEffect(() => scene.current?.pose(turn, tilt, zoom), [turn, tilt, zoom, kind]);

  useEffect(() => {
    if (!auto.x && !auto.y && !auto.z) return;
    let id = 0;
    let last = performance.now();
    const step = (now: number) => {
      const d = Math.min(0.1, (now - last) / 1000) * 14;
      last = now;
      if (!held.current.size) setTurn((t) => ({ x: auto.x ? wrap(t.x + d) : t.x, y: auto.y ? wrap(t.y + d) : t.y, z: auto.z ? wrap(t.z + d) : t.z }));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [auto]);

  const p = CORES[kind];
  const s = p.states[si];
  const view = VIEWS.find((v) => v.tilt === Math.round(tilt) && !turn.x && !turn.y)?.id;
  const btn = (on: boolean) => "min-h-[40px] border px-3 py-1 text-[13px] " + (on ? "border-good bg-good/30 text-fg" : "border-border text-muted hover:text-fg");
  const slider = (id: string, label: string, v: number, set: (n: number) => void, min: number, max: number, step: number, show: string) => (
    <label className="block text-[12px] text-fg" key={id}>
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="font-mono text-muted">{show}</span>
      </span>
      <input type="range" data-testid={`core3d-${id}`} className="block h-8 w-full accent-[#6b8f71]" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} />
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-bg lg:flex-row" role="dialog" aria-modal="true" aria-label="The core in 3D" data-testid="core3d">
      <div className="relative h-[46dvh] shrink-0 lg:h-full lg:min-w-0 lg:flex-1">
        <canvas
          ref={canvas}
          data-testid="core3d-canvas"
          className="absolute inset-0 h-full w-full cursor-grab touch-none"
          aria-label={`${INFO[kind].name} core in 3D. ${HELP}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            if (!held.current.size) moved.current = 0;
            held.current.set(e.pointerId, [e.clientX, e.clientY]);
            gap.current = 0;
          }}
          onPointerMove={(e) => {
            const o = held.current.get(e.pointerId);
            if (!o) return;
            const dx = e.clientX - o[0];
            const dy = e.clientY - o[1];
            held.current.set(e.pointerId, [e.clientX, e.clientY]);
            moved.current += Math.abs(dx) + Math.abs(dy);
            if (held.current.size === 1) {
              if (moved.current < 6) return;
              setTurn((t) => ({ ...t, z: wrap(t.z + dx * 0.45) }));
              setTilt((v) => Math.max(-30, Math.min(90, v + dy * 0.35)));
              return;
            }
            const [a, b] = [...held.current.values()];
            const g = Math.hypot(a[0] - b[0], a[1] - b[1]);
            const was = gap.current;
            if (was && g) setZoom((z) => Math.max(0.3, Math.min(2.2, (z * was) / g)));
            gap.current = g;
          }}
          onPointerCancel={(e) => held.current.delete(e.pointerId)}
          onPointerUp={(e) => {
            held.current.delete(e.pointerId);
            if (moved.current < 6) setLine(reading(kind, si, scene.current?.pick(e.clientX, e.clientY) ?? null));
          }}
        />
        <div className="pointer-events-none absolute left-4 right-28 top-3 lg:right-4 flex flex-wrap justify-between gap-x-6 gap-y-1">
          <div>
            <h2 className="teach-title">{INFO[kind].name}</h2>
            <p className="hidden max-w-[34ch] text-[12px] text-muted sm:block">{INFO[kind].what}</p>
          </div>
          <div>
            <p className="font-mono text-lg text-fg" data-testid="core3d-k">
              k = {s.k.toFixed(4)}
            </p>
            <p className="hidden text-[12px] text-muted sm:block">{kWord(s.k)}</p>
          </div>
        </div>
        <p className="pointer-events-none absolute bottom-2 left-4 right-4 text-[13px] text-fg" style={{ textShadow: "0 1px 3px #000" }} aria-live="polite" data-testid="core3d-line">
          {broken ? "This device cannot draw 3D graphics, so the core cannot be shown here." : line}
        </p>
      </div>
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto border-t border-border bg-bg-elevated p-4 lg:h-full lg:flex-none lg:w-[360px] lg:shrink-0 lg:border-l lg:border-t-0">
        <button type="button" className="btn-primary justify-self-start" onClick={onClose} data-testid="core3d-close">
          Back to the lesson
        </button>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Reactor">
          {(Object.keys(INFO) as CoreKind[]).map((k) => (
            <button
              key={k}
              type="button"
              className={btn(k === kind)}
              aria-pressed={k === kind}
              data-testid={`core3d-kind-${k}`}
              onClick={() => {
                setKind(k);
                setSi(k === "pebble" ? 2 : 0);
                setLine(HELP);
              }}
            >
              {INFO[k].name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={kind === "pebble" ? "Bed height and rods" : "Rod position"}>
          {p.states.map((q, i) => (
            <button
              key={q.label}
              type="button"
              className={btn(i === si)}
              aria-pressed={i === si}
              data-testid={`core3d-state-${i}`}
              onClick={() => {
                setSi(i);
                setLine(HELP);
              }}
            >
              {q.label}
            </button>
          ))}
        </div>
        <div>
          <div className="h-4" style={{ background: RAMP_CSS }} />
          <p className="flex justify-between text-[11px] text-muted">
            <span>Coldest</span>
            <span>Average power</span>
            <span>2× or more</span>
          </p>
        </div>
        <h3 className="font-mono text-[11px] tracking-widest text-muted">VIEW</h3>
        <div className="flex flex-wrap gap-1" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={btn(view === v.id)}
              aria-pressed={view === v.id}
              data-testid={`core3d-view-${v.id}`}
              onClick={() => {
                setTilt(v.tilt);
                setTop(v.top);
                setZoom(1);
                setAuto((a) => ({ ...a, x: false, y: false }));
                setTurn((t) => ({ x: 0, y: 0, z: t.z }));
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
        <h3 className="font-mono text-[11px] tracking-widest text-muted">TURN IT</h3>
        {AXES.map((a) => (
          <div key={a.id} className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              {slider(`turn-${a.id}`, `${a.label} axis: ${a.tip}`, Math.round(turn[a.id]), (n) => {
                setAuto((q) => ({ ...q, [a.id]: false }));
                setTurn((t) => ({ ...t, [a.id]: n }));
              }, -180, 180, 1, `${Math.round(turn[a.id])}°`)}
            </div>
            <button type="button" className={btn(auto[a.id])} aria-pressed={auto[a.id]} aria-label={`Auto turn, ${a.label} axis`} data-testid={`core3d-auto-${a.id}`} onClick={() => setAuto((q) => ({ ...q, [a.id]: !q[a.id] }))}>
              Auto
            </button>
          </div>
        ))}
        <h3 className="font-mono text-[11px] tracking-widest text-muted">LOOK INSIDE</h3>
        {slider("cut", "Cut a wedge", cut, setCut, 0, 180, 5, `${cut}°`)}
        {slider("top", "Slice off the top", 100 - top, (n) => setTop(100 - n), 0, 95, 1, `${100 - top}%`)}
        {slider("hot", "Show only the hottest", hot, setHot, 0, 2.4, 0.05, hot ? `over ${hot.toFixed(2)}×` : "all")}
        <button type="button" className={btn(vessel) + " justify-self-start"} aria-pressed={vessel} data-testid="core3d-vessel" onClick={() => setVessel((v) => !v)}>
          Vessel
        </button>
        <p className="text-[12px] leading-snug text-muted">
          {INFO[kind].note} Colors are fission power from an OpenMC run of a simplified teaching model. ≈ Each piece multiplies the top-down map by the height profile, so a half-inserted rod does not show its own local dip.
        </p>
      </div>
    </div>
  );
}
