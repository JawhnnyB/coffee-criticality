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

---

## C's review fixes (20 December 2026)

Grok's branch failed the type check, and the tests didn't catch it because none of them render a screen. C fixed the following on this branch.

| # | Problem | Fix |
|---|---|---|
| 1 | `AcademyStage.tsx` used the three new diagrams without importing them, so the types, limits and criticality topics threw an error when opened. Two more type errors in `Diagrams.tsx`. | Imported them. The helpers moved to `src/game/academy/openmcDiagrams.ts`, a module with no React, and take read-only data. `tsc --noEmit` is clean. |
| 2 | The pebble 1/M plot marked the operator's line (92 cm) as "critical", while the same page's Academy row says 97 cm. Its dashed line drew only its two end pixels. | Both are marked now: "line: 92 cm" where the extrapolation reaches 0, and "OpenMC: 97 cm" as a gold marker. The line lands short of the real height, which is the safe side. The dashed line is drawn in full. |
| 3 | All four spectrum names sat at their line ends, which all meet at 20 MeV, so they piled up in the corner. Tapping a plant changed its colour but not the drawing order. Lines ran left of the axis. | Swatch chips under the chart, one per plant, act as the legend and the picker. The picked plant's line is drawn last at full strength, with its name on its thermal hump. The other lines keep their own colours, dimmed. Spectra are clipped to the axis. The band labels moved below the axis so they don't sit on the curves. |
| 4 | The desk card showed arrows with no numbers for the BWR, MSR and pebble bed. This was C's fault: the importer never exported those k values. The BWR caveat was a placeholder. | The importer now exports BWR assembly k∞ (40 % void) and core k_eff, MSR cell k∞, and pebble cell k∞ and core k_eff at 175 cm. The ladder and caveats come from `openmcLadder` and `openmcCaveat` in `openmcDiagrams.ts`. The pebble caveat's height is computed from the data. A BWR caveat line was added to `reference/openmc/README.md` and the card. |
| — | The power-map test re-implemented the fold instead of testing it. | The tests now cover the real helpers. Folded maps average 1 with the centre at [0][0], for all four plants. The 1/M line lands short of OpenMC's height. Names sit on the thermal humps. Every plant's ladder has numbers, with the core below the smallest piece. |
| — | Power-map colours were mixed by hand. The scale was five stripes. The quarter map had its centre at the bottom right. | One ramp from the palette (panel → copper → cream), a continuous scale bar, the centre at the top left labelled "centre", and the hottest value printed beside the scale. |
| — | Generation-time error printed as "± 0.0". | Printed to one significant figure. |
| — | `decisions-pending.md` entry. | Rewritten in the file's "Decided by the owner / Applied / Waiting" form, with the plate question for the owner. |

**Tests:** 602 of 602 pass. That is 598, minus Grok's 2 power-map and 1/M tests, plus C's 6. `tsc --noEmit` is clean.

**Screenshots:** `shots/`, made by `node scripts/openmc-shots.mjs` with `npm run play` running. There are 40 in all: each panel, each plant's view of the spectra and power map, and the desk card for each plant, at 1280×720 and 390×844. No page errors. The "SOUND ON" button in some panel crops is the game's own corner button, not part of the panel.

### New player-facing words, waiting on the owner (C's, in addition to Grok's list above)

- Spectra: "slowed down", "just born" (now under the axis), axis "neutron energy (eV)", "flux per lethargy".
- Power map: "centre", "hottest 1.46" (computed), "outlined", "quarter core, averaged over the four quarters".
- Pebble 1/M: "line: 92 cm", "OpenMC: 97 cm" (both computed), "points past critical (k above 1) left off".
- Card ladder labels: "pin k∞", "assembly k∞", "assembly k∞ (40% void)", "cell k∞", "core k_eff", "core k_eff at 175 cm".
- BWR caveat (new; C's words from the model set's simplification list): "One bundle design everywhere, and the steam voids are fixed at 0, 40 and 70 % up the core instead of following the power."

### Plates: the owner's call

None contains text. The BWR plate follows OpenMC's geometry well, with four bundles around a cruciform blade. The other three follow it loosely: the PWR shows round fuel rings instead of square assemblies in a stepped core; the MSR shows a triangular web instead of square graphite stringers; the pebble plate shows one large cut pebble instead of the bed. Keep them, or ask Grok for a second pass against `docs/grok/openmc-results/ref/`.
