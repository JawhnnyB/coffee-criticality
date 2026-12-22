"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { NuclearDesk, OpenMCPane } from "./NuclearDesk";
import { computeKeff } from "./nuclearLab";
import { PlantHud } from "./PlantHud";
import { TeachMeta, TeachPriya, TYPE_PICTURE } from "./TeachFrame";
import { typeLine, dtHoldLine, fuelPriyaLine, scalePriyaLine } from "./siteText";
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

const STEPS = [
  {
    title: "This is Unit 1. It is yours.",
    priya: "Dr. Priya Sharma. Reactor engineering. Before you walk the floor, you design the core you will be responsible for. Teaching model only — not a license. Heat still has to leave.",
  },
  {
    title: "Plant type",
    priya: "", // typeLine in siteText.ts: she names the reactor that is picked
  },
  {
    title: "Power",
    priya: "More megawatts is not more virtue. It is more heat that still has to leave. Pick a rating you can hold with two hands.",
  },
  {
    title: "ΔT and flow",
    priya: "Q = ṁ × cp × ΔT. High flow is polite. High ΔT is loud. Hold twenty-eight to thirty-six unless you like the scram bell.",
  },
  {
    title: "Fuel",
    priya: "Enrichment is not courage. It is how hard the flux will lean on the cladding. We will shuffle this in a week. Watch k at rod, assembly, and core.",
  },
  {
    title: "Scale, depletion, lattice",
    priya: "Same equation, three boundaries. Full-core unlocks Friday shuffle. Depletion poisons k∞ and stamps OpenMC stubs. Teaching proxies — not OpenMC.",
  },
  {
    title: "Your unit",
    priya: "Look at it. The k ladder will follow you onto the floor. When you are sure, we walk to the lake and then to Mabel.",
  },
];

export function ReactorBuilder({
  onDone,
  lockType,
  onKeep,
}: {
  onDone: (plant: PlantDesign) => void;
  /** Once Unit 1 is built, a rebuild keeps its type. Power, flow and fuel can still change. */
  lockType?: PlantType;
  /** Leaves a rebuild and keeps the signed design. */
  onKeep?: () => void;
}) {
  const [i, setI] = useState(0);
  const [plant, setPlant] = useState<PlantDesign>(withTypeDefaults(DEFAULT_PLANT, lockType ?? "pwr"));
  const sheet = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setI(n);
    sheet.current?.scrollTo(0, 0);
  };

  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const line = i === 1 ? typeLine(plant.type) : i === 3 ? dtHoldLine(plant.type) : i === 4 ? fuelPriyaLine(plant.type) : i === 5 ? scalePriyaLine() : step.priya;

  const lead = (
    <>
              <h2 className="teach-title">{step.title}</h2>
              <div className="mt-3">
                <TeachPriya line={line} size={64} />
              </div>

              {i === 1 && (
                <>
                  <p className="teach-kicker mt-4">Pick the plant. Each card shows its whole loop.</p>
                  <Picker
                    value={plant.type}
                    locked={Boolean(lockType)}
                    onChange={(type) => {
                      if (!lockType) setPlant(withTypeDefaults(plant, type as PlantType));
                    }}
                    options={[
                      { id: "pwr", label: "PWR", note: "CRDMs on top. Liquid primary ~16 MPa. Steam generator. Pressurizer." },
                      { id: "bwr", label: "BWR", note: "Boils in the vessel. Rods from below. Steam to turbine. No SG. ~7 MPa." },
                      { id: "pebble", label: "Pebble / TRISO", note: "Helium courier ~7 MPa. Packed pebbles, graphite reflector, TRISO onion." },
                      { id: "msr", label: "MSR / salt", note: "Fuel dissolved in salt. Graphite channels. Freeze plug / drain tank. Near-atm." },
                    ].map((o) => (o.id === plant.type ? { ...o, label: `${o.label} — this site` } : o))}
                  />
                  {lockType ? (
                    <p className="mt-3 text-fg" data-testid="type-locked">
                      Unit 1 is built. The type stays.
                    </p>
                  ) : null}
                </>
              )}
              {i === 2 && (
                <Picker
                  value={String(plant.powerMW)}
                  onChange={(v) => setPlant({ ...plant, powerMW: Number(v) })}
                  options={[
                    { id: "900", label: "900 MWe", note: "Quieter core. More margin." },
                    { id: "1100", label: plant.type === "pebble" ? "1,100 MWe" : "1,100 MWe — this site", note: "The number on the stack." },
                    { id: "1300", label: "1,300 MWe", note: "More heat. Same law." },
                  ]}
                />
              )}
              {i === 3 && (
                <div className="ps-panel mt-4 space-y-4">
                  <label className="block text-muted">
                    Core ΔT {plant.dT} °C
                    <input
                      type="range"
                      min={plant.type === "bwr" ? 6 : plant.type === "pebble" ? 400 : plant.type === "msr" ? 30 : 24}
                      max={plant.type === "bwr" ? 16 : plant.type === "pebble" ? 550 : plant.type === "msr" ? 90 : 40}
                      value={plant.dT}
                      onChange={(e) => setPlant({ ...plant, dT: Number(e.target.value) })}
                      className="mt-1 block w-full"
                    />
                  </label>
                  <label className="block text-muted">
                    Primary flow {plant.flow}%
                    <input
                      type="range"
                      min={70}
                      max={120}
                      value={plant.flow}
                      onChange={(e) => setPlant({ ...plant, flow: Number(e.target.value) })}
                      className="mt-1 block w-full"
                    />
                  </label>
                </div>
              )}
              {i === 4 && (
                <Picker
                  value={String(plant.enrich)}
                  onChange={(v) => setPlant({ ...plant, enrich: Number(v) })}
                  options={[
                    { id: "3.5", label: "3.5% U-235", note: "Softer flux. Longer shuffle later." },
                    { id: "4.5", label: plant.type === "pebble" ? "4.5%" : "4.5% — this site", note: "The number Priya already loves." },
                    { id: "5", label: "5.0%", note: "Peak will shout if you stack it in the middle." },
                    { id: "8.5", label: plant.type === "pebble" ? "8.5% — this site" : "8.5% — pebble typical", note: "TRISO teaching default." },
                  ]}
                />
              )}
              {i === 5 && (
                <label className="ps-panel mt-4 block text-muted">
                  Classroom burnup {plant.burnupMWd_kg} MWd/kgU
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={plant.burnupMWd_kg}
                    onChange={(e) => setPlant({ ...plant, burnupMWd_kg: Number(e.target.value) })}
                    className="mt-1 block w-full"
                  />
                </label>
              )}
              {i === 6 && <p className="mt-4 text-good">{plantTitle(plant)}</p>}
    </>
  );
  const side = (
    <>
      <DesignCore type={plant.type} className="h-64" />
      <div className="mt-3">
        <PlantHud plant={plant} brief={i > 1} />
      </div>
    </>
  );

  return (
    <div className="plant-screen ps-cq absolute inset-0 z-30 flex flex-col" data-testid="reactor-builder">
      <div ref={sheet} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-6 pt-4">
        <div className="mx-auto w-full max-w-[88rem]">
          <TeachMeta>
            UNIT 1 · PRIYA · {i + 1}/{STEPS.length} · teaching only
          </TeachMeta>
          <div className="mt-2 flex gap-1" aria-hidden>
            {STEPS.map((_, n) => (
              <span key={n} className={"h-2 w-6 " + (n <= i ? "bg-good" : "bg-border")} />
            ))}
          </div>

          {i >= 2 ? (
            <NuclearDesk plant={plant} onChange={setPlant} compact={i < 5} showExport={i >= 5} hideCode lead={lead} side={side} />
          ) : (
            <div className="ps-grid ps-main mt-4">
              <div className="min-w-0">{lead}</div>
              <div className="min-w-0">{side}</div>
            </div>
          )}
          {i >= 5 ? <OpenMCPane plant={plant} tall /> : null}
        </div>
      </div>
      <div className="shrink-0 border-t border-border bg-bg-elevated px-4 py-2" data-testid="builder-foot">
        <div className="mx-auto w-full max-w-[88rem]">
          <Nav i={i} last={last} plant={plant} onBack={() => go(i - 1)} onNext={() => go(i + 1)} onDone={onDone} onKeep={onKeep} />
        </div>
      </div>
    </div>
  );
}

function Nav({
  i,
  last,
  plant,
  onBack,
  onNext,
  onDone,
  onKeep,
}: {
  i: number;
  last: boolean;
  plant: PlantDesign;
  onBack: () => void;
  onNext: () => void;
  onDone: (plant: PlantDesign) => void;
  onKeep?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {i > 0 && (
        <button type="button" className="btn-ghost" onClick={onBack}>
          Back
        </button>
      )}
      {last ? (
        <>
          <button
            type="button"
            className="btn-primary"
            disabled={(() => { const k = computeKeff(plant).kCore; return k > 1.05 || k < 0.95; })()}
            onClick={() => onDone(plant)}
          >
            Sign the unit
          </button>
          {(() => { const k = computeKeff(plant).kCore; return k > 1.05 || k < 0.95; })() && (
            <span className="text-muted">The desk does not sign this yet. Go back and change the fuel or the reflector.</span>
          )}
        </>
      ) : (
        <button type="button" className="btn-primary" data-testid="builder-continue" onClick={onNext}>
          Continue
        </button>
      )}
      {onKeep ? (
        <button type="button" className="btn-ghost ml-auto" data-testid="design-keep" onClick={onKeep}>
          Keep the design
        </button>
      ) : null}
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
