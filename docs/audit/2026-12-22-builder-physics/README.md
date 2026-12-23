# Does the builder's extra detail belong there? (22 December 2026, Claude, `c/neutron-life`)

The owner asked whether the buckling, six-factor and other lessons deserve their place in the reactor builder, whether their pictures match the physics, and for real numbers only. The full part-by-part review is the owner's doc "Reactor Design, part by part".

## Short answer

- **No.** Step 6 of the builder is 5.6 phone screens, about 1,000 words and 20 lesson buttons. 22 of the 23 lessons are already in the Academy. Only Σ_s1→2 is not.
- **Pictures:** 5 of 23 show their physics, 2 are right only for a PWR, 8 are symbols, 8 are wrong (`pictures-close.png`).
- **Numbers:** the cards' k is a straight-line formula with no source (`computeKeff` in `nuclearLab.ts`). It sits beside our OpenMC result for the same plant and disagrees with it (`builder-step6-two-ks.png`): 1.040 / 1.024 / 1.004 against 1.222 / 1.218 / 1.070.

## What was checked, and how

| Check | Result |
| --- | --- |
| Builder walked at 1280x720 and 390x844, every step measured | Real clicks. Screens in this folder |
| Leakage and buckling from the first 60 runs, nothing new run (`derive_from_first_runs.py`, `derived.txt`) | PWR loses 3.55 ± 0.04 %. BWR about 1.3 %. The textbook cosine fits the salt core to 0.15 % and the PWR to 1.0 %. It does not fit the BWR or the pebble bed |
| New tool against the first runs (`tools/openmc/neutron_life`) | Cold BWR bundle 1.1723 ± 0.0010 against 1.1711 ± 0.0006 |
| Neutron count in the pebble bed, 1.8 million neutrons each (`counts.txt`) | 100 cm: k 1.0120 ± 0.0007 (first run 1.0144). 175 cm: 1.2106 ± 0.0008 (first run 1.2122). The six factors multiply to 1.0117 and 1.2110 |
| The sample driven by touch at 390x844 (`sample-phone.png`) | 9 of 9 checks, 0 page errors |
| The kit for the PC, run end to end with tiny cases | Runs, resumes, zips. Given the wrong nuclear data, it says DOES NOT MATCH |
| Every word of the sample readable at 360, 390, 768, 1280 and 1920 px, all four plants | 0 findings |
| Unit tests (`scripts/neutron-life.test.mjs`) | 6 of 6 |

## What could not be done here

The public nuclear data reachable from this session is ENDF/B-VII.1 at room temperature. Our pebble bed model is a room-temperature core, so it could be run properly. The PWR, BWR and salt cores run hot. Running them on cold data would give a wrong answer that looks right, so they were loaded and tracked for a few thousand neutrons to prove the models work, and those numbers were thrown away. The real runs need `run_all.py` on the owner's PC.
