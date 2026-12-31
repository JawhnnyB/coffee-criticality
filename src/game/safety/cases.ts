/**
 * The safety analysis: what the NRC asks a plant to show it can live through, worked for the reactor the player designed.
 *
 * Every case says what happens, why it's asked, which rule it's under, what we got against the limit, and what our sum
 * leaves out. A verdict here is this game's model against the rule's number. It isn't a license. Words are AI-drafted
 * (docs/ai-content.md, 27 December 2026). Rules were read that day and are being rewritten: re-read before changing a limit.
 */
import { OPENMC } from "../academy/openmcResults";
import { COEFF, PLANT } from "../plantModel/model";
import { thermalState, type PlantDesign, type PlantType } from "../plant";
import type { Cite } from "../academy/refs";
import { RUNS } from "./neutronRuns";
import * as P from "./physics";

/** meets: our number is inside the rule's. short: it isn't. open: the rule sets no number. unsure: this model can't answer. */
export type Verdict = "meets" | "short" | "open" | "unsure";
export const VERDICT: Record<Verdict, string> = { meets: "Meets it", short: "Falls short", open: "No number to meet", unsure: "Can't say" };
/** How far to trust it. */
export type Trust = "sum" | "estimate" | "neutrons";
export const TRUST: Record<Trust, string> = {
  sum: "Worked out here, from your design",
  estimate: "A rough estimate, from your design",
  neutrons: "Counted by OpenMC, the same for every design",
};

export type Chart = { pts: readonly (readonly [number, number])[]; x: string; y: string; mark?: { v: number; text: string }; digits: number; note: string };
export type Row = { label: string; got: string; ok?: boolean };
export type Finding = { verdict: Verdict; got: string; limit: string; says: string; chart?: Chart; rows?: Row[] };
export type Case = {
  id: string;
  name: string;
  rule: string;
  trust: Trust;
  what: string;
  why: string;
  /** The rule in plain words, then where it's written. */
  law: string;
  how: string;
  missing: string;
  cites: Cite[];
  /** A change to try on it. */
  tryIt?: string;
  run: (p: PlantDesign, tried: boolean) => Finding;
};

const DNBR = 1.3;
/** What going from no power to full power costs our OpenMC core, pcm (reference/openmc/derived.json, power_defect_pcm). */
const DEFECT = -656;
/** Tech Specs ask a four-loop PWR for about this much, and a BWR for this much, in % Δk/k. */
export const MARGIN_LIMIT = { pwr: 1.3, bwr: 0.38 };
/** Interim limit of 2007, after tests showed the old 280 wasn't safe enough. */
const LIMIT_CAL = 230;
const PCM_LIMIT = MARGIN_LIMIT.pwr * 1000;

export function pointOf(p: PlantDesign): P.Point {
  return { power: p.powerMW / 1100, flow: p.flow / 100, tIn: thermalState(p, { powerPct: 100, flowPct: p.flow }).tCold, p: 15.5 };
}
const mwOf = (p: PlantDesign) => PLANT.coreMW * pointOf(p).power;
const hours = (s: number) => (s < 5400 ? `${Math.round(s / 60)} minutes` : `${(s / 3600).toFixed(s < 36000 ? 1 : 0)} hours`);
const near = (a: number, limit: number) => Math.abs(a - limit) < 0.05 * limit;

/** The strongest thrown-out rod our core can offer, and the rod whose sticking costs the most. */
const most = <T,>(o: Record<string, T>, f: (t: T) => number) => Object.values(o).reduce((a, b) => (f(b) > f(a) ? b : a));
export const worstEject = () => most(RUNS.eject, (e) => e.pcm[0] + 2 * e.pcm[1]);
export const worstStuck = () => most(RUNS.stuck, (e) => e[0] + 2 * e[1]);

/** What's left holding the PWR down after a trip from full power, with the strongest rod stuck out, in pcm. */
export function shutdownMargin() {
  const rods = RUNS.rodsIn[0];
  const stuck = worstStuck()[0] + 2 * worstStuck()[1]; // and the count's own error, against us
  const counted = 0.9 * (rods - stuck); // a tenth off, for what the count could be wrong by
  const cooling = Math.max(-DEFECT, -(COEFF.dopplerPcmK * (PLANT.tFuelFull - 292) + COEFF.modPcmK * 16.5)); // whichever model says it costs more
  const partIn = 100; // bank D is a little way in at full power, so that much is spent
  return { rods, stuck, counted, cooling, partIn, left: counted - cooling - partIn };
}

const PULLS = [1, 2, 4, 8, 15, 30, 60];

const PWR: Case[] = [
  {
    id: "flow", name: "Every pump stops", rule: "GDC 10 and 20", trust: "sum",
    what: "The reactor coolant pumps lose their power while the core is at full power. Their flywheels carry them a while, so the flow takes about 12 seconds to halve. The rods start dropping after a second and a half.",
    why: "The heat outlasts the trip by a few seconds, and the water is already slowing down. If a blanket of steam forms on a fuel rod, its cladding gets hot fast and can fail.",
    law: "Fuel has to stay inside its limits through anything a plant should expect to happen in its life, and the protection has to act on its own.",
    how: "The hottest rod in the core, cut into rings and 24 heights, with the water beside it. We start it 2% high in power, 2.2 °C warm and a little low on pressure. The W-3 formula says how much heat would blanket it. The number is that heat over the heat there is.",
    missing: "Mixing between channels and the pressure going up, which both help. A plant's own pumps and fuel tests.",
    cites: [{ ref: "GDC", page: "Criteria 10 and 20" }, { ref: "WTSM22", page: "pp. 2.2-6 and 2.2-7" }, { ref: "CPFSAR", page: "Table 15.0-4" }],
    run: (p) => {
      const run = P.lossOfFlow(pointOf(p), 7, 0.25);
      const low = run.reduce((a, b) => (b.dnbr < a.dnbr ? b : a));
      const ok = low.dnbr >= DNBR;
      return {
        verdict: ok ? "meets" : "short", got: low.dnbr.toFixed(2), limit: `${DNBR.toFixed(2)} or more`,
        says: ok
          ? `The closest it gets is ${low.dnbr.toFixed(2)}, ${low.t.toFixed(1)} seconds in, before the rods take hold.${near(low.dnbr, DNBR) ? " That's close. A little more flow would buy room." : ""}`
          : `It gets down to ${low.dnbr.toFixed(2)}, ${low.t.toFixed(1)} seconds in. This core is making too much heat for its flow. Turn the power down or the flow up on the heat page.`,
        chart: { pts: run.filter((r) => Number.isInteger(r.t)).map((r) => [r.t, r.dnbr]), x: "seconds after the pumps lose power", y: "Room before steam blankets the hottest rod (DNBR)", mark: { v: DNBR, text: "limit 1.30" }, digits: 2, note: "Above the line is safe." },
      };
    },
  },
  {
    id: "pull", name: "Rods pulled by mistake", rule: "GDC 10, 20 and 25", trust: "sum",
    what: "A fault in the rod controls pulls a bank out at full power, and nobody stops it. It could be fast or slow, so we try seven speeds, with the water pushing back and without.",
    why: "One broken part in the rod controls must not be able to hurt the fuel.",
    law: "The protection system has to keep fuel inside its limits for any single fault in reactivity control, a rod pulled by accident included.",
    how: "Unit 1's own plant model runs each one, with its real trips. A safety analysis lets the high power trip come late, at 118%, so we count the extra. Then the hot channel reads the margin.",
    missing: "Power bunching up around the rods that moved. A licensing analysis adds that.",
    cites: [{ ref: "GDC", page: "Criteria 10, 20 and 25" }, { ref: "WTSM22", page: "pp. 2.2-6 and 2.2-7" }],
    tryIt: "Try it without the ΔT trip",
    run: (p, tried) => {
      const at = pointOf(p);
      const pts = PULLS.map((r) => {
        const a = P.pullRods(at, r, true, { hotTrip: !tried });
        const b = P.pullRods(at, r, false, { hotTrip: !tried });
        return { r, ...(a.least < b.least ? a : b) };
      });
      const low = pts.reduce((a, b) => (b.least < a.least ? b : a));
      const ok = low.least >= DNBR;
      return {
        verdict: ok ? "meets" : "short", got: low.least.toFixed(2), limit: `${DNBR.toFixed(2)} or more`,
        says: ok
          ? tried
            ? `Even without it the worst speed leaves ${low.least.toFixed(2)}.`
            : `The worst speed leaves ${low.least.toFixed(2)}. Fast pulls trip on high power in seconds. Slow ones trip on overtemperature ΔT, whose limit drops as the water warms, so a slow pull can't hide.`
          : tried && low.r <= 4
            ? `Fast pulls still trip in seconds. A slow one slips under the high power trip: at ${low.r} pcm a second the water warms for ${hours(low.t)} first, and the margin gets down to ${low.least.toFixed(2)}. This analysis is why Unit 1 has the ΔT trip.`
            : `At ${low.r} pcm a second the margin gets down to ${low.least.toFixed(2)}. This core makes too much heat for its flow. Turn the power down or the flow up on the heat page.`,
        chart: { pts: pts.map((q, i) => [i, q.least]), x: "speed of the pull, pcm a second", y: "Least room before steam blankets the hottest rod (DNBR)", mark: { v: DNBR, text: "limit 1.30" }, digits: 2, note: "Above the line is safe." },
      };
    },
  },
  {
    id: "eject", name: "A control rod thrown out", rule: "GDC 28", trust: "sum",
    what: "The housing over one control rod breaks. The pressure throws the rod out of the core in a tenth of a second, with the reactor critical and making no heat yet.",
    why: "It's the fastest way to add reactivity to a PWR. Put too much heat into a pellet at once and it can burst into the water, and then the core may not be coolable.",
    law: "Rods can't be worth so much that a reactivity accident breaks the reactor's pressure boundary or spoils the cooling of the core.",
    how: "OpenMC counted what each rod is worth with two banks still in, the worst it could be. The whole core's power then moves together, held back by its own fuel heating up. We follow the hottest spot.",
    missing: "Cladding made brittle by years in the water, which fails far sooner, and the pressure pulse. A licensing analysis solves the core in 3D.",
    cites: [{ ref: "GDC", page: "Criterion 28" }, { ref: "RG1236", page: "pp. 1 to 3" }, { ref: "RIATMI", page: "summary" }],
    run: () => {
      const e = worstEject();
      const go = (pcm: number) => P.ejectRod(pcm, e.hot * P.PEAK.height, { weight: e.weight * P.WEIGHT_UP });
      const ours = go(e.pcm[0] + 2 * e.pcm[1]);
      const pts = [400, 600, 800, 1000, 1200, 1400].map((w) => [w, go(w).peak] as const);
      const ok = ours.peak <= LIMIT_CAL;
      return {
        verdict: ok ? "meets" : "short", got: `${ours.peak.toFixed(0)} cal/g`, limit: `${LIMIT_CAL} cal/g or less`,
        says: `Our strongest rod counts for ${Math.round(e.pcm[0])} pcm. With the count's error added on it's ${ours.dollars.toFixed(2)} dollars. ${ours.dollars < 1
          ? "Under a dollar the core can't run away on prompt neutrons alone, so the power climbs slowly enough for the trip to catch it."
          : "Over a dollar the core is prompt critical. Its own hot fuel stops it before the rods can move."}`,
        chart: { pts, x: "what the rod was worth, pcm", y: "Most heat in the hottest pellet, cal/g", mark: { v: LIMIT_CAL, text: `limit ${LIMIT_CAL}` }, digits: 0, note: `Below the line is safe. One dollar here is 650 pcm.` },
      };
    },
  },
  {
    id: "dilute", name: "Pure water by mistake", rule: "GDC 10 and 26", trust: "sum",
    what: "The reactor is shut down, held there by boron. A valve is lined up wrong, and 120 gallons a minute of pure water goes in.",
    why: "It's slow and quiet, and it can bring a shut-down reactor back to critical with nobody expecting it.",
    law: "There have to be at least 15 minutes between the first alarm and the point where the margin is gone, so people have time to find it. The NRC's review plan asks for that, and for 30 minutes during refueling.",
    how: "We start with only 1.3% holding the reactor down, the least its Tech Specs would allow. The boron thins out as the water swaps. The alarm comes when the counts have doubled, and that's when half the margin has gone. Boron's worth and the critical boron are OpenMC's.",
    missing: "Water that doesn't mix. A slug of pure water reaching the core at once is a different and faster accident.",
    cites: [{ ref: "IN9332", page: "the whole notice" }, { ref: "OPENMC_RUN", page: "derived.json" }, { ref: "GDC", page: "Criterion 26" }],
    run: () => {
      const d = (waterKg?: number) => P.dilution({ marginPcm: PCM_LIMIT, criticalPpm: OPENMC.pwr.criticalBoronPpm.v, worthPcmPpm: -OPENMC.pwr.boronWorthPcmPerPpm.v, waterKg });
      const full = d();
      const low = d(90000);
      const min = (s: number) => `${Math.floor(s / 60)} min`;
      return {
        verdict: full.left >= 900 ? "meets" : "short", got: min(full.left), limit: "15 min or more",
        says: `With the loops full there are ${Math.floor(full.left / 60)} minutes from the alarm. With them drained down for an outage there's a third of the water, and only ${Math.floor(low.left / 60)}. That's why plants lock the pure water valves shut before they drain.`,
        rows: [
          { label: "Loops full, from the alarm", got: min(full.left), ok: full.left >= 900 },
          { label: "Loops drained for an outage, from the alarm", got: min(low.left), ok: low.left >= 900 },
        ],
      };
    },
  },
  {
    id: "stuck", name: "The strongest rod sticks", rule: "GDC 26 and 27", trust: "neutrons",
    what: "The reactor trips from full power. Every rod drops but one, and it's the one that matters most.",
    why: "A trip is the last word. It has to work even when a rod doesn't.",
    law: "The rods have to shut the reactor down with room to spare for a stuck one. Each plant's Tech Specs give the number. About 1.3% is usual for a plant like this.",
    how: "OpenMC ran the core with all 53 rods in, then with each kind of rod left out. We take a tenth off the rods' worth, then pay for the core cooling down, which adds reactivity.",
    missing: "The same sum late in a cycle, when cooling down adds more. The runs are a flat slice of the core.",
    cites: [{ ref: "GDC", page: "Criteria 26 and 27" }, { ref: "OPENMC_RUN", page: "tools/openmc/safety" }],
    run: () => {
      const m = shutdownMargin();
      const pc = (x: number) => `${(x / 1000).toFixed(1)}%`;
      return {
        verdict: m.left >= PCM_LIMIT ? "meets" : "short", got: pc(m.left), limit: `${MARGIN_LIMIT.pwr}% or more`,
        says: `The worst rod to lose takes ${pc(m.stuck)} with it. After that and the cooling down there's still ${pc(m.left)} holding the core shut down.`,
        rows: [
          { label: "All 53 rods in", got: pc(m.rods) },
          { label: "The strongest one stuck out", got: `−${pc(m.stuck)}` },
          { label: "A tenth off, in case the count is wrong", got: `−${pc((m.rods - m.stuck) * 0.1)}` },
          { label: "Fuel and water cooling down, and rods already part way in", got: `−${pc(m.cooling + m.partIn)}` },
          { label: "Left over", got: pc(m.left), ok: m.left >= PCM_LIMIT },
        ],
      };
    },
  },
  {
    id: "blackout", name: "All the power is lost", rule: "10 CFR 50.63", trust: "estimate",
    what: "The grid goes, and none of the diesels start. The only pump left for the steam generators runs on their own steam, and the only electricity is in the batteries.",
    why: "A shut-down core still makes heat. With no water it boils its way dry. This is what Fukushima lost.",
    law: "A plant has to ride out a blackout for a set time and recover. The time is worked out for each plant from its diesels and its grid. Four and eight hours are the usual ones.",
    how: "Decay heat from the NRC's own curve, taken 20% high, against the water there is to boil: what's in the steam generators, then a 110,000 gallon storage tank.",
    missing: "The batteries, which often run out before the water does. Leaks at the pump seals.",
    cites: [{ ref: "CFR5063", page: "(a)(1)" }, { ref: "ASB92", page: "p. 9.2.5-9" }],
    run: (p) => {
      const b = P.blackout(mwOf(p));
      return {
        verdict: b.tankLasts >= 4 * 3600 ? "meets" : "short", got: hours(b.tankLasts), limit: "4 hours, or your plant's own",
        says: `With the steam pump running, the tank lasts ${hours(b.tankLasts)}. If that pump fails too, the steam generators are dry in ${hours(b.dry)} and the top of the fuel is bare in about ${hours(b.bare)}.`,
        chart: { pts: [1, 2, 4, 6, 8, 12].map((h) => [h, b.tankFor(h) / 3785]), x: "hours without power", y: "Water needed, thousands of gallons", mark: { v: 110, text: "tank holds 110" }, digits: 0, note: "Below the line there's still water." },
      };
    },
  },
  {
    id: "break", name: "The biggest pipe breaks", rule: "10 CFR 50.46", trust: "estimate",
    what: "The largest pipe in the reactor's loop breaks clean through. The water is gone in about half a minute, and the emergency pumps have to refill the vessel from the bottom.",
    why: "Everything about emergency cooling is sized for this one.",
    law: "The hottest cladding may not pass 2,200 °F. No more than 17% of its thickness may turn to oxide, and only 1% of the hydrogen that could be made. The core has to stay coolable, for as long as it takes.",
    how: "Only the first half of the answer: how fast the hottest spot heats if no water ever comes. The NRC's decay heat curve 20% high and the steam reaction by Baker and Just, the way Appendix K asks.",
    missing: "The water coming back, which is the whole question. It takes a code like the NRC's TRACE, checked against big experiments.",
    cites: [{ ref: "CFR5046", page: "(b)(1) to (b)(5)" }, { ref: "GDC", page: "Criterion 35" }, { ref: "ASB92", page: "p. 9.2.5-9" }],
    run: (p) => {
      const h = P.heatUp(pointOf(p).power);
      const t = h.find((x) => x.f > 2200)?.t ?? Infinity;
      const pts = h.filter((x) => x.t % 10 === 0 && x.t <= Math.min(60, t + 10)).map((x) => [x.t, x.f] as const);
      return {
        verdict: "unsure", got: `${Math.round(t)} seconds`, limit: "2,200 °F and 17%",
        says: `Once the vessel is empty, the hottest cladding reaches 2,200 °F in about ${Math.round(t)} seconds with no water. That's how long the emergency pumps have. Whether they make it is more than this model can tell you.`,
        chart: { pts, x: "seconds after the vessel empties, no water coming", y: "Hottest cladding, °F", mark: { v: 2200, text: "limit 2,200 °F" }, digits: 0, note: "Below the line is inside the rule." },
      };
    },
  },
  {
    id: "rack", name: "Fresh fuel in the pool", rule: "10 CFR 50.68", trust: "neutrons",
    what: "The spent fuel racks are packed with the strongest fuel allowed, all of it fresh, in cold water.",
    why: "There are no control rods in the pool. The racks themselves have to keep it from going critical.",
    law: "Leaving the boron out of the sum, k may not pass 0.95. Or a plant can count the boron: then k may not pass 0.95 with it, and has to stay under 1 without it.",
    how: "OpenMC followed neutrons through one cell of a rack we drew ourselves, repeated forever: steel boxes 10.25 inches apart with boron panels on every side.",
    missing: "What the count could be wrong by. The rule wants that added on, at 95% confidence, from tests against real critical experiments.",
    cites: [{ ref: "CFR5068", page: "(b)(4)" }, { ref: "GDC", page: "Criterion 62" }],
    run: () => {
      const R = RUNS.rack;
      const top = (id: string) => R[id][0] + 2 * R[id][1];
      const k = (id: string) => top(id).toFixed(3);
      const plain = top("50") <= 0.95;
      const counted = top("50_boron") <= 0.95 && top("50") < 1;
      return {
        verdict: plain || counted ? "meets" : "short", got: `k ${k("50")}`, limit: plain ? "0.95 or less" : "under 1 without boron",
        says: plain
          ? `Our rack holds 5% fuel at k ${k("50")} in plain water.`
          : `In plain water our rack holds 5% fuel at k ${k("50")}. That's over 0.95, so this plant has to count the boron in its pool. With it, k is ${k("50_boron")}, and both halves of the rule are met.`,
        rows: [
          { label: "5% fuel, plain water", got: k("50"), ok: top("50") < 1 },
          { label: "5% fuel, 2,000 ppm boron", got: k("50_boron"), ok: top("50_boron") <= 0.95 },
          { label: "3.1% fuel, the strongest in our core, plain water", got: k("31"), ok: top("31") <= 0.95 },
          { label: "5% fuel, plain water, every boron panel gone", got: k("50_nopanels"), ok: top("50_nopanels") <= 0.95 },
          { label: "5% fuel, 2,000 ppm boron, every panel gone", got: k("50_nopanels_boron"), ok: top("50_nopanels_boron") <= 0.95 },
        ],
      };
    },
  },
  {
    id: "pool", name: "The pool loses its cooling", rule: "GDC 61", trust: "estimate",
    what: "The whole core has just been moved into the spent fuel pool for an outage, six days after shutdown. Then the pool's cooling stops.",
    why: "The pool is outside containment, and old fuel still makes heat. The water is the cooling and the shield.",
    law: "Fuel storage has to be able to take its decay heat away and must not lose a lot of its water in an accident. There's no number in it.",
    how: "The heat of one core at six days, and 1.5 MW from older fuel, into 1,500 tonnes of water that starts at 120 °F.",
    missing: "Heat lost to the air and the walls, which buys more time.",
    cites: [{ ref: "GDC", page: "Criterion 61" }, { ref: "SFP", page: "LCO 3.7.1" }, { ref: "ASB92", page: "p. 9.2.5-9" }],
    run: (p) => {
      const q = P.poolHeat(mwOf(p));
      return {
        verdict: "open", got: hours(q.boil), limit: "none given",
        says: `The pool starts to boil in ${hours(q.boil)}. It takes ${hours(q.bare)} before the top of the fuel is bare. That's long enough to bring a pump and a hose, and plants keep both ready.`,
        rows: [
          { label: "Heat going into the pool", got: `${q.mw.toFixed(0)} MW` },
          { label: "Until it boils", got: hours(q.boil) },
          { label: "Until the fuel is bare", got: hours(q.bare) },
        ],
      };
    },
  },
];

const sign = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(1)}` : `+${v.toFixed(1)}`);
const FEEDBACK = {
  id: "feedback", name: "The core pushes back", rule: "GDC 11", trust: "neutrons" as const,
  what: "Something adds reactivity and the power starts up. Before any person or any trip can move, the core heats up. What does that do?",
  why: "A reactor that calms itself down gives everything else time to work. Chernobyl's didn't.",
  law: "At power, what the core does by itself in the first moments has to work against a fast rise in reactivity.",
};
const feedback = (type: "pwr" | "bwr" | "msr"): Case => ({
  ...FEEDBACK,
  how: "OpenMC ran the same core hot and cooler, one part at a time, and compared.",
  missing: type === "pwr" ? "Absorber rods in the fresh fuel. A real first core has them, needs less boron, and its water pushes back too." : "How the numbers change as the fuel burns.",
  cites: [{ ref: "GDC", page: "Criterion 11" }, { ref: "OPENMC_RUN", page: "derived.json" }],
  run: () => {
    const O = OPENMC;
    const unit = (v: number, u: string) => `${sign(v)} pcm per ${u}`;
    const rows: Row[] = type === "pwr"
      ? [
          { label: "Fuel gets hotter", got: unit(O.pwr.dopplerPcmPerK.v, "°C"), ok: O.pwr.dopplerPcmPerK.v < 0 },
          { label: "Water gets hotter, at no power", got: unit(O.pwr.mtcPcmPerK.v, "°C"), ok: O.pwr.mtcPcmPerK.v < 0 },
          { label: "From no power to full power, everything together", got: `${Math.round(DEFECT).toString().replace("-", "−")} pcm`, ok: DEFECT < 0 },
        ]
      : type === "bwr"
        ? [
            { label: "Steam in the core, up to 40%", got: unit(O.bwr.voidCoeff0to40PcmPerPct.v, "% steam"), ok: true },
            { label: "Steam in the core, 40% to 70%", got: unit(O.bwr.voidCoeff40to70PcmPerPct.v, "% steam"), ok: true },
          ]
        : [
            { label: "Salt gets hotter", got: unit(O.msr.saltCoeffPcmPerK.v, "°C"), ok: true },
            { label: "Graphite gets hotter", got: unit(O.msr.graphiteCoeffPcmPerK.v, "°C"), ok: true },
          ];
    return {
      verdict: "meets", got: rows[0].got, limit: "below zero",
      says: type === "pwr"
        ? "Hot fuel swallows more neutrons, and that happens at once. It's enough. Warm water adds a little here, because our fresh core leans on so much boron. By full power the total is still well below zero."
        : type === "bwr"
          ? "More heat makes more steam, and steam slows fewer neutrons. The core turns itself down, and harder the more steam there is."
          : "The fuel is the salt. When it heats up it spreads out, and some of it leaves the core.",
      rows,
    };
  },
});

const BWR: Case[] = [
  {
    id: "stuck", name: "The strongest blade sticks", rule: "GDC 26 and 27", trust: "neutrons",
    what: "The reactor is cold and shut down, with every control blade in but the strongest one.",
    why: "Cold water makes a BWR more reactive, and there's no boron in it. The blades have to hold it alone.",
    law: "The rods have to shut the reactor down with room to spare for a stuck one. A BWR's Tech Specs usually ask for 0.38%.",
    how: "OpenMC ran the cold core with one strong blade left out.",
    missing: "Burned fuel. A real core has its tightest day partway through a cycle.",
    cites: [{ ref: "GDC", page: "Criteria 26 and 27" }, { ref: "OPENMC_RUN", page: "derived.json" }],
    run: () => {
      const m = OPENMC.bwr.shutdownMarginPctDkK.v;
      return { verdict: m >= MARGIN_LIMIT.bwr ? "meets" : "short", got: `${m.toFixed(1)}%`, limit: `${MARGIN_LIMIT.bwr}% or more`, says: `With the strongest blade stuck out, the cold core is still ${m.toFixed(1)}% short of critical.` };
    },
  },
  feedback("bwr"),
];

export const CASES: Record<PlantType, Case[]> = { pwr: [...PWR.slice(0, 5), feedback("pwr"), ...PWR.slice(5)], bwr: BWR, msr: [feedback("msr")], pebble: [] };

/** For the ones that aren't a PWR: what this page is and isn't. */
export const ONLY: Partial<Record<PlantType, string>> = {
  bwr: "This page was built for the PWR first. For a BWR it can answer two so far.",
  msr: "The rules on this page were written for water. A salt reactor would show its own list to the NRC, and since April 2026 there's a newer rule for that, Part 53. Its own feedback is the one thing we can answer today.",
  pebble: "The rules on this page were written for water. A pebble bed would show its own list to the NRC, and since April 2026 there's a newer rule for that, Part 53. We haven't run the pebble bed hot and cold yet, so there's nothing honest to put here.",
};

/** What no home computer sum settles, and what does. */
export const BEYOND: readonly (readonly [string, string, string])[] = [
  ["Emergency cooling after a pipe break", "50.46", "TRACE, or a fuel vendor's own code"],
  ["Peak pressure when the turbine trips", "GDC 15", "A pressurizer model with real steam and spray"],
  ["The rods don't drop at all", "50.62", "TRACE with a 3D core"],
  ["A steam line breaks and the core overcools", "GDC 27 and 28", "PARCS with TRACE"],
  ["Dose at the fence line", "50.34 and Part 100", "Release, weather and dose codes"],
];

export type Done = { c: Case; f: Finding };
export const review = (p: PlantDesign, tried = false): Done[] => CASES[p.type].map((c) => ({ c, f: c.run(p, tried) }));
export function tally(rows: readonly Done[]) {
  const n = (v: Verdict) => rows.filter((r) => r.f.verdict === v).length;
  return { meets: n("meets"), short: n("short"), open: n("open") + n("unsure") };
}
export { PULLS };
