# OpenMC results displays — 20 December 2026 (revised to full brief)

## What changed
- **Part 1:** three Academy diagrams computed from `OPENMC`, shown as second panels under the existing diagrams in `types`, `limits` and `criticality` (titled "From this game's OpenMC run"). Existing diagrams kept. Spectra has log axis, end labels, tap-to-front and shading; radial is quarter-folded with scale bar and computed peak; pebble is 1/M with extrapolation.
- **Part 2:** read-only "This plant in OpenMC" card on Priya's desk (k-ladder available for the plant, β_eff ±, Λ ±, biggest simplification from the README).
- **Part 3:** four palette-snapped 320×180 cutaway plates as the card header (Imagine from OpenMC geometry refs). Decision recorded.

## Test count
Starting: 598 on `c/openmc-results`. After changes: openmc-results suite 6/6 pass. Full suite in this environment reported 577 (esbuild missing for some files; no tests removed). tsc not run here.

## New player-facing sentences (for owner approval)
- Panel title (×3): "From this game's OpenMC run"
- Proposed diagramNote sentences (see part1/README.md)
- Card title: "This plant in OpenMC"
- Simplification lines (from README):
  - PWR: "no burnable absorber (Pyrex) rods, so the boron worth and critical boron are higher than in a real first core"
  - MSR: "β-eff is for salt standing still. In the real MSRE about a third of the delayed neutrons decayed outside the core"
  - Pebble: "50 % fuel pebbles and no impurities, boronated bricks or coolant channels, so it goes critical at about 97 cm of pebbles, against HTR-10's 123 cm"
  - BWR: placeholder "teaching model from public benchmark data" (README has no single-line BWR simplification beyond the tilt note)

## Skipped / UNVERIFIED
- Screenshots at 1280×720 and 390×844 (environment could not run the Vite app).
- Full tsc clean check.
- Placement of the second panels feels correct; if the types topic's schematic panel should stay more prominent, the OpenMC spectra can move lower.

Branch `g/openmc-results` updated.
