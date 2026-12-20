# Part 1 evidence — OpenMC diagrams

## What changed
- Added `SpectraDiagram`, `RadialPowerDiagram`, `PebbleCriticalDiagram` to `src/game/academy/Diagrams.tsx`.
- Pure helpers `quarterFold` and `pebbleOneM` so the pictures are computed from `OPENMC`.
- Pointed the `types`, `limits` and `criticality` topics at the new diagrams in `curriculum.ts`.
- Extended `scripts/openmc-results.test.mjs` with two contract tests (folded mean/peak, 1/M extrapolation).

## Checks
- `node --test scripts/openmc-results.test.mjs` → 6/6 pass (including the two new ones).
- No hard-coded result values in the new diagram source (all numbers come from `OPENMC` or the helpers).

## Screenshots
UNVERIFIED in this environment (full Vite + browser capture not run here). Expected paths once captured:
- spectra-1280.png / spectra-390.png
- radial-1280.png / radial-390.png
- pebble1m-1280.png / pebble1m-390.png

## Placement note
The three diagrams sit in the topics the brief named. If the types topic already has a schematic panel that should stay, the spectra can be added beside it; owner can decide after seeing the screenshots.
