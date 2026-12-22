"use client";

import { OPENMC } from "./academy/openmcResults";
import { openmcCaveat, openmcLadder } from "./academy/openmcDiagrams";
import { useState, type ReactNode } from "react";
import { HeatScale, PowerMap } from "./screens";
import type { DesignScale, PlantDesign, PlantType } from "./plant";
import {
  computeKeff,
  diffusionCopy,
  downloadOpenMC,
  generateOpenMCPython,
  kAt,
  PART_TERMS,
  PHYSICS_TERMS,
  TERM_ART,
  TERM_LESSONS,
  verdictWords,
  type TermLesson,
} from "./nuclearLab";
import { siteKind } from "./plantLoops";
import { speak } from "./siteText";
import { useScale3D } from "./useScale3D";

const SCALES: { id: DesignScale; title: string; sub: string; art: string }[] = [
  { id: "rod", title: "Fuel rod", sub: "Infinite pin · reflective", art: "/art/gen/stills/term_pellet.png?v=pixel" },
  { id: "assembly", title: "Assembly", sub: "Lattice · axial leak", art: "/art/gen/stills/plate_assembly.png?v=pixel" },
  { id: "core", title: "Full core", sub: "Buckling + shuffle", art: "/art/gen/stills/plate_pwr.png?v=loops" },
];

/** Pebbles and salt have no rods or assemblies, so their first two cards have their own names. */
const NAMES: Partial<Record<PlantType, Partial<Record<DesignScale, string>>>> = {
  pebble: { rod: "One pebble", assembly: "Pebble pack" },
  msr: { rod: "Salt channels", assembly: "Graphite blocks" },
};
const PINS = "Color is power by height, from OpenMC, in the hottest assembly. Pins in one slice are drawn alike. Not to scale.";
const COLOR_NOTE: Record<PlantType, string> = {
  pwr: PINS,
  bwr: PINS,
  pebble: "Color is power, from OpenMC. The first card is the hottest pebble, with one coated speck enlarged. Not to scale.",
  msr: "Color is power by height, from OpenMC, in the hottest channel. Not to scale.",
};

function fuelInk(k: number) {
  if (k >= 1.04) return "#ff1e2d";
  if (k >= 0.98) return "#a032ff";
  return "#245cff";
}

/** Pixel cutaway, not a photo. Pellet color follows this card's k. */
function ScaleDiagram({ kind, k }: { kind: "rod" | "assembly"; k: number }) {
  const fuel = fuelInk(k);
  const rods = kind === "rod" ? [{ x: 46, y: 8 }] : [
    { x: 8, y: 10 }, { x: 28, y: 10 }, { x: 48, y: 10 }, { x: 68, y: 10 },
    { x: 18, y: 36 }, { x: 38, y: 36 }, { x: 58, y: 36 },
    { x: 8, y: 62 }, { x: 28, y: 62 }, { x: 48, y: 62 }, { x: 68, y: 62 },
  ];
  const pellets = kind === "rod" ? [16, 28, 40, 52, 64, 76] : [4, 12];
  return (
    <svg viewBox="0 0 96 96" className="mt-1 h-[120px] w-full bg-[#100c14]" role="img" aria-label={kind}>
      <rect x="1" y="1" width="94" height="94" fill="#100c14" stroke="#1d1724" />
      {kind === "assembly" ? <rect x="4" y="4" width="88" height="88" fill="none" stroke="#8d8594" strokeWidth="2" /> : null}
      {rods.map((rod) => (
        <g key={rod.x + "-" + rod.y}>
          <rect x={rod.x} y={rod.y} width="20" height={kind === "rod" ? 80 : 22} fill="#8d8594" stroke="#2b2630" />
          <rect x={rod.x + 2} y={rod.y + 2} width="5" height={kind === "rod" ? 76 : 18} fill="#f6efe2" />
          <rect x={rod.x + 14} y={rod.y + 2} width="4" height={kind === "rod" ? 76 : 18} fill="#5b5560" />
          {pellets.map((py) => (
            <rect key={py} x={rod.x + 5} y={rod.y + py} width="10" height={kind === "rod" ? 8 : 5} fill={fuel} stroke="#2b2630" />
          ))}
          <rect x={rod.x + 2} y={rod.y - 3} width="16" height="4" fill="#b8b0a4" stroke="#2b2630" />
        </g>
      ))}
    </svg>
  );
}

export function OpenMCPane({ plant, tall = true }: { plant: PlantDesign; tall?: boolean }) {
  let py = "# teaching export unavailable";
  try {
    py = generateOpenMCPython(plant);
  } catch {
    py = "# OpenMC export failed to build. Teaching model only — not a license.";
  }
  return (
    <div className="mt-4" data-testid="openmc-pane">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="teach-kicker">OPENMC  ·  live with every change  ·  teaching only</p>
        <button type="button" className="btn-ghost" data-testid="openmc-download" onClick={() => downloadOpenMC(plant)}>
          Download OpenMC .py
        </button>
      </div>
      <pre
        data-testid="openmc-source"
        className={
          "mt-2 overflow-auto border border-border bg-bg-elevated p-4 font-mono text-[13px] leading-relaxed text-fg " +
          (tall ? "min-h-[22rem] max-h-[36rem]" : "max-h-72")
        }
      >
        {py}
      </pre>
      <p className="ps-note">
        Teaching model only — not a license. First run fetches a minimal nuclide set (openmc-data-downloader). Full libraries:
        openmc.org/data. k in this file is OpenMC's; k on the cards is a classroom proxy.
      </p>
    </div>
  );
}

function TermWindow({ lesson, kind, onClose }: { lesson: TermLesson; kind: ReturnType<typeof siteKind>; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#100c14]/85 p-3 sm:p-6" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-border-strong bg-bg-elevated p-6 text-fg sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-mono text-xs tracking-widest text-good">CLOSE-UP LESSON  ·  TWO-GROUP  ·  TEACHING ONLY  ·  NOT A LICENSE</p>
        <h3 className="font-display mt-2 text-3xl leading-tight">{lesson.title}</h3>
        {TERM_ART[lesson.id] ? (
          <img
            src={TERM_ART[lesson.id]}
            alt=""
            className="mt-4 aspect-video w-full max-w-2xl object-contain teach-pixel"
            style={{ imageRendering: "pixelated" }}
          />
        ) : null}
        <section className="mt-5">
          <h4 className="text-[13px] tracking-widest text-subtle">IN ONE BREATH</h4>
          <p className="mt-2 text-lg leading-8">{speak(kind, lesson.plain)}</p>
        </section>
        <section className="mt-6">
          <h4 className="text-[13px] tracking-widest text-subtle">WHAT THE NEUTRON DOES</h4>
          <ol className="mt-2 list-decimal space-y-2 pl-6 text-base leading-7">
            {lesson.steps.map((s, i) => (
              <li key={i}>{speak(kind, s)}</li>
            ))}
          </ol>
        </section>
        <section className="mt-6">
          <h4 className="text-[13px] tracking-widest text-subtle">THE SYMBOL</h4>
          <p className="mt-2 text-base leading-7">{speak(kind, lesson.what)}</p>
        </section>
        <section className="mt-6">
          <h4 className="text-[13px] tracking-widest text-subtle">IN THE EQUATION</h4>
          <pre className="mt-2 overflow-x-auto border border-border bg-bg p-4 font-mono text-[15px] leading-relaxed text-fg">
            {lesson.equation}
          </pre>
        </section>
        <section className="mt-6">
          <h4 className="text-[13px] tracking-widest text-subtle">WHERE IT SHOWS UP HERE</h4>
          <p className="mt-2 text-base leading-7">{speak(kind, lesson.where)}</p>
        </section>
        <section className="mt-6">
          <h4 className="text-[13px] tracking-widest text-subtle">WHY IT MATTERS ON THE FLOOR</h4>
          <p className="mt-2 text-base leading-7">{speak(kind, lesson.why)}</p>
        </section>
        <p className="mt-6 text-muted">
          Classroom continuum. OpenMC transports. Catch {">"} heroics. Not a license.
        </p>
        <button type="button" className="btn-primary mt-5" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export function NuclearDesk({
  plant,
  onChange,
  compact = false,
  showExport = true,
  hideCode = false,
  lead = null,
  side = null,
}: {
  plant: PlantDesign;
  onChange: (p: PlantDesign) => void;
  compact?: boolean;
  showExport?: boolean;
  hideCode?: boolean;
  /** What stands above the three pictures, and above the OpenMC card. Each column then fills on its own. */
  lead?: ReactNode;
  side?: ReactNode;
}) {
  const k = computeKeff(plant);
  const { eq, note, terms } = diffusionCopy(plant);
  const [term, setTerm] = useState<string | null>(null);
  const lesson = term ? TERM_LESSONS[term] : null;
  // The three pictures in 3D (scale3dScene.ts). The flat drawings show only until it loads, or without WebGL.
  const { ready: in3d, picture } = useScale3D(plant.type, plant.scale);

  const [spot, setSpot] = useState("Point at a piece of the map to read its power.");
  const chips = (list: readonly string[]) => (
    <div className="mt-2 flex flex-wrap gap-2">
      {list.map((t) => (
        <button key={t} type="button" onClick={() => setTerm(t)} className="border border-border bg-bg px-3 py-2 text-muted hover:border-border-strong hover:text-fg" data-testid={"term-" + t}>
          {t}
        </button>
      ))}
    </div>
  );
  const toggle = (on: boolean, text: string, click: () => void, testId?: string) => (
    <button type="button" className="ps-tab" aria-pressed={on} data-testid={testId} onClick={click}>
      {text} {on ? "on" : "off"}
    </button>
  );

  return (
    <div className="ps-cq mt-4">
      <div className="ps-grid ps-main">
        <div className="min-w-0">
          {lead}
          <div className={"grid grid-cols-3 gap-2" + (lead ? " mt-4" : "")}>
            {SCALES.map((sc) => {
              const kv = kAt(plant, sc.id);
              const on = plant.scale === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange({ ...plant, scale: sc.id })}
                  className={"min-w-0 border p-2 text-left " + (on ? "border-accent bg-surface-hot" : "border-border bg-bg-elevated hover:border-border-strong")}
                >
                  <div className="text-fg">{NAMES[plant.type]?.[sc.id] ?? sc.title}</div>
                  <canvas ref={picture(sc.id)} data-testid={"scale3d-" + sc.id} className={in3d ? "mt-1 block h-[180px] w-full bg-bg" : "hidden"} aria-hidden="true" />
                  {in3d ? null : sc.id === "core" ? (
                    <img src={`/art/gen/stills/plate_${plant.type}.png?v=loops`} alt="" className="teach-pixel mt-1 h-[180px] w-full bg-bg object-contain" />
                  ) : (
                    <ScaleDiagram kind={sc.id} k={kv} />
                  )}
                  <div className="mt-1 text-good" data-testid={"k-" + sc.id}>
                    k ≈ {kv.toFixed(3)}
                  </div>
                  {!compact && <div className="text-[13px] text-subtle">{sc.sub}</div>}
                </button>
              );
            })}
          </div>
          {in3d ? <p className="ps-note">{COLOR_NOTE[plant.type]}</p> : null}
          <p className="mt-2 text-good" data-testid="k-ladder">
            k∞ {k.kInf.toFixed(3)} · rod {k.kRod.toFixed(3)} · asm {k.kAsm.toFixed(3)} · core {k.kCore.toFixed(3)}
            <span className="ml-2 text-subtle">teaching proxy</span>
          </p>
          <p className="ps-p text-fg" data-testid="verdict">
            <span className="mr-2 text-subtle">VERDICT</span>
            {verdictWords(k.kCore, k.kInf)}
          </p>
        </div>

        <div className="min-w-0">
        {side}
        <div className={"ps-panel" + (side ? " mt-4" : "")} data-testid="openmc-card">
          <p className="ps-h">This plant in OpenMC</p>
          <div className="ps-grid mt-2" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 12 }}>
            <div className="min-w-0">
              <PowerMap kind={plant.type} state={plant.type === "pebble" ? 5 : 0} onRead={setSpot} testId="openmc-map" max={300} />
              <HeatScale />
            </div>
            <div className="min-w-0">
              <div data-testid="openmc-ladder">
                {openmcLadder(plant.type).map(([label, x]) => (
                  <p key={label} className="flex flex-wrap justify-between gap-x-3 border-b border-surface-hot py-1">
                    <span className="text-muted">{label}</span>
                    <span className="ps-num text-good">{x.v.toFixed(3)}</span>
                  </p>
                ))}
                <p className="flex flex-wrap justify-between gap-x-3 border-b border-surface-hot py-1">
                  <span className="text-muted">β_eff</span>
                  <span className="ps-num">
                    {OPENMC[plant.type].kinetics.betaEff.v.toFixed(4)} ± {(OPENMC[plant.type].kinetics.betaEff.s ?? 0).toFixed(4)}
                  </span>
                </p>
                <p className="flex flex-wrap justify-between gap-x-3 py-1">
                  <span className="text-muted">Λ</span>
                  <span className="ps-num">
                    {OPENMC[plant.type].kinetics.genTimeUs.v.toFixed(1)} µs ± {Number((OPENMC[plant.type].kinetics.genTimeUs.s ?? 0).toPrecision(1))}
                  </span>
                </p>
              </div>
              <p className="ps-note" aria-live="polite">{spot}</p>
            </div>
          </div>
          <p className="ps-note" data-testid="openmc-caveat">
            {openmcCaveat(plant.type)}
          </p>
        </div>
        </div>
      </div>

      <div className="ps-grid ps-two mt-4">
        {!compact && (
          <div className="ps-panel">
            <p className="ps-h">The equation</p>
            <pre className="mt-2 overflow-x-auto font-mono leading-relaxed text-fg">{eq}</pre>
            <p className="ps-note">{note}</p>
          </div>
        )}
        <details className="ps-panel" open={!compact || undefined}>
          <summary className="ps-h cursor-pointer">Optional deep-dive · terms, parts, physics</summary>
          <p className="teach-kicker mt-3">Diffusion terms · click for the lesson</p>
          {chips(terms)}
          <p className="teach-kicker mt-3">Core parts · same window, more pictures</p>
          {chips(PART_TERMS)}
          <p className="teach-kicker mt-3">Core physics · delayed · six-factor · Doppler · xenon · period · β · MTC</p>
          {chips(PHYSICS_TERMS)}
        </details>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {toggle(plant.depletion, "Full depletion", () => onChange({ ...plant, depletion: !plant.depletion, burnupMWd_kg: plant.depletion ? 0 : Math.max(plant.burnupMWd_kg, 20) }), "depletion-toggle")}
        {toggle(plant.fullCore, "Full-core lattice", () => onChange({ ...plant, fullCore: !plant.fullCore, scale: plant.fullCore ? plant.scale : "core" }), "fullcore-toggle")}
        {toggle(plant.reflector, "Reflector", () => onChange({ ...plant, reflector: !plant.reflector }))}
        {showExport && hideCode ? (
          <button type="button" className="btn-ghost" onClick={() => downloadOpenMC(plant)}>
            Download OpenMC .py
          </button>
        ) : null}
      </div>
      <p className="ps-note">Teaching model only — not a license. k is a classroom proxy.</p>
      {!hideCode ? <OpenMCPane plant={plant} tall={!compact} /> : null}
      {lesson ? <TermWindow lesson={lesson} kind={siteKind(plant)} onClose={() => setTerm(null)} /> : null}
    </div>
  );
}
