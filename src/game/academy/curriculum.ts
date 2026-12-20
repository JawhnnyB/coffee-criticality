/**
 * The Academy, rebuilt as one path in the order a reactor works. Every topic has three depths:
 *   floor: plain words, one diagram, a "predict this" question with the reason behind every answer;
 *   desk:  the term lessons on Priya's design desk (nuclearLab.ts), linked rather than rewritten;
 *   bench: a cabinet or calculator that lets you feel it.
 * Culture skills sit inside the topics where the physics makes them matter ("On the floor").
 *
 * Numbers carry a source key (refs.ts). "Typical" means a representative Westinghouse 4-loop value; any one plant
 * and cycle has its own in its COLR and UFSAR.
 *
 * All text here is AI-drafted and waiting on the owner's approval (docs/decisions-pending.md); Priya's lines count
 * as dialogue for the Steam AI disclosure.
 */
import type { RefKey } from "./refs";
import type { DiagramId } from "./Diagrams";
import { OPENMC as O } from "./openmcResults";

/* This game's own OpenMC results (openmcResults.ts, generated). Rows that quote them say "this game's", cite OPENMC_RUN,
 * and format the generated numbers here, so the words cannot drift from the run. */
const n = (x: number, d: number) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const signed = (x: number, d: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + n(Math.abs(x), d);
const perF = (pcmPerK: number) => pcmPerK / 1.8;
const kin = (p: "pwr" | "bwr" | "msr" | "pebble") => O[p].kinetics;
const genTime = (us: number) => (us >= 1000 ? `${n(us / 1000, 1)} ms` : `${n(us, 0)} µs`);

export type Choice = { label: string; ok: boolean; why: string };
export type Question = { id: string; ask: string; choices: Choice[] };
export type Bench = "delay" | "rods" | "phys" | "mc" | "load" | "trainer" | "shuffle" | "lab" | "export";
export type TopicId =
  | "fission"
  | "lifecycle"
  | "leakage"
  | "criticality"
  | "delayed"
  | "rods"
  | "boron"
  | "feedback"
  | "poisons"
  | "heat"
  | "types"
  | "decay"
  | "limits"
  | "barriers"
  | "methods";

export type Topic = {
  id: TopicId;
  title: string;
  /** 1: no equations. 2: one relation. 3: the equations engineers use. */
  tier: 1 | 2 | 3;
  track: "culture" | "heat" | "safety" | "physics" | "fuel";
  /** The right-hand plate image kept for the frozen sim's still lookups. */
  still: string;
  /** Priya's line for this topic: flavour, not the lesson. */
  priya: string;
  /** The lesson, in plain words. */
  plain: string[];
  diagram: DiagramId;
  /** One sentence telling the reader what the diagram shows and what to try. */
  diagramNote: string;
  /** A row with approx is near the expected value but not exact; the reason says how near. ref may be absent then. */
  numbers: { label: string; value: string; ref?: RefKey; approx?: string }[];
  /** What the diagram and numbers simplify, and how close they stay to the real thing. Shown under the diagram. */
  approx: string[];
  questions: Question[];
  floor?: { skill: string; text: string; question: Question };
  desk: string[];
  bench: Bench[];
  /** Where this shows up in the game. */
  seen: string;
  refs: RefKey[];
};

export const CURRICULUM: Topic[] = [
  {
    id: "fission",
    title: "Where the heat comes from",
    tier: 1,
    track: "physics",
    still: "culture",
    priya: "Everything on this floor starts with one split. Learn where its energy goes, and the rest of the plant makes sense.",
    plain: [
      "A slow neutron hits a uranium-235 nucleus. The nucleus wobbles, splits into two smaller nuclei (fission fragments), and throws out two or three fast neutrons, about 2.4 on average.",
      "One split releases about 200 MeV. More than 80% of it is the motion of the two fragments. They stop within a fraction of a millimetre inside the fuel pellet, and that stopping is heat. A power plant is a machine for carrying that heat away.",
      "Not all of it arrives at once. About 6.5% comes later, as the radioactive fragments decay. That late share is decay heat, and it is why a shut-down core still has to be cooled.",
      "The neutrinos (about 10 MeV) pass straight through the Earth. That energy is lost to every reactor ever built.",
    ],
    diagram: "fission",
    diagramNote: "The bar is one fission's energy to scale. The line splits what arrives at the instant of fission from what arrives later by decay.",
    approx: ["The split is DOE's rounded set; evaluated data differ by a few MeV (167–169 MeV for the fragments, ~200–203 MeV recoverable)."],
    numbers: [
      { label: "Energy per fission (recoverable)", value: "≈ 200 MeV", ref: "DOE1" },
      { label: "Fragments' kinetic energy", value: "167 MeV", ref: "DOE1" },
      { label: "Arrives later, by decay", value: "13 MeV (≈ 6.5%)", ref: "DOE1" },
      { label: "Neutrons per fission ν, U-235 thermal", value: "2.42–2.44", ref: "DOE2" },
      { label: "Mean energy of a prompt neutron", value: "≈ 2 MeV", ref: "DOE2" },
    ],
    questions: [
      {
        id: "fission-energy",
        ask: "Where does most of a fission's energy end up?",
        choices: [
          { label: "As heat in the fuel pellet, from the fragments slowing down", ok: true, why: "167 of the ~200 MeV is the fragments' motion, and they stop inside the pellet." },
          { label: "As gamma rays leaving the core", ok: false, why: "Gammas carry only about 5% of it, and most of those are absorbed and become heat too." },
          { label: "In the new neutrons", ok: false, why: "The neutrons carry about 5 MeV in total. Their job is the next fission, not the heat." },
        ],
      },
    ],
    floor: {
      skill: "Just culture",
      text: "This floor learns by saying what happened. Report the near-miss, the wrong valve, the reading you didn't trust. People get coached for honest mistakes and held to account for hiding them.",
      question: {
        id: "floor-just",
        ask: "You find a valve you hung a tag on yesterday is in the wrong position. You:",
        choices: [
          { label: "Report it now, with what you did and when", ok: true, why: "The next person can only trust the board if the record is true. Honest reports are how the floor learns." },
          { label: "Fix it quietly; it's back where it should be", ok: false, why: "The record now lies, and the gap that let it happen is still open for someone else." },
          { label: "Wait to see whether anyone noticed", ok: false, why: "Waiting turns a mistake into a hidden one." },
        ],
      },
    },
    desk: ["pellet"],
    bench: [],
    seen: "The pellet in Priya's designer, and every heat number on the night board.",
    refs: ["DOE1", "DOE2"],
  },
  {
    id: "lifecycle",
    title: "A neutron's life: the six factors",
    tier: 2,
    track: "physics",
    still: "six",
    priya: "k is a story told six times over. Each factor is one way a neutron can win or lose.",
    plain: [
      "Follow one generation of neutrons from birth to the next fissions. Every way a neutron can be lost or multiplied is one factor, and multiplying the six gives k, the number of next-generation neutrons per neutron now.",
      "ε (fast fission, ≈ 1.03): a few fast neutrons split U-238 before they slow down. p (resonance escape, ≈ 0.75–0.85): slowing down, they must get past U-238's capture resonances. f (thermal utilisation, ≈ 0.9): of the slow neutrons absorbed, the share absorbed in fuel rather than water, cladding or boron. η (≈ 1.8–2.0 for low-enriched fuel): new fast neutrons per slow neutron absorbed in fuel.",
      "Those four make k∞, the k of an infinite lattice with nowhere to leak. A fresh, hot, unborated lattice runs k∞ ≈ 1.3. The last two factors are the chances of not leaking out while fast and while slow, and they turn k∞ into k_eff.",
      "Operators hold k_eff = 1. Everything above 1 in the fresh fuel is excess reactivity, and boron, burnable absorbers and rods hold it down until the fuel burns.",
    ],
    diagram: "lifecycle",
    diagramNote: "A thousand fast neutrons pass through each factor. Toggle boron or a hotter moderator and watch which bar moves.",
    approx: ["The six factors are typical teaching values for a fresh, hot LWR lattice, not one plant's: p 0.75 (range 0.75–0.85), η 1.8 (1.8–2.0). The k∞ they give, ≈ 1.32, sits inside the usual 1.25–1.4."],
    numbers: [
      { label: "k_eff", value: "ε · p · f · η · P_FNL · P_TNL", ref: "DOE2" },
      { label: "ε, fast fission factor", value: "≈ 1.03", ref: "DOE2" },
      { label: "f, thermal utilisation", value: "≈ 0.95 unborated, ≈ 0.88–0.92 with BOC boron", ref: "DOE2" },
      { label: "η, low-enriched fuel", value: "≈ 1.8–2.0", ref: "DOE2" },
      { label: "k∞, fresh hot lattice", value: "≈ 1.3", approx: "Usual range 1.25–1.4, set by enrichment and burnable absorber." },
      { label: "k∞, this game's PWR pin (OpenMC)", value: `${n(O.pwr.pinKinf.v, 3)} at 3.1 %, hot, with 975 ppm boron`, ref: "OPENMC_RUN" },
    ],
    questions: [
      {
        id: "lifecycle-boron",
        ask: "Boron is added to the coolant. Which factor drops most?",
        choices: [
          { label: "f, the thermal utilisation", ok: true, why: "Boron in the water absorbs slow neutrons, so a smaller share of absorptions happen in fuel." },
          { label: "η, the reproduction factor", ok: false, why: "η belongs to the fuel itself: neutrons out per neutron absorbed in fuel. Boron is not in the fuel." },
          { label: "ε, the fast fission factor", ok: false, why: "ε is about fast neutrons splitting U-238. Boron works on slow ones." },
        ],
      },
    ],
    desk: ["six", "k∞", "Σ_a", "νΣ_f"],
    bench: ["phys"],
    seen: "Priya's designer ladder (k∞ → k_eff) and PHYS.CAB's pin board.",
    refs: ["DOE2", "OPENMC_RUN"],
  },
  {
    id: "leakage",
    title: "Size and leakage",
    tier: 2,
    track: "physics",
    still: "scales",
    priya: "A pin is not a plant. The edge of the core is where neutrons go to be forgotten.",
    plain: [
      "A neutron born near the edge can wander out before it causes a fission. How many escape depends on how much surface the core has for its volume.",
      "A big core has less surface per volume, so it leaks less. Diffusion theory puts a number on it: the geometric buckling B² gets smaller as the core grows, and the non-leakage probability is about 1 / (1 + M²B²), where M² is how far a neutron travels from birth to absorption (about 60 cm² in a water lattice).",
      "A large PWR core (about 3.4 m across, 3.7 m tall) loses only a few percent. A tabletop core of the same fuel loses so many that it can never go critical.",
      "A reflector (water or steel around the core) sends some escaping neutrons back. Fuel managers also put burned assemblies on the rim (a low-leakage pattern) so the fuel that would leak most is the fuel with least to give.",
    ],
    diagram: "leakage",
    diagramNote: "The curve is P_NL against core radius for a bare cylinder. Drag the radius down and watch the leak grow.",
    approx: ["Bare cylinder, M² ≈ 60 cm² (an LWR lattice is roughly 50–65 cm²). A real core has a reflector and a shaped power, so its true leakage is a few percent, close to but not exactly this curve."],
    numbers: [
      { label: "P_NL (bare core)", value: "≈ 1 / (1 + M²B²)", ref: "DOE2" },
      { label: "Cylinder buckling", value: "B² = (2.405/R)² + (π/H)²", ref: "DOE2" },
      { label: "Large PWR leakage", value: "a few percent", approx: "Bare-core diffusion gives ~2%; reflector and power shape move it a little either way." },
      { label: "Migration area M²", value: "≈ 60 cm²", approx: "An LWR lattice runs roughly 50–65 cm²." },
    ],
    questions: [
      {
        id: "leakage-size",
        ask: "Same fuel and the same water, but a core half the radius. What happens to k_eff?",
        choices: [
          { label: "It falls: more neutrons leak out", ok: true, why: "Halving the size roughly quadruples the radial buckling, so the non-leakage probability drops." },
          { label: "It stays the same: k depends on the fuel", ok: false, why: "That is k∞. k_eff also carries the two leakage factors, and those depend on size." },
          { label: "It rises: neutrons have less far to go", ok: false, why: "Less far to go means less far to the edge, too." },
        ],
      },
    ],
    desk: ["PNL", "B²", "D", "∇²φ", "reflector"],
    bench: ["phys"],
    seen: "The rod → assembly → core ladder in Priya's designer.",
    refs: ["DOE2"],
  },
  {
    id: "criticality",
    title: "Critical, subcritical, and the startup",
    tier: 2,
    track: "physics",
    still: "reactivity",
    priya: "Critical isn't a peak. It's a level. You walk up to it one pull at a time, and you count.",
    plain: [
      "Reactivity is how far k is from 1: ρ = (k − 1)/k. It is quoted in pcm (1 pcm = 0.00001). Critical (k = 1, ρ = 0) means the neutron population holds steady. It does not mean dangerous.",
      "A shut-down core still has neutrons, from a startup source. Each one starts a short chain that dies out, so the count rate settles at the source strength times M = 1/(1 − k). The closer k gets to 1, the bigger M becomes and the higher the counts.",
      "Operators pull rods in steps and wait after each so the counts can settle (a minute or two, longer as you get close). They plot 1/M, the starting count rate divided by the new one. 1/M falls toward zero at criticality, and a straight line through the last two points predicts where.",
      "That prediction is checked against the estimated critical position (ECP) worked out before the startup. If the counts go up faster than the plan says, you stop.",
    ],
    diagram: "pebble1m",
    diagramNote: "Each dot is a pause in a real-shaped startup: the banks pull A→D with overlap, the counts are subcritical multiplication, and the dashed line is the operator's extrapolation.",
    approx: [
      "Bank worths of 950–1,250 pcm and −3,880 pcm with all banks in are typical sizes, picked so the core goes critical with bank D near 120 steps, the way a real estimated critical position often does. The counts here settle at once; a real core takes a minute or two per pull.",
      "A pebble bed approaches critical by loading pebbles, not pulling rods. HTR-10 first went critical with about 123 cm of pebbles (IAEA-TECDOC-1382). This game's model needs less, because it leaves out the impurities, boronated bricks and coolant channels that soak up neutrons in the real reactor.",
    ],
    numbers: [
      { label: "Reactivity", value: "ρ = (k − 1)/k; 1 pcm = 10⁻⁵", ref: "DOE2" },
      { label: "Subcritical multiplication", value: "M = 1/(1 − k)", ref: "DOE2" },
      { label: "Count rates", value: "CR₁/CR₂ = (1 − k₂)/(1 − k₁)", ref: "DOE2" },
      { label: "Halving shutdown margin", value: "doubles the counts", ref: "DOE2" },
      { label: "Critical pebble height, this game's pebble bed (OpenMC)", value: `≈ ${n(Math.round(O.pebble.criticalHeightCm.v), 0)} cm of pebbles`, ref: "OPENMC_RUN" },
    ],
    questions: [
      {
        id: "criticality-counts",
        ask: "Shutdown reactivity goes from −1000 pcm to −500 pcm. The count rate:",
        choices: [
          { label: "Doubles", ok: true, why: "Counts go as 1/(1 − k), and 1 − k has halved. DOE's example goes from 42 to 83 cps." },
          { label: "Barely changes; you're still subcritical", ok: false, why: "Subcritical multiplication grows fast as k nears 1. That growth is how you see criticality coming." },
          { label: "Rises tenfold", ok: false, why: "A tenfold rise would need 1 − k to shrink tenfold." },
        ],
      },
    ],
    floor: {
      skill: "STAR and three-way communication",
      text: "Every reactivity change is said back. The supervisor orders, the operator repeats the order, and the supervisor confirms the repeat. Before each pull: Stop, Think, Act, Review.",
      question: {
        id: "floor-comms",
        ask: "The order is \"Withdraw bank D to 120 steps.\" You:",
        choices: [
          { label: "Say back \"Withdraw bank D to 120 steps\", wait for \"That's correct\", then pull", ok: true, why: "Three-way communication closes the loop before the plant moves." },
          { label: "Say \"Got it\" and pull", ok: false, why: "\"Got it\" doesn't prove you heard 120 and D." },
          { label: "Pull, then report the new position", ok: false, why: "The check has to come before the action, not after." },
        ],
      },
    },
    desk: ["k"],
    bench: ["rods"],
    seen: "ROD.BANK's first level is a startup.",
    refs: ["DOE2", "WTSM81", "OPENMC_RUN"],
  },
  {
    id: "delayed",
    title: "Delayed neutrons and the period",
    tier: 3,
    track: "physics",
    still: "reactivity",
    priya: "Half a percent of the neutrons show up late. Those latecomers are why anyone can run this machine.",
    plain: [
      "Most fission neutrons appear at once (prompt). About 0.65% for U-235 appear seconds to a minute later, emitted when certain fission fragments, the precursors, decay. That fraction is β.",
      "In a PWR a neutron generation takes only about 20 µs. If every neutron were prompt, even a tiny excess would run power up by orders of magnitude within a second. Because the delayed ones must wait for their precursors, the chain can only grow as fast as they arrive. That gives a slope people can control.",
      "Power changes as e^(t/τ), where τ is the period. For a small step it is about τ ≈ (β − ρ)/(λρ) with λ ≈ 0.1 /s: +100 pcm gives about 55 s. The startup rate is 26.06/τ decades per minute.",
      "When ρ reaches β (one dollar, $1), the chain no longer needs the late neutrons. That point is prompt critical. The period keeps shortening smoothly, but past $1 it is set by the generation time, τ ≈ Λ/(ρ − β): milliseconds. You never plan to go near it.",
      "β shrinks as the fuel burns, because plutonium-239 (β ≈ 0.0021) does more of the fissions. The same pcm is more dollars at end of cycle.",
      "Going down is slower still. After a trip, power can't fall faster than the longest-lived precursor allows: a period of about −80 s.",
    ],
    diagram: "period",
    diagramNote: "The curve solves the full six-group inhour equation. Slide the reactivity up through $1, and switch to end of cycle to see the dollar get cheaper.",
    approx: ["The six groups are Keepin's U-235 data exactly. End of cycle uses β = 0.0050 for the 0.004–0.0055 range, and Λ = 20 µs for the 16–32 µs a PWR runs."],
    numbers: [
      { label: "β, U-235 thermal", value: "0.0065", ref: "KEEPIN" },
      { label: "β, Pu-239", value: "0.0020–0.0021", ref: "DOE2" },
      { label: "β_eff, PWR (typical)", value: "≈ 0.006–0.007 BOC → 0.004–0.0055 EOC", ref: "CATAWBA" },
      { label: "Generation time Λ, PWR", value: "≈ 16–32 µs", ref: "CATAWBA" },
      { label: "β_eff, this game's four plants (OpenMC)", value: `PWR ${n(kin("pwr").betaEff.v, 4)}, BWR ${n(kin("bwr").betaEff.v, 4)}, molten salt ${n(kin("msr").betaEff.v, 4)} (salt standing still), pebble ${n(kin("pebble").betaEff.v, 4)}; each ± ${n(Math.max(kin("pwr").betaEff.s ?? 0, kin("bwr").betaEff.s ?? 0, kin("msr").betaEff.s ?? 0, kin("pebble").betaEff.s ?? 0), 4)} or better`, ref: "OPENMC_RUN" },
      { label: "Generation time Λ, this game's plants (OpenMC)", value: `PWR ${genTime(kin("pwr").genTimeUs.v)}, BWR ${genTime(kin("bwr").genTimeUs.v)}, molten salt ${genTime(kin("msr").genTimeUs.v)}, pebble ${genTime(kin("pebble").genTimeUs.v)}: graphite slows neutrons gently, so they live longer`, ref: "OPENMC_RUN" },
      { label: "Stable period (small ρ)", value: "τ ≈ (β − ρ)/(λ_eff ρ), λ_eff 0.1 /s rising", ref: "DOE2" },
      { label: "Above $1", value: "τ ≈ Λ/(ρ − β)", ref: "DOE2" },
      { label: "Startup rate", value: "SUR = 26.06/τ DPM", ref: "DOE2" },
      { label: "Fastest power fall after a trip", value: "τ ≈ −80 s (−1/3 DPM)", ref: "DOE2" },
    ],
    questions: [
      {
        id: "delayed-period",
        ask: "Add +100 pcm with β = 0.0065. About what stable period?",
        choices: [
          { label: "About 55 seconds", ok: true, why: "(0.0065 − 0.001)/(0.1 × 0.001) = 55 s, and the six-group inhour equation agrees." },
          { label: "About 20 milliseconds", ok: false, why: "That is the prompt regime, above $1. +100 pcm is about 15¢." },
          { label: "About an hour", ok: false, why: "An hour-long period is a few pcm, not a hundred." },
        ],
      },
      {
        id: "delayed-eoc",
        ask: "Same +100 pcm at end of cycle, when β_eff is lower. The period is:",
        choices: [
          { label: "Shorter", ok: true, why: "Less β means each pcm is more dollars, so power climbs faster." },
          { label: "Longer", ok: false, why: "That would need more delayed neutrons, not fewer." },
          { label: "The same; pcm is pcm", ok: false, why: "The period depends on ρ compared with β, not on ρ alone." },
        ],
      },
    ],
    floor: {
      skill: "Stop when unsure",
      text: "If the count rate or startup rate surprises you, stop the reactivity change before you work out why. Conservative decisions are made first and explained second.",
      question: {
        id: "floor-surprise",
        ask: "Mid-startup, the startup rate jumps above what the plan predicted. You:",
        choices: [
          { label: "Stop withdrawing; insert if the rate keeps climbing; tell the supervisor", ok: true, why: "A short period means more reactivity than you think. Stop, then understand." },
          { label: "Keep pulling to reach critical before shift change", ok: false, why: "Schedule is never a reason to add reactivity you don't understand." },
          { label: "Pull faster so the 1/M plot fills in", ok: false, why: "That adds reactivity faster, exactly the wrong direction." },
        ],
      },
    },
    desk: ["delayed", "beta", "period"],
    bench: ["delay"],
    seen: "DELAY.CAB uses these exact six groups (sped up 8×).",
    refs: ["KEEPIN", "DOE2", "CATAWBA", "OPENMC_RUN"],
  },
  {
    id: "rods",
    title: "Control rods",
    tier: 2,
    track: "physics",
    still: "reactor",
    priya: "A rod doesn't make power. It decides how many neutrons the fuel gets to keep.",
    plain: [
      "A control rod is a strong neutron absorber (silver-indium-cadmium in a Westinghouse RCCA) that slides into the core from above. In, it soaks up neutrons, so fewer reach the fuel and k falls. Pull it out and the rod absorbs fewer, more reach the fuel, the thermal utilisation f rises, and k rises.",
      "Position is counted in steps withdrawn: 0 is fully in, about 228 is fully out, and each step is 5/8 inch. The control banks are pulled A, then B, C and D, with about 100 steps of overlap, and inserted in the reverse order. Bank D leads, so at full power it sits near the top.",
      "A rod is worth most where the flux is highest, in the middle of the core. Worth per step (differential worth) is a bell; total worth inserted (integral worth) is an S-curve. A step near the top or bottom barely matters; a step through mid-core counts most.",
      "All the rods together hold roughly 7,000–9,000 pcm in a large PWR, and a single bank can hold up to a couple of thousand. Insertion limits keep enough worth ready to shut down and stop the power shape from skewing.",
    ],
    diagram: "rods",
    diagramNote: "The rod comes down from the top. Its two curves are drawn from the same cosine-flux model: the S is the bell added up.",
    approx: ["A pure cosine flux gives a symmetric bell. A real bank's curve leans with the power shape and the other banks, and a 1,000 pcm bank is a round, typical size."],
    numbers: [
      { label: "Full travel", value: "228 steps (142.5 in), 5/8 in per step", ref: "WTSM81" },
      { label: "Withdrawal order", value: "A → B → C → D, ~100-step overlap; insert D → A", ref: "WTSM81" },
      { label: "All rods inserted (typical)", value: "≈ 7,000–9,000 pcm", ref: "CATAWBA" },
      { label: "All rods inserted, this game's PWR (OpenMC)", value: `${n(Math.round(O.pwr.allRodsInPcm.v / 10) * 10, 0)} pcm at hot zero power`, ref: "OPENMC_RUN" },
      { label: "Largest single bank", value: "< 2,000 pcm", ref: "SALEM" },
      { label: "Rod alignment", value: "within 12 steps of the group", ref: "WTSM22" },
    ],
    questions: [
      {
        id: "rods-where",
        ask: "Bank D at 114 steps, or at 220 steps: where does one step change reactivity most?",
        choices: [
          { label: "At 114, mid-core", ok: true, why: "The flux is highest mid-core, and the bell of differential worth peaks there." },
          { label: "At 220, near the top", ok: false, why: "Near the top the rod sees little flux. A step there is worth little." },
          { label: "The same everywhere", ok: false, why: "That would make integral worth a straight line, not an S." },
        ],
      },
      {
        id: "rods-out",
        ask: "Pulling a rod out raises k because:",
        choices: [
          { label: "The rod absorbs fewer neutrons, so more reach the fuel", ok: true, why: "The absorber leaves the flux, and the thermal utilisation f goes up." },
          { label: "The fuel absorbs fewer neutrons", ok: false, why: "Backwards: the fuel gets more neutrons, not fewer." },
          { label: "The rod gives off neutrons when it moves", ok: false, why: "Rods only absorb." },
        ],
      },
    ],
    desk: ["Σ_a"],
    bench: ["rods"],
    seen: "ROD.BANK: hold the reactivity demand with banks that move like these.",
    refs: ["WTSM81", "WTSM22", "CATAWBA", "SALEM", "DOE2", "OPENMC_RUN"],
  },
  {
    id: "boron",
    title: "Boron: the chemical shim",
    tier: 2,
    track: "physics",
    still: "comms",
    priya: "Boron is the slow hand on the wheel. Rods for minutes, boron for months.",
    plain: [
      "Fresh fuel has far more reactivity than the core needs. Most of the excess is held down by boric acid dissolved in the coolant, because boron-10 absorbs slow neutrons strongly. It spreads evenly through the core, so it doesn't skew the power shape the way rods do.",
      "Adding boron is boration; removing it by adding clean water is dilution. Each ppm is worth about −7 to −10 pcm in a typical PWR at full power.",
      "As the fuel burns over the cycle, the operators dilute. Critical boron starts near 1,000–1,300 ppm at full power at the start of a typical cycle and ends near zero. The plot of that fall is the letdown curve.",
      "There's a catch. When the water heats and expands, some of the boron is pushed out of the core with it, which adds reactivity. That makes the moderator temperature coefficient less negative early in the cycle, when boron is high. Burnable absorbers in the fuel let designers carry less boron.",
    ],
    diagram: "boron",
    diagramNote: "These are measured letdown points from a real Westinghouse core (MIT's BEAVRS benchmark): a first core, which carries a lot of burnable absorber and so less boron, and the reload after it. The calculator turns a reactivity need into a dilution.",
    approx: [
      "−8 pcm/ppm is a typical full-power value (−7 to −10). The real worth changes with temperature, boron level and burnup. The letdown points are measured, not approximate.",
      "This game's OpenMC PWR leaves out BEAVRS's 1,266 burnable absorber (Pyrex) rods, so boron has to hold down all the fresh fuel's spare reactivity by itself. That is why its critical boron is so far above BEAVRS's 975 ppm, and with more slow neutrons about, each ppm is worth more than in a real core.",
    ],
    numbers: [
      { label: "Boron worth (typical, HFP)", value: "≈ −7 to −10 pcm/ppm", ref: "SALEM" },
      { label: "Critical boron, BOC HFP eq. Xe (typical)", value: "≈ 1,000–1,300 ppm", ref: "CATAWBA" },
      { label: "End of cycle", value: "near 0 ppm", ref: "BEAVRS" },
      { label: "BEAVRS cycle 1 HZP all rods out", value: "975 ppm", ref: "BEAVRS" },
      { label: "Boron worth, this game's PWR (OpenMC)", value: `${signed(O.pwr.boronWorthPcmPerPpm.v, 1)} pcm/ppm at hot zero power, no burnable absorbers`, ref: "OPENMC_RUN" },
      { label: "Critical boron, this game's PWR (OpenMC)", value: `${n(Math.round(O.pwr.criticalBoronPpm.v / 10) * 10, 0)} ppm at hot zero power, all rods out`, ref: "OPENMC_RUN" },
    ],
    questions: [
      {
        id: "boron-dilute",
        ask: "You need +200 pcm and boron is worth −8 pcm/ppm. You:",
        choices: [
          { label: "Dilute by about 25 ppm", ok: true, why: "200 / 8 = 25 ppm less boron, which adds about 200 pcm." },
          { label: "Borate by 25 ppm", ok: false, why: "More boron takes reactivity away." },
          { label: "Dilute by 200 ppm", ok: false, why: "That's 1,600 pcm, eight times what you need." },
        ],
      },
    ],
    desk: ["Σ_a", "MTC"],
    bench: [],
    seen: "The outage's boron letdown fit uses the same BEAVRS points.",
    refs: ["SALEM", "CATAWBA", "BEAVRS", "DOE2", "OPENMC_RUN"],
  },
  {
    id: "feedback",
    title: "Temperature feedback",
    tier: 2,
    track: "physics",
    still: "feedback",
    priya: "The pellet argues first. The water argues second. Both are on your side if the design is right.",
    plain: [
      "When a PWR gets hotter, it takes reactivity away from itself. That is what makes it stable.",
      "Fuel first (Doppler). U-238 nuclei jiggle faster in hot fuel, which widens their capture resonances. The area under each resonance stays the same. Inside a pellet the tall peak is already self-shielded (neutrons at that energy are nearly all caught near the surface), so lowering it loses little, while the wider wings catch neutrons that used to slip past. More neutrons are captured, p falls, and k falls. It happens the instant the fuel heats. Typical: about −1 to −3 pcm per °F.",
      "The water second (moderator temperature coefficient, MTC). Hot water is less dense, so it slows neutrons less well and more of them are caught in resonances or leak. The heat takes seconds to reach the water. The MTC runs from near zero (it can even be slightly positive at low power early in the cycle, because of boron) to about −25 to −45 pcm per °F at end of cycle.",
      "Together these make the power defect: the reactivity it costs to go from hot zero power to full power, about 1,000–1,500 pcm early in the cycle and 2,000–3,000 late. A BWR adds a strong void coefficient: steam bubbles moderate poorly, so more boiling means less power.",
    ],
    diagram: "doppler",
    diagramNote: "One U-238 capture resonance (6.67 eV) computed at two temperatures. Heat the fuel and the line widens. The readout is the self-shielded capture, which is what rises.",
    approx: [
      "One resonance with a round peak height and a typical 60 b dilution. The trend (wider, lower, more capture as the fuel heats) is the physics; the percentages are illustrative, of the right size but not a coefficient for any core.",
      "This game's OpenMC PWR comes out with a slightly positive MTC at hot zero power. That is the low-power, early-cycle case the lesson describes, made stronger because the model carries a lot of boron and no burnable absorbers. Its error bar is wide because the case warms the water by only 18 K.",
    ],
    numbers: [
      { label: "Doppler coefficient (typical)", value: "≈ −1 to −3 pcm/°F", ref: "CATAWBA" },
      { label: "Doppler, this game's PWR (OpenMC)", value: `${signed(perF(O.pwr.dopplerPcmPerK.v), 1)} pcm/°F (${signed(O.pwr.dopplerPcmPerK.v, 2)} pcm/K), hot zero power`, ref: "OPENMC_RUN" },
      { label: "MTC, this game's PWR (OpenMC)", value: `${signed(perF(O.pwr.mtcPcmPerK.v), 1)} pcm/°F (${signed(O.pwr.mtcPcmPerK.v, 1)} ± ${n(O.pwr.mtcPcmPerK.s ?? 0, 1)} pcm/K) at hot zero power, 975 ppm`, ref: "OPENMC_RUN" },
      { label: "Void coefficient, this game's BWR (OpenMC)", value: `${signed(O.bwr.voidCoeff0to40PcmPerPct.v, 0)} pcm per % void up to 40 %, ${signed(O.bwr.voidCoeff40to70PcmPerPct.v, 0)} from 40 to 70 %`, ref: "OPENMC_RUN" },
      { label: "Salt temperature, this game's molten salt reactor (OpenMC)", value: `${signed(O.msr.saltCoeffPcmPerK.v, 1)} pcm/K; graphite ${signed(O.msr.graphiteCoeffPcmPerK.v, 1)} pcm/K`, ref: "OPENMC_RUN" },
      { label: "MTC, BOC HFP (typical)", value: "≈ 0 to −10 pcm/°F", ref: "CATAWBA" },
      { label: "MTC, EOC HFP (typical)", value: "≈ −25 to −45 pcm/°F", ref: "SALEM" },
      { label: "Power defect", value: "≈ 1,000–1,500 pcm BOC; 2,000–3,000 EOC", ref: "SALEM" },
    ],
    questions: [
      {
        id: "feedback-first",
        ask: "Power steps up. Which feedback acts first?",
        choices: [
          { label: "Doppler, in the fuel", ok: true, why: "The fuel heats in the same instant the fissions do. The water takes seconds." },
          { label: "The moderator coefficient", ok: false, why: "Heat has to conduct out of the pellet and through the cladding first." },
          { label: "Xenon", ok: false, why: "Xenon works over hours." },
        ],
      },
    ],
    desk: ["Doppler", "MTC"],
    bench: ["trainer"],
    seen: "The ΔT bench's power defect and coolant coefficient.",
    refs: ["CATAWBA", "SALEM", "DOE2", "OPENMC_RUN"],
  },
  {
    id: "poisons",
    title: "Xenon and samarium",
    tier: 2,
    track: "physics",
    still: "xenon",
    priya: "Xenon remembers where the power was. After a trip it comes back for you.",
    plain: [
      "Two fission products absorb slow neutrons so strongly that they change how the plant runs. Xenon-135 has the largest absorption cross section known, about 2.6 million barns.",
      "About 95% of xenon comes from the decay of iodine-135 (half-life 6.57 h) and the rest directly from fission. At power, xenon is also burned off by the flux itself. It settles to equilibrium in about 40–50 hours, worth about 2,500–3,000 pcm in a PWR.",
      "After a trip the burning stops but the iodine keeps decaying into xenon, so xenon climbs. It peaks roughly 8–11 hours after the trip (later and higher the higher the flux was), then decays (half-life 9.14 h). It is nearly gone after three days. If there isn't enough spare reactivity to overcome the peak, you can't restart until it decays: the iodine pit. Restarting burns xenon out quickly, which the operators must allow for.",
      "In a big core, xenon can also slosh between top and bottom over about a day (axial oscillations, period about 30 h in a large PWR), which is why axial flux difference is watched.",
      "Samarium-149 comes from promethium-149 (half-life 53.1 h) and never decays. Its equilibrium (about 650 pcm) doesn't depend on power. After shutdown, the promethium keeps turning into samarium, so samarium rises and stays until you restart.",
    ],
    diagram: "xenon",
    diagramNote: "The curves integrate the iodine–xenon and promethium–samarium equations through a trip from full-power equilibrium. Set your spare reactivity to see when the pit opens and closes.",
    approx: ["Flux-weighted 4 × 10¹³ n/cm²·s, with worths scaled to a typical 2,700 pcm of xenon and 650 pcm of samarium. The peak lands at 8.8 h and about 2.2× equilibrium; published teaching figures run 8–11 h and roughly 1.5–2.5×, depending on the flux."],
    numbers: [
      { label: "I-135 half-life", value: "6.57 h", ref: "DOE2" },
      { label: "Xe-135 half-life", value: "9.14 h (DOE prints 9.10)", ref: "XE135" },
      { label: "Xe-135 absorption", value: "≈ 2.6 × 10⁶ b", ref: "DOE2" },
      { label: "Equilibrium xenon worth (typical PWR)", value: "≈ 2,500–3,000 pcm", ref: "SALEM" },
      { label: "Peak after a trip", value: "≈ 8–11 h later (DOE example: 10–11 h)", ref: "DOE2" },
      { label: "Peak size after a trip", value: "≈ 1.5–2.5× equilibrium", approx: "Grows with the flux before the trip; this diagram gives about 2.2×." },
      { label: "Axial xenon oscillation, large PWR", value: "≈ 30 h period", ref: "HRTD14" },
      { label: "Pm-149 half-life; Sm-149", value: "53.1 h; stable", ref: "DOE2" },
      { label: "Equilibrium samarium worth", value: "≈ 650 pcm", ref: "WTSM21" },
    ],
    questions: [
      {
        id: "poisons-peak",
        ask: "A week at 100%, then a trip. When is xenon at its worst?",
        choices: [
          { label: "About 8–11 hours later", ok: true, why: "Iodine keeps making xenon while nothing burns it, until the xenon's own decay wins." },
          { label: "At the moment of the trip", ok: false, why: "That is equilibrium. The build-up comes after." },
          { label: "Three days later", ok: false, why: "By three days, xenon has nearly decayed away." },
        ],
      },
      {
        id: "poisons-restart",
        ask: "Five hours after the trip, xenon is climbing toward the most your rods and boron can overcome. You:",
        choices: [
          { label: "Restart only if the margin covers the coming peak; otherwise wait it out", ok: true, why: "Restarting into a xenon build-up means chasing a poison that is still growing. Overcoming it means diluting boron or pulling rods, so you need the margin first." },
          { label: "Add boron to be safe, then restart", ok: false, why: "Boron takes reactivity away. To overcome xenon you would dilute." },
          { label: "Restart now and pull harder later", ok: false, why: "That plan is where the iodine pit traps people." },
        ],
      },
      {
        id: "poisons-sm",
        ask: "After a long shutdown, samarium is:",
        choices: [
          { label: "Higher than at power, and staying there", ok: true, why: "Promethium decays into stable samarium, and nothing burns it until you restart." },
          { label: "Gone", ok: false, why: "Sm-149 is stable. It doesn't decay." },
          { label: "The same as at power", ok: false, why: "The promethium inventory adds to it after the trip." },
        ],
      },
    ],
    desk: ["xenon"],
    bench: ["load"],
    seen: "The xenon night on the floor, and LOAD.CAB's \"xenon follows power\" board.",
    refs: ["DOE2", "XE135", "SALEM", "WTSM21", "HRTD14"],
  },
  {
    id: "heat",
    title: "Heat has to leave",
    tier: 1,
    track: "heat",
    still: "pwr",
    priya: "A reactor that can't move its heat is just a hot rock. Count the flow before you count the power.",
    plain: [
      "Every watt made in the core has to be carried away, every second. The rule is Q = ṁ · c_p · ΔT: heat equals mass flow times heat capacity times temperature rise.",
      "In a 4-loop PWR, about 18,000 kg of water a second enters the vessel near 292 °C and leaves near 325 °C. The pressurizer holds the system at 15.5 MPa (2250 psia) so it can't boil. That carries 3,411 MW.",
      "If flow falls at the same power, ΔT has to rise. If power rises at the same flow, so does ΔT. Steam generators hand the heat to a second loop, which boils at about 6–7 MPa and drives the turbine.",
      "Averaged over the core, each metre of fuel rod makes about 18 kW (5.4 kW per foot). The hottest spots run more than twice that, which is why peaking is limited.",
    ],
    diagram: "heat",
    diagramNote: "The temperatures come straight from Q = ṁ c_p ΔT with c_p ≈ 5.4 kJ/kg·K. Drop the flow or raise the power and watch the hot leg.",
    approx: ["c_p is held at 5.4 kJ/kg·K (it rises toward the hot leg) and T_cold at 292 °C, so the hot leg is close to, not exactly, a plant's program."],
    numbers: [
      { label: "Core power (4-loop)", value: "3,411 MWt", ref: "CATAWBA" },
      { label: "Pressure", value: "15.5 MPa (2250 psia)", ref: "WTSM32" },
      { label: "T_cold / T_hot", value: "≈ 292 °C / ≈ 325 °C", ref: "CATAWBA" },
      { label: "Vessel flow", value: "≈ 17,500–18,250 kg/s", ref: "CATAWBA" },
      { label: "Average linear heat rate", value: "≈ 17.8 kW/m (5.44 kW/ft)", ref: "WTSM22" },
      { label: "Steam pressure", value: "≈ 6–7 MPa", ref: "WTSM32" },
    ],
    questions: [
      {
        id: "heat-flow",
        ask: "Coolant flow drops 10% at the same power. ΔT across the core:",
        choices: [
          { label: "Rises by about 11%", ok: true, why: "ΔT = Q/(ṁ c_p). Cutting ṁ to 90% multiplies ΔT by 1/0.9." },
          { label: "Falls by 10%", ok: false, why: "Less water carrying the same heat has to heat up more, not less." },
          { label: "Stays the same", ok: false, why: "Only if power fell with the flow." },
        ],
      },
    ],
    desk: ["coolant", "moderator", "vessel"],
    bench: ["trainer"],
    seen: "The ΔT bench, the plant monitor's hot and cold legs, and the night board.",
    refs: ["CATAWBA", "WATTSBAR", "WTSM32", "WTSM22"],
  },
  {
    id: "types",
    title: "Four ways heat leaves",
    tier: 1,
    track: "heat",
    still: "pwr",
    priya: "Same physics, four plumbers. Learn the loop before you learn the plant.",
    plain: [
      "A PWR keeps its water liquid under pressure and boils a second loop in the steam generators. The water that touches the fuel never reaches the turbine.",
      "A BWR lets the water boil in the core at about 7 MPa and sends that steam straight to the turbine. Recirculation flow sweeps the bubbles out; more flow means fewer voids, more moderation, and more power.",
      "A pebble bed uses helium gas and fuel in tennis-ball-sized graphite pebbles. Each pebble holds thousands of TRISO particles, each with its own ceramic coating. The gas doesn't boil or change phase, so it can run hot.",
      "A molten salt reactor dissolves the fuel in a salt that stays liquid near atmospheric pressure. When the salt heats it expands and pushes fuel out of the core; that is its fast feedback. Some delayed-neutron precursors decay out in the loop, so β_eff is smaller than β.",
    ],
    diagram: "spectra",
    diagramNote: "Four fuel-region spectra per unit lethargy, peak 1, this game's plants (OpenMC).",
    approx: ["The BWR's ≈ 7 MPa (about 1,000 psi) is a textbook rounding; individual plants differ a little."],
    numbers: [
      { label: "PWR pressure", value: "15.5 MPa (2250 psia)", ref: "WTSM32" },
      { label: "BWR pressure", value: "≈ 7 MPa (about 1,000 psi)", approx: "A textbook rounding; individual plants differ a little." },
    ],
    questions: [
      {
        id: "types-boil",
        ask: "Which plant boils water in the core and sends that steam to the turbine?",
        choices: [
          { label: "The BWR", ok: true, why: "Boiling water reactor: one loop, steam straight from the core." },
          { label: "The PWR", ok: false, why: "A PWR keeps its core water liquid at 15.5 MPa and boils a separate loop." },
          { label: "The pebble bed", ok: false, why: "Helium carries its heat; nothing boils in the core." },
        ],
      },
    ],
    desk: ["coolant", "vessel"],
    bench: [],
    seen: "Priya's designer: pick the type and the whole site changes.",
    refs: ["WTSM32", "DOE2"],
  },
  {
    id: "decay",
    title: "Decay heat",
    tier: 1,
    track: "safety",
    still: "conservative",
    priya: "The rods stop the fission. Nothing stops the decay. Cooling is the job after the trip.",
    plain: [
      "When the rods drop, fission power falls away within a minute or two, but the fission products already in the fuel keep decaying, and that decay is heat.",
      "Right after shutdown it is about 6–7% of full power. After a minute it is about 2.5%, after an hour about 1–1.5%, after a day about 0.5%, after a week about 0.2%. For a 3,411 MW core, an hour after a trip still means roughly 35–50 MW.",
      "No control can switch it off; only cooling removes it. Three Mile Island (1979) and Fukushima Daiichi (2011) were both cooling failures after the reactors had already shut down.",
      "It is why a molten salt reactor's drain tank still has to be cooled, why spent fuel sits under water, and why half the night board watches cooling, not power.",
    ],
    diagram: "decay",
    diagramNote: "The curve is the Way–Wigner fit (good from about 10 s to 100 days) for a core that ran a year. Engineers use the ANS-5.1 standard for design.",
    approx: ["Way–Wigner is a fit. It can differ from the ANS-5.1 standard by tens of percent at some times, which is why the one-hour figure is quoted anywhere from 1% to 1.5%."],
    numbers: [
      { label: "Way–Wigner", value: "P/P₀ ≈ 0.0622 [t^−0.2 − (t + T)^−0.2]", ref: "WAYWIGNER" },
      { label: "At shutdown", value: "≈ 6–7%", ref: "DOE2" },
      { label: "After 1 hour", value: "≈ 1–1.5%", ref: "DOE2" },
      { label: "After 1 day / 1 week", value: "≈ 0.5% / ≈ 0.2%", ref: "WAYWIGNER" },
    ],
    questions: [
      {
        id: "decay-hour",
        ask: "An hour after a trip from 3,411 MWt, roughly how much heat is the core still making?",
        choices: [
          { label: "About 35–50 MW", ok: true, why: "About 1–1.5% of full power, enough to boil off a great deal of water if cooling stops." },
          { label: "Essentially none: the reactor is shut down", ok: false, why: "Shut down means no fission. Decay goes on." },
          { label: "About 200 MW", ok: false, why: "That's the ~6% at the moment of shutdown. An hour later it has fallen to around 1%." },
        ],
      },
    ],
    floor: {
      skill: "Conservative decisions",
      text: "When cooling is in doubt, protect cooling first and argue later. A plant that's shut down and cooled can wait for the answer.",
      question: {
        id: "floor-cooling",
        ask: "After a trip, one cooling train shows an odd flow reading. You:",
        choices: [
          { label: "Treat it as real, start the backup, then investigate", ok: true, why: "The cost of being wrong about decay heat removal is far higher than a wasted pump start." },
          { label: "Assume an instrument fault until proven otherwise", ok: false, why: "That bets the cooling on the instrument being the problem." },
          { label: "Leave it; the reactor is shut down", ok: false, why: "Shut down is when decay heat is all there is to remove." },
        ],
      },
    },
    desk: [],
    bench: [],
    seen: "The night board's cooling alarms and the salt plant's drain tank.",
    refs: ["DOE2", "WAYWIGNER"],
  },
  {
    id: "limits",
    title: "Peaking and thermal limits",
    tier: 3,
    track: "fuel",
    still: "shuffle",
    priya: "The average never melts. The hottest pin decides what the whole core is allowed to do.",
    plain: [
      "Power isn't even across the core. The limits are set by the hottest spots, measured as peaking factors (the hottest value divided by the average).",
      "F_Q(Z), the heat flux hot channel factor, is the hottest local spot. It guards the fuel centreline and the cladding temperature in an accident, and is limited to about 2.3–2.5. F_ΔH, the nuclear enthalpy rise hot channel factor, is the hottest whole rod. It guards against DNB, and is limited to about 1.5–1.65.",
      "DNB (departure from nucleate boiling) is when bubbles stop leaving the cladding and merge into a vapour film. The film insulates, heat transfer collapses, and the cladding temperature jumps by hundreds of degrees. DNBR is the margin to it; its limit depends on the correlation used (for example 1.30 for W-3, 1.17 for WRB-1).",
      "Rods in the top of the core push power to the bottom (negative axial offset), so axial flux difference is held in a band. Across the core, the loading pattern sets the radial shape: fresh fuel inside, burned fuel on the rim (low leakage) saves neutrons and spares the vessel, but makes inner peaks that burnable absorbers have to control.",
    ],
    diagram: "radial",
    diagramNote: "A one-group diffusion solve along the core height with lumped feedback. Push a bank in from the top and watch the shape, F_Z and axial offset move.",
    approx: ["One energy group, one dimension, a smeared bank and one lumped feedback term: the shapes and trends are right; a real F_Z and axial offset come from 3-D core codes and flux maps."],
    numbers: [
      { label: "F_Q(Z) limit (typical)", value: "≈ 2.32–2.5", ref: "WTSM22" },
      { label: "F_ΔH limit (typical)", value: "≈ 1.49–1.65", ref: "SALEM" },
      { label: "Peak linear heat basis", value: "13.6 kW/ft (44.6 kW/m)", ref: "WTSM22" },
      { label: "DNBR limit", value: "correlation-specific: 1.30 W-3, 1.17 WRB-1", ref: "WTSM22" },
      { label: "Tech spec names", value: "TS 3.2.1 F_Q(Z), TS 3.2.2 F_ΔH", ref: "TS_FQ" },
    ],
    questions: [
      {
        id: "limits-axial",
        ask: "A bank sits deep in the top of the core. The power shape:",
        choices: [
          { label: "Shifts toward the bottom; axial offset goes negative", ok: true, why: "The absorber eats flux at the top, so the bottom carries more of the power." },
          { label: "Shifts to the top", ok: false, why: "The rod is in the top; that's where flux is being taken away." },
          { label: "Doesn't change; only total power changes", ok: false, why: "Rods reshape the flux as well as lowering it." },
        ],
      },
      {
        id: "limits-rim",
        ask: "Why put burned fuel on the rim (a low-leakage pattern)?",
        choices: [
          { label: "Fewer neutrons leak, and the vessel sees less fluence", ok: true, why: "The rim is where neutrons escape, so put the fuel with least to give there." },
          { label: "Burned fuel is hotter, so it belongs outside", ok: false, why: "Burned fuel makes less power, not more." },
          { label: "It flattens the power everywhere for free", ok: false, why: "It raises inner peaking, which burnable absorbers have to hold down." },
        ],
      },
    ],
    desk: ["Fq"],
    bench: ["shuffle"],
    seen: "The Friday shuffle and the refuelling outage's F_ΔH map.",
    refs: ["WTSM22", "SALEM", "TS_FQ"],
  },
  {
    id: "barriers",
    title: "Barriers, the pool, and the blue glow",
    tier: 1,
    track: "safety",
    still: "barriers",
    priya: "Every barrier is somebody's job. Know which one your work could open.",
    plain: [
      "Fission products are kept from the public by barriers in series. US regulation counts three in a water reactor: the fuel cladding, the reactor coolant pressure boundary, and the containment. The IAEA's defence-in-depth view adds the ceramic fuel pellet as a fourth. Both are right; say which you mean.",
      "Other designs place them differently. In a pebble bed, each TRISO particle's silicon carbide and carbon coatings are the main barrier. In a molten salt reactor, the salt itself holds many fission products chemically. The primary boundary, the reactor cell and the facility containment do the rest, and an off-gas system catches the noble gases. The graphite there is a moderator, not a barrier.",
      "Spent fuel sits in a pool with at least 23 feet (about 7 m) of water over it. The water shields, cools, and scrubs iodine if an assembly is ever damaged.",
      "The blue glow is Cherenkov light: electrons moving faster than light does in water. In a spent fuel pool they come mostly from gamma rays knocking electrons loose (Compton scattering). It glows because the fuel is radioactive, not because it is hot.",
    ],
    diagram: "barriers",
    diagramNote: "The rings are drawn in order from fuel to public. A dashed ring is one that only some frameworks count.",
    approx: [],
    numbers: [
      { label: "US three barriers", value: "clad, RCS pressure boundary, containment", ref: "WTSM32" },
      { label: "IAEA four", value: "adds the fuel matrix", ref: "INSAG10" },
      { label: "Spent fuel pool level", value: "≥ 23 ft over irradiated fuel", ref: "SFP" },
      { label: "Cherenkov in a pool", value: "mostly Compton electrons from gammas", ref: "CHERENKOV" },
    ],
    questions: [
      {
        id: "barriers-msr",
        ask: "In a molten salt reactor, which is NOT a credited fission-product barrier?",
        choices: [
          { label: "The graphite", ok: true, why: "Graphite moderates neutrons. It holds some gases, but it isn't a designed barrier." },
          { label: "The fuel salt", ok: false, why: "The salt retains many fission products chemically and is counted in functional containment." },
          { label: "The reactor cell", ok: false, why: "The cell is one of the intermediate layers." },
        ],
      },
    ],
    floor: {
      skill: "LOTOTO, verification and ALARA",
      text: "Before you open a barrier, lock and tag the energy, then try it: Lock, Tag, Try, zero energy. A second person checks independently, separately and later, not by watching you (that's concurrent verification). Near the fuel, cut time, add distance, use shielding.",
      question: {
        id: "floor-verify",
        ask: "A valve lineup needs independent verification. The second check is:",
        choices: [
          { label: "A second qualified person, checking on their own, after you", ok: true, why: "Independence means they don't watch you or take your word for it." },
          { label: "Your partner watching while you turn it", ok: false, why: "That is concurrent verification, a different tool." },
          { label: "You, re-checking an hour later", ok: false, why: "Same person, same blind spot." },
        ],
      },
    },
    desk: ["clad", "pellet"],
    bench: [],
    seen: "The pool camera on the night board and its water-over-fuel gauge.",
    refs: ["WTSM32", "INSAG10", "SFP", "CHERENKOV", "ZIRC"],
  },
  {
    id: "methods",
    title: "How engineers calculate a core",
    tier: 3,
    track: "physics",
    still: "export",
    priya: "Diffusion tells you the shape. Monte Carlo tells you the truth, slowly. Know which one you're holding.",
    plain: [
      "Diffusion theory treats neutrons like heat spreading out: flux flows from high to low (J = −D∇φ), and a core's flux makes a hill that is highest in the middle. It's fast, it's what core-follow codes use, and it's what Priya's desk solves.",
      "Monte Carlo follows individual neutrons, one random history at a time: where it flies, what it hits, whether it scatters, is captured, or causes fission. Average enough histories and you get k and the power everywhere.",
      "The first batches only let the fission source settle (inactive batches); results are tallied over the active ones. The statistical error on k falls as 1/√N: four times the batches halves it. Tricks like implicit capture (survival biasing: the neutron carries on at a lower weight instead of dying) and Russian roulette (ending some light neutrons fairly) cut the variance; they are not physical events.",
      "OpenMC is a free Monte Carlo code. Priya's desk can export your design as an OpenMC input to run yourself. The outage's core uses real measured data from the BEAVRS benchmark.",
    ],
    diagram: "mc",
    diagramNote: "Each batch here really is 200 random neutron histories in an infinite medium, whose exact k∞ is known, so you can watch the estimate close in and the band narrow as 1/√N.",
    approx: ["An infinite medium with a known exact answer, so you can check the error bars. Real core models need inactive batches and far more histories."],
    numbers: [
      { label: "Fick's law", value: "J = −D ∇φ", ref: "DOE2" },
      { label: "Monte Carlo error", value: "σ ∝ 1/√N (active batches)", ref: "OPENMC" },
      { label: "Inactive batches", value: "50–100 for small models, hundreds for large", ref: "OPENMC" },
      { label: "This game's own OpenMC runs", value: `${O.run.cases} cases of the four plants in ${n(O.run.hours, 1)} h on ${O.run.threads} threads; each full core's k to about ± 0.0003`, ref: "OPENMC_RUN" },
    ],
    questions: [
      {
        id: "methods-batches",
        ask: "You run four times as many active batches. The standard error on k:",
        choices: [
          { label: "Halves", ok: true, why: "σ goes as 1/√N, and √4 = 2." },
          { label: "Falls to a quarter", ok: false, why: "That would need 16 times the batches." },
          { label: "Stays the same", ok: false, why: "More independent samples always tighten the mean." },
        ],
      },
    ],
    desk: ["D", "∇²φ"],
    bench: ["mc"],
    seen: "PHYS.CAB's analog Monte Carlo, the design desk below, and its OpenMC export.",
    refs: ["DOE2", "OPENMC", "BEAVRS", "OPENMC_RUN"],
  },
];

export const TOPIC_INDEX: Record<TopicId, number> = Object.fromEntries(CURRICULUM.map((t, i) => [t.id, i])) as Record<TopicId, number>;

/**
 * Priya's reading for the day, shown on the mission board: the path in order, one topic a working day, except that
 * every Friday (day 5, 10, …) is peaking and thermal limits, because Friday is when fuel gets shuffled.
 */
export function topicForDay(day: number): Topic {
  const d = Math.max(1, Math.floor(day));
  if (d % 5 === 0) return CURRICULUM[TOPIC_INDEX.limits];
  const rest = CURRICULUM.filter((t) => t.id !== "limits");
  const workday = d - 1 - Math.floor((d - 1) / 5); // days before this one that were not Fridays
  return rest[workday % rest.length];
}

/** Save flags for progress, so no save.ts change is needed: read, and each question answered right. */
export const readFlag = (id: TopicId) => `acad:${id}:read`;
export const rightFlag = (q: string) => `acad:q:${q}`;
export function mastery(flags: Record<string, unknown>, t: Topic) {
  const qs = [...t.questions, ...(t.floor ? [t.floor.question] : [])];
  const right = qs.filter((q) => !!flags[rightFlag(q.id)]).length;
  return { read: !!flags[readFlag(t.id)], right, of: qs.length, done: right === qs.length };
}
