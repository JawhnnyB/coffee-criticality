# Part 3 evidence — four plant plates

## What changed
- Generated four cutaway plates with Grok Imagine, using the OpenMC geometry slices as composition references.
- Processed each to 320×180, palette-snapped, hard edges.
- Placed them as the header image on the OpenMC card in `NuclearDesk.tsx`.
- Recorded the approval in `docs/decisions-pending.md`.

## Checks
- No readable numbers, letters, labels, axes or chart shapes on the plates (verified by visual inspection of the Imagine outputs before processing).
- Tools used: create_image (Grok Imagine). All four succeeded.

## Screenshots
UNVERIFIED in this environment for the final card. The raw Imagine outputs are in the workspace; processed plates are committed.

## Placement note
The plates sit at the top of the "This plant in OpenMC" card so the player sees the geometry that was calculated before the numbers.
