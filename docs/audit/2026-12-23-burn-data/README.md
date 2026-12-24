# The owner's two runs, checked and put in the game (23 December 2026, Claude, `c/burn-data`)

Both result files are kept as they came: `reference/openmc/neutron_life_results.zip` and `burn_results.zip`.

## Are the runs sound?

**Neutron counts, 19 of 19 finished.** The 16 repeated cases agree with their first runs, the furthest by 2.6 sigma (a BWR bundle with no steam, 0.0019 in k). In 18 cases the six factors multiply back to the k OpenMC counted. The molten-salt core did not: 0.889 against 0.999. The run was right and our counting script was not. Salt sits outside the graphite too, 11 % of the new neutrons are born there, and the script called them leakage. `to_game.py` now counts per neutron born in the core, from the same run, and the six factors give 0.999. Nothing had to be run again.

**Burn runs, 10 of 10 finished.** At every step the atoms split match the energy made within 4 to 8 %, always on the same side (the chain leaves out some heat, so cycles come out a few percent short). Neodymium-148, which builds up in step with burn-up, agrees with the burn-up worked out from the power maps to 1 %.

| Core | Days at full power | Hottest assembly, day 4 |
| --- | --- | --- |
| First core | 357 | 1.50 |
| Second, worn fuel outside | 355 | 1.63 |
| Second, new fuel outside | 295 | 2.14 |
| Second, new fuel in the middle | 324 | 3.45 |

Same fuel, same 72 new assemblies, and the layout alone is worth 60 days.

## The game's solver against OpenMC

Tuned on the first two cores only. Each core is burned from start-up to the end with nothing from the run but its layout.

| Core | Days, solver | Days, OpenMC | Day-4 peak, solver | Day-4 peak, OpenMC | Power map, typical miss |
| --- | --- | --- | --- | --- | --- |
| First | 357 | 357 | 1.38 | 1.50 | 0.04 |
| Worn outside | 355 | 355 | 1.64 | 1.63 | 0.04 |
| New outside (not tuned on) | 301 | 295 | 2.10 | 2.14 | 0.04 |
| New in the middle (not tuned on) | 323 | 324 | 3.52 | 3.45 | 0.04 |

## Checks

| Check | Result |
| --- | --- |
| Unit tests | 692 of 692 (`scripts/reload.test.mjs` is new, 13 tests) |
| Types and production build | Clean |
| Weeks 3, 6 and 9: load, trade, ask Priya, run, sign (`reload-play.mjs`), at 1280x720 and 390x844 | Pass, 0 errors |
| Weeks 1, 4 and 10: the flux map (`flux-play.mjs`, and week 1 inside the full week) | Pass, 0 errors |
| A whole week as a PWR at 390x844 | Pass, 0 errors |
| Every word readable (`scripts/readable-audit.mjs`, and every screen of the new desks) | 0 findings at 1280x720 and 390x844 |
| Pictures whole, PWR (`scripts/crop-audit.mjs`) | 0 faults |
| The playable copy | Pass at both sizes: an outage Friday, a flux map Friday, the builder and the Results app, no missing files |
| Frozen files | Unchanged |

The campaign week and the day are set by hook for weeks 3 to 10. Everything on the desk is real taps.

**Not covered:** a real phone (a run takes about 4 seconds here and will take longer there), and a person who has never played.
