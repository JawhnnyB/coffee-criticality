# The Academy, rebuilt from the ground up (28 November 2026)

The owner asked for everything in the education review (`../2026-11-28-education/README.md`) to be fixed: academically sound, with visuals that correspond to the physics they teach. A research sheet built from DOE-HDBK-1019, the NRC Westinghouse Technology Systems Manual, and the Catawba, Watts Bar and Salem UFSARs set the numbers. Branch: `c/academy`. No frozen file was touched.

## What the Academy is now

`src/game/academy/` holds the whole course.

| File | What it does |
|---|---|
| `physics.ts` | The maths behind every picture. 13 tests in `scripts/academy-physics.test.mjs` hold it to published figures. It covers:<br>• six-group inhour period, prompt jump, SUR;<br>• rod S-curve and bell, bank overlap;<br>• subcritical multiplication;<br>• iodine–xenon and promethium–samarium equations;<br>• Way–Wigner decay heat;<br>• Q = ṁ c_p ΔT;<br>• Doppler broadening;<br>• bare-core leakage;<br>• six-factor life cycle;<br>• 1-D diffusion axial shape with feedback;<br>• a checkable analog Monte Carlo. |
| `Diagrams.tsx` | 13 pixel-grid diagrams drawn from `physics.ts`, plus the barriers rings and the type loops. Sliders change only the inputs, never the maths. |
| `curriculum.ts` | 15 topics in the order a reactor works. Each has:<br>• plain text;<br>• a cited key-number table (69 numbers);<br>• "predict" questions that explain every answer (20 in all);<br>• a floor-culture scenario where the physics makes it matter (5);<br>• desk links and bench links;<br>• where it shows up in the game. |
| `refs.ts` | 20 sources with links, shown on every topic. |
| `AcademyStage.tsx` | The screen:<br>• the path;<br>• Priya's line;<br>• the floor (text, diagram, questions);<br>• the desk (term lessons);<br>• the bench (cabinets);<br>• key numbers and sources. |

Progress lives in save flags (`acad:<topic>:read`, `acad:q:<question>`), so `save.ts` is unchanged. The frozen sim still pages with the arrow keys and marks a page read on close; `ACADEMY` in `content.ts` is now derived from the curriculum. Priya's reading for the day sits on the mission board, and every Friday it is peaking, the shuffle's topic.

**The path:**
1. Where the heat comes from
2. Six factors
3. Size and leakage
4. Criticality and the startup
5. Delayed neutrons and the period
6. Control rods
7. Boron
8. Temperature feedback
9. Xenon and samarium
10. Heat has to leave
11. Four ways heat leaves
12. Decay heat *(new)*
13. Peaking and thermal limits *(DNB new)*
14. Barriers, the pool and the blue glow
15. How engineers calculate a core

Startup / 1/M, boron and samarium are also new.

## The review's items, one by one

| # | Was | Now |
|---|---|---|
| 1 | Rods page: the *pellet* eats fewer neutrons | The *rod* absorbs fewer, more reach the fuel, f rises (curriculum rods; question `rods-out`) |
| 2 | ROD.BANK summed a bell, so a full-in bank was worth 0 | Integral S-curve worth from `physics.ts`; the tip glows where the bell peaks |
| 3 | Steps counted in; rods drawn from below | Steps withdrawn (0 in, 228 out), rods from the top. A→D overlap enforced (`sequenceOk`); level 1 is a real startup that ends on SUR ≤ 1 DPM |
| 4 | PHYS.CAB clad ate 42% | 3% per collision; the brief says why zirconium is used |
| 5 | Prompt T ≈ ℓ/ρ | Λ/(ρ − β) in the curriculum, `nuclearLab.ts` and the period diagram (which solves the full inhour equation) |
| 6 | "Period collapses at $1" | "Shortens smoothly; past $1 the generation time sets the pace" (DOE). The diagram shows the smooth curve |
| 7 | Xenon quiz: "have the boron"; "pit is hours away" | Restart only with margin (dilute or pull), otherwise wait. The xenon diagram lets you set your margin and see the pit open and close |
| 8 | F_q ≠ F_Q; codex "hottest assembly" | F_Q(Z) is the heat flux hot channel factor (TS 3.2.1), F_ΔH the enthalpy rise (TS 3.2.2); the shuffle's number is called assembly peaking (`nuclearLab.ts`, `codex.ts`) |
| 9 | β quiz punished "more β is safer" | Gone. The delayed topic teaches that a burned core's smaller β makes each pcm more dollars (question `delayed-eoc`) |
| 10 | "Implicit capture is a transient"; "stderr of generation k" | Survival biasing and Russian roulette are variance reduction; σ of the mean ∝ 1/√N (PHYS.CAB brief, methods topic, MC diagram) |
| 11 | "Hold k∞ near 1" on a leaking pin | "Hold k near 1"; HUD reads k; the brief names leakage |
| 12 | LOAD.CAB: coolant leak called PNL | A leak is a coolant leak; the brief points to the Academy for the real xenon curve |
| 13 | Mirrored pin P_NL 0.998 | 1, in the text and in `computeKeff` |
| 14 | Linear heat scaled with enrichment | Power only (`plant.ts`) |
| 15 | BWR 7.2 vs 7.0, pebble 6.0 vs 7.0 MPa | 7.0 everywhere; the codex apologies retired |
| 16 | "Fuel pool level 7.0 m" | "Pool water over fuel", normal 7.6 m, low alarm at the 23 ft (7.0 m) Standard Tech Spec minimum |
| 17 | Outage header said "no thermal feedback" | "No explicit temperature model; one fitted feedback term" |
| 18 | "Core HOT — Cherenkov" | "At power: Cherenkov blue (light from radiation, not heat). Shut down: fuel still glows faintly from decay." |
| — | Dead "Not in this build" box | Gone |
| — | 3–4 disclaimers per page | One line at the top of the Academy. The Academy and the cabinets were trimmed, as were the captions, term lessons and HUD copy; dialogue was left for the owner |
| — | Painted and placeholder plates | Each topic's picture is now a diagram of its physics: 13 computed from `physics.ts`, plus the barrier rings and the plant loops |
| — | Tiers that ignored difficulty | Level 1 has no equations; level 3 has the engineers' equations |
| — | Learning not tied to the story | Daily reading on the mission board; Friday = peaking; each topic says where it shows up |

## Approximations, marked (owner: "an approximate is fine if it's near the expected value; make it clear")

- **Under each diagram:** an "≈ Approximations in this picture" box says what the picture simplifies and how close it stays (`approx` in `curriculum.ts`). For example:
  - the xenon curve's flux and its 2.2× peak against the published 1.5–2.5×;
  - the 1,000 pcm bank;
  - Way–Wigner against ANS-5.1.
- **In the key numbers:** approximate rows carry "≈ approx." and a one-line reason. They are:
  - fresh-lattice k∞ ≈ 1.3;
  - leakage "a few percent";
  - M² ≈ 60 cm²;
  - the xenon peak's size;
  - BWR ≈ 7 MPa.
- **On the ΔT bench:** a "≈ approx." line names its one-group kinetics at 3× speed. It gives its power defect and coolant coefficient beside the real PWR ranges they sit in (1,200 pcm against 1,000–1,500 early in a cycle; −25 pcm/°C = −14 pcm/°F against 0 to −45).
- **Tests:** `scripts/academy-curriculum.test.mjs` checks that:
  - every number is either cited or marked approximate with a reason;
  - each question has one right answer;
  - the bench's coefficients stay inside the ranges it quotes.

## Research corrections applied

The Academy follows the research sheet where it corrected the common figures:
- Xe-135 half-life 9.14 h (DOE prints 9.10 h);
- Pu-239 β 0.0020–0.0021;
- decay heat at 1 h is 1–1.5%;
- Sm-149 cross section 4.1 × 10⁴ b;
- PWR axial xenon oscillations about 30 h;
- a spent fuel pool glows mostly from Compton electrons;
- DNBR limits are tied to their correlation;
- three barriers (NRC) versus four (IAEA), named as such.

Plant- and cycle-specific values (boron worth, MTC, rod worths, β_eff, F_ΔH) are labelled "typical".

## Checks

- **`academy.mjs`**, real input at 1280 and 390 (`academy.txt`, 43/43 pass). It:
  - reads the mission board (unfolded on the phone like a player);
  - opens the Academy from the taskbar and walks all 15 topics (`d01–d15-*.png`);
  - answers questions right and wrong;
  - drags the period and xenon sliders with the keyboard (`slider-*.png`);
  - checks the approximation box, the ≈ marks, and the ΔT bench's approximation line, leaving the bench by its own button (`approx-numbers-*.png`, `bench-approx-*.png`);
  - opens a desk lesson;
  - opens ROD.BANK from its topic and performs a full startup with the on-screen ▲ buttons:
    - B is refused before A reaches the overlap point;
    - A–C come out in overlap;
    - it goes critical with D at 132 steps on a 0.42 DPM startup rate and holds to "Critical" (`rods-*.png`);
  - checks that nothing runs off the phone screen.
- **Unit tests:** 456/456, including the 13 physics tests, the 5 curriculum tests and the mission-board reading test.
- **Typecheck:** best-effort typecheck of every edited file, clean.
- **PHYS.CAB** stays playable with transparent cladding. Left alone, the void event still lets the chain die, which is the challenge.
