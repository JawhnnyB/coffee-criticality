"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { CoreScreen } from "./neutrons/NeutronLife";
import { holdIndex, KNOB, START } from "./neutrons/model";
import { downloadOpenMC } from "./openmcExport";
import { PlantHud } from "./PlantHud";
import { TeachMeta, TeachPriya, TYPE_PICTURE } from "./TeachFrame";
import { SafetyPage } from "./safety/SafetyPage";
import { typeLine, dtHoldLine } from "./siteText";
import { dTAt, FLOW, flowAt, heatEffect, HEAT_SOURCE, inBand, linked } from "./heatLink";
import { COEFF } from "./plantModel/model";
import {
  DEFAULT_PLANT,
  DT_BAND,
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
 *
 * On a Friday (`running`) all four reactors are open, whichever one you picked in Monday's letter (26 December 2026; it
 * used to skip the page and lock the type without saying so). Signing a different one doesn't swap the reactor under your
 * feet: it waits in `plant.next` and Unit 1 changes over when the week does (GameApp, `changeOver`).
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
  running,
  opening,
}: {
  onDone: (plant: PlantDesign) => void;
  /** Once Unit 1 is built, a rebuild keeps its type. Power, flow and fuel can still change. */
  lockType?: PlantType;
  /** Leaves a rebuild and keeps the signed design. */
  onKeep?: () => void;
  keepLabel?: string;
  /** Friday, beside the vessel: the reactor you've been running all week. Its card says so, and it's the one picked first. */
  running?: PlantType;
  /** What Priya says on the first page then. */
  opening?: string;
}) {
  const [i, setI] = useState(0);
  const [plant, setPlant] = useState<PlantDesign>(linked(withTypeDefaults(DEFAULT_PLANT, lockType ?? running ?? "pwr")));
  const [at, setAt] = useState<Partial<Record<PlantType, number>>>({});
  const [safety, setSafety] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setI(n);
    sheet.current?.scrollTo(0, 0);
  };

  const STEPS = ALL_STEPS;
  const step = STEPS[i];
  const kind = plant.type;
  const set = at[kind] ?? START[kind];
  const holds = set === holdIndex(kind);
  const design = { ...plant, setting: KNOB[kind].pts[set][0] };
  const line = step.id === "plant" ? opening ?? typeLine(kind) : step.id === "heat" ? dtHoldLine(kind) : step.priya;
  const other = running && running !== kind ? running : null;
  const warm = inBand(plant);
  const [dtLo, dtHi] = [Math.ceil(dTAt({ ...plant, flow: FLOW.hi })), Math.floor(dTAt({ ...plant, flow: FLOW.lo }))];

  const lead = (
    <>
      <h2 className="teach-title">{step.id === "plant" && running ? "Which reactor?" : step.title}</h2>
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
              if (!lockType) setPlant(linked(withTypeDefaults(plant, type as PlantType)));
            }}
            across={!!running}
            tag={running ? { id: running, text: "Running now" } : undefined}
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
                <button key={mw} type="button" className="ps-tab" aria-pressed={plant.powerMW === mw} data-testid={`power-${mw}`} onClick={() => setPlant(linked({ ...plant, powerMW: mw }))}>
                  {mw.toLocaleString("en-US")} MWe
                </button>
              ))}
            </div>
          </div>
          <label className="block text-muted">
            Coolant flow <span className="text-fg">{plant.flow}%</span>
            <input type="range" min={FLOW.lo} max={FLOW.hi} value={plant.flow} data-testid="heat-flow" onChange={(e) => setPlant(linked({ ...plant, flow: Number(e.target.value) }))} className="mt-1 block w-full" />
          </label>
          <label className="block text-muted">
            Core ΔT <span className="text-fg">{plant.dT} °C</span> <span className={warm ? "text-good" : "text-warn"} data-testid="heat-band">{warm ? "in range" : plant.dT > DT_BAND[kind].hi ? "too hot" : "too cool"}</span>
            <input type="range" min={dtLo} max={dtHi} value={plant.dT} data-testid="heat-dt" onChange={(e) => { const dT = Number(e.target.value); setPlant({ ...plant, dT, flow: flowAt(kind, plant.powerMW, dT) }); }} className="mt-1 block w-full" />
          </label>
          <p className="ps-note">The power is fixed, so these two move together. Less flow, more ΔT.</p>
        </div>
      )}
      {step.id === "core" && <p className="ps-note" data-testid="core-fixed-heat">Every run here was made at one set of temperatures, so your heat page doesn’t move these points.</p>}
      {step.id === "sign" && (
        <>
          <p className="mt-4 text-good">{plantTitle(plant)}</p>
          <p className="ps-p" data-testid="signed-k">
            {KNOB[kind].name}: {KNOB[kind].pts[set][0]} {KNOB[kind].unit}. k = {KNOB[kind].pts[set][1].toFixed(3)}, from OpenMC.
          </p>
          {other ? (
            <p className="mt-2 text-fg" data-testid="sign-next">
              Unit 1 stays {A[other]} for the rest of this week. When the week changes, it’s {A[kind]}.
            </p>
          ) : null}
          <div className="mt-3">
            <button type="button" className="btn-ghost" data-testid="safety-open" onClick={() => setSafety(true)}>
              Run the safety analysis
            </button>
            <p className="ps-note">Its worst days, worked out for this design, against the NRC’s rules.</p>
          </div>
          <button type="button" className="btn-ghost mt-3" data-testid="openmc-download" onClick={() => downloadOpenMC(design)}>
            Download an OpenMC starter file
          </button>
          <p className="ps-note">A small teaching model you can run yourself. The charts here come from bigger ones, so its k will differ.</p>
        </>
      )}
    </>
  );

  if (safety)
    return (
      <div className="plant-screen absolute inset-0 z-30 overflow-x-hidden overflow-y-auto px-4 pb-6 pt-4" data-testid="builder-safety">
        <div className="mx-auto w-full max-w-[88rem]"><SafetyPage plant={plant} onClose={() => setSafety(false)} /></div>
      </div>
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
          ) : step.id === "plant" && running ? (
            // All four across, so none of them is under the fold.
            <div className="mt-4">{lead}</div>
          ) : (
            <div className="ps-grid ps-main mt-4">
              <div className="min-w-0">{lead}</div>
              <div className="min-w-0">
                {step.id === "heat" ? <HeatAndK plant={plant} /> : null}
                <DesignCore type={kind} className={step.id === "heat" ? "mt-3 h-64" : "h-64"} />
                {step.id === "heat" ? null : (
                  <div className="mt-3">
                    <PlantHud plant={plant} brief />
                  </div>
                )}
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
            <button type="button" className="btn-primary" data-testid="builder-continue" disabled={(step.id === "core" && !holds) || (step.id === "heat" && !warm)} onClick={() => go(i + 1)}>
              Continue
            </button>
          )}
          {step.id === "core" && !holds ? (
            <span className="min-w-0 flex-1 basis-40 text-[13px] leading-snug text-muted" data-testid="builder-why">Find the stop closest to k = 1.</span>
          ) : step.id === "heat" && !warm ? (
            <span className="min-w-0 flex-1 basis-40 text-[13px] leading-snug text-muted" data-testid="builder-why">Priya wants ΔT between {DT_BAND[kind].lo} and {DT_BAND[kind].hi} °C.</span>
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

/** The four, the way you'd say them in a sentence. */
const A: Record<PlantType, string> = { pwr: "a PWR", bwr: "a BWR", pebble: "a pebble bed", msr: "a molten salt reactor" };

/** Why k goes down when the coolant runs warmer, and up when it runs cooler, in each reactor's own terms. */
const WHY: Record<PlantType, [down: (n: string, was: string) => string, up: (n: string, was: string) => string]> = {
  pwr: [(n) => `The water is ${n} °C warmer on average. Warm water is thinner, so it slows fewer neutrons down.`, (n) => `The water is ${n} °C cooler on average. Cool water is denser, so it slows more neutrons down.`],
  bwr: [(n, was) => `Less flow, more boiling. Steam fills ${n}% of the channels, up from ${was}%, and steam hardly slows a neutron at all.`, (n, was) => `More flow sweeps the bubbles out. Steam fills ${n}% of the channels, down from ${was}%, so there’s more water to slow the neutrons.`],
  pebble: [(n) => `The pebbles run ${n} °C warmer. Warm fuel and warm graphite lose more neutrons.`, (n) => `The pebbles run ${n} °C cooler. Cool fuel and cool graphite lose fewer neutrons.`],
  msr: [(n) => `The salt is ${n} °C warmer on average. It swells, so there’s less fuel in between the graphite.`, (n) => `The salt is ${n} °C cooler on average. It shrinks, so there’s more fuel in between the graphite.`],
};
const FIX: Record<Exclude<PlantType, "pwr">, [down: string, up: string]> = {
  bwr: ["Blades a little further out takes it back.", "Blades a little further in takes it back."],
  pebble: ["Rods a little further out takes it back.", "Rods a little further in takes it back."],
  msr: ["Rods a little further out takes it back.", "Rods a little further in takes it back."],
};

/** What the heat does to k: a change against full flow, from each reactor's own sourced coefficient (heatLink.ts). */
function HeatAndK({ plant }: { plant: PlantDesign }) {
  const kind = plant.type, e = heatEffect(plant), pcm = Math.round(e.pcm), still = Math.abs(pcm) < 5, up = pcm > 0;
  const boils = e.steam !== undefined;
  const words = WHY[kind][up ? 1 : 0];
  const why = boils ? words(e.steam!.toFixed(0), e.steamFull!.toFixed(0)) : words(Math.max(1, Math.abs(Math.round(e.tAvg - e.avgFull))).toString(), "");
  const fix = kind === "pwr" ? `About ${Math.round(Math.abs(e.pcm / COEFF.boronPcmPpm))} ppm ${up ? "more" : "less"} boron takes it back.` : FIX[kind][up ? 1 : 0];
  // In at the left, out at the right; the mark is the average (or the steam), and the faint one is where it sits at full flow.
  const lo = e.tIn, hi = lo + dTAt({ ...plant, flow: FLOW.lo }), pct = (x: number) => `${Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100)).toFixed(1)}%`;
  const bar = boils ? { end: "100%", now: `${e.steam!.toFixed(1)}%`, full: `${e.steamFull!.toFixed(1)}%` } : { end: pct(e.tOut), now: pct(e.tAvg), full: pct(e.avgFull) };
  return (
    <div className="ps-panel" data-testid="heat-k">
      <p className="text-muted">What that does to k</p>
      <p className={"mt-1 text-[18px] leading-snug " + (still ? "text-fg" : up ? "text-good" : "text-warn")} data-testid="heat-k-line">
        {still ? "k stays where it is." : `k goes ${up ? "up" : "down"} by about ${(Math.abs(pcm) / 1e5).toFixed(4)} (${Math.abs(pcm).toLocaleString("en-US")} pcm).`}
      </p>
      <div className="relative mt-3 h-4 border border-border bg-bg" aria-hidden>
        <span className="absolute inset-y-0 left-0" style={{ width: bar.end, background: boils ? "#3d6a86" : "linear-gradient(90deg, #3d6a86, #c4583a)" }} />
        {boils ? <span className="absolute inset-y-0 left-0" style={{ width: bar.now, background: "#dfe9ec" }} /> : null}
        <span className="absolute -inset-y-1 w-0.5 bg-muted opacity-70" style={{ left: bar.full }} />
        <span className="absolute -inset-y-1.5 w-1 bg-fg" style={{ left: `calc(${bar.now} - 2px)` }} />
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-[14px] text-muted">
        <span>In <span className="text-fg">{Math.round(e.tIn)} °C</span></span>
        {boils ? <span>Steam in the core <span className="text-fg">{e.steam!.toFixed(0)}%</span></span> : <span>Average <span className="text-fg">{Math.round(e.tAvg)} °C</span></span>}
        <span>Out <span className="text-fg">{Math.round(e.tOut)} °C</span></span>
      </p>
      <p className="mt-2 text-fg" data-testid="heat-k-why">
        {still ? (boils ? "Change the flow, and watch the steam." : "Change the flow, and watch the average.") : `${why} ${fix}`}
      </p>
      <p className="ps-note" data-testid="heat-k-dt">
        {boils ? "k follows the steam, not ΔT by itself." : `k follows the average, not ΔT by itself. It comes in at ${Math.round(e.tIn)} °C either way, so a bigger ΔT is a warmer average.`} Compared with full flow. Source: {HEAT_SOURCE[kind]}. A teaching estimate.
      </p>
    </div>
  );
}

function Picker({
  value,
  onChange,
  options,
  locked = false,
  tag,
  across = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string; note: string }[];
  locked?: boolean;
  tag?: { id: string; text: string };
  /** One row of four where there's room for it. */
  across?: boolean;
}) {
  const pictured = options.every((o) => o.id in TYPE_PICTURE);
  return (
    <div className={"mt-3 grid gap-2 " + (across ? "grid-cols-2 min-[900px]:grid-cols-4" : pictured ? "grid-cols-2" : "grid-cols-1")}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          data-testid={`type-${o.id}`}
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
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span>{o.label}</span>
            {tag?.id === o.id ? <span className="text-[14px] text-accent" data-testid="type-running">{tag.text}</span> : null}
          </div>
          <div className="mt-0.5 text-[13px] leading-snug text-muted">{o.note}</div>
        </button>
      ))}
    </div>
  );
}
