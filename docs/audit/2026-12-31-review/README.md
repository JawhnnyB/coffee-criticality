# The review of 31 December 2026

The owner asked for the code and the game to be reviewed, and the grammar and numbers corrected, with Claude Science and Claude Research. He then said to apply it and push it to `main`. Reviewed: `main` at eb728dc7.

How: Claude Science worked the numbers out again (`calculations.ipynb`), Claude Research checked claims against sources, a spelling checker (cspell, American English) read all 16,935 pieces of text (222,604 words), an offline grammar checker (harper.js) read the 16,695 of three words or more, and I went through what they flagged, and the game was played with real input on the screens listed below.

## Numbers that were wrong

| Where | Was | Now | Why |
|---|---|---|---|
| Safety analysis: decay heat | Way–Wigner with 20 % on top | The NRC's own curve (ASB 9-2, p. 9.2.5-9) with 20 % on top | Way–Wigner runs low. With the 20 % it was still up to a third under what the review plan asks for in the first hour |
| — power lost, tank lasts | 9.2 hours | 6.7 hours | The rule asks for 4, so it's still met |
| — power lost, steam generators dry | 81 minutes | 53 minutes | |
| — power lost, fuel bare | 2.7 hours | 1.8 hours | |
| — big break, 2,200 °F with no water | 45 seconds | 32 seconds | |
| — pool boils / fuel bare | 8.8 / 59 hours | 7.2 / 48 hours | |
| Academy: decay heat after a minute | about 2.5 % | about 2.5–3.5 % | Two published curves give 2.5 and 3.6 |
| Salt desk (Fridays) | −20 pcm/°C, no source | −13.1, ORNL's measured value (ORNL-4233) | Our own OpenMC run gives −11.6. About 5 % of settings pass now, 11 % before. Every week still has an answer |
| Part 53 | "since March 2026" | "since April 2026" | Printed 30 March, in force 29 April 2026 |
| PWR pressure, 6 places | ~16 MPa | 15.5 MPa | Everywhere else says 15.5 |
| Trainer: BWR void coefficient | −60 to −140 pcm per % | about −34, then −79 | Our own runs, which the Academy already quotes |
| Cesium-137, lead that halves it | 0.7 cm | 0.65 cm | OSHA's table |
| Neutrinos | pass through the Earth | nearly all of them do | |
| Two millirem | less than a flight | about a cross-country flight | EPA: 2 to 5 mrem coast to coast |
| Pure water by mistake | 15 minutes, for a shut down plant | 15 minutes, 30 during refueling | |
| Three Mile Island | under 100 mrem | under 100 mrem on top of the usual | |

Rules that are only proposed (ALARA, 50.46, 50.68) now say they weren't final at the end of December.

**Notes in the codex that no longer matched the game:** the builder's 6.0 MPa helium (it's 7), the boiling water pressures that "are not yet" one number (they are), the pool gauge that was "too shallow" (it counts the water over the fuel, and 7 m is the standard's own number), and "the game never prints a dose" (the Radiation app does).

## Numbers that were worked out again and are right

- Reactor period: all thirteen the game was asked for, from −5,000 to +800 pcm, to 0.05 %.
- Xenon after a trip: peak at 8.8 hours and 2.24 times equilibrium.
- Core temperature rise, heat per meter of rod, Catawba's flow and outlet, leakage at five sizes, the six factors, UO₂ conductivity.
- Every headline number from the 60 OpenMC runs, from the raw file: boron worth, critical boron, rods, Doppler, water, voids, shutdown margin, salt and graphite, pebble height, β for all four.
- Boron dilution: 18 minutes with the loops full, 6 when drained.

## Left alone, and why

- **HTR-10, "critical about an hour later".** The IAEA report the model was built from has 68 minutes. A paper on the 2003 test has about 50. An hour is fair to both.
- **The live salt plant's coefficients** (−15.4 pcm/°C) are the ones ORNL calculated for its own dynamics model, and they go with the rest of that model. They're labeled as calculated now. The plant measured −13.1.
- **About half the claims research looked at could not be confirmed or ruled out** from what it could open. None of those is known to be wrong. They're unchanged.

## Grammar and spelling

The text was in good shape: no doubled words, no its/it's or then/than slips. Changed: 78 British spellings to American (refueling, gray, favor, centimeter), torch to flashlight and car park to parking lot, "3.1 %" to "3.1%" in 111 places, "classroom" used as a unit on the pressure lines, and one verb. Voices weren't touched.

## Code

Fixed:

- **A blank page when the browser refuses storage** (all cookies blocked). The game plays now, and the title says that saves are off (`storageGuard.ts`, with a test).
- **"Leave desk" was cream on cream**, so it couldn't be seen, and the sign button had no fill, on the bundle, pebble and salt desks, the small shuffle and the loading puzzles (`.on-paper`, with a test).
- **Reactor Control ran off the right of a phone**, "Leave" included. So did the six factors table in Reactor Design.
- The outage's save could come back short of fields. A listener was never taken off.
- The test build needed `three` and couldn't find it (`DEPS=` in `scripts/harness/build.mjs`).

Seen and left: about 20 unused imports, mostly in `GameApp.tsx` and `ParlorApps.tsx`. Other chats are working in those files, and removing them now only makes merges harder.

## Played

Real clicks, taps and keys. Hooks only put the player in a week, on a day, and beside things.

- Whole weeks, Monday to Friday with the weekend before: parts 2, 4 (BWR) and 9 at 1280×720, parts 3, 5, 7 and 8 (pebble bed) at 390×844. Parts 4 and 8 on the final build. No failures and no errors.
- The salt desk signed by hand on the new number: part 3 at both sizes, part 10 on a phone.
- All 27 apps at four sizes with the readability audit, and again on a phone with the final build. The four safety cases that changed at two sizes. Every 3D picture of the four plants on a phone: 48, none cut off.

The readability audit flags the arcade's start tickets (contrast 2.0 to 4.2) and once the evening card. It catches them while they fade in. Settled, they're black on cream.

`week.mjs` is last week's script brought up to today's game: talks that ask you things, wrong calls that stand, and evenings on one card.

**Not checked:** weeks 6 and 10 as whole weeks, night watches, the arcade games themselves, the Windows build, sound.
