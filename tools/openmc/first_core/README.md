# The real first core

Our PWR is a teaching core: fewer parts than a real one, and no burnable absorber rods. This kit runs the real one, so the same code and the same nuclear data can be marked against a plant's own start-up tests.

The core is BEAVRS, a four-loop Westinghouse plant whose first two cycles MIT published. The model is MIT's own OpenMC model of it (github.com/mit-crpg/BEAVRS, MIT licence, fixed at one commit): every pin, the plant's fuel layout, 1,268 absorber rods, 53 control rod clusters, grids, nozzles, baffle, shield panels and vessel. This script changes the boron, the rods and the temperature, and counts.

## Run it on the PC that made the first runs

```bash
python3 run_first_core.py --check     # finds OpenMC and its data, fetches MIT's model (about 130 kB), runs each case with almost no neutrons
python3 run_first_core.py             # everything; Ctrl-C any time, run it again to carry on
python3 to_repo.py                    # puts the answers in reference/openmc/first_core.json and the game
```

Use the Python environment and `OPENMC_CROSS_SECTIONS` of the first runs. By their speed (13 million neutrons in about 190 seconds) all five cases are about an hour. That's an estimate.

| Case | What it is | What the plant measured (BEAVRS Table 22, p. 65) |
|---|---|---|
| `rods_out` | All rods out, 560 °F, 975 ppm. Six times the neutrons of the others, for the power map | It held steady, so k was 1 |
| `bank_d_in` | The same with bank D all the way in | Bank D takes away 788 pcm |
| `cool` `warm` | Everything 20 °C cooler, and 20 °C warmer, the water as dense as steam tables say | −1.75 pcm per °F, which is −3.15 per °C |
| `banks_cd_in` | Banks D and C in | C takes away 1,203 more |

## How it counts

- **Detectors.** The plant's power map comes from U-235 detectors in the middle tube of 58 assemblies, so that's what is counted: neutrons there, each weighted by how readily U-235 splits at its energy. Power in the assembly is a different thing and gets its own count.
- **The map needs a long run.** This core is wide. With 8 million neutrons its four corners still differ by 10 %, though k has settled to ± 32 pcm. `checked.py` keeps a map out of the game until the run behind it counted 30 million.
- **Temperature** moves the nuclear data between the library's 294 K and 600 K in a straight line. Fuel's real curve bends a little, so this makes the fuel's share of the push-back about a seventh too strong here.
- **The ±** is the counting error only.

## Where the current numbers come from

`reference/openmc/first_core.json` was run in Claude's workspace on 31 December 2026 and 1 January 2027, with OpenMC 0.16 and ENDF/B-VIII.0 (water's scattering data made with NJOY from the same library's evaluation): `CC_SCALE=0.4`, and `CC_COUNT=0.6` for the two temperature cases. Your run replaces it.
