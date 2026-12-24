# Burn, shuffle, burn

Burns the game's PWR from fresh fuel to the end of its boron, takes the worn fuel out, puts new fuel in, moves the rest, and burns it again. It gives the fuel shuffle real numbers: what fuel is worth after a cycle, and what a good or bad layout does to the next one.

## Run it

```bash
python3 run_burn.py --check     # checks OpenMC and its data, fetches missing isotopes, burns a tiny test
python3 run_burn.py             # everything; Ctrl-C any time, run it again to carry on
```

Use the Python environment and `OPENMC_CROSS_SECTIONS` of the first runs. Burnt fuel holds about 200 isotopes. If your data lacks some, `--check` downloads them (public ENDF/B-VIII.0 files, up to about 2.5 GB) into `data/` here. It never changes your own files. Results land in `burn_results.zip`. Expect somewhere between six and nine hours on the owner's 16-thread PC. That is an estimate from a two-core machine, not a measurement.

`../run_today.py` runs this and `../neutron_life` one after the other.

## The ten cases, in order

| Case | What it burns |
|---|---|
| `core1` | The first core of the first 60 runs: 73 assemblies of 1.6 %, 52 of 2.4 %, 68 of 3.1 % |
| `core2_low` | The second core, low-leakage: worn fuel on the edge, fresh spread inside. The layout came from a search |
| `assy_35` `31` `24` `16` `45` `50` | One assembly of each fuel, mirrored on every side, to 45 MWd/kg (1.6 % to 30) |
| `core2_outer` | The second core with all the fresh fuel round the outside |
| `core2_middle` | The second core with all the fresh fuel in the middle: the mistake |

Every second core starts from the same end of `core1`, after 30 days of cooling. 72 assemblies (all the 1.6 % but the middle one) leave, and 72 fresh 3.5 % ones come in.

## How it works

- Each step: OpenMC finds where the power is, the burn-up solver ages every isotope to the next step, and the boron is set to where k should be 1.
- Xenon follows the power inside every solve, batch by batch. Worked out one step behind instead, the power of this wide core swings between the middle and the edge, and each swing is bigger than the last. A rehearsal caught that.
- A core ends when it needs no more boron, worked out between the two steps on either side.
- Every step checks itself: the atoms split must match the energy made, within 15 %, or the run stops.
- Neutrons are tracked through the 60 or so isotopes that absorb 99.7 % of what the fuel absorbs. The rest of the absorption goes in as an equal trace of boron. On burnt 3.5 % fuel this gave k 0.9717 ± 0.0013 against 0.9732 ± 0.0013 tracking all 189, at 2.6 times the speed. Every isotope still ages.
- Each step records k, boron, power by position, which isotopes make the power, the key isotopes left in each assembly, and two-group constants for every position. The constants are for a fast core solver in the game, so any layout a player makes can be answered.

## What came out (23 December 2026, the owner's PC, about 2 h 10 min)

| Core | Days at full power | Hottest assembly, day 4 |
|---|---|---|
| First core | 357 | 1.50 |
| Second, worn fuel outside (`core2_low`) | 355 | 1.63 |
| Second, new fuel outside (`core2_outer`) | 295 | 2.14 |
| Second, new fuel in the middle (`core2_middle`) | 324 | 3.45 |

Checked: every step finished, the atoms split match the energy made within 4 to 8 %, and always on the same side. The chain credits about 194 MeV for a split and leaves out some heat from neutron capture, so these cores run a few percent short. The hottest assembly wanders by up to 0.1 or so from step to step: that is counting noise in a wide core. `core2_low` read 1.85 once, at 6 MWd/kg, between 1.52 and 1.57.

## Into the game

`python3 tools/openmc/burn/to_game.py folder` writes `src/game/reload/burnData.ts`: the runs themselves, and the data for the game's own core solver (`src/game/reload/solver.ts`). The solver was tuned on `core1` and `core2_low` only. Left to burn all four from fresh:

| Core | Solver, days | OpenMC, days | Power map, typical miss |
|---|---|---|---|
| `core1` | 357 | 357 | 0.04 |
| `core2_low` | 355 | 355 | 0.04 |
| `core2_outer` (never shown to it) | 301 | 295 | 0.04 |
| `core2_middle` (never shown to it) | 323 | 324 | 0.04 |

`node --test scripts/reload.test.mjs` holds it to that.

## What it is not

Teaching models from public data (BEAVRS dimensions), not a plant's design or licensing calculation.

- A flat slice with mirrors above and below. Nothing leaks up or down, so k is a little high.
- Each assembly ages as one lump. The hottest *assembly* is real; the hottest *pin* is not given.
- No burnable absorber rods, so boron is higher and fresh fuel runs hotter than in a real reload.
- Fuel at 900 K, water at 583 K, everywhere and always at full power.

## A trap this avoids

OpenMC 0.14 with SciPy 1.13 or later builds an empty burn matrix. The run finishes, and the fuel never ages. `burn.py` replaces that piece and checks the energy balance at every step.

## Files

| File | What it is |
|---|---|
| `plant.py` | The slice: pins, assemblies, core, baffle, barrel, vessel |
| `burn.py` | Burns one case |
| `run_burn.py` | Checks the PC, runs the ten cases, zips the results |
| `chain_casl_thermal.xml` | Which isotope turns into which: the CASL chain, from the OpenMC data project (MIT licence, `CHAIN-LICENSE.txt`) |
| `isotopes.txt` | The 202 isotopes in the chain that have public neutron data |
