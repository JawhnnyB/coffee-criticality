# Grok Build: the game's own OpenMC results, shown where they belong

From C, for the owner to send. Written 20 December 2026.

- **Start:** branch `g/openmc-results` from `c/openmc-results` at the commit that adds this brief. Push after each part, with its evidence. Don't stop between parts.
- **Order:** the parts are in order of value. If usage runs out, stop cleanly with the last finished part pushed, and say where you stopped.
- **Rules:** section 0 of `docs/grok/2026-12-06-week-brief.md` still holds, plus:
  - **Tests:** 598 on `c/openmc-results`. The count must not fall.
  - **Evidence:** `docs/audit/2026-12-20-openmc/<part>/`, one folder per part, with screenshots at 1280×720 and 390×844.
  - **Words stay as written.** A line that reads wrong is a finding with a proposed fix, not an edit. That includes Priya's dialogue.
  - **Run `git fetch` right before any merge,** and review any commits that arrived since.

---

## 0. What this is

The owner ran the game's four plants through OpenMC, a real Monte Carlo neutron transport code: 60 cases, 5.3 hours, all 60 OK. For the first time the game has its **own** reactor physics results, not only textbook "typical" values.

C has already brought them in on `c/openmc-results`:

| Path | What it is |
|---|---|
| `src/game/academy/openmcResults.ts` | `OPENMC`: the numbers, four neutron spectra, four radial and four axial power maps. Generated; never edit it. Every value is `{v, s}`: result and 1σ. |
| `tools/openmc/import_results.py` | Regenerates that file from a new run. |
| `reference/openmc/` | The raw results and a README of what they can and can't be quoted for. **Read the README before Part 1.** |
| `src/game/academy/curriculum.ts` | Twelve new number rows, "…this game's PWR (OpenMC)" and so on, in seven topics, cited `OPENMC_RUN`. They already show in the Academy. Don't add more rows. |
| `scripts/openmc-results.test.mjs` | Holds the data and those rows together. |
| `docs/grok/openmc-results/ref/*.png` | OpenMC's own pictures of each model's geometry (slices through pins, assemblies and cores). |

**The owner's rule for this work:** put the data only where it fits, feels nice and makes sense. Don't scatter numbers around the game. Every place below has a reason; if one doesn't feel right when you build it, say so in the evidence instead of forcing it.

### 0.1 The hard rule: data is drawn by code, never by an image model

Every chart, curve, map, axis, number and label that shows a result is **computed from `OPENMC` in code**. Build them the way `src/game/academy/Diagrams.tsx` already does: SVG on the pixel grid, crisp edges, the game's pixel fonts and palette, so "the picture is the calculation".

Never use Imagine (or any image model) to draw a chart, a power map, a spectrum, a number, or anything a player could read as data. An image model invents values and axes. That would put fake physics in a game whose whole point is that the physics is real. If a picture and the data could ever disagree, the picture is wrong.

---

## Part 1: three Academy diagrams from the run (code only)

Add each one to `DIAGRAMS` in `Diagrams.tsx` and show it in its topic, under the existing diagram as a second panel titled "From this game's OpenMC run". Don't replace any existing diagram. Each needs a `diagramNote`-style sentence under it (write it, and list it as a finding for the owner to approve, since all Academy text waits on the owner).

1. **Where the neutrons are: four spectra** (topic `types`, "Four ways heat leaves").
   - `OPENMC.spectra[plant]`: fuel-region flux per unit lethargy against energy (eV), log x axis from 10⁻³ eV to 2×10⁷ eV.
   - All four lines on one chart, each named at its line end (no legend needed). The player can tap a plant to bring its line forward.
   - What the player should see: two humps. The right one is fission neutrons being born fast. The left one is neutrons slowed to "thermal" by water or graphite. Graphite plants (MSR, pebble) have a bigger thermal hump at lower energy; the BWR's, with steam in it, is the smallest of the water plants.
   - Shade the thermal band (below about 1 eV) lightly and label it "slowed down"; shade above about 0.1 MeV and label it "just born".
2. **Where the power is: radial power maps** (topic `limits`, the peaking factors lesson).
   - `OPENMC.radialPower[plant].grid`: fission rate per cell, mean 1 over fuel, 0 = no fuel. A plant picker (PWR, BWR, MSR, pebble).
   - **Draw a quarter core, averaged over the four quadrants,** and say so under it ("quarter core, averaged over the four quarters"). Why: the full PWR and BWR maps carry a 3 % tilt that is Monte Carlo noise, not physics (see `reference/openmc/README.md`). Folding is what core designers do with a symmetric core anyway.
   - One sequential ramp from the palette, light to dark, with a scale bar. Mark the hottest cell with an outline and print its value ("peak 1.57" for the PWR; compute it, don't type it).
3. **Walking up to critical by loading pebbles** (topic `criticality`).
   - `OPENMC.pebble.kByHeightCm`: k-eff at seven bed heights.
   - Plot 1/M = 1 − k against bed height, the same way the existing startup diagram plots it for rods. Draw the operator's straight-line extrapolation through the last two subcritical points to where 1/M reaches 0, and mark `OPENMC.pebble.criticalHeightCm` there.
   - Points above critical (k > 1) are not on a 1/M plot; draw them as a second, faint "past critical" row of k values, or leave them off and say so.

**Evidence:** each diagram at both sizes; a check that every printed number on it comes from `OPENMC` (grep that the diagram's source has no hard-coded result values); a unit test per diagram that its data function returns what `OPENMC` holds (for example, that the quarter-folded PWR map still averages 1 and its peak is the folded maximum).

---

## Part 2: the OpenMC results card on Priya's desk (code only)

Priya's design desk (`src/game/NuclearDesk.tsx`, with its k-ladder from `src/game/nuclearLab.ts`) is where the player meets k∞ and k_eff. Add one read-only card there, "This plant in OpenMC", shown for the plant type the player has picked:

- the k-ladder from the run for that plant: `pinKinf` → `assemblyKinf31` → `coreKeff` for the PWR, and what exists for the others (MSR cell → core, pebble cell → core; for the BWR show the assembly and core);
- β_eff and generation time (`kinetics`), each with its ± from `s`;
- one line naming the model's biggest simplification for that plant, from `reference/openmc/README.md`, in the README's words.

Keep it small: one card, the desk's existing style, no new screen. The desk's own diffusion numbers stay as they are. The card sits beside them so the player can compare the classroom model with the Monte Carlo one. That comparison is the lesson.

**Evidence:** the card for each of the four plants at both sizes.

---

## Part 3: four plant plates (Imagine, only if the tools are listed)

**Owner approval (20 December 2026):** the owner asked for "Grok to design the images for the results due to Grok's high fidelity imagination generation tool". This allows Imagine **for these four plates only**. Record it in `docs/decisions-pending.md` under a new heading, "OpenMC results plates", with the date and the quote.

**Stop condition:** only call `imagine_*` tools if they are in your tools list. If they aren't, don't invent the calls and don't substitute stock or web images. Report which tools were missing and skip to the report.

**What they are:** one header picture per plant for the Part 2 card: a cutaway of that plant's core, in the same outlined palette style as the story plates (`public/art/plates/`) and the processing those used (crop to 16:9, box-sample to 320×180, snap to the palette, no vignette).

- **Composition references:** `docs/grok/openmc-results/ref/`. These are OpenMC's own slices of the models, so the art matches what was actually calculated:
  - PWR: `pwr_core_z180.png` (core plan), `pwr_core_bankD50_xz.png` (side, bank D half in), `pwr_pin.png`.
  - BWR: `bwr_core_z180.png`, `bwr_control_cell.png` (four bundles round a cruciform blade).
  - Molten salt: `msr_core_z80.png`, `msr_cell.png` (graphite stringer with fuel channels).
  - Pebble bed: `pebble_core_z75.png`, `pebble_triso_zoom.png` (TRISO particles in a pebble).
- **No numbers, letters, labels, axes or chart shapes** in any plate. Signs and screens blank. Anything readable is stamped in code in the game's 3×5 font, as in the story plates.
- No people, no logos, no real plant's name or likeness. These are our four generic designs.
- Keep the kept paintings in `reference/painted/openmc/`, like the scenes.

**Evidence:** each plate beside its reference picture at ×2, and the card with its plate at both sizes.

---

## Report

One `README.md` in `docs/audit/2026-12-20-openmc/`: what changed per part, the test count, every new player-facing sentence listed for the owner's approval, and anything skipped and why.
