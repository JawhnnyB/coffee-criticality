# The live MSR, 29 November 2026 (Claude, `c/msr`)

The owner asked for the molten salt reactor next, "taking scientific guesses on the data that is not provided" and rounding them. This folder holds the evidence.

## What was built

- **`src/game/plantModel/msr.ts`** is the engine: ORNL's Molten-Salt Reactor Experiment (MSRE) on its U-235 fuel, 1965–68. It models:
  - six-group kinetics with the MSRE's measured groups and generation time;
  - the precursors **carried round the fuel loop cell by cell**, so circulating the salt costs delayed neutrons and stopping the pump gives them back;
  - the fuel loop as 22 cells, sized by the MSRE benchmark's volume table. The salt spends about three quarters of every 25 s loop inside the vessel: in the heads, the core channels and the downcomer annulus;
  - the coolant loop as 25 cells, with a counterflow heat exchanger and an air-cooled radiator at their **measured** heat transfer;
  - graphite in each core cell, taking 6.6 % of the fission heat and passing it to the salt over minutes;
  - the salt's and the graphite's temperature coefficients on their nuclear-mean temperatures;
  - three rods (one regulating, two shims) and the temperature servo on the regulating rod in Run;
  - the radiator doors and two blowers;
  - natural circulation when the fuel pump stops;
  - xenon with off-gas stripping;
  - decay heat spread round the whole loop;
  - protection: the rod scrams (15 MW, a 1 s period, 1300 °F outlet), the rod withdraw inhibits (a 10 s period by hand, 25 s under the servo), the radiator load scram (coolant flow lost or the radiator salt under 900 °F), radiator freezing, and the drain through freeze valve FV-103.
- **`msrBoard.ts`** holds the scenarios, annunciators, status line and loop map.
- **`LiveMsr.tsx`** is the board, on a **Molten salt** tab beside the PWR and BWR. It has:
  - three scenarios: zero power at 10 W, Run at 1 MW, and full load;
  - the clock;
  - 14 annunciators;
  - a strip chart with log power, core outlet and inlet, and the radiator salt's outlet, marked at the 1300 °F scram and the 900 °F load scram;
  - **a loop map**: the fuel loop laid flat, each cell coloured by temperature, with a histogram of where delayed neutrons are being born and a bar marking where they still count;
  - readouts;
  - reactivity since the scenario began, with "salt flow" as its own line;
  - controls: Start/Run and the servo setpoint, the regulating rod and the shims held IN/OUT, the radiator doors held lower/raise, the blowers, load scram and reset, both pumps, the drain, scram and reset.
- **A rod withdraw inhibit drops the withdraw signal**, as on the BWR.
- **Reactor Trainer:** the Live plant opens on the MSR tab when the player's design is an MSR.

No frozen file is touched. The board never writes to the shift's run state, and the audit checks that.

## Validation: `scripts/msr-model.test.mjs` (19 tests)

- **Data:**
  - Σβ is 0.00666 (U-235, fuel stationary) and Λ is 2.4 × 10⁻⁴ s.
  - The fuel loop is 25.19 s (core 8.46), and about 0.78 of it is inside the vessel. The coolant loop is 21.48 s.
- **Circulation loss (the model's one fitted number):** 210 pcm at full flow, against 212 ± 4 measured.
  - It is set by how strongly the heads, which hold salt but no graphite, take part (HEAD = 0.6 of the axial sine).
  - Every other number in the loss comes from the benchmark's volumes and the measured delayed groups.
  - Half flow loses 155 pcm; stationary fuel loses nothing.
- **Steady states:** zero power, 1 MW and full load each hold for half an hour.
- **Full load:**
  - doors open and both blowers carry **7.53 MW** at the measured heat-exchanger and radiator UA (heat balance said 8.0 MW, isotopic analysis 7.34);
  - core 1175 → 1210 °F, coolant 1010 → 1068 °F;
  - the regulating rod moves 7.3 in from zero power to full load, against the "normal 6-inch travel range" in the servo tests.
- **Nuclear-mean temperatures:**
  - the salt sits 0.74 of the way from inlet to outlet (ORNL: 0.76);
  - the graphite is 33 °F above the salt (ORNL: 44 at 10 MW);
  - power coefficient with the outlet held: −0.0057 %/MW (ORNL: −0.006 to −0.008).
- **Kinetics:**
  - with the fuel stationary, the stable period matches the MSRE's six-group inhour equation within 3 %;
  - **stopping the pump at zero power** gives back the loss: power climbs on a 17 s period, as the inhour equation predicts for 210 pcm;
  - **starting it** sweeps the precursors out: the fall is steepest at about 10 s, then eases as the first of them come back round. ORNL saw that return about 13 s after the pump started.
- **The reactor follows the radiator with no rod motion:**
  - 2 MW to full load reaches 90 % in about 95 s, with the outlet moving less than 12 °F;
  - **ORNL saw about 50 s.** The model's exchanger, at its measured UA, cools the salt about 10 °F per pass, so it takes three trips round the loop. The gap is listed for the owner.
- **The temperature servo:**
  - raising the load from 1 MW to full holds the outlet within 10 °F (7 °F in the audit);
  - raising the setpoint 15 °F at 5 °F/min adds about 1 MW on the way, as the tests found;
  - a sudden 25 °F setpoint drop takes power down to about 1.9 MW before it recovers (ORNL: 7.1 → about 1.5 MW).
- **Stability by power:** after a 10 pcm step, 1 MW undershoots and swings back over about 8 minutes, while full load peaks sooner with no undershoot. This is Kerlin's "lightly damped at low power, more strongly damped at high power".
- **Xenon:**
  - 256 pcm at full load (measured 0.26–0.28 % at 8 MW);
  - after a scram it rises less than a quarter and is under half within 12 h;
  - the stripping constant is fitted to 270 pcm at 8 MW, which works out to a 78-minute time constant.
- **Upsets:**
  - *Fuel pump trip at full load:* the servo drops to Start, natural circulation settles near 17 % flow, power near 7 MW, and the outlet peaks about 1273 °F, under the 1300 °F scram.
  - *Load scram:* the doors shut in 10 s, and power falls under 1 MW within 5 minutes with no rods moved.
  - *Scram:* the rods are on the seat in 0.8 s, and the shutdown margin at 1200 °F is 4.8 % (design: at least 3.5 %).
  - *Drain:* the rods drop and the pump stops; 5 minutes to thaw, 10 to drain; the core ends far subcritical.
- **Interlocks:** withdrawal stops at a 10 s period by hand. Run needs 1 MW and the fuel pump. Holding the rod out anyway runs into the 15 MW scram; a big step trips the 1 s period scram; a slow ramp with nowhere for the heat to go trips the 1300 °F scram and the drain. After a scram at full load, the load scram catches the radiator salt before it freezes.
- **Energy:** what the salt, graphite and coolant store changes by exactly what fission and decay put in less what the radiator took.

**One bug caught by the loop map.** The first build treated precursors as a concentration when moving them and as an amount when making and counting them. That only agrees when every cell is the same length. The births histogram showed spikes in the short cells, which exposed it. Now everything is a concentration, and the fit moved from 212 to 210 pcm with HEAD unchanged.

## Played with real input: `msr.mjs`

Run with `node docs/audit/2026-11-29-msr/msr.mjs 1280x900` (and `390x844`). The server is on :8093.

The setup hooks are labelled: `bootPlay` for day 1, and `openBench` for the bench screen. Everything after that is clicks and held mouse buttons. State is read from the board's screen-reader line. One hook read checks that the shift's run state did not move.

Results: **21/21 PASS at 1280, 21/21 at 390** (`msr-1280.txt`, `msr-390.txt`). The run:
1. **The board opens** on the MSR tab with no sideways scroll.
2. **Zero power:**
   - 10 W at 1200 °F with 212 pcm carried off;
   - fuel pump stopped: power climbs on a 17 s period and the loss reads 0;
   - pump started again: the loss returns and the climb stops.
3. **A startup by hand:**
   - the regulating rod pulled in short bursts to about a 35 s period;
   - the radiator doors raised on natural draft until the radiator takes the heat, so power settles near 1.2 MW;
   - Run: the servo brings the outlet to 1210.0 °F.
4. **Load raised to full under the servo:** 7.5 MW, with the outlet within about 7 °F.
5. **The same with the servo out:** 7.5 MW with the regulating rod not moving at all. The outlet stays between 1200 and 1212 °F.
6. **The withdraw inhibit:** OUT held at zero power until the period reaches 10 s. The inhibit lamp and text come in and the withdraw signal drops; the rod stays put while the button is still held. A manual scram then drops all three rods.
7. **Full load:**
   - fuel pump trip: natural circulation near 17 %, outlet peak about 1273 °F, no scram;
   - load scram: doors shut in seconds, power falls away;
   - drain: the rods drop, the valve thaws, and the salt drains.
8. **Back to the bench:** the run state is identical. No console errors at either width.

Screenshots, each at both widths:
- `open-*`: the board;
- `pump-stopped-*`: the climb with the pump off;
- `pump-started-*`: the loop map;
- `run-1mw-*`: the servo taking the outlet to 1210;
- `servo-full-*`: load raised under the servo;
- `no-servo-*`: load raised with the salt steering;
- `inhibit-*`: the inhibit lamp;
- `pump-trip-*`: natural circulation;
- `drained-*`: the loop map after the drain.

The PWR and BWR audits were re-run, since the tab bar now has three buttons: PWR 22/22 and BWR 19/19 at both widths.

## Where the numbers come from

See `docs/facts.md`, "The live MSR's numbers". Every estimate is listed, with its rounded value, in `docs/decisions-pending.md`.

## Not done here

- The teaching text is not approved yet.
- Nothing is saved to progress yet.
- The board shows U-235 fuel only; the 1968–69 U-233 runs had a different β and generation time.
- Not in the model:
  - the flux shape changing;
  - cover gas and circulating bubbles (which raised the U-233 xenon);
  - fission products plating out;
  - the drain tanks' own cooling;
  - refilling, which takes hours.
