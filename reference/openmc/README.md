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
| `bwr_even_map.json` | 24 and 25 December 2026: the BWR's power map, height profile and k at five blade positions, from two longer runs each, evened out (`tools/openmc/bwr_even.py`). The 3D core, the Academy and the Results app show these, not the first run's |
| `neutron_life_results.zip` | 23 December 2026: where every neutron goes, 19 cases, 2 h (`tools/openmc/neutron_life`). Read by `to_game.py` there |
| `neutron_life.csv` | k of those 19 cases, one row each. Three are new fuels: 3.5, 4.5 and 5.0 % |
| `burn_results.zip` | 23 December 2026: four whole PWR cores and six assemblies burned, 2 h 10 min (`tools/openmc/burn`). Read by `to_game.py` there |
| `measured.json` | What four real machines measured, each number with its page. Typed in from the documents on 31 December 2026 |
| `first_core.json` | 31 December 2026 and 1 January 2027: the BEAVRS plant's real first core, in MIT's own OpenMC model (`tools/openmc/first_core`). `tools/openmc/checked.py` sets it, the teaching core and `measured.json` side by side for the Results app |
| `checks.json`, `compare.py` | Each derived number beside the range expected before the run, and the script that made it |
| `run.log` | The run's own log (local only: `*.log` is git-ignored) |

## Before quoting a number

These are teaching models built from public benchmark data (BEAVRS, Peach Bottom, MSRE, HTR-10). They are not those benchmarks, and not design, licensing or criticality-safety calculations. The simplifications that matter most for what the game shows:

- **PWR:** 37 of its 53 control rod clusters stand in squares where the BEAVRS plant has one, and only 13 in the same bank. Bank D's outer four are on the straight lines out from the middle, not on the diagonals, which is part of why it's worth 422 pcm and not 788.
- **PWR:** no burnable absorber (Pyrex) rods, so the boron worth (−13.3 pcm/ppm) and critical boron (1,483 ppm) are higher than in a real first core, and the hot-zero-power moderator coefficient is slightly positive.
- **BWR:** one bundle design everywhere, and the steam voids are fixed at 0, 40 and 70 % up the core instead of following the power, so the void coefficient comes from set steps, not a boiling core.
- **Molten salt:** β-eff is for salt standing still. In the real MSRE about a third of the delayed neutrons decayed outside the core.
- **Pebble bed:** 50 % fuel pebbles and no impurities, boronated bricks or coolant channels, so it goes critical at about 97 cm of pebbles, against HTR-10's 123 cm.
- **The large PWR and BWR cores** show a 3 % quadrant tilt in their power maps. The loading is symmetric, so this is the Monte Carlo fission source not fully settled in a big core, not a design feature. Don't teach a tilt from these maps.
- **The BWR's maps and k at all five blade positions** come from two longer runs each: 500 counted batches of 200,000 neutrons, after a warm-up of 400 (100 for one of the blades-out runs), each run with its own random numbers. A core this large drifts during a run, so each raw map was still 1 to 3 % lopsided, and a longer warm-up is not the cure. The maps are averaged over both runs and all eight eighths. How far the two runs still differ after that is the measured error:

  | Blades in | k | Gap in k, in sigmas | Map, typical | Map, worst bundle | Height, worst level (average is 1) | Peak bundle |
  |---|---|---|---|---|---|---|
  | 0 % | 1.13302 ± 0.00006 | 0.9 | 1.07 % | 3.1 % | 0.010 | 2.18 |
  | 25 % | 1.11319 ± 0.00009 | 1.4 | 0.42 % | 1.3 % | 0.012 | 2.13 |
  | 50 % | 1.08310 ± 0.00007 | 1.2 | 0.47 % | 1.3 % | 0.008 | 2.09 |
  | 75 % | 1.01483 ± 0.00010 | 1.6 | 0.40 % | 1.0 % | 0.006 | 2.09 |
  | 100 % | 0.83793 ± 0.00006 | 0.4 | 0.94 % | 2.0 % | 0.009 | 2.22 |

  The error on k is OpenMC's own or half the gap between the runs, whichever is larger. This is random error only, not how close the model is to a real plant. Levels that make almost no power have a large percentage error, so don't quote them. The first run's maps were off by 1 to 6 %, worst with the blades fully in (one bundle by 17.5 %, peak 1.98). `summary.csv`, `derived.json` and `game_data.json` stay as the first run left them (blades out 1.1324 ± 0.0003). `import_results.py` works out two of the game's numbers again from the new k: cold minus hot, 2,224 ± 23 pcm (was 2,271 ± 31), and β-eff, 0.0073 ± 0.0003 (was 0.0067 ± 0.0003; the plain count of delayed neutrons is 0.0071).

To refresh after a new run: `python3 tools/openmc/import_results.py`, then `node --test scripts/openmc-results.test.mjs`.
