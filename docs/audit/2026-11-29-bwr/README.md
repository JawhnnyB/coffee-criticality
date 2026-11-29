# The live BWR, 29 November 2026 (Claude, `c/bwr`)

The owner asked for the live plant for every reactor type, starting with the boiling water reactor. This folder holds the evidence for the BWR.

## What was built

- **`src/game/plantModel/bwr.ts`** is the engine: a GE BWR/4 sized to Peach Bottom 2 (3293 MWt), the plant whose 1977 turbine trip tests became the OECD/NEA benchmark. It runs:
  - six-group kinetics with a source, using the benchmark's β (0.5526 %) and prompt lifetime (45 µs);
  - Doppler and void feedback;
  - voids from the Zuber–Findlay drift-flux model along a cosine-heated channel (textbook constants, no fitting);
  - xenon, samarium and decay heat, shared with the PWR;
  - a vessel with steam and liquid kept apart, so a closed valve pressurizes it in a second and the level shows shrink and swell;
  - five steam-line sections, so a closing valve sends a pressure wave back to the vessel;
  - the EHC pressure regulator on the turbine control and bypass valves;
  - three-element feedwater, with feedwater temperature following extraction steam;
  - recirculation pump speed setting core flow, down to natural circulation;
  - eight rod groups pulled by the notch;
  - the protection: IRM and APRM scrams (setdown in Startup, flow-biased in Run), high pressure, L3, stop-valve closure above 30 %, MSIV closure; SRVs; HPCI and RCIC at L2; the recirculation pump trip at L2 or 1120 psig; the L8 trips; rod blocks.
- **`core.ts`** holds what both plants share (the kinetics solver, decay heat and poisons). **`water.ts`** is a saturated-water table from 1 to 10 MPa. **`bwrBoard.ts`** holds the scenarios, annunciators and status line.
- **The board.** `src/game/LivePlant.tsx` now has tabs for **Pressurized water** and **Boiling water**. The PWR board was moved onto shared parts (`LiveParts.tsx`) and looks and plays the same. The BWR board (`LiveBwr.tsx`) has:
  - three scenarios: hot standby, heating at 1 %, full power;
  - the clock at 1×, 10×, 60× or 600×;
  - 18 annunciators;
  - a strip chart with log power, dome pressure (marks at the 1043 psig scram and the 1105 psig SRVs) and level (L8, L3, L2);
  - a power-to-flow map with the current rod line, the APRM scram and rod-block lines, natural circulation, minimum pump speed and the shaded stability corner;
  - nuclear, vessel and plant readouts, and reactivity since the scenario began;
  - the mode switch, IRM ranging, rod notching, recirculation flow, pressure setpoint, turbine sync and trip, scram, reset and feed reset.
- **A rod block drops the withdraw signal**, as the rod control system does: the player clears the block, then presses again.
- **Reactor Trainer:** the Live plant opens on the BWR tab when the player's design is a BWR, and on the PWR otherwise.

No frozen file is touched (`sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts`, `DelayGame.tsx`). The board never writes to the shift's run state, and the audit checks that.

## Validation: `scripts/bwr-model.test.mjs` (19 tests)

- **Water:** the table agrees with IF97 at every row.
- **Rated heat balance against Peach Bottom:**
  - steam flow 1691 kg/s against 1686;
  - dome 1006 psig against 1005 (GE gives 1005 psig as normal operating pressure);
  - feedwater 191.3 °C;
  - 1101 MWe;
  - core exit quality 0.135 against 0.129.
- **Voids at the TT2 test point, without fitting:** 0.309 against the benchmark's 0.304; exit quality 0.098 against 0.097.
- **Steady states:** hot standby, heating at 1 % and rated each hold for half an hour.
- **Kinetics:** the stable period matches the BWR's own six-group inhour equation to 0.2 % at +30, +100 and −300 pcm. The same reactivity gives a shorter period than in the PWR, because β is smaller.
- **Startup from hot standby:**
  - the counts climb as the first two groups come out, and the reactor is still well subcritical;
  - critical comes in group 3, at 53 notches;
  - IRM range 1 reads 5/125 at 2.2×10⁴ cps. GE says it should be on scale between 10⁴ and 10⁵ cps;
  - boiling turns the period over at the point of adding heat, below 1 %.
- **Power follows flow along the rod line:** the 100 % rod line runs 50 % power at 30 % flow, 65 % at 50 %, 79 % at 70 % and 93 % at 90 %. Cutting flow to 60 % lands on it.
- **Pressure raises power:** +15 psi on the setpoint takes the dome to 1022 psig and power to 101.2 %. The voids collapse, then the extra power brings them back to where they started.
- **The 1977 TT2 test replayed** (stop-valve scram held off, scram at 630 ms, as tested):
  - the wave reaches the vessel early. The first 0.5 psi arrives at 0.30 s, 2 psi at 0.35 s and 5 psi at 0.40 s, against a measured first response at 0.432 s. The model's front is sharper than the plant's;
  - power peaks at 0.765 s against the measured 0.726 s;
  - the vessel rises 73 psi against the measured 52. Peach Bottom's bypass capacity is not in the benchmark; the model assumes 25 %;
  - **the power spike is too small: 1.35× against the measured 4.5×.** A one-node core with a mid-cycle void coefficient cannot reproduce an end-of-cycle core whose top collapses hardest. The test holds the spike between 1.2× and 4.5× so it cannot vanish, and this shortfall is listed for the owner.
- **Turbine trip from rated:** the stop-valve scram, a peak of 1110 psig, the SRVs lift, and the bypass brings pressure back under 1000 psig.
- **Scram from rated:** voids collapse and the level shrinks to +4.7 in, below L3 but well above L2, then feedwater brings it back to +37 in.
- **Feed pumps lost:** L3 scrams it, L2 starts HPCI and RCIC and trips the recirculation pumps, L8 stops the injection. The level stays above L1.
- **Recirculation pumps trip at rated:** natural circulation near 30 % flow, inside the shaded corner.
- **Interlocks:** Run is refused with the APRMs downscale. Startup above 15 % scrams on the setdown. Holding OUT without ranging, the 108/125 block stops the rods but the period carries on to the 120/125 IRM scram; ranging up as the needle passes 75/125 keeps the IRMs on scale. A pressure setpoint pushed too high scrams on the flow-biased APRM before the pressure scram.
- **Conservation:** mass exactly; energy to within 0.1 % of what flowed through.

Two numbers moved while writing these docs: the level setpoints now carry GE's half inches (L8 +56.5, L7 +40.5, L4 +33.5, L3 +12.5, L1 −132.5), and the TT2 wave-arrival check now looks for a 2 psi rise instead of 0.5 psi, which had been passing at exactly its 0.30 s bound.

## Played with real input: `bwr.mjs`

Run with `node docs/audit/2026-11-29-bwr/bwr.mjs 1280x900` (and `390x844`). The server is on :8093.

The setup hooks are labelled: `bootPlay` for day 1, and `openBench` for the bench screen the trainer desk opens. Everything after that is clicks and held mouse buttons. State is read from the board's own screen-reader line. One hook read checks that the shift's run state did not move.

Results: **19/19 PASS at 1280, 19/19 at 390** (`bwr-1280.txt`, `bwr-390.txt`). The run:
1. **The board opens** on the BWR tab with no sideways scroll.
2. **A startup from hot standby:**
   - every rod in, 99 cps, 920 psig, level +37 in;
   - the first two groups in long pulls at 60×, then a notch at a time, a minute after each. The approach is logged (notches : SRM cps), 99 → 3–4×10⁴;
   - critical at 53–54 notches in group 3, with the period holding while the rods are still;
   - one more notch, then the IRMs ranged up five times by hand through the climb, with no IRM scram;
   - the point of adding heat near 0.2 %: voids appear and the period falls to under a third of its peak with no rod motion.
3. **The IRM rod block met head-on:** from 1 %, OUT held without ranging. The block comes in at 108/125 and drops the withdraw signal, and the rods stay put for the next 10 s with the button still held. Ranging up clears it.
4. **Power ascension:** rods pulled toward 8 % with the IRMs kept on scale; the turbine rolled and synced (107–111 MWe); the mode switch to Run, with the IRMs bypassed.
5. **At rated:**
   - flow cut to 80 % slides power down the rod line to 84 %;
   - the pressure setpoint up 15 psi takes the dome from 1006 to 1022 psig and power from 100.9 to 101.9 %;
   - a turbine trip: the stop-valve scram, a peak of 1110 psig, and the level recovers.
6. **Recirculation pumps trip:**
   - the pumps coast down to natural circulation, 36 % power at 29 % flow, with no scram;
   - then, over the next few minutes, the feedwater heaters lose their extraction steam. Colder feedwater pushes power up to 45 % at 31 % flow, into the stability corner, and its lamp comes in. This is the LaSalle 1988 lesson, where feedwater temperature fell 45 °F in 4 minutes after both pumps tripped.
7. **Back to the bench:** the shift's run state is identical before and after. No console errors at either width.

Screenshots, each at both widths:
- `open-*`: the board on opening;
- `critical-*`: the chart at criticality;
- `poah-*`: the point of adding heat;
- `irm-block-*`: the IRM upscale lamp and rod block;
- `run-*`: the annunciators after the mode switch;
- `rodline-*`: power on the rod line at 80 % flow;
- `turbine-trip-*`: the pressure spike against the scram and SRV marks;
- `natural-circulation-*`: the plant in the shaded corner.

The PWR audit (`docs/audit/2026-11-28-plant/plant.mjs`) was re-run at both widths after the board moved onto the shared parts: 22/22 at 1280 and 22/22 at 390.

## Where the numbers come from

See `docs/facts.md`, "The live BWR's numbers": the OECD/NEA turbine trip benchmark specification, Peach Bottom's technical specifications, and the NRC's GE BWR/4 technology manuals. The rest is marked "typical" in the code and listed in `docs/decisions-pending.md` as a call for the owner.

## Not done here

- The teaching text is not approved yet.
- Nothing is saved to progress yet.
- Not in the model:
  - the density-wave oscillations themselves (the map marks the corner only);
  - spatial flux, so the TT2 spike is too small;
  - the downcomer's separate inventory;
  - containment;
  - the rod worth minimizer and rod sequence control;
  - single-loop operation.
