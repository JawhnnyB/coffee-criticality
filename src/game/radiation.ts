/**
 * The Radiation app's figures. Pure data and arithmetic, so node can test it: every figure names its source, and the
 * sliders use only the textbook halving and spreading laws. Wording is AI-drafted (docs/ai-content.md).
 */
import type { Cite } from "./academy/refs";
import { GROUND, PLANTS, RADON, REGION } from "./region";

export type RadFact = { label: string; value: string; note?: string; cites: Cite[] };

export const UNITS: RadFact[] = [
  { label: "Activity: how often atoms decay", value: "1 becquerel (Bq) = 1 decay a second", note: "The older unit, 1 curie (Ci), is 37 billion decays a second.", cites: [{ ref: "EPAUNITS", page: "Radioactivity" }] },
  { label: "Absorbed dose: energy left in each kilogram", value: "1 gray (Gy) = 1 joule per kilogram = 100 rad", cites: [{ ref: "EPAUNITS", page: "Absorbed Dose" }] },
  { label: "Effective dose: that energy, weighted for harm", value: "1 sievert (Sv) = 100 rem", note: "US plants count in millirem: 1 mrem is a thousandth of a rem, or 0.01 mSv.", cites: [{ ref: "EPAUNITS", page: "Effective Dose" }] },
];

/** Half-lives as printed in the Oak Ridge table, with the seconds used for the slider. */
export const HALF_LIVES: { id: string; name: string; print: string; seconds: number; where: string }[] = [
  { id: "xe135", name: "Xenon-135", print: "9.14 hours", seconds: 9.14 * 3600, where: "The neutron eater that builds up after a trip" },
  { id: "i131", name: "Iodine-131", print: "8.02 days", seconds: 8.02 * 86400, where: "Made by fission" },
  { id: "co60", name: "Cobalt-60", print: "5.271 years", seconds: 5.271 * 31557600, where: "Steel wear that passed through the core" },
  { id: "h3", name: "Tritium", print: "12.32 years", seconds: 12.32 * 31557600, where: "Hydrogen with two extra neutrons" },
  { id: "sr90", name: "Strontium-90", print: "28.79 years", seconds: 28.79 * 31557600, where: "Made by fission" },
  { id: "cs137", name: "Cesium-137", print: "30.167 years", seconds: 30.167 * 31557600, where: "Made by fission" },
  { id: "pu239", name: "Plutonium-239", print: "24,110 years", seconds: 24110 * 31557600, where: "Uranium-238 that caught a neutron" },
  { id: "u235", name: "Uranium-235", print: "704 million years", seconds: 7.04e8 * 31557600, where: "The fuel" },
];
export const HALF_LIFE_CITES: Cite[] = [{ ref: "OAKRIDGE", page: "Table E.1, p. E-62" }];

export const STOPS: RadFact[] = [
  { label: "Alpha", value: "A sheet of paper", note: "It cannot get through dead skin. It does harm if it is breathed in or swallowed.", cites: [{ ref: "NRCTYPES", page: "alpha" }, { ref: "EPABASICS", page: "Alpha Particles" }] },
  { label: "Beta", value: "Clothing, or a thin sheet of aluminum", note: "Some can burn skin.", cites: [{ ref: "EPABASICS", page: "Beta Particles" }] },
  { label: "Gamma", value: "Inches of lead, or feet of concrete", cites: [{ ref: "EPABASICS", page: "Gamma Rays" }] },
  { label: "Neutrons", value: "A lot of water, or anything made of light atoms", note: "The water around a core does this job, as well as cooling it.", cites: [{ ref: "NRCTYPES", page: "neutrons" }] },
];

export type Shield = "concrete" | "steel" | "lead";
/** Centimetres that halve the gamma rays (half-value layers), and that cut them to a tenth. */
export const LAYERS: Record<"cs137" | "co60", { name: string; half: Record<Shield, number>; tenth: Record<Shield, number> }> = {
  cs137: { name: "Cesium-137", half: { concrete: 4.8, steel: 1.6, lead: 0.65 }, tenth: { concrete: 15.7, steel: 5.3, lead: 2.1 } },
  co60: { name: "Cobalt-60", half: { concrete: 6.6, steel: 2.1, lead: 1.2 }, tenth: { concrete: 20.8, steel: 6.9, lead: 4.0 } },
};
export const LAYER_CITES: Cite[] = [{ ref: "OSHAHVL", page: "the table" }];

/** Each half-value layer halves what is left. */
export const through = (cm: number, half: number) => 0.5 ** (cm / half);
/** What is left after so many half-lives. */
export const left = (halfLives: number) => 0.5 ** halfLives;
/** Dose near a small source: rate at one metre, spread over a sphere, for so many minutes. */
export const doseNear = (rateAt1m: number, metres: number, minutes: number) => (rateAt1m / (metres * metres)) * (minutes / 60);

/** For the scale of doses, mrem. `limit` marks a legal limit rather than something people get. */
export const DOSES: { label: string; mrem: number; limit?: boolean; cites: Cite[] }[] = [
  { label: "Extra for people near Three Mile Island in the 1979 accident (average)", mrem: 1, cites: [{ ref: "TMI", page: "Health Effects" }] },
  { label: "Dental x-ray", mrem: 1.5, cites: [{ ref: "NRCDOSES", page: "Medical Procedure Doses" }] },
  { label: "Chest x-ray", mrem: 10, cites: [{ ref: "NRCDOSES", page: "Medical Procedure Doses" }] },
  { label: `A year of ${REGION}'s sky and ground`, mrem: GROUND.pa.total, cites: [GROUND.cites[0]] },
  { label: "Limit for the public from a plant, a year", mrem: 100, limit: true, cites: [{ ref: "CFR20", page: "§20.1301" }] },
  { label: "CT scan of the head", mrem: 200, cites: [{ ref: "NRCDOSES", page: "Medical Procedure Doses" }] },
  { label: "A year of radon, average American", mrem: 228, cites: [{ ref: "OAKRIDGE", page: "p. E-66" }] },
  { label: "A year of everything, average American", mrem: 620, cites: [{ ref: "NRCDOSES", page: "the summary" }] },
  { label: "CT scan of the whole body", mrem: 1000, cites: [{ ref: "NRCDOSES", page: "Medical Procedure Doses" }] },
  { label: "Limit for a plant worker, a year", mrem: 5000, limit: true, cites: [{ ref: "CFR20", page: "§20.1201" }] },
];

export const SIGNS: RadFact[] = [
  { label: "Radiation area", value: "More than 5 mrem in an hour, 30 cm away", cites: [{ ref: "CFR20", page: "§20.1003" }] },
  { label: "High radiation area", value: "More than 100 mrem in an hour, 30 cm away", cites: [{ ref: "CFR20", page: "§20.1003" }] },
  { label: "Very high radiation area", value: "More than 500 rad in an hour, 1 meter away", cites: [{ ref: "CFR20", page: "§20.1003" }] },
];

export const CONTAMINATION: RadFact[] = [
  { label: "Exposed", value: "The rays reached you", note: "An x-ray exposes you. You walk out with nothing on you, and you are not radioactive.", cites: [{ ref: "CDCCONTAM", page: "Radiation Exposure" }] },
  { label: "Contaminated, outside", value: "Radioactive stuff is on your skin, hair or clothes", note: "It keeps exposing you until it comes off. That is what the frisk at the exit looks for.", cites: [{ ref: "CDCCONTAM", page: "External Contamination" }] },
  { label: "Contaminated, inside", value: "You breathed it, swallowed it, or it got in a cut", note: "No food or drink past the line.", cites: [{ ref: "CDCCONTAM", page: "Internal Contamination" }] },
];

export const REGION_FACTS: RadFact[] = [
  { label: "From the sky", value: `${GROUND.pa.cosmic} mrem a year`, cites: [GROUND.cites[0]] },
  { label: "From the ground", value: `${GROUND.pa.terrestrial} mrem a year`, cites: [GROUND.cites[0]] },
  { label: "The US average for the same two", value: `${GROUND.us.cosmic} and ${GROUND.us.terrestrial} mrem a year`, cites: [GROUND.cites[1]] },
  { label: "Radon indoors", value: `About ${RADON.homesOver}% of homes are over ${RADON.actionPci} pCi/L`, note: "That is the level where the EPA says to fix the house. It gathers in basements, and only a test kit can tell you.", cites: RADON.cites },
  { label: "Radon in the average US home", value: `${RADON.usAveragePci} pCi/L`, cites: RADON.usCites },
  { label: "Reactors running", value: `${PLANTS.reduce((n, p) => n + p.units, 0)} at ${PLANTS.length} plants`, note: PLANTS.map((p) => `${p.name} (${p.units} ${p.type}s)`).join(", ") + ".", cites: [{ ref: "PAPLANTS", page: "the list" }] },
  { label: "Three Mile Island Unit 2, 28 March 1979", value: "About 1 mrem extra, on average, to 2 million people nearby", note: "Part of the core melted. The most anyone at the fence could have had was under 100 mrem on top of the usual.", cites: [{ ref: "TMI", page: "Health Effects" }] },
];

/** Every figure above, for the Browser's source pages and the tests. */
export const ALL_FACTS: RadFact[] = [
  ...UNITS,
  ...HALF_LIVES.map((h) => ({ label: `${h.name}, half-life`, value: h.print, cites: HALF_LIFE_CITES })),
  ...STOPS,
  ...(["cs137", "co60"] as const).map((k) => ({ label: `${LAYERS[k].name}, half-value layer`, value: `${LAYERS[k].half.concrete} cm concrete, ${LAYERS[k].half.steel} cm steel, ${LAYERS[k].half.lead} cm lead`, cites: LAYER_CITES })),
  ...DOSES.map((d) => ({ label: d.label, value: `${d.mrem.toLocaleString("en-US")} mrem`, cites: d.cites })),
  ...SIGNS,
  ...CONTAMINATION,
  ...REGION_FACTS,
];
