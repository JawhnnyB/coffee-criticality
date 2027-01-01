# Our OpenMC runs beside real reactors (1 January 2027)

The owner asked how realistic the OpenMC runs are, whether the Results screen is the best way to show them, and then to fix the data and the design and show what changed. Branch `c/results-measured`, from `main` at 95be0222. Not merged.

## The test that mattered

Our PWR missed the plant it's drawn from by 6,500 pcm. Was that the code, the data, or the model? MIT publishes its own OpenMC model of the real core, so it was run here with OpenMC 0.16 (the first runs used 0.14) and the same library (ENDF/B-VIII.0).

| BEAVRS start-up test | Teaching core | The real core, in OpenMC | Measured (Table 22, p. 65) |
|---|---|---|---|
| k at 975 ppm, rods out | 1.0701 ± 0.0003 | 1.0014 ± 0.0003 | 1, it held steady |
| The same, as boron | 1,483 ± 2 ppm | 988 ± 3 ppm | 975 ppm |
| Rod bank D | 422 ± 34 pcm | 759 ± 45 pcm | 788 pcm |
| Everything 1 °C hotter | +5.9 ± 1.9 pcm | −3.7 ± 0.9 pcm | −3.15 pcm |

So the code and the data are sound, and the miss is the teaching core's own: no absorber rods, a different loading, and rod clusters in other squares. 40 million neutrons counted, 1 h 47 min on two cores.

988 ppm is worked out from k with the plant's own boron worth, 10.8 pcm per ppm (788 pcm of bank D against 73 ppm of boron, same table).

**Not finished: the power map.** With 8 million neutrons the real core's corners still differ by 10 %, and the first count of the detectors was wrong (OpenMC gave stale numbers for a nuclide that wasn't in the tube). The count is fixed and tested, and the map waits for a longer run on the owner's PC: `tools/openmc/first_core`, about an hour. `checked.py` keeps a map out of the game until the run behind it has 30 million neutrons.

## What was wrong in the data

- **Rod clusters.** The comment in `tools/openmc/safety/cases.py` said our 53 clusters stand where BEAVRS's do. 37 stand in squares where that plant has one, and 13 in the same bank. The comment is corrected. The runs are not: the stuck rod, rod ejection and bank D numbers are for our arrangement.
- **Salt, 1 °C hotter:** read off the page again. ORNL-4233 p. 37 gives −7.3 × 10⁻⁵ per °F in the last test, and −6.6 to −8.3 in the first.
- No number in the game's existing files changed. What's new is the error beside each one and the real plant's.

## What changed on the screen

| Before | After |
|---|---|
| The only warning was one line at the bottom | "How close to a real one?" comes first: our number, the real core's, and the measured one, with the page |
| Green, blue, purple, red on a flat map, where 75 % of the PWR's assemblies are equally bright | Gray is average, blue less, red more. One quarter of the PWR, with its number in every square |
| Bank D as k against 1: a flat line | What it takes away, with error bars and the plant's own 788 |
| ± on some numbers | ± on every number that has one |
| Values cut off and sitting on each other at 1280 wide | None, at 1280, 820 and 390 wide |
| 6,748 px tall on a phone, 2,980 on a computer (PWR) | 4,007 and 1,762. The burned cores have their own page |
| The boron curve alone | The plant's own first-cycle readings on it |

The flat map's colors changed wherever the same map is drawn: Results, Core Map, the Academy's map, and Priya's two Friday desks. The 3D cores keep the owner's four colors.

## Checked

- 974 tests, 973 passing and one that waits for the map (`scripts/openmc-checked.test.mjs` is new: the file is what the script writes, every measured number is the one on record with its page, the words match the numbers, the real core passes its start-up tests and the teaching core doesn't).
- Every plant, chart and map state at 1280, 820, 390 and 360 wide: 176 screens. Nothing cut, overlapping, too small or too faint at the first three. At 360 the neutron-speed chart's labels are 12.1 px, as before.
- Two Fridays played at the fuel desk and the flux map with the new colors. The old play script stops after signing, on `main` too.
- The kit was run from an empty folder with a handful of neutrons: all five cases work on OpenMC 0.16. The owner's PC has 0.14, so `--check` comes first.
- Frozen files untouched.
