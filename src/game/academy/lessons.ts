/**
 * One short lesson for each word on Priya's desk. They open from the Academy page they belong to.
 *
 * Rewritten 23 December 2026 (AI-drafted; docs/decisions-pending.md). The old set sent readers to controls that do not exist
 * and carried pictures that taught the physics backwards. Now a lesson shows a chart from a finished OpenMC run, or none.
 * Every number is from reference/openmc or a standard textbook value, and says which.
 *
 * Sentences that speak() swaps for the other three reactors must match SITE_TEXT.pwr word for word (site-text.test.mjs).
 */
import { SITE_TEXT } from "../siteText";
import { OPENMC as O } from "./openmcResults";

/** Which real chart stands beside the words. */
export type LessonChart = "hold" | "enrich" | "hill" | "fates" | "map" | "spectra" | "ladder";

export type TermLesson = {
  id: string;
  title: string;
  /** The idea in one line. */
  what: string;
  plain: string;
  steps: string[];
  equation: string;
  chart?: LessonChart;
};

const PWR = SITE_TEXT.pwr;
const k3 = (v: number) => v.toFixed(3);

export const TERM_LESSONS: Record<string, TermLesson> = {
  k: {
    id: "k",
    title: "k",
    what: "How many new neutrons each one leaves behind.",
    plain:
      "Count the neutrons born now. Then count the ones they make. The second number divided by the first is k. At k = 1 the crowd stays the same size and the power sits still. Above 1 it grows. Below 1 it fades.",
    steps: [
      "Some neutrons leave through the edge.",
      "Some are caught by things that cannot split.",
      "The rest split fuel, and each split frees two or three more.",
      "If k is a little high, put a rod in or add boron. If k is a little low, do the opposite.",
    ],
    equation: "k = neutrons born next ÷ neutrons born now\nk_eff = k∞ × (share that stayed in)",
    chart: "hold",
  },
  "k∞": {
    id: "k∞",
    title: "k∞, k with no edge",
    what: "The k of the fuel alone, as if it went on forever.",
    plain:
      "Surround one piece of fuel with mirrors and nothing can leak out. The k you get is k∞. It tells you what the fuel can do before you ask how big the core is. A real core always has an edge, so its k is lower.",
    steps: [
      `Our PWR fuel rod, with mirrors all round: ${k3(O.pwr.pinKinf.v)}.`,
      `The same fuel in the whole core, where some neutrons get out: ${k3(O.pwr.coreKeff.v)}.`,
      `Our salt core is small, so its edge takes far more: ${k3(O.msr.cellKinf.v)} with mirrors, ${k3(O.msr.coreKeff.v)} without.`,
    ],
    equation: "k∞ = new neutrons made ÷ neutrons caught, with no leaks\nk_eff = k∞ × P_NL",
    chart: "ladder",
  },
  "Σ_a": {
    id: "Σ_a",
    title: "Σ_a, the chance of being caught",
    what: "How likely a neutron is to be caught in each centimeter it travels.",
    plain:
      "Every centimeter, a neutron might be caught. Σ_a is that chance. Being caught by uranium-235 usually ends in a split, which is useful. Being caught by boron, xenon or steel is a loss.",
    steps: [
      "Boron and control rods raise Σ_a on purpose. That is how a core is held.",
      "Xenon and used-up fuel raise it whether you like it or not.",
      "Slow neutrons are caught far more easily than fast ones.",
      "The chart is our own core: more absorber in it, lower k.",
    ],
    equation: "Σ_a = N × σ_a      (atoms per cm³ × how big a target each one is)\nΣ_a = Σ_capture + Σ_fission",
    chart: "hold",
  },
  "Σ_s1→2": {
    id: "Σ_s1→2",
    title: "Σ_s1→2, slowing down",
    what: "How quickly fast neutrons become slow ones.",
    plain:
      "Neutrons are born fast. Uranium-235 catches slow ones far better, so most reactors slow them down first by letting them bump into light atoms. Σ_s1→2 is how often a fast neutron crosses into the slow group.",
    steps: [
      "Hydrogen weighs almost the same as a neutron, so one bump can take most of its speed. About 18 bumps are enough.",
      "Carbon is heavier. In graphite it takes about 115.",
      "Helium would take about 43, but the gas is so thin that a neutron hardly ever meets an atom. In a pebble bed the graphite does the slowing.",
      "Take water away and fewer neutrons slow down.",
      PWR.whyThermal,
    ],
    equation: "bumps ≈ ln(2 MeV ÷ 0.025 eV) ÷ ξ = 18.2 ÷ ξ\nξ: hydrogen 1.00, helium 0.43, carbon 0.158",
    chart: "spectra",
  },
  "νΣ_f": {
    id: "νΣ_f",
    title: "νΣ_f, new neutrons",
    what: "How many new neutrons are made in each centimeter of travel.",
    plain:
      "Σ_f is the chance of a split in each centimeter. ν is how many neutrons a split frees, about 2.4 for uranium-235. Multiply them and you have the only thing that adds neutrons. Everything else in the core takes them away.",
    steps: [
      "A slow neutron splits a uranium-235 atom.",
      PWR.steamPath,
      "Two or three new neutrons fly out, all fast.",
      "More uranium-235 means more splits. The chart is our PWR assembly at six enrichments, and it bends: each extra percent buys less.",
    ],
    equation: "new neutrons = ν × Σ_f × φ\nν ≈ 2.4 (uranium-235, slow neutrons)",
    chart: "enrich",
  },
  D: {
    id: "D",
    title: "D, how far neutrons wander",
    what: "How easily neutrons spread out from a crowded place.",
    plain:
      "Neutrons drift from where there are many to where there are few. D says how easily. A big D means long flights between bumps. A small D means they stay near where they were born.",
    steps: [
      "In water a slow neutron flies about 3 mm between bumps, so D is small, about 0.16 cm.",
      "In graphite it flies about 2.5 cm, so D is bigger, about 0.84 cm.",
      "Near the edge, drifting outward means leaving. That is a leak.",
      "OpenMC does not use D. It follows each neutron from bump to bump.",
    ],
    equation: "J = −D ∇φ      (they flow downhill, from crowded to empty)\nD = 1 ÷ (3 Σ_tr)",
  },
  "∇²φ": {
    id: "∇²φ",
    title: "∇²φ, the bend in the hill",
    what: "How sharply the crowd of neutrons curves over at a point.",
    plain:
      "Draw the crowd of neutrons across the core and you get a hill: high in the middle, low at the ends. ∇²φ is how sharply that hill bends. Where it bends down, more neutrons leave a spot than arrive.",
    steps: [
      "Behind mirrors the hill is flat. Nothing bends, so nothing leaks.",
      "In a real core the ends leak, so the hill curves over.",
      "The sharper the bend, the bigger the leak.",
    ],
    equation: "leak from a spot = −D ∇²φ\nfor a hill shaped like a cosine: ∇²φ = −B² φ",
    chart: "hill",
  },
  "B²": {
    id: "B²",
    title: "B², buckling",
    what: "One number for how sharply the whole hill bends.",
    plain:
      "A small core has to fit the same hill into less room, so the hill bends harder and more neutrons leak. B² is the number for that bend. It depends on size and shape, not on the fuel.",
    steps: [
      "Make the core bigger and B² gets smaller.",
      "Our salt core and our PWR follow the textbook hill closely.",
      "Our BWR and pebble bed do not. Steam pushes one down, and graphite props up the edges of the other. They get no B² here.",
      "A reflector makes a core act a little bigger than it is.",
    ],
    equation: "bare cylinder: B² = (2.405 ÷ R)² + (π ÷ H)²\nR and H are the radius and height of the fuel, not of the vessel",
    chart: "hill",
  },
  PNL: {
    id: "PNL",
    title: "P_NL, the share that stayed in",
    what: "Out of all the neutrons, how many did not leave.",
    plain:
      "Some neutrons leave through the edge before anything catches them. P_NL is the share that did not. Our big PWR loses about 36 in every 1,000. Our short pebble bed loses more than 400.",
    steps: [
      "A neutron can leave while it is fast, or later while it is slow.",
      "A bigger core loses fewer, because fewer are born near the edge.",
      "A reflector sends some of them back.",
      "Behind mirrors nothing leaves, and P_NL is exactly 1.",
    ],
    equation: "k_eff = k∞ × P_NL\nP_NL ≈ 1 ÷ (1 + M² B²)",
    chart: "fates",
  },
  six: {
    id: "six",
    title: "The six factors",
    what: "One neutron's life, split into six questions.",
    plain:
      "Each factor is one thing that can happen to a neutron. Four of them depend on the fuel and what is mixed with it. Two depend on the size of the core. Multiply all six and you get k.",
    steps: [
      "ε: did a fast neutron split something early?",
      "p: did it slow down without being caught on the way?",
      "f: once slow, was it caught by fuel and not by something else?",
      "η: how many new neutrons came from each one the fuel caught?",
      "P fast and P slow: did it stay in the core?",
      "More enrichment raises f and η, and lowers p a little. A bigger core raises the last two.",
    ],
    equation: "k_eff = ε × p × f × η × P_fast × P_slow",
    chart: "fates",
  },
  reflector: {
    id: "reflector",
    title: "Reflector",
    what: "Material around the core that sends neutrons back.",
    plain:
      "Put water, steel or graphite around the fuel and some of the neutrons that leave will bounce back in. The core leaks less and needs less fuel. The fuel itself has not changed, so k∞ stays the same.",
    steps: [
      "In our pebble bed, 534 of every 1,000 neutrons fly out while fast.",
      "They slow down in the graphite around it, and about 99 come back.",
      "That also lifts the power near the edge.",
    ],
    equation: "k_eff = k∞ × P_NL\na reflector raises P_NL and leaves k∞ alone",
    chart: "fates",
  },
  Fq: {
    id: "Fq",
    title: "Peaking",
    what: "The hottest spot compared with the average.",
    plain:
      "A steady core can still have a spot that runs too hot. Peaking is the hottest place divided by the average. The cooling has to be good enough for the hottest rod, not the average one.",
    steps: [
      "Fresh fuel makes more power than used fuel, so where you put it matters.",
      "With the same fuel everywhere, the middle would run hottest.",
      "A good loading plan spreads the power out.",
      "The map is our own core. Point at a piece to read it.",
    ],
    equation: "F_Q = hottest spot ÷ average\nF_ΔH = hottest whole rod ÷ average rod",
    chart: "map",
  },
  pellet: {
    id: "pellet",
    title: "Fuel pellet",
    what: "A small ceramic cylinder. The splitting happens here.",
    plain:
      "Uranium dioxide, pressed and baked into a cylinder about as big as a fingertip. When an atom splits, the pieces stop within a hundredth of a millimeter, and that stop is the heat.",
    steps: ["The pieces of the atom stop inside the pellet.", "The pellet gets hot, hottest in its middle.", "The heat crosses a thin gap, then the metal tube, then goes into the water."],
    equation: "heat per meter of rod: q′ (kW/m)",
  },
  clad: {
    id: "clad",
    title: "Clad",
    what: "The metal tube around the pellets.",
    plain:
      "A thin tube of zirconium alloy. It keeps the fuel and its waste in, and lets the heat out. It is thin on purpose, because heat has to cross it.",
    steps: ["Heat crosses the tube into the water.", "Water has to keep touching it. If steam covers it, the tube heats up fast.", "It is one of the walls between the fuel and the outside."],
    equation: "heat through its surface: q″ (kW/m²)",
  },
  moderator: {
    id: "moderator",
    title: "Moderator",
    what: "Whatever slows the neutrons down.",
    plain:
      "Light atoms slow neutrons best. Water does it in a PWR and a BWR. Graphite does it in a pebble bed and in our salt reactor. In a water reactor the same water also carries the heat away, so the two jobs are tied together.",
    steps: ["Fast neutrons bump into light atoms and lose speed.", "Slow neutrons are the ones uranium-235 catches best.", "Lose the water in a water reactor and the slowing stops too, so the chain reaction dies down."],
    equation: "Σ_s1→2 is how quickly they slow",
    chart: "spectra",
  },
  coolant: {
    id: "coolant",
    title: "Coolant",
    what: "Whatever carries the heat away.",
    plain:
      "The core makes heat all the time, so something has to carry it off all the time. How much it carries depends on how much flows and how much hotter it gets on the way through.",
    steps: ["Heat goes from the fuel into the coolant.", PWR.coolantStepPwr, "Half the flow means twice the temperature rise for the same power."],
    equation: "Q = ṁ × cp × ΔT\nwhere it boils: Q = steam made × heat of boiling",
  },
  vessel: {
    id: "vessel",
    title: "Vessel",
    what: "The steel tank around the core.",
    plain: PWR.vesselPlain,
    steps: ["Coolant goes in cold and comes out hot.", "The core inside is smaller than the tank. Leaks depend on the size of the core.", "Fast neutrons slowly make the steel more brittle, so plants measure it."],
    equation: "no formula here: it is the wall that holds the pressure",
  },
  delayed: {
    id: "delayed",
    title: "Delayed neutrons",
    what: "The few that arrive late, and make control possible.",
    plain:
      "Almost every neutron flies out the instant an atom splits. A few come later, from the pieces, seconds or even a minute after. In uranium-235 that is about 65 in every 10,000. They slow the whole crowd down enough for people and rods to keep up.",
    steps: ["The atom splits and frees two or three neutrons at once.", "Some pieces are unstable and let go of one more neutron later.", "Keep the core just needing those late ones, and power changes slowly."],
    equation: "β = late neutrons ÷ all neutrons ≈ 0.0065 (uranium-235)",
  },
  beta: {
    id: "beta",
    title: "β and dollars",
    what: "How much extra k you can have before it stops being gentle.",
    plain:
      `β is the share of neutrons that arrive late. One dollar of extra reactivity is exactly β. Below a dollar the core has to wait for the late ones, so it climbs slowly. At a dollar it no longer waits. Our PWR run gave ${O.pwr.kinetics.betaEff.v.toFixed(4)} ± ${(O.pwr.kinetics.betaEff.s ?? 0).toFixed(4)}.`,
    steps: ["Plutonium has fewer late neutrons, so β shrinks as the fuel ages.", "The same push on k is then more dollars.", "In a salt reactor some late ones are born out in the pipes, which lowers β too."],
    equation: "ρ = (k − 1) ÷ k\ndollars = ρ ÷ β",
  },
  period: {
    id: "period",
    title: "Reactor period",
    what: "How long the power takes to grow about 2.7 times.",
    plain:
      "A long period is a gentle climb. A short one is steep. While the core still needs its late neutrons, the period is many seconds or minutes. Past one dollar it is thousandths of a second.",
    steps: ["Add a little reactivity and power climbs slowly.", "Add more and it climbs faster. There is no sudden jump in the curve. It just keeps getting steeper.", "If the count rate starts running away, stop adding and find out why."],
    equation: "below a dollar: T ≈ (β − ρ) ÷ (λ ρ)\nabove a dollar: T ≈ Λ ÷ (ρ − β)",
  },
  xenon: {
    id: "xenon",
    title: "Xenon-135",
    what: "A waste atom that eats neutrons, and grows after you stop.",
    plain:
      "Splitting atoms makes iodine-135, which turns into xenon-135 over hours. Xenon catches neutrons better than almost anything. At power, neutrons burn it off as fast as it forms. Shut down and the burning stops, but the iodine keeps turning, so xenon climbs for hours.",
    steps: ["Iodine-135 turns into xenon-135. Half of it goes in 6.6 hours.", "After a shutdown xenon peaks about 8 to 11 hours later.", "Then it fades. Half goes every 9.1 hours, and after about three days it is nearly gone."],
    equation: "I-135 → (6.6 h) → Xe-135 → (9.1 h) → Cs-135",
  },
  Doppler: {
    id: "Doppler",
    title: "Doppler",
    what: "Hotter fuel catches more neutrons, at once.",
    plain:
      `When fuel heats up, its atoms shake harder, and uranium-238 catches passing neutrons over a wider range of speeds. More are caught, k drops, and power eases off by itself. In our PWR run every degree takes ${Math.abs(O.pwr.dopplerPcmPerK.v).toFixed(2)} pcm off.`,
    steps: ["Power rises and the pellet heats.", "Uranium-238 catches more of the neutrons that are slowing down.", "k falls right away, before the water has even warmed."],
    equation: "1 pcm = 0.00001 in reactivity\nfuel hotter → p smaller → k smaller",
  },
  MTC: {
    id: "MTC",
    title: "MTC, hotter water",
    what: "What k does when the water warms up.",
    plain:
      `Warm water is thinner, so it slows fewer neutrons, and k falls. But thinner water also carries less boron, and that pushes k up. With a lot of boron the second effect can win. In our PWR run, at zero power with 975 ppm of boron and no burnable absorbers, k went up by ${O.pwr.mtcPcmPerK.v.toFixed(0)} ± ${(O.pwr.mtcPcmPerK.s ?? 0).toFixed(0)} pcm a degree. Real plants load burnable absorbers so they need less boron.`,
    steps: ["Water warms and spreads out.", "Fewer neutrons are slowed: k down.", "Less boron is left between the rods: k up.", PWR.voidStep],
    equation: "MTC = change in reactivity ÷ change in water temperature",
  },
};
