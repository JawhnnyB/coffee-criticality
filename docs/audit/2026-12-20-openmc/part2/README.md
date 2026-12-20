# Part 2 evidence — OpenMC card on Priya's desk

## What changed
- Added a read-only "This plant in OpenMC" card to `src/game/NuclearDesk.tsx`, shown for the current plant type.
- Card shows the k-ladder available for that plant from `OPENMC`, β_eff and generation time with ±, and the biggest simplification taken from `reference/openmc/README.md`.

## Checks
- Card uses only values from `OPENMC` (no hard-coded results).
- Desk's own diffusion numbers and k-ladder are untouched.

## Screenshots
UNVERIFIED in this environment. Expected once the game is running:
- openmc-card-pwr-1280.png / -390.png
- same for bwr, msr, pebble.

## Placement note
The card sits directly under the existing teaching-proxy k-ladder so the player can compare the classroom model with the Monte Carlo one. If the wording on the BWR line feels thin, the owner can supply a better one-line simplification from the README.
