# Part 1 evidence — OpenMC diagrams (revised to brief)

## What changed
- Three diagrams (`SpectraDiagram`, `RadialPowerDiagram`, `PebbleCriticalDiagram`) computed from `OPENMC`.
- Shown as a **second panel** under the existing diagram in topics `types`, `limits`, and `criticality`, titled "From this game's OpenMC run". Existing diagrams were not replaced.
- Spectra: log energy 1e-3–2e7 eV, four lines named at ends, tap to bring forward, shaded "slowed down" (<1 eV) and "just born" (>0.1 MeV).
- Radial: quarter-folded (averaged), plant picker, sequential ramp + scale bar, hottest cell outlined with computed peak.
- Pebble: 1/M = 1−k vs height, straight-line extrapolation of last two subcritical points to 1/M=0, marks critical height; supercritical points left off.

## Checks
- `node --test scripts/openmc-results.test.mjs` → 6/6 pass.
- No hard-coded result values in diagram source (grep confirms all numbers from `OPENMC` or helpers).
- Pure helpers `quarterFold` and `pebbleOneM` tested against `OPENMC`.

## Screenshots
UNVERIFIED in this environment. Expected once the game runs:
- types-spectra-1280.png / -390.png
- limits-radial-1280.png / -390.png
- criticality-pebble1m-1280.png / -390.png

## Findings for owner approval (proposed diagramNote sentences)
- types: "Four fuel-region spectra per unit lethargy from this game's OpenMC run. The right hump is fission neutrons born fast; the left is neutrons slowed by water or graphite."
- limits: "Quarter-core radial fission rate (mean 1 over fuel) from this game's OpenMC run, folded because the full maps carry Monte Carlo noise, not a real tilt."
- criticality: "1/M approach to critical by loading pebbles from this game's OpenMC run. The line is the operator's extrapolation through the last two subcritical points."
