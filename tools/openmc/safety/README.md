# Safety analysis: the neutron half

The game's Safety analysis screen works most accidents out by itself, in the browser, from the reactor the player designed. Five of its numbers have to be counted: neutrons, one at a time. This kit counts them with OpenMC on your PC.

## Run it

```bash
python3 run_safety.py --check     # finds OpenMC and its data, then runs every case with almost no neutrons
python3 run_safety.py             # everything; Ctrl-C any time, run it again to carry on
python3 run_safety.py rack        # only the cases whose names start with rack
```

Use the Python environment and `OPENMC_CROSS_SECTIONS` of the first runs. It needs nothing new. Results land in `safety_results.zip`. By the speed of the first runs (13 million neutrons in about 190 seconds) it's about three hours on the owner's PC. Ctrl-C and carry on another day works.

Then put them in the game:

```bash
python3 to_game.py safety_results.zip      # writes src/game/safety/neutronRuns.ts
```

The numbers in the game today came from Claude's workspace: OpenMC 0.16, the same deck, a fifth of the neutrons in each batch. Your run replaces them.

## The cases

| Case | What it is | The rule it's for |
|---|---|---|
| `rack_50` `rack_31` | Fresh 5 % and 3.1 % fuel in a spent fuel rack, plain cold water | 10 CFR 50.68(b)(4), GDC 62 |
| `rack_50_boron` | The same with 2,000 ppm boron in the pool | 50.68(b)(4), the route that counts boron |
| `rack_50_nopanels` `rack_50_nopanels_boron` | The boron panels rotted away, without and with boron in the water | What the panels are for |
| `all_out` `all_in` | The core with no control rods in, and with all 53 | GDC 26 and 27 |
| `stuck_*` | All in but one, for each of the 11 kinds of position | GDC 26 and 27: the stuck rod |
| `late_in` `eject_*` | Banks C and D in, then with one of them thrown out | GDC 28: rod ejection. Also counts the power map after |
| `glass_*` | Absorber rods in the 2.4 % assemblies, water at 565 and 583 K, two borons | GDC 11: does warm water push back once a first core has its absorber rods? |

## What they are, and aren't

- Teaching models. Not licensing or criticality-safety calculations. A real one adds the code's bias against critical experiments, the makers' tolerances, and a review.
- Every core case is a flat slice with mirrors above and below. `all_in` gives k 0.9958 at 1,000 ppm, against 0.9954 at 975 ppm for the full 3D core of the first runs.
- With one rod stuck out near the edge, the neutrons gather there slowly. An even start and 100 batches of warm-up gave 434 pcm for `stuck_6-0`; starting them round the stuck rod, with 250, gave 637. So the `stuck_*` cases do that. Each result carries `entropy`, the first and last quarter counted: they should match.
- The rack is our own drawing with ordinary sizes (10.25 inch pitch, 0.020 g of boron-10 per square cm on every face). It's not any plant's.

## What a PC can and can't do for the rest

| The question | On a home PC? |
|---|---|
| Neutrons: racks, rod worths, stuck rods, feedback, burn-up | Yes. OpenMC, free and open source |
| Heat in one fuel rod or one channel | Yes. The game's own model does it, and MOOSE is a free, open source step up |
| Refilling the core after a big pipe break, peak pressure, a steam line break | The PC is fast enough. The codes the NRC uses (TRACE, PARCS, RELAP5, FRAPCON) need an agreement with the NRC |
| Showing a real plant meets 10 CFR 50.46 | No. That's an approved method, a plant's own data and a review, not a computer |
