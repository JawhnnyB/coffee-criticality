# What the reactor data still lacks, and where the game falls short (24 December 2026)

Asked by the owner. Claude, on `main` eba5106. Nothing in the game was changed for this.

## 1. Reactor numbers that did not come from a run

| Where a player meets it | What it uses now | What the owner's runs say, or lack |
|---|---|---|
| BWR Friday: bundle bench, TIP trace (`refuel/bwrBundle.ts`) | Straight-line k, hand-set pin weights (0.12, 0.10, 0.06) and gadolinia worth, a 10x10 bundle | The runs are a fresh 8x8 bundle at 0, 40 and 70 % void. No 10x10, no gadolinia burning out, nothing burned |
| Pebble Friday: pass desk (`refuel/pebbleBed.ts`) | k = 1.52 - 0.0062 x burnup, leakage fixed at 0.81, HTR-PM fuel at 8.5 % | The runs are an HTR-10-like core, fresh, at 293 K. Nothing burned, nothing hot |
| Salt Friday (`refuel/saltLoop.ts`) | -20 pcm per °C, xenon 900 pcm, burn 55 and lanthanides 18 pcm a day | The run gives -11.6 pcm per °C. The live salt plant uses ORNL's, which is -15.4. Three answers in one game. No burned salt at all |
| PWR morning brief (`campaign.ts`) | MTC -8, -20, -34 pcm per °F, beside boron and days that are from the runs | Never run hot at three points of a cycle. The one zero-power value is +8.2 pcm per K, with no burnable absorbers in the core |
| PWR live board (`plantModel/model.ts`) | Doppler -2.8, water -20, boron -8 pcm | Runs: Doppler -2.3, boron -13.3 |
| BWR live board (`plantModel/bwr.ts`) | Voids -70 pcm per % | Runs: -33.5 from 0 to 40 %, -79.4 from 40 to 70 % |

The live boards cite real plants, so those are choices, not faults. The three Friday desks and the MTC line are the ones with no source behind them.

## 2. Runs that would close it, in order

1. **BWR bundle, burned.** The bench's own 10x10 bundle at 0, 40 and 70 % void, with and without gadolinia pins, to discharge. Out: k, pin power and gadolinia left, by burnup.
2. **PWR first core with its burnable absorbers, burned, with coefficients at every step.** The run without them needs 1,483 ppm at zero power. The real reactor its sizes come from (BEAVRS) needed 975. BEAVRS also has measured boron through two cycles and measured flux maps, already in `src/game/outage/beavrs.ts`, so this run can be marked against a real plant.
3. **Pebble at 8.5 %, burned, hot.** Then a core of mixed passes, for the leakage and the power shape.
4. **Salt, burned, with gas and cleanup taken out as it runs.** OpenMC 0.14, the version on the owner's PC, has this built in (`TransferRates`).
5. **One 3D power map per plant.** The 3D cores multiply a top-down map by a height profile, because the runs saved them apart.
6. **More batches for the big PWR and BWR cores.** Their maps show a 3 % tilt that is counting noise.

A second opinion on all of it: the first inputs are in MCNP's format (`c/mcnp-models`), so the same cases can be run in both codes.

## 3. The game: the day never gets harder, and never needs the reactor

Counted from the game's own files, weeks 3 to 19, PWR:

| | |
|---|---|
| Weekday puzzles that are "two short lists, tap the line that's off" | 36 of 36, and all 9 Fridays |
| Lines in a weekday list | 4, 5 or 6. Week 19 is no longer than week 3 |
| Times "They all match" is the right answer | 0 |
| What the choice screen tells you first | What each option gains and costs, and whether the person trusts you enough |
| Words that change with the reactor you designed | Labels only. The puzzle is the same on all four plants |

The hands-on job after the call does vary: nine kinds over the 36 days. The writing varies every day.

**On a phone**, a conversation leaves 72 % of the screen black (`phone-tuesday.jpg`, left).

## Checks on the playable copy (`scripts/harness/preview.mjs`)

Weeks 3 (phone) and 9 (wide), Monday to Friday: 0 failed, 0 errors. Fuel desk, weeks 3, 5 and 9: 0 failed. All 27 apps at 390x844: 0 findings. No missing files.
