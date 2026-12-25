# The game's OpenMC results

Raw output of the full run of the Coffee & Criticality OpenMC model set: the four teaching plants (PWR, BWR, molten salt, pebble bed), 60 cases. This folder is kept for provenance and is not served to players. The game reads only `src/game/academy/openmcResults.ts`, which `tools/openmc/import_results.py` generates from these files.

| | |
|---|---|
| Run | 20 December 2026, 60 of 60 cases OK, none flagged or failed, 5.3 h wall time |
| Code | OpenMC 0.14.0, ENDF/B-VIII.0 nuclear data |
| Machine | AMD Ryzen 7 5800X, 16 threads |
| Model set | `~/nuclear_projects/coffee-criticality-openmc` on the owner's PC (its README lists every simplification) |

## Files

| File | What it is |
|---|---|
| `summary.csv` | One row per case: k-eff, σ, settings, time, and the case's state point (enrichment, boron, temperatures, rods, voids...) |
| `derived.json` | Coefficients, worths, critical points and kinetics worked out from the cases |
| `game_data.json` | All of the above plus every power map and neutron spectrum |
| `bwr_even_map.json` | 24 and 25 December 2026: the BWR's power map with all blades out, from two longer runs, evened out (`tools/openmc/bwr_even.py`). The 3D core and the Academy show this one, not the first run's |
| `neutron_life_results.zip` | 23 December 2026: where every neutron goes, 19 cases, 2 h (`tools/openmc/neutron_life`). Read by `to_game.py` there |
| `neutron_life.csv` | k of those 19 cases, one row each. Three are new fuels: 3.5, 4.5 and 5.0 % |
| `burn_results.zip` | 23 December 2026: four whole PWR cores and six assemblies burned, 2 h 10 min (`tools/openmc/burn`). Read by `to_game.py` there |
| `checks.json`, `compare.py` | Each derived number beside the range expected before the run, and the script that made it |
| `run.log` | The run's own log (local only: `*.log` is git-ignored) |

## Before quoting a number

These are teaching models built from public benchmark data (BEAVRS, Peach Bottom, MSRE, HTR-10). They are not those benchmarks, and not design, licensing or criticality-safety calculations. The simplifications that matter most for what the game shows:

- **PWR:** no burnable absorber (Pyrex) rods, so the boron worth (−13.3 pcm/ppm) and critical boron (1,483 ppm) are higher than in a real first core, and the hot-zero-power moderator coefficient is slightly positive.
- **BWR:** one bundle design everywhere, and the steam voids are fixed at 0, 40 and 70 % up the core instead of following the power, so the void coefficient comes from set steps, not a boiling core.
- **Molten salt:** β-eff is for salt standing still. In the real MSRE about a third of the delayed neutrons decayed outside the core.
- **Pebble bed:** 50 % fuel pebbles and no impurities, boronated bricks or coolant channels, so it goes critical at about 97 cm of pebbles, against HTR-10's 123 cm.
- **The large PWR and BWR cores** show a 3 % quadrant tilt in their power maps. The loading is symmetric, so this is the Monte Carlo fission source not fully settled in a big core, not a design feature. Don't teach a tilt from these maps.
- **The BWR's map with all blades out** is evened out. Two longer runs (500 counted batches of 200,000, after a warm-up of 100 and of 400) were still 1.5 % and 3.1 % lopsided, so a longer warm-up is not the cure: a core this large drifts during the run. Averaged over both runs and all eight eighths. After that the two runs agree to 1.1 %. The first run's map, folded the same way, was 3.8 % off and read 2.04 at its peak, not 2.18. The k shown with it is still the first run's, 1.1324 ± 0.0003 (the longer runs gave 1.1330). The maps with blades part of the way in are still from the first, shorter runs.

To refresh after a new run: `python3 tools/openmc/import_results.py`, then `node --test scripts/openmc-results.test.mjs`.
