"use client";

import { linearHeat, pressureMPa, type PlantDesign, type PlantType } from "./plant";
import { PlantCutaway } from "./PlantCutaway";
import { TeachReadout } from "./TeachFrame";

const COPY: Record<PlantType, string> = {
  pwr: "Hot core is Cherenkov blue. Cool core is stainless. Pipes are pipes.",
  bwr: "Boils in the vessel. Separators and dryer above. Steam to the turbine — no SG. Rods from below. ~7 MPa.",
  pebble: "Helium down through a packed pebble bed. Graphite reflector. TRISO is the onion. Pebbles recirculate.",
  msr: "Fuel is the salt in graphite channels. Pump, heat exchanger, freeze plug, drain tank. Near-atm. Xenon leaves in the off-gas.",
};

const LEGEND: Record<PlantType, string[]> = {
  pwr: ["CRDMs on the head", "Hot leg → steam generator", "Cold leg · downcomer", "~16 MPa liquid"],
  bwr: ["Boils in the vessel", "Rods from below", "No steam generator", "~7 MPa"],
  pebble: ["Helium courier", "Packed pebbles", "Graphite reflector", "TRISO onion"],
  msr: ["Fuel is the salt", "Graphite channels", "Freeze plug / drain", "Near-atm"],
};

/** The plant on this panel is the one the player picked, so it is always this site. */
const SITE: Record<PlantType, string> = {
  pwr: "PWR — this site",
  bwr: "BWR — this site",
  pebble: "Pebble / TRISO — this site",
  msr: "MSR / salt — this site",
};

/** Classroom: ΔT in the hold band means the core is making heat. */
export function coreIsHot(plant: PlantDesign) {
  if (plant.type === "bwr") return plant.dT >= 8;
  if (plant.type === "pebble") return plant.dT >= 120;
  if (plant.type === "msr") return plant.dT >= 35;
  return plant.dT >= 22 && plant.flow >= 70;
}

export function cutawayStill(type: PlantType, hot = true) {
  if (type === "pwr") return "/art/gen/stills/plate_pwr.png?v=loops";
  if (type === "bwr") return "/art/gen/stills/plate_bwr.png?v=loops";
  if (type === "pebble") return "/art/gen/stills/plate_pebble.png?v=loops";
  return "/art/gen/stills/plate_msr.png?v=loops";
}

export function cutawayVideo(type: PlantType, hot = true) {
  if (type === "pwr" && !hot) return "/art/gen/video/pwr_cool.mp4?v=cherenkov";
  return `/art/gen/video/${type}.mp4?v=cherenkov`;
}

export function CutawayLoop({
  type,
  hot = true,
  className = "w-full",
}: {
  type: PlantType;
  hot?: boolean;
  className?: string;
}) {
  // Painted live from plantLoops.ts: the loops, the flow, and Cherenkov blue where it is real.
  return <PlantCutaway kind={type} hot={hot} className={className} />;
}

/** `brief` leaves out the lesson under the drawing, for places that have the drawing beside something else. */
export function PlantHud({ plant, brief = false }: { plant: PlantDesign; brief?: boolean }) {
  const p = pressureMPa(plant);
  const q = linearHeat(plant);
  const hot = coreIsHot(plant);
  return (
    <div className="teach-ink" data-testid="plant-hud">
      <p className="teach-kicker">This site · {SITE[plant.type]} · teaching only</p>
      <CutawayLoop type={plant.type} hot={hot} className="mt-2 w-full" />
      <div className="mt-3 grid grid-cols-4 gap-2 max-[520px]:grid-cols-2">
        <TeachReadout k="ΔT" v={`${plant.dT} °C`} />
        <TeachReadout k="Flow" v={`${plant.flow} %`} />
        <TeachReadout k="P" v={`${p.toFixed(1)} MPa`} />
        <TeachReadout
          k={plant.type === "pebble" || plant.type === "msr" ? "q" : "q′"}
          v={`${q}${plant.type === "pwr" || plant.type === "bwr" ? " kW/m" : ""}`}
        />
      </div>
      {brief ? null : (
        <>
          <p className="teach-kicker mt-3" data-testid="why-drawing">Why this drawing</p>
          <ul className="mt-1 space-y-0.5 text-fg">
            {LEGEND[plant.type].map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>
          <p className="mt-2 text-muted" data-testid="why-drawing-body">
            {plant.type === "pwr" ? (hot ? "At power: Cherenkov blue (light from radiation, not heat). " : "Shut down: fuel still glows faintly from decay. ") : null}
            {COPY[plant.type]}
          </p>
        </>
      )}
    </div>
  );
}
