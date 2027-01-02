# Fuel for two Friday desks

The BWR bundle and the pebble, burned in OpenMC, to replace numbers that were set by hand in `src/game/refuel/bwrBundle.ts` and `pebbleBed.ts`.

```bash
python run_friday.py --check     # every kind of case with almost no neutrons, 6 minutes
python run_friday.py             # everything; stop it any time and run it again to carry on
```

Use the `openmc-env` of the first runs. Run of 1 January 2027, owner's PC: 57 of 57 cases, 12 hours, no failures. Raw results: `reference/openmc/friday_results.zip`. The absorber rod set (`../burn`, `run_burn.py --rods`), same day, 1.2 hours: `reference/openmc/rods_results.zip`.

**In the game:** `python to_game.py out` writes `src/game/refuel/fridayRuns.ts` (and the numbers `scripts/refuel.test.mjs` checks it against). Needs NumPy and SciPy.

How good the desk's sums are (k, then the hottest pin, then a typical pin): 0.006, 0.04 and 2 % on the layers they were fitted to. On two layers drawn by chance, which they never saw: 0.014, 0.08 and 4 %. So near the pin limit the desk can be wrong either way for an odd layout.

On 2 January 2027 eleven short runs were added: the desk's redesigned reference bundle (`fresh_new_*`, `fresh_corner_v40`) and the two layers drawn by chance (`fresh_drawn_*`). In OpenMC the new bundle's hottest pin is 1.24 times its layer's average. The old one (`low`, `top`) has a pin at 1.43 times its layer's average, past the desk's own limit of 1.30, and no gadolinia on top, where real gadolinia's strength would send nearly all the power.

## Read this before using a burnup or a number of days

The burn chain credits a split uranium-235 atom with 193.4 MeV. A reactor also keeps the heat of the gammas given off when neutrons are captured: 6.9 MeV for each fission in the fresh check bundle, counted from our own capture rates. So our fuel splits 3.5 % too many atoms for its power, and every burnup and every length in days is short by that much. **Multiply burnups and days by 1.035.** Worked out for fresh fuel. Burned fuel gave 3 to 4 %, from a short list of isotopes.

This holds for every burn so far, `../burn` included, and so for the cycle lengths in the game. Comparisons between cores hold. Files and tables here are as OpenMC wrote them, not multiplied.

## Checks

| Check | Result |
|---|---|
| 9x9 bundle of NEA/NSC/R(2022)3, 0, 40 and 70 % void, to 20 MWd/kg | See the table below |
| HTR-PM's first criticality, 102,300 pebbles, cold, in air | k 0.9952 +- 0.0005. The real core was critical |
| The same, helium and clean graphite | k 1.0926: the air and a few ppm of boron are worth nearly 10 % |
| Fuel temperature coefficient, pebble at 45 MWd/kg | -4.1 +- 0.2 pcm/K. Griffin -4.32, VSOP -4.36 for an equilibrium core (INL/RPT-23-72192, calculated) |

The HTR-PM check is partly luck: its graphite's boron is not public, so HTR-10's stands in, and the channels in the reflector are left out. It says nothing about how 8.5 % fuel burns. No measured curve of that was found, so the pebble's burnup curve is a prediction.

The bundle, k at every step against the mean of the other codes (NEA table 4.1) and their 2 sigma spread:

| Void | Steps outside the spread, as run | Typical gap, as run | Steps outside, burnup x 1.035 | Typical gap | Worst gap |
|---|---|---|---|---|---|
| 0 % | 7 of 35 | 527 pcm | 0 of 34 | 287 pcm | -637 pcm |
| 40 % | 4 of 35 | 481 pcm | 0 of 34 | 250 pcm | -639 pcm |
| 70 % | 0 of 35 | 422 pcm | 0 of 34 | 221 pcm | -492 pcm |

What is left still leans low late in life.

## What it is not

Teaching models. 3.0 % gadolinia is our choice (the check's value): the game does not say. Square channel corners, equal water gaps, no blades. The hot pebble cores have no rods, no channels and a regular lattice, so a real one is less reactive.
