# One look for the plant's screens, Radiation, Pennsylvania (22 December 2026)

Branch `c/fill-out`. The owner's four screenshots of 22 December are the starting point. In pictures 1 to 6 the old screen is on the left and the new one on the right.

| Asked for | Picture | What changed |
|---|---|---|
| Visual cut-offs | [1](1-plant-type.png), [2](2-design.png) | Plant cards show their whole drawing. Every 3D picture fits its camera to the whole object. The footer is its own bar, the full width of the window. |
| Clashing colours | [2](2-design.png) | One theme class, `plant-screen`, for every plant app, plus the bench, the live plants and the Academy diagrams. The four painted OpenMC plates are replaced by power maps drawn from the runs. |
| Radiation | [3](3-radiation.png) | Every "pending" line has a sourced figure. Shielding, distance and half-life are sliders. |
| Core Cam, Core Map | [4](4-core-cam.png), [5](5-core-map.png) | Core Cam is the 3D core following the run. Core Map is a bigger board beside the real core from above. |
| OpenMC in Results | [6](6-results.png), [7](7-openmc-bwr.png), [8](8-openmc-curves.png) | A tab with all four plants: power maps, k against rods, boron, steam, fuel and bed height, and the four side by side. |
| Pennsylvania | [9](9-setup.png) | Weather, daylight, background dose and plants, from `src/game/region.ts`. |

Phone: [10](10-phone.png).

## Checks

- `node --test scripts/*.test.mjs`: 641 of 641. New: `region.test.mjs`, `openmc-curves.test.mjs`.
- `node scripts/crop-audit.mjs` (new): four plants built by real clicks at 1560x930, 1280x720 and 390x844. No picture touches its edge, no plant card is trimmed, the footer meets the window's edges, nothing runs off the side.
- `node scripts/readable-audit.mjs`: 0 findings at 1440x900, 1280x720 and 390x844.
- Real clicks through the shuffle, the sliders, a source link, Core Cam before and after a run, and the OpenMC tab: 0 page errors.
- Typecheck and production build clean. The five frozen files are unchanged.

## Not covered

- No real phone, only a phone-sized window.
- Figures were read through a page reader on 22 December, not by eye in the PDFs.
- Harrisburg's weather is NOAA's 1991-2020 table as copied on Wikipedia. NOAA's own page did not show the numbers.
- Sunrise and sunset were worked out with NOAA's short formula for the 15th of the month, good to a minute or two.
- DELAY.CAB keeps its old colours, because its file is frozen. Friday's desks are still paper.
