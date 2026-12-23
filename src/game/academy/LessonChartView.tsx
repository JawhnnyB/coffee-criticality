"use client";

/** The real chart beside an Academy lesson. Each one is a finished OpenMC run, for the reader's own plant where it has one. */
import { useState } from "react";
import { FateChart, HillChart, HoldChart, Pieces } from "../neutrons/NeutronLife";
import { LIFE } from "../neutrons/life";
import type { Kind } from "../neutrons/model";
import { HeatScale, LineChart, PowerMap } from "../screens";
import { SpectraDiagram } from "./Diagrams";
import type { LessonChart } from "./lessons";
import { CURVES } from "./openmcCurves";

function MapPart({ kind }: { kind: Kind }) {
  const [spot, setSpot] = useState("Point at a piece, or tap it, to read its power.");
  return (
    <>
      <PowerMap kind={kind} state={kind === "pebble" ? 5 : 0} onRead={setSpot} testId="lesson-map" max={300} />
      <HeatScale />
      <p className="ps-note" aria-live="polite">{spot}</p>
    </>
  );
}

export function LessonChartView({ chart, kind }: { chart: LessonChart; kind: Kind }) {
  if (chart === "hold") return <HoldChart kind={kind} testId="lesson-hold" />;
  if (chart === "enrich")
    return (
      <>
        <LineChart pts={CURVES.pwr.enrich} xLabel="uranium-235, %" yLabel="k" mark={{ v: 1, text: "k = 1" }} height={190} label="k of one PWR assembly against its enrichment" testId="lesson-enrich" />
        <p className="ps-note">One PWR assembly with mirrors around it, 975 ppm of boron.</p>
      </>
    );
  if (chart === "hill") return <HillChart kind={kind} />;
  if (chart === "ladder") return <Pieces kind={kind} />;
  if (chart === "spectra") return <SpectraDiagram />;
  if (chart === "map") return <MapPart kind={kind} />;
  // Only the pebble bed's neutrons have been counted one by one so far, so it stands in for all four and says so.
  const own = LIFE[kind] ? kind : "pebble";
  return (
    <>
      {own !== kind ? <p className="ps-note">This is our pebble bed. Your plant&apos;s neutrons have not been counted yet.</p> : null}
      <FateChart kind={own} runs={Object.entries(LIFE[own] ?? {})} />
    </>
  );
}
