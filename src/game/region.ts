/**
 * Where the game is: Pennsylvania. Unit 1 and Lake Master are made up. The state around them is real, so its weather,
 * its daylight and its background radiation are real figures with sources. One place for all of them.
 * public/data/background.json carries the same dose numbers; scripts/region.test.mjs keeps the two the same.
 */
import type { Cite } from "./academy/refs";
import type { Season } from "./parlorOS";

export const REGION = "Pennsylvania";

/** Background dose from the sky and the ground, mrem a year, indoors. */
export const GROUND = {
  pa: { cosmic: 27.2, terrestrial: 23.2, total: 50.4 },
  us: { cosmic: 29.5, terrestrial: 26.6 },
  cites: [
    { ref: "STATEDOSE", page: "Table A-1, p. A-3" },
    { ref: "STATEDOSE", page: "Table 1, p. 4" },
  ] as Cite[],
};

export const RADON = {
  /** Share of Pennsylvania homes over the EPA action level. */
  homesOver: 40,
  actionPci: 4,
  usAveragePci: 1.3,
  cites: [{ ref: "PARADON", page: "Radon in the Home" }] as Cite[],
  usCites: [{ ref: "PAHEALTH", page: "the flyer" }] as Cite[],
};

export const PLANTS: { name: string; units: number; type: "PWR" | "BWR"; water: string }[] = [
  { name: "Beaver Valley", units: 2, type: "PWR", water: "Ohio River" },
  { name: "Limerick", units: 2, type: "BWR", water: "Schuylkill River" },
  { name: "Peach Bottom", units: 2, type: "BWR", water: "Susquehanna River" },
  { name: "Susquehanna", units: 2, type: "BWR", water: "Susquehanna River" },
];

export type SeasonFacts = {
  /** The month that stands for the season. */
  month: string;
  high: number;
  low: number;
  /** Inches of snow in that month. */
  snow: number;
  /** Minutes after midnight on the 15th, worked out for Harrisburg's airport. Daylight time in spring, summer and fall. */
  sunrise: number;
  sunset: number;
};

/** Harrisburg, the state capital, in the middle of each season. */
export const SEASON_PA: Record<Season, SeasonFacts> = {
  spring: { month: "April", high: 64, low: 43, snow: 0.4, sunrise: 390, sunset: 1184 },
  summer: { month: "July", high: 87, low: 68, snow: 0, sunrise: 349, sunset: 1236 },
  fall: { month: "October", high: 66, low: 46, snow: 0.2, sunrise: 436, sunset: 1109 },
  winter: { month: "January", high: 39, low: 23, snow: 9.1, sunrise: 448, sunset: 1024 },
};
export const CLIMATE_CITES: Cite[] = [{ ref: "PACLIMATE", page: "Harrisburg table" }];

const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;

/** One line about the season as Pennsylvania has it. */
export function seasonLine(s: Season): string {
  const f = SEASON_PA[s];
  const snow = f.snow >= 1 ? ` About ${Math.round(f.snow)} inches of snow.` : "";
  return `${f.month} in Harrisburg, ${REGION}: ${f.high} °F by day, ${f.low} °F at night.${snow} Sun up ${clock(f.sunrise)}, down ${clock(f.sunset)}.`;
}
