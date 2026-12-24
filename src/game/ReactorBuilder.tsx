"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { CoreScreen } from "./neutrons/NeutronLife";
import { holdIndex, KNOB, START } from "./neutrons/model";
import { downloadOpenMC } from "./openmcExport";
import { PlantHud } from "./PlantHud";
import { TeachMeta, TeachPriya, TYPE_PICTURE } from "./TeachFrame";
import { typeLine, dtHoldLine } from "./siteText";
import {
  DEFAULT_PLANT,
  plantTitle,
  withTypeDefaults,
  type PlantDesign,
  type PlantType,
} from "./plant";

/** three.js comes with it, so it loads with the first design screen and not with the game. */
const CorePreview = lazy(() => import("./Core3D").then((m) => ({ default: m.CorePreview })));

/** The live 3D model of the reactor on the desk. The empty box holds its place while it loads. */
export function DesignCore({ type, className }: { type: PlantType; className: string }) {
  return (
    <Suspense fallback={<div className={"border border-border bg-bg " + className} />}>
      <CorePreview kind={type} className={className} />
    </Suspense>
  );
}

/**
 * Four pages (23 December 2026; it was seven): which plant, its heat, its core, your name.
 * The core page is fed only by finished OpenMC runs. Priya's lines on pages 1, 3 and 4 are AI-drafted: docs/decisions-pending.md.
 */
const ALL_STEPS = [
  { id: "plant", title: "This is Unit 1", priya: "" }, // typeLine in siteText.ts: she names the reactor that is picked
  { id: "heat", title: "Heat", priya: "" }, // dtHoldLine: only the range changes with the reactor
  { id: "core", title: "The core", priya: "Every point here is a finished run. A computer followed neutrons one at a time and counted. Move the slider until the core holds, and I'll sign it with you." },
  { id: "sign", title: "Your unit", priya: "Look at it. Every neutron leaves about one behind, and the heat has somewhere to go. That's a core. When you're sure, put your name under mine." },
] as const;

export function ReactorBuilder({
  onDone,
  lockType,
  onKeep,
  keepLabel = "Keep the design",
  rail = false,
}: {
  onDone: (plant: PlantDesign) => void;
  /** Once Unit 1 is built, a rebuild keeps its type. Power, flow and fuel can still change. */
  lockType?: PlantType;
  /** Leaves a rebuild and keeps the signed design. */
  onKeep?: () => void;
  keepLabel?: string;
  /** Friday, beside the vessel: the plant was picked in the letter, so the first page is not asked again. */
  rail?: boolean;
}) {
  const [i, setI] = useState(0);
  const [plant, setPlant] = useState<PlantDesign>(withTypeDefaults(DEFAULT_PLANT, lockType ?? "pwr"));
  const [at, setAt] = useState<Partial<Record<PlantType, number>>>({});
  const sheet = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setI(n);
    sheet.current?.scrollTo(0, 0);
  };

  const STEPS = rail ? ALL_STEPS.slice(1) : ALL_STEPS;
  const step = STEPS[i];
  const kind = plant.type;
  const set = at[kind] ?? START[kind];
  const holds = set === holdIndex(kind);
  const design = { ...plant, setting: KNOB[kind].pts[set][0] };
  const line = step.id === "plant" ? typeLine(kind) : step.id === "heat" ? dtHoldLine(kind) : step.priya;
  const [dtLo, dtHi] = kind === "bwr" ? [6, 16] : kind === "pebble" ? [400, 550] : kind === "msr" ? [30, 90] : [24, 40];

  const lead = (
    <>
      <h2 className="teach-title">{step.title}</h2>
      <div className="mt-3">
        <TeachPriya line={line} size={64} />
      </div>
      {step.id === "plant" && (
        <>
          {lockType ? (
            <p className="mt-3 text-fg" data-testid="type-locked">
              Unit 1 is built. The type stays.
            </p>
          ) : (
            <p className="teach-kicker mt-4">Pick the plant. Each card shows its whole loop.</p>
          )}
          <Picker
            value={kind}
            locked={Boolean(lockType)}
            onChange={(type) => {
              if (!lockType) setPlant(withTypeDefaults(plant, type as PlantType));
            }}
            options={[
              { id: "pwr", label: "PWR", note: "Water under high pressure, so it never boils. Rods from the top." },
              { id: "bwr", label: "BWR", note: "The water boils right in the vessel. Blades from below." },
              { id: "pebble", label: "Pebble bed", note: "Fuel in graphite balls. Helium carries the heat." },
              { id: "msr", label: "Molten salt", note: "The fuel is dissolved in the salt. It drains if a plug melts." },
            ]}
          />
        </>
      )}
      {step.id === "heat" && (
        <div className="ps-panel mt-4 space-y-4">
          <div>
            <p className="text-muted">Power to the grid</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[900, 1100, 1300].map((mw) => (
                <button key={mw} type="button" className="ps-tab" aria-pressed={plant.powerMW === mw} data-testid={`power-${mw}`} onClick={() => setPlant({ ...plant, powerMW: mw })}>
                  {mw.toLocaleString("en-US")} MWe
                </button>
              ))}
            </div>
          </div>
          <label className="block text-muted">
            Core ΔT <span className="text-fg">{plant.dT} °C</span>
            <input type="range" min={dtLo} max={dtHi} value={plant.dT} onChange={(e) => setPlant({ ...plant, dT: Number(e.target.value) })} className="mt-1 block w-full" />
          </label>
          <label className="block text-muted">
            Coolant flow <span className="text-fg">{plant.flow}%</span>
            <input type="range" min={70} max={120} value={plant.flow} onChange={(e) => setPlant({ ...plant, flow: Number(e.target.value) })} className="mt-1 block w-full" />
          </label>
        </div>
      )}
      {step.id === "sign" && (
        <>
          <p className="mt-4 text-good">{plantTitle(plant)}</p>
          <p className="ps-p" data-testid="signed-k">
            {KNOB[kind].name}: {KNOB[kind].pts[set][0]} {KNOB[kind].unit}. k = {KNOB[kind].pts[set][1].toFixed(3)}, from OpenMC.
          </p>
          <button type="button" className="btn-ghost mt-3" data-testid="openmc-download" onClick={() => downloadOpenMC(design)}>
            Download an OpenMC starter file
          </button>
          <p className="ps-note">A small teaching model you can run yourself. The charts here come from bigger ones, so its k will differ.</p>
        </>
      )}
    </>
  );

  return (
    <div className="plant-screen ps-cq absolute inset-0 z-30 flex flex-col" data-testid="reactor-builder">
      <div ref={sheet} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-6 pt-4">
        <div className={"mx-auto w-full " + (step.id === "core" ? "max-w-[72rem]" : "max-w-[88rem]")}>
          <TeachMeta>
            UNIT 1 · PRIYA · {i + 1}/{STEPS.length}
          </TeachMeta>
          <div className="mt-2 flex gap-1" aria-hidden>
            {STEPS.map((_, n) => (
              <span key={n} className={"h-2 w-6 " + (n <= i ? "bg-good" : "bg-border")} />
            ))}
          </div>
          {step.id === "core" ? (
            <div className="mt-4">
              {lead}
              <CoreScreen key={kind} kind={kind} at={set} onAt={(n) => setAt({ ...at, [kind]: n })} />
            </div>
          ) : (
            <div className="ps-grid ps-main mt-4">
              <div className="min-w-0">{lead}</div>
              <div className="min-w-0">
                <DesignCore type={kind} className="h-64" />
                <div className="mt-3">
                  <PlantHud plant={plant} brief />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="shrink-0 border-t border-border bg-bg-elevated px-4 py-2" data-testid="builder-foot">
        <div className="mx-auto flex w-full max-w-[88rem] flex-wrap items-center gap-2">
          {i > 0 && (
            <button type="button" className="btn-ghost" onClick={() => go(i - 1)}>
              Back
            </button>
          )}
          {step.id === "sign" ? (
            <button type="button" className="btn-primary" data-testid="builder-sign" onClick={() => onDone(design)}>
              Sign the unit
            </button>
          ) : (
            <button type="button" className="btn-primary" data-testid="builder-continue" disabled={step.id === "core" && !holds} onClick={() => go(i + 1)}>
              Continue
            </button>
          )}
          {step.id === "core" && !holds ? (
            <span className="min-w-0 flex-1 basis-40 text-[13px] leading-snug text-muted" data-testid="builder-why">Find the stop closest to k = 1.</span>
          ) : null}
          {onKeep ? (
            <button type="button" className="btn-ghost ml-auto" data-testid="design-keep" onClick={onKeep}>
              {keepLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Picker({
  value,
  onChange,
  options,
  locked = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string; note: string }[];
  locked?: boolean;
}) {
  const pictured = options.every((o) => o.id in TYPE_PICTURE);
  return (
    <div className={"mt-3 grid gap-2 " + (pictured ? "grid-cols-2" : "grid-cols-1")}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          disabled={locked && value !== o.id}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={
            "flex min-w-0 flex-col items-stretch border p-2 text-left disabled:opacity-40 " +
            (value === o.id ? "border-accent bg-surface-hot text-fg" : "border-border bg-bg-elevated text-fg hover:border-border-strong")
          }
        >
          {TYPE_PICTURE[o.id] ? (
            // The whole drawing at its own shape: nothing is trimmed off the top or bottom.
            <img src={TYPE_PICTURE[o.id]} alt="" width={320} height={180} className="teach-pixel mb-2 block aspect-video w-full" />
          ) : null}
          <div>{o.label}</div>
          <div className="mt-0.5 text-[13px] leading-snug text-muted">{o.note}</div>
        </button>
      ))}
    </div>
  );
}
