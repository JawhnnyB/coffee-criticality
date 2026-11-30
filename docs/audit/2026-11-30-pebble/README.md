# The live pebble bed, 30 November 2026 (Claude, `c/pebble`)

The owner asked for the pebble bed next. This folder holds the evidence.

## What was built

- **`src/game/plantModel/pebble.ts`** is the engine: China's HTR-10 at Tsinghua (10 MWt, helium at 3 MPa, 250 °C in and 700 °C out), in real time. It models:
  - six-group kinetics with the IAEA benchmark's β = 0.726 % and Λ = 1.68 ms;
  - the benchmark's three temperature coefficients: fuel −2.13, pebble graphite −16.2 and reflector **+7.71** pcm/K;
  - the bed in five layers, top to bottom, each with its pebbles' graphite and their fuel. The helium marches down through them, and 13 % of it bypasses the bed through the reflector;
  - heat across the bed to the reflector by conduction and radiation, rising steeply with temperature, and between layers by natural convection when the blower stops;
  - the side, top and bottom reflector as one lump, and the carbon bricks, core barrel and vessel as another;
  - the cavity cooling panels at 50 °C, taking heat from the vessel by radiation all the time, with no pump;
  - the ten rods in the side reflector as one bank (15.87 % in all, 1 cm/s, S-shaped worth);
  - the helium blower (ramped by hand, coasting down on a trip), the steam generator as the heat sink, xenon and decay heat;
  - protection: scrams at 120 % power, a 750 °C outlet, a 350 °C inlet, or the blower lost above 5 % power; the rod withdraw inhibit at a period under 30 s; and **the test switch** that bypasses all of them, as the HTR-10 did for its 2003–2005 demonstrations. The manual scram still works with it on.
- **`pebbleBoard.ts`** holds the scenarios, annunciators, status line and core map cells.
- **`LivePebble.tsx`** is the board, on a **Pebble bed** tab beside the other three. It has:
  - three scenarios: hot zero power at 1 kW, the 3 MW test state the demonstrations started from, and full power;
  - the clock, 14 annunciators, readouts and the reactivity since the scenario began, split into rods, fuel, pebble graphite, reflector and xenon;
  - a strip chart with log power, the core outlet and inlet, and the hottest fuel, pebble graphite and reflector, marked at the 750 °C scram and the 1230 °C fuel limit;
  - **a core map**: the core in section, five rows of pebbles coloured by their graphite (ring) and fuel zone (dot), each layer's share of the fission power, the helium leaving each layer, the reflector and vessel by temperature, the rod bank in the wall, and the cavity panels with the heat they are taking;
  - controls: the rod bank held IN/OUT, the blower held −/+, blower trip and start, feedwater, scram, reset and the test switch.
- **Reactor Trainer:** the Live plant opens on the pebble bed when the player's design is a pebble bed. The bench note now reads "a PWR, a BWR, the MSRE and the HTR-10 pebble bed".
- **A fix for every board** (`LiveParts.tsx`, `Hold`): each lever now releases only what it pressed itself. Before, pressing IN right after OUT could be cancelled at once by OUT losing focus, because both buttons drive the same lever. The pebble bed audit found it; the PWR, BWR and MSR audits were re-run with the fix.

No frozen file is touched. The board never writes to the shift's run state, and the audit checks that.

## Validation: `scripts/pebble-model.test.mjs` (16 tests)

- **Data:** β, Λ, the three coefficients, the rod worth and speed, rated power and flow are the sources'. 4.32 kg/s of helium from 250 to 700 °C is 10.1 MW.
- **Full power:**
  - outlet 692.6 °C (design 700), with 9.80 MW to the helium and **205 kW to the cavity panels**. The helium's own temperature rise matches the heat it took within 2 %;
  - fuel 25 K over its pebbles (the point-kinetics benchmark's 853 over 827.6 °C); hottest fuel 824 °C, well under the 1230 °C limit;
  - the bank 41 cm in; xenon −1900 pcm.
- **Steady states:** hot zero power, the 3 MW test state and full power each hold for half an hour.
- **Kinetics:** at hot zero power, a step of +50 or +100 pcm gives the period of the benchmark's own six-group inhour equation within 5 %. Over longer runs the gap grows only because the core starts heating.
- **The 2003 demonstration** (blower tripped at 3 MW, scram bypassed):
  - fission stops by itself within a few minutes; power is mostly decay heat;
  - the reactivity is back above zero at 2850 s, and the **fission power climbs back above 1 % of the start at 3850 s**. The measured recriticality was 4075 s;
  - the first return peak is **17 % of the start at 4080 s**, the next 9 % at 6100 s. Measured: about 25 % at 4325 s, and a smaller one about 1250 s later;
  - four hours on, about 100 kW, with the panels taking 170 kW and the core still cooling. The test settled near 200 kW;
  - the hottest fuel never passes 727 °C. Nothing scrams.
- **The rod-withdrawal tests without scram** (Jun et al., KNS 2008: 3.315 MW, the blower tripped at 120 %):
  - 1 mk in 20 s: the model peaks at **133 % at 22 s**, against 149 % measured at 22 s, and returns to about 17 % near 4100 s, against 25 % at 4200 s;
  - 5 mk over 128 s: the model peaks at **134 % at 31 s**, against **241 %** measured at 30 s;
  - **The 241 % can't be reached this way.** A separate test runs the same reactivity ramps through point kinetics with no feedback at all. Even then the 5 mk ramp reaches only 173 % by 30 s, and the 1 mk ramp 152 % by 22 s. So the measured peaks are at or past what the ramps alone can give. Either the ex-core chambers next to the pulled rod read high (the flux tilts toward them), or the rod's worth came out faster than a straight ramp. The benchmark's own reactivity history wasn't in the sources. Listed for the owner.
- **Power follows the helium:** the blower to half with no rod moved, and the core settles at 5.0 MW with the outlet within 3 °C of where it was. Back to full flow, back to 10 MW.
- **Scram:** the bank is in within 8 s and the hot core is about 15 % shut down (−15 000 pcm). Cold (20 °C), clean and with every rod in it is still −4900 pcm. Reset leaves the rods in.
- **Xenon:** −1900 pcm at full power, peaking at −2860 pcm 7.3 h after a shutdown.
- **Trips:**
  - +200 pcm at full power trips on 120 %;
  - the blower lost at power trips at once;
  - feedwater lost at full power trips on the 350 °C inlet in about 30 s.
  - The power trips read fission power, as neutron detectors would. So a scram can be reset with the blower off once fission has died away, without decay heat tripping it again.
- **The inhibit and the test switch:** withdrawal stops at a period under 30 s and inserting is never blocked. The switch lifts the inhibit and every automatic trip, but not the manual scram.
- **The blower** ramps 2 %/s, coasts down on a trip and restarts.
- **Energy:** over two hours of the blower-trip test, what the graphite stores changes by exactly what fission and decay put in, less what the helium and panels took.
- **The board's functions:** the three scenarios, 14 annunciators, the status line and the core map.

## Playthrough: `pebble.mjs` at 1280 × 900 and 390 × 844, real input

Setup is labelled: `bootPlay` for day 1, then `openBench`. Everything after that is clicks and held mouse buttons, and state is read from the board's screen-reader line. **28/28 pass at both sizes** (`pebble-1280.txt`, `pebble-390.txt`):

- the board opens on the Pebble bed tab, with no sideways scroll;
- **hot zero power:** 1 kW, 250 °C, 30 % flow, the bank 113 cm in;
  - two short taps on Rods OUT give a steady period of about 80 s, and power climbs on it;
  - held OUT, the inhibit stops the bank at a 30 s period and drops the withdraw signal while the button is still held (`inhibit-*.png`);
  - Rods IN turns the period negative;
- **the 2003 demonstration:** the test switch on, the blower tripped (no scram, and the message says so), then the clock at 600×:
  - five minutes on, power is under 100 kW and mostly decay heat;
  - reactivity back above zero at about 2890 s, and the fission power back above 1 % of the start at about 3870–3890 s (measured recriticality 4075 s);
  - a return peak of 0.5 MW near 4050–4080 s;
  - four hours on, about 100 kW with the panels taking 170 kW and the fuel never past 710 °C (`lofc-*.png`, `lofc-map-*.png`);
- **a rod pulled 3 cm at 3 MW with the switch on:** no inhibit, power to about 7.4 MW, the blower tripped as the rod stops, and with the rod still out the power is down to 60 kW seven minutes on (`rod-pull-*.png`);
- **full power:** the blower held down to 50 % gives 5.0 MW at 690 °C with no rod moved, and back up gives 9.9 MW (`follow-flow-*.png`);
- **the blower tripped with the protection in:** an immediate scram, the bank all in after 8 s, and reset leaves it in (`blower-scram-*.png`);
- **feedwater lost:** the core inlet trip at about 31 s (`feed-lost-*.png`);
- a manual scram;
- back to the bench, the run state is untouched, and there are no console errors.

## Re-runs

The tab bar and the shared lever changed, so the other three boards' audits were re-run on this branch, at both sizes. Every check passes, with the same counts as before:
- the PWR, 22/22 (`docs/audit/2026-11-28-plant/plant-*.txt`);
- the BWR, 19/19 (`docs/audit/2026-11-29-bwr/bwr-*.txt`);
- the MSR, 21/21 (`docs/audit/2026-11-29-msr/msr-*.txt`).

## Sources

See "The live pebble bed's numbers" in `docs/facts.md`, and "The live pebble bed" in `docs/decisions-pending.md` for every estimate and the owner's calls.
