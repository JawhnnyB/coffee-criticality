# Reactor lines, checked against public NRC and DOE pages

Draft for the owner. Nothing here is an approved line, and nothing here is a procedure. The game is a teaching model. Where a number could not be tied to a public page in this pass, the row says so.

## Sources opened for this pass

- NRC glossary, pressurized-water reactor: water is kept under high pressure so it does not boil, and a steam generator makes the steam. No operating pressure is printed on that page. <https://www.nrc.gov/education-regulatory-research/glossary/pressurized-water-reactor-pwr>
- NRC design handout ML11220A221: an example pressurizer operating pressure of 2250 psia (15.4 MPa), and a typical 4-loop plant at 2250 psia primary and 1000 psia steam. <https://www.nrc.gov/docs/ML1122/ML11220A221.pdf>
- DOE Office of Nuclear Energy, "Cherenkov Radiation, Explained" (July 28, 2023): charged particles faster than light in water give a blue or violet glow. <https://www.energy.gov/ne/articles/cherenkov-radiation-explained>
- DOE Office of Nuclear Energy, "Nuclear Fuel Cycle 101: Wet Storage": a typical spent-fuel pool is at least 40 feet deep, and the fuel sits under a deep cover of water. <https://www.energy.gov/ne/articles/nuclear-fuel-cycle-101-wet-storage>
- MIT CRPG, BEAVRS: a public 4-loop Westinghouse benchmark with two cycles of measured core data. <https://crpg.mit.edu/research/beavrs/> and <https://github.com/mit-crpg/BEAVRS>
- The outage code names NUREG/IA-0529 (specific power 41.7 MW/tHM) and ORNL/NRC ML25106A184 (cycle lengths 327.2 and 272.7 EFPD, FdH 1.435). Those PDFs were not re-opened in this pass. The code's citation is `src/game/outage/beavrs.ts`.
- HTR-PM public design tables (OSTI 2248076 and the open equilibrium-core papers): helium pressure 7.0 MPa, inlet/outlet about 250 °C / 750 °C. This is a Chinese demonstration plant, not an NRC-licensed U.S. design. <https://www.osti.gov/servlets/purl/2248076>
- MSRE freeze valves: ORNL descriptions (ORNL-TM-732 and the freeze-valve development notes) say a plug of frozen salt is held by cooling air and opens when that air stops and the pipe is heated. A development note uses 5 psig of helium to move salt during a drain test. The game's 380 °C plug temperature was not found on those pages.

## What the game says

| Line in the game | Where | Check |
| --- | --- | --- |
| PWR primary about 15.5 MPa, liquid, not boiling | Night board, builder, site text (~16 MPa classroom) | Matches the public 2250 psia band (15.4–15.5 MPa). The NRC glossary states the idea and not the number. |
| Steam generator pressure 6.9 MPa | Night board | 6.9 MPa is about 1000 psi, the typical 4-loop steam pressure in ML11220A221. A band, not one plant's setpoint. |
| BWR pressure 7.0 MPa on the night board and in the builder | `nightwatch/model.ts`, `plant.ts` | A teaching rounding near 1000 psi. Since 28 Nov the two places match. No NRC BWR pressure table has been opened yet, so the Academy shows the number in its text but not in its cited table. |
| Pebble helium 7.0 MPa at night and in the builder, outlet near 750 °C | Night board, site text, `plant.ts` | 7.0 MPa and 250/750 °C match published HTR-PM tables. Since 28 Nov the builder matches. Not an NRC plant. |
| MSR cover gas 5 psig, freeze plug 380 °C | Night board | 5 psig appears in an ORNL drain note. 380 °C was not found. MSRE salt ran much hotter than the plug. |
| Freeze valve: cooling air holds a salt plug; losing the air lets it thaw | Night event, site text | Direction matches ORNL-TM-732. The game's fan, timer, and trip are fiction. |
| Cherenkov light in the pool | Pool camera | Matches the DOE explanation. The picture is a teaching drawing, not a photograph of a pool. |
| Pool water over fuel, normal 7.6 m, low alarm 7.0 m | Night board | Since 28 Nov the gauge reads water over the top of the stored fuel. Standard Tech Specs require at least 23 ft (7.0 m) there (NRC ML20217G281), for shielding, cooling inventory and iodine scrubbing. The pool itself is about 40 ft deep. |
| BEAVRS cycle 1, 193 assemblies, enrichments 1.6 / 2.4 / 3.1, 327.2 EFPD | Outage | The shape and the enrichments are the public benchmark. The EFPD and FdH figures are the ones the code attributes to ML25106A184. The simulator in the outage is the game's own one-group model, not a license method. |
| Pressurizer level 55%, power band 90–104%, sump, gamma "× normal" | Night board | Board conventions for the game. Not copied from a technical specification. |
| Assembly peaking under 1.5 and rim share under 50% | Fuel shuffle | Teaching limits inside this model, scored on assembly peaking (hottest assembly over average). Plants limit F_Q(Z) (about 2.3–2.5, TS 3.2.1) and F_ΔH (about 1.5–1.65, TS 3.2.2). Not a plant limit. |
| Rounds, turnover, grades, coffee | Night watch | A real shift has a turnover and people walk the plant. The tablet, the pot, the letter grade, and the false-report count are the game. They are not an NRC procedure. |
| Days off on the night rotation | Night rotation | The card used to state a 16-hour and 34-hour work rule. Step 65 took that sentence off. The card now says the days off are a story beat, not a work-hour rule. |

## Not checked digit by digit

Hot-leg and cold-leg temperatures move with the game's thermal model. They are labeled classroom values in the site text. Dose numbers are not shown, on purpose. Academy lines that say "teaching model — not a license" were left as classroom analogies, not as measured plant data.

## The Academy's numbers (28 Nov 2026)

The rebuilt Academy (`src/game/academy/`) shows every number with a source key; `refs.ts` holds the links. The values come from a research sheet built from DOE-HDBK-1019, the NRC Westinghouse Technology Systems Manual, and the Catawba, Watts Bar and Salem UFSAR tables. `scripts/academy-physics.test.mjs` holds the diagrams' physics to those numbers.

Where sources disagree, the Academy says so or takes the evaluated value:
- Xe-135 half-life: 9.14 h (ENSDF); DOE prints 9.10 h.
- Pu-239 β: 0.0020–0.0021.
- Decay heat at one hour: 1–1.5%.
- PWR axial xenon oscillation period: about 30 h (NRC HRTD); DOE's 15 h is generic.
- A spent fuel pool's blue glow comes mostly from Compton electrons.

Still approximate, and labelled that way:
- fresh-lattice k∞ ≈ 1.3;
- M² ≈ 60 cm² and the bare-core leakage;
- xenon peak magnitude after a trip;
- BWR pressure.

## The live plant's numbers (28 Nov 2026)

The live plant (`src/game/plantModel/`) runs on the Academy's physics, plus these sources, which were opened for this pass:
- NRC Westinghouse Technology Systems Manual §10.2 (ML11223A287): normal pressure 2235 psig. Proportional heaters are fully on at 2220 psig and off at 2250. Backup heaters come on at 2210 and go off at 2217. Spray starts at 2260 and is full at 2310. A PORV opens at 2335. The reactor trips on high pressure at 2385 and on low pressure at 1865. SI is at 1807.
- The same manual, §9.1 (ML11223A263):
  - The source range reads 10⁰–10⁶ cps and trips at 10⁵ cps.
  - The intermediate range reads 10⁻¹¹–10⁻³ A, reaching about 200 % power. P-6 is at 10⁻¹⁰ A, where the source range reads about 3/5 decade under its trip. C-1 is at 20 % and the trip at 25 %.
  - The power range trips at 109 %, and at 25 % on its low setpoint. P-10 is at 10 % and C-2 at 103 %.
  - The startup rate meter reads −0.5 to +5 DPM. The manual describes no startup rate trip.
- NRC Generic Issue 90: the source range trips at 10⁵ cps; the intermediate range and the power range low setpoint trip at 25 %.
- AP1000 DCD Tier 2 §7.7 and §10.3: plant load ramps at 5 %/min, steps are ±10 %, and the steam dumps take 40 % of full-load steam flow.
- IAPWS-IF97 region 4 for saturation. Its verification point, 0.00353658941 MPa at 300 K, is checked in the test.

Training material, not NRC pages; used because the numbers match what the manual implies:
- Rod speeds: manual 48 steps/min. Automatic runs at 8 steps/min for a 1.5–3 °F error, rising to 72 steps/min at 5 °F. Shutdown banks move at 64 steps/min.
- Steam dumps in steam pressure mode hold 1092 psig, which is saturation at 557 °F. IF97 agrees to 0.1 °F.
- Pressurizer: 1800 kW of heaters and about 800 gpm of spray.
