# Coffee & Criticality — MCNP input set

54 ready-to-run MCNP6 inputs for the game's four plants: a PWR, a BWR, a molten salt reactor and a pebble bed. Each plant has infinite-lattice cases (pin, bundle or cell), assemblies and full cores. Each also has series that move one thing at a time: rods, boron, temperature, void, fuel loading and bed height. Scripts run them all and turn the output into tables the game and the Academy can use.

These are **teaching models built from public benchmark data.** They are not design-basis, licensing or criticality-safety calculations, and they are not the benchmarks themselves: each design is simplified, and the simplifications are listed below and at the top of each input. No Navy or other non-public material was used. Sources are in `SOURCES.md`.

## What you need

- **MCNP6** (6.1, 6.2 or 6.3) with its nuclear data, licensed from RSICC. MCNP is export-controlled, so it is not included and must not be shared. The inputs themselves are plain text built from public data.
- **Nuclear data:** the inputs use ENDF/B-VII.1 table names (`.80c`–`.83c`, `lwtr.2Xt`, `grph.2Xt`), which ship with MCNP6.1–6.3. If your data differs, `run.py` rewrites every input from your own xsdir on its own.
- **Python 3.8+**, standard library only. Pillow is optional, for the pictures.
- **Any Linux** with the above. No root needed, nothing to install.
- **Linux, disk and time:** a few GB of disk at most, with the restart files deleted (the default). The full set is roughly a day on an 8-core desktop; time it yourself with `--quick` (step 3).

## Run it

```bash
python3 run.py --doctor     # finds MCNP and its data, checks everything, runs a 1-minute test
python3 run.py --quick      # every input, short: proves the whole set runs and estimates the full time
python3 run.py              # the full runs (cheap ones first); Ctrl-C any time, run again to carry on
python3 extract.py          # -> results/summary.csv, derived.json, game_data.json
```

That is all. You do not have to set `DATAPATH` or put MCNP on your PATH first: `run.py` looks for them (see below) and remembers what it found in `mcnp_config.json`. If it finds the wrong one, point it at the right one with `--mcnp /path/to/mcnp6` and `--xsdir /path/to/xsdir`. Other options: `--tasks N` for threads, a name filter (`python3 run.py pwr_core`), and `--force` to rerun inputs that already finished.

Each run lives in `runs/<plant>/<name>/` with `outp`, `mctal` (spectra), `meshtal` (power maps) and `mcnp.log`. Failed attempts are kept beside it in `attempt1/`, `attempt2/` and so on. The whole story is in `runs/run.log` and `runs/status.json`.

| Kind | Histories | Full run ≈ quick run × |
|---|---|---|
| Pin, bundle or unit cell | 20,000 × 130 | 13 |
| Assembly | 20,000 × 190 | 19 |
| MSR and pebble cores | 40,000 × 250 | 50 |
| PWR and BWR cores | 50,000 × 260 | 65 |

`--quick` prints the estimated full time when it finishes. The pebble cores are the slowest per history, because a neutron there is tracked through particles inside pebbles inside a lattice.

## When something goes wrong

`run.py` reads every finished run. If a run failed for a reason it knows, it applies the fix below and reruns that input, up to 4 attempts. If a problem cannot be fixed this way, it records why, moves on to the next input, and lists everything at the end.

| What happens | What `run.py` does |
|---|---|
| MCNP not on PATH, or `DATAPATH` not set | Looks in `$MCNP`, the saved choice, PATH, then searches `/opt`, `/usr/local`, `/usr/share`, your home folder, `/home`, `/data`, `/scratch`, `/srv`, `/mnt` and `/media` (2 minutes at most). Names it looks for: `mcnp6`, `mcnp6.3`, `mcnp6.2` and other `mcnp*` executables, and `xsdir`, `xsdir_mcnp6.2` and similar. If several match, it says which it chose and why. If nothing matches but similar names exist, it lists them. |
| Your data has different table names, or lacks some isotopes | Rewrites every input from your xsdir, picking the nearest temperature. A missing isotope is merged into its neighbour (for example, O-17 into O-16), and a missing natural element is split into isotopes. Every substitution is listed in `inputs/substitutions.txt`. |
| A table is still missing when MCNP runs | Rebuilds the inputs from your xsdir and reruns. |
| Your MCNP rejects `KOPTS` (kinetics output) | Removes it and reruns. |
| A few lost particles | Allows up to 1,000, reruns, and flags the result. If particles are still lost, that is a geometry problem: it stops that input and asks you to send me the folder. |
| Out of memory | Halves the threads and reruns, down to 1. |
| The fission source has not settled | Doubles the inactive cycles and reruns. |
| MCNP crashes ("bad trouble", killed by a signal) | Reruns once with a new random seed. |
| A run hangs (no output and no CPU use for 45 min) | Kills it and reruns once with a new seed. |
| MCNP rejects the input (a real input error) | No retry; records the error and asks you to send me the folder. |
| MCNP will not start at all | Stops before the long runs and says why, so you don't lose a day. |
| Three inputs in a row fail the same way | Stops the job, since something in the setup is wrong. |
| Disk under 1 GB free | Stops cleanly. |
| Ctrl-C, a kill signal, or a closed terminal | Stops MCNP, keeps every finished input, and carries on from there next time. |
| A bug in `run.py` itself | Records it for that input and keeps going with the rest. |

`python3 tests/selftest.py` proves all of this on your machine without MCNP. It builds a fake MCNP that fails in each of these ways and a fake data library with other names, hidden off the PATH, then runs 20 checks on a copy of this folder (2–3 minutes). All 20 pass here.

### What it will not do, and why

- **It will not download or install MCNP or its nuclear data.** Both are export-controlled and licensed through RSICC. There is no legitimate download a script could fetch, and fetching an unlicensed copy would break the licence. MCNP must come from your own install; the data comes with it. Nothing else needs installing: the scripts use only Python's standard library (Pillow is optional, for pictures).
- **It will not fix a real geometry or input error.** It stops that input, says so, and keeps going with the rest. Send me the run folder.
- **It cannot make a teaching model more accurate than its simplifications** (below).

## What is in the set

### PWR: Westinghouse 4-loop type, BEAVRS-based (18 inputs)

193 assemblies of 17×17 fuel at 1.6, 2.4 and 3.1 %, 53 Ag-In-Cd control rod assemblies (RCCAs) in nine banks, and a stair-step baffle, barrel and vessel. The base state is hot zero power (565 K) with 975 ppm boron.

| Input | Teaches / feeds |
|---|---|
| `pwr_pin_e31_hzp`, `_hfp` | k∞ of one pin: the bottom rung of the Academy's k-ladder |
| `pwr_assy_e16/e24/e31_hzp` | assembly k∞ by enrichment |
| `pwr_assy_e31_rodded_hzp` | what a full set of rods does to one assembly |
| `pwr_core_hzp_aro` | the base core, with kinetics (β-eff, generation time) |
| `pwr_core_hzp_b0000/b0500/b1500` | boron worth (pcm/ppm) and critical boron |
| `pwr_core_hzp_bankD_025…100` | integral rod worth curve for the controlling bank |
| `pwr_core_hzp_ari` | all rods in: shutdown worth |
| `pwr_core_hzp_tf900` | Doppler (fuel temperature) coefficient |
| `pwr_core_hzp_tm583` | moderator temperature coefficient, at 975 ppm |
| `pwr_core_hfp_aro` | power defect, from hot zero power to full power |

### BWR: BWR/4 type with GE 8×8R-style bundles, Peach Bottom-based (15 inputs)

740 bundles in 185 control cells, with a cruciform blade in each and three axial void zones. Hot is 560 K with 0/40/70 % void bottom to top; cold is 293 K.

| Input | Teaches / feeds |
|---|---|
| `bwr_assy_hot_v00/v40/v70` | void coefficient: boiling takes away moderator |
| `bwr_assy_hot_v40_blade`, `bwr_assy_cold(_blade)` | blade worth, hot and cold |
| `bwr_core_hot_aro` | the base core, with kinetics |
| `bwr_core_hot_blades_025…100` | integral blade worth (blades enter from below) |
| `bwr_core_hot_one_blade` | worth of the centre blade alone |
| `bwr_core_cold_aro`, `_ari` | cold excess reactivity, all blades in |
| `bwr_core_cold_ari_one_out` | shutdown margin with the strongest rod stuck out |

### Molten salt: MSRE-type with LEU (12 inputs)

Graphite stringers with fuel channels, three control rods in thimbles, a core can, a downcomer and a vessel. The fuel salt is LiF-BeF₂-ZrF₄-UF₄ with uranium at 19.75 %. MSRE itself used 33 %.

| Input | Teaches / feeds |
|---|---|
| `msr_cell_uf4_200` | k∞ of one stringer and its salt |
| `msr_core_base` | the base core (2.0 mol % UF₄, 911 K), with kinetics |
| `msr_core_rods_025…100` | rod worth curve |
| `msr_core_tsalt1200`, `_tgraph1200`, `_tboth1200` | salt and graphite temperature coefficients, separately and together |
| `msr_core_uf4_150/250/300` | how much fuel it takes to go critical |

### Pebble bed: HTR-10 type (9 inputs)

6 cm pebbles, each holding about 8,335 TRISO particles (17 % UO₂ kernels), on a body-centred lattice, plus graphite reflectors and ten B₄C rods in the side reflector. Everything is at room temperature, as for HTR-10's first criticality.

| Input | Teaches / feeds |
|---|---|
| `pebble_cell_half_fuel`, `_all_fuel` | k∞; what the graphite pebbles do |
| `pebble_core_h100…h195` | approach to criticality: critical bed height, as HTR-10 did in 2000 |
| `pebble_core_h175` | with kinetics |
| `pebble_core_h175_rods_050/100` | rod worth |

## Simplifications (read before quoting a number)

- **All plants:**
  - fresh fuel only (no burnup, no xenon or samarium);
  - no spacer grids or end fittings;
  - flat axial ends;
  - each material at one temperature, using the nearest nuclear-data table.
- **PWR:**
  - no burnable poison rods;
  - the cycle-1 BEAVRS core had 1,266 Pyrex rods. Without them this core has more excess reactivity, and its critical boron will be well above BEAVRS's 975 ppm;
  - the loading pattern is a three-zone pattern of the same kind (73/52/68 assemblies), not BEAVRS's exact map;
  - the bank layout is plausible, not plant-specific;
  - no neutron shield pads.
- **BWR:**
  - one bundle design everywhere;
  - homogenised blade wings;
  - equal water gaps on all sides;
  - fixed axial void zones instead of a thermal-hydraulic solution;
  - no peripheral bundles outside control cells (Peach Bottom has 764 bundles; this core has 740).
- **MSR:**
  - LEU salt (19.75 %, 2.0 mol % UF₄ in the base case) instead of MSRE's 33 % fuel;
  - square stringers;
  - flat plenums and heads;
  - no sample basket;
  - thimble radius 2.50 cm, so it does not touch the stringer pitch;
  - delayed neutrons are treated as if the fuel stood still. In the real MSRE, circulation carried about a third of them out of the core. That is a good lesson, but this β-eff does not show it.
- **Pebble bed:**
  - a regular body-centred lattice instead of a random bed;
  - pebbles are cut where they meet the walls;
  - 50 % fuel pebbles (HTR-10 had 57 %);
  - no discharge cone, coolant channels, absorber-ball channels, boronated bricks or impurities.

## What to expect (rough, for spotting a broken run)

These are expectations from physics and the published benchmarks, not results of these inputs. Nothing has been run yet.

- **PWR:**
  - pin and assembly k∞ at 3.1 % and 975 ppm: about 1.2–1.3;
  - base core: above 1, because there are no burnable poisons;
  - boron worth: about −7 to −11 pcm/ppm;
  - Doppler: about −2 to −4 pcm/K;
  - moderator temperature coefficient: near zero at this boron level (can be slightly positive at hot zero power with high boron);
  - all rods in: several thousand pcm.
- **BWR:**
  - void coefficient: negative, tens to about 150 pcm per % void;
  - cold k: higher than hot;
  - all blades in: well subcritical;
  - shutdown margin with the strongest rod out: positive.
- **MSR:**
  - salt temperature coefficient: negative, a few pcm/K;
  - graphite coefficient: smaller, either sign;
  - the UF₄ series should bracket critical.
- **Pebble bed:**
  - the height series should bracket critical. HTR-10 went critical at about 123 cm with 57 % fuel pebbles; with 50 %, expect a different height.
- **β-eff:**
  - about 0.0065–0.0075 for all four (U-235 fuel).

If a whole series sits on one side of 1, the series still gives the coefficient; only the critical point needs a wider range (edit `build()` in `gen/<plant>.py`).

## How the results feed the game

`results/game_data.json` holds:
- the **k-ladder** for each plant (pin or cell k∞ → assembly k∞ → core k-eff), which can replace the placeholder leakage factors on the Academy's rod, assembly and core cards;
- **rod worth curves**;
- **coefficients:** boron, Doppler, moderator temperature, void, salt and graphite temperature;
- **critical boron, critical UF₄ and critical bed height**;
- **shutdown margin**;
- **β-eff and generation time**, for the lesson on why delayed neutrons make a reactor controllable;
- **normalised power maps and axial shapes**, for peaking factors;
- **neutron spectra per unit lethargy**, to compare the four moderators.

MCNP is far too slow to run live in a game. These tables are computed once and then read or interpolated in the game. The game's frozen simulation files are untouched: this data would go to the Academy and to new data files.

## Checking the geometry yourself

`verify_inputs.py` is an independent checker. It reads the input text, not the generator, and follows points through every universe and lattice. Every input passes it, with no gaps, no overlaps and every source point in fuel, and the fuel volumes match hand calculations. It cannot check physics or every MCNP rule, so the `--quick` run is still the real test.

```bash
python3 verify_inputs.py --all --points 100000
python3 verify_inputs.py inputs/pwr/pwr_core_hzp_aro.i --slice z=180 --png core.png
```

MCNP's own plotter: `mcnp6 ip i=inputs/pwr/pwr_core_hzp_aro.i`, then for example `pz 180 ex 250` (top view) or `py 0 ex 250 or 0 0 180` (side view). `pictures/` has slices of each core drawn by the checker.

## If something goes wrong

- **Start with `runs/run.log`:** it says what failed, what was tried, and what to do.
- **Lost particles that would not clear, or a rejected input:** send me that input's run folder, including its `attempt*` subfolders.
- **`extract.py` misses a number:** it was tested on sample files in MCNP's documented formats, not on real output. Send me one real `outp`, `mctal` and `meshtal` and I'll match it.

## Changing things

The designs live in `gen/pwr.py`, `gen/bwr.py`, `gen/msr.py` and `gen/pebble.py`: dimensions at the top, cases in `build()`. Run `python3 make_inputs.py` to rewrite `inputs/` and `run_order.txt`, then `python3 verify_inputs.py --all` before running.
