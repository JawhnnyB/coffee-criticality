# The live plant, 28 November 2026 (Claude, `c/plant`)

The owner asked for a technical build instead of art: a real-time plant model running under the game. This folder holds the evidence.

## What was built

- **`src/game/plantModel/model.ts`** is the engine. It runs a Westinghouse-style 4-loop PWR (3411 MWt) in real time:
  - six-group point kinetics with a neutron source, solved backward-Euler;
  - Doppler and moderator feedback;
  - xenon and samarium (the Academy's rate equations);
  - decay heat in eleven groups fitted to Way–Wigner;
  - the Academy's control-bank S-curves, A–D overlap and shutdown banks;
  - soluble boron with a mixing lag;
  - a lumped fuel / core / hot leg / steam generator / cold leg loop with pump heat;
  - the steam generators' secondary side with IF97 saturation;
  - a turbine in load control;
  - condenser steam dumps in steam pressure mode;
  - the pressurizer, at Westinghouse setpoints, with charging on the level program;
  - the reactor trips, permissives and rod stops.
- **`steam.ts`, `decay.ts`, `board.ts`** hold the water properties, the decay-heat fit and the board's readouts. The fit is made by `tools/plant/fit_decay.py`.
- **`src/game/LivePlant.tsx`** is the control board. It has:
  - three scenarios;
  - a clock that runs at 1×, 10×, 60× or 600×;
  - an annunciator panel;
  - a strip chart, with log power above and Tavg and Tref below;
  - nuclear, primary and secondary readouts;
  - where reactivity has gone since the scenario began;
  - press-and-hold rod levers with Auto;
  - dilute and borate;
  - turbine load;
  - Block SR, Block IR/PR-lo, TRIP and Reset.
- **Reactor Trainer:** a **Live plant** button on the bench and on the "No plant yet" screen. The bench's own loop pauses while the board is open. The board never writes to the shift's run state.

No frozen file is touched (`sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts`, `DelayGame.tsx`).

## Validation: `scripts/plant-model.test.mjs` (30 tests)

Each result is checked against the textbook value or a calculation done by hand:

- **Steam tables:** IF97 matches its own verification value. 1092 psig is saturation at 557 °F.
- **Decay-heat fit:** within 0.6 % of Way–Wigner from 10 s to 30 days.
- **Steady states:** full power holds for 30 minutes (power, Tavg, pressure, level and xenon). Hot standby holds at source level, about 126 cps. Exactly critical at HZP, power rises only at the source rate S·Λ/ℓ_eff.
- **One core with the Academy:** HZP goes critical at the Academy's bank position (D near 121 steps). Rods-in reactivity is −3880 pcm. The boron difference between HZP and full power equals the xenon plus the power defect.
- **Kinetics solver** (alone, no source or feedback):
  - At the board's 10 ms step it agrees with an RK4 reference at 1 µs to 0.3 %.
  - The prompt jump matches β/(β − ρ) at +100 pcm and −5000 pcm.
  - The stable period matches the six-group inhour equation to 0.2 % at +20, +50, +100, +200, −100 and −1000 pcm.
  - The board's startup-rate meter reads the stable period.
- **After a trip:**
  - power is under 6 % in 5 s, then falls on a −75 to −90 s period (−1/3 DPM);
  - decay heat follows Way–Wigner from 1 minute to a day, within 2–3 %. At 10 s it runs a few percent high, from the fissions while the rods fall;
  - the xenon peak lands 8–11 h after the trip, within 15 minutes and 2 % of the Academy's integration.
- **Feedback worked by hand:**
  - At low power, +30 pcm settles at the power where Doppler plus moderator equals −30 pcm.
  - With rods fixed, a turbine cut from 100 % to 90 % brings the reactor to the turbine's steam less pump heat. Tavg rises by −α_D·Δ(Q/UA)/(α_D + α_M), and the PORV does not lift.
  - With rods in automatic, a 20 % cut holds Tavg inside the 1.5 °F deadband. Pressure and level come back.
- **Energy balance:** across a load change and a trip, the heat stored changes by exactly the heat in minus the heat out, to 10⁻⁶.
- **Each trip fires at its setpoint:**
  - source range at 10⁵ cps;
  - power range low at 25 % until blocked;
  - power range high at 109 %;
  - positive rate (a fast step);
  - pressurizer pressure low (only above P-7), pressure high, and level high.

  The P-6 and P-10 blocks are refused below their permissive. A startup rate over 1 DPM is an alarm, not a trip.
- **Interlocks:** the shutdown banks come out before the control banks, at 64 steps/min. C-1, then C-5 (no automatic withdrawal under 15 % turbine load), and reset only once the trip signal has cleared.
- **Boron:** dilution runs at its stated rate, and the core lags the RCS.

Three bugs were caught by these tests while building, and fixed before the commit:
- pressurizer heat was 1000× too weak, a kJ/MJ slip;
- the coolant nodes were updated in sequence, so heat was not conserved; the energy test caught it;
- the PORV relief mass was off by 1000.

## Played with real input: `plant.mjs`

Run with `node docs/audit/2026-11-28-plant/plant.mjs 1280x900` (and `390x844`). The server is on :8093.

The setup hooks are labelled: `bootPlay` for day 1, and `openBench` for the bench screen the trainer desk opens. Everything after that is clicks and held mouse buttons. State is read from the board's own screen-reader line. One hook read checks that the shift's run state did not move.

Results: **22/22 PASS at 1280, 22/22 at 390** (`plant-1280.txt`, `plant-390.txt`). The run:
1. **A startup from hot standby:**
   - coarse pulls at 60× while the counts climb (the 1/M approach is logged, 126 → ~1000 cps);
   - short pulls at 10× to a positive startup rate near 0.3 DPM, bank D at ~127 steps;
   - P-6 lights, and Block SR is taken;
   - the startup rate turns over by itself at the point of adding heat, about 1.2–1.6 %;
   - the turbine is loaded to 10 % and Tavg is held on Tref by hand;
   - P-10 lights, and Block IR/PR-lo is taken;
   - at 20 %, rods go to Auto and hold Tavg within the deadband.
2. **A manual TRIP:** the board says why, power falls at −0.36 DPM, and Reset withdraws the shutdown banks.
3. **Full power:**
   - a cut to 80 % on Auto puts Tavg back on program and pressure back near 2235 psig;
   - then 600× for 5.5 h: xenon builds in (−2777 → −2985 pcm) and the rods withdraw to follow it, until they are fully out and Tavg sags 2.9 °F below Tref. From there the operator dilutes. The board leaves that to the player, and it is the real lesson.
4. **Rods yanked out at 600× from just critical:** the C-1 intermediate-range rod stop halts them at 20 % power, short of the 25 % trip.
5. **Back to the bench:** the shift's run state is identical before and after. No console errors at either width, and no sideways scroll at 390.

Screenshots, each at both widths:
- `open-*`: the board on opening;
- `startup-sur-*`: the first positive startup rate;
- `poah-*`: the point of adding heat on the chart;
- `load20-*` and `load20-readouts-*`: Auto at 20 %;
- `trip-*`: the tail after the trip;
- `xenon-*`: reactivity bookkeeping after 5.5 h;
- `yank-*`: the rod stop.

## Where the numbers come from

See `docs/facts.md`, "The live plant's numbers": the NRC Westinghouse Technology Systems Manual §9.1 and §10.2, NRC Generic Issue 90, the AP1000 DCD, and IAPWS-IF97. Rod speeds, the 1092 psig dump setpoint and the pressurizer's heater and spray sizes come from training material. The rest is marked "typical" in the code and listed in `docs/decisions-pending.md` as a call for the owner.

## Not done here

- The teaching text is not approved yet.
- Nothing is saved to progress yet.
- Not in the model: the ΔT trips, the Tavg mode of the steam dumps, pump trips, steam generator level, flux shape, and a moderator coefficient that depends on boron.
