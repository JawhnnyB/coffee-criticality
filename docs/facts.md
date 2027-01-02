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

## Sources opened 12 December 2026

Checked against the inventory in `docs/audit/2026-12-12-facts/`. The verdicts are in `fact-check.md`. Game text was not changed. These pages were opened for this pass; older citations above were not re-read.

- DOE-HDBK-1019/1-93, Vol. 1, https://www.osti.gov/servlets/purl/10144941 — PDF pp. 81–83: 200 MeV average; Table 6, fission-product kinetic energy 167 MeV; about 7% (13 MeV) after the instant of fission.
- DOE-HDBK-1019/2-93, Vol. 2, https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1019-93_VOL2.pdf — fast fission factor about 1.03 (PDF p. 27); resonance escape normally 0.95 to 0.99 (PDF p. 28), and a worked example p = 720/900 = 0.80 (PDF p. 36) and p = 0.803 (PDF p. 37); ν = 2.42 for thermal U-235 (PDF p. 30); 1 pcm = 0.00001 Δk/k (PDF p. 43); I-135 6.57 h, Xe-135 9.10 h, Xe absorption 2.6×10⁶ b (PDF p. 59); equilibrium in about 40 to 50 hours (PDF p. 64); peak about 10 hours after shutdown (PDF p. 63); U-235 delayed fraction 0.00650, Pu-239 0.00200, LWR average 0.0070 to 0.0055 (PDF p. 104); period example λ_eff = 0.10 s⁻¹ (PDF p. 110); SUR = 26.06/τ (PDF p. 111); decay heat about 5–6% at shutdown and less than 1% at one hour (PDF p. 125).
- DOE-HDBK-1012/2-92, Decay Heat chapter, reprint https://engineeringlibrary.org/reference/heat-transfer-decay-heat-doe-handbook (no printed page number on the reprint): roughly 7% immediately after shutdown; about 2% within the first hour; 1% within the first day.
- INL/EXT-19-53301, https://www.osti.gov/servlets/purl/1615634 — I-135 6.57 h and Xe-135 9.1 h (PDF p. 24); PWR Mode 1 at 300°C and 155 bar (PDF p. 39); BWR Mode 1 at 70–75 bar, inlet about 215°C, outlet steam about 290°C (PDF p. 46).
- NRC Westinghouse Technology Systems Manual §2.1, ML11223A366 — ν = 2.43 (PDF pp. 6 and 9); fragment kinetic energy 165 MeV (PDF p. 10); delayed neutrons ~0.65% (PDF p. 12); equilibrium xenon ~−2800 pcm and 2.6 million barns (PDF p. 40).
- NRC Westinghouse Technology Systems Manual §3.2, ML11223A213 — design pressure 2,485 psig / 2,500 psig (PDF pp. 33 and 11); full-load steam 895 psig and 533.3°F (Table 3.2-7, PDF p. 35). 2250 psia was not on the pages read.
- NRC US-EPR RCS slides, ML11220A221, PDF p. 8 — pressurizer operating pressure 2250 psia (15.4 MPa); design 2550 psia (17.6 MPa).
- 10 CFR 20.1201, 10 CFR 50.46(b), and 10 CFR 50 Appendix A GDC 10, 26, 27, 34 and 35 (eCFR). No inventory row states the 5/15/50 rem limits, the 2200 °F cladding limit, or the 0.17 oxidation fraction.

C's review of the two mismatches: resonance escape ≈ 0.75–0.85 matches the DOE2 worked example (p = 0.80 and p = 0.803), not the "normally 0.95 to 0.99" sentence, so that card stays. Decay heat at one hour is cited to the DOE2 page that says less than 1%; DOE-HDBK-1012/2-92 says about 2% in the first hour. The game's ≈ 1–1.5% sits in that spread and stays. The citation should move to the 1012 chapter or ANS-5.1. No game text was changed.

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

## The live BWR's numbers (29 Nov 2026)

The live BWR (`src/game/plantModel/bwr.ts`) shares the PWR's kinetics solver, decay heat and poisons. The boiling plant's own numbers come from these sources; the code tags each number with the short name in brackets.

Opened in this pass:
- **[PB2TS]** Peach Bottom technical specifications, NRC ML20003E147 (OCR'd scan): <https://www.nrc.gov/docs/ML2000/ML20003E147.pdf>
  - APRM flux scram in Run: S ≤ 0.66W + 54 %, of 3293 MWt rated, W the loop recirculation flow in percent of design.
  - APRM rod block: 0.66W + 42 %. APRM scram in Startup: 15 % or less.
  - IRM scram at 120/125 of full scale.
  - Turbine stop valve closure scram, bypassed below 30 % of rated steam flow.
  - MSIV closure in Run when main steam line pressure falls below 850 psig.
  - The Bases put the IRM downscale trip at "2.5 indicated on scale"; the scan is poor there, and the code uses GE's 5/125 below.
- **[GE 3.1]** NRC GE BWR/4 Technology Manual (R-304B) 3.1, Reactor Vessel Instrumentation, ML11258A315: <https://www.nrc.gov/docs/ML1125/ML11258A315.pdf>
  - Levels above instrument zero: L8 +56.5 in (turbine and feed pumps trip), L7 +40.5 (alarm), normal +37, L4 +33.5 (alarm), L3 +12.5 (scram), L2 −38 (HPCI and RCIC start, recirculation pumps trip), L1 −132 in the table (−132.5 in the text; the code uses −132.5).
  - Pressures: 1120 psig recirculation pump trip (ATWS-RPT), 1043 psig high-pressure scram, 1025 psig alarm, 1005 psig normal operating pressure.
- **[GE 5.2]** The same manual, 5.2, Intermediate Range Monitor, ML11258A331: <https://www.nrc.gov/docs/ML1125/ML11258A331.pdf>
  - Scram at 120/125; rod block at 108/125; downscale rod block at 5/125.
  - Ten ranges; alternate ranges differ by ten, so neighbours by about half a decade.
  - Range 1 should be on scale with the SRMs between 10⁴ and 10⁵ cps. The model's range 1 reads 5/125 at 2.2×10⁴ cps, and a test holds it there.
  - The APRMs come on scale about range 8; the mode switch goes to Run once they are well on scale, about 5–10 %.
- **[GE A4.3]** NRC GE Advanced Technology Manual 4.3, Power Oscillations, ML14140A074: <https://www.nrc.gov/docs/ML1414/ML14140A074.pdf>
  - GE SIL-380: if a recirculation pump trip puts the plant in the high-power, low-flow region, insert rods to or below the 80 % rod line. The text gives the 80 % rod line but not the regions' exact boundaries (those are in figures). The board's shaded corner is the 80 % rod line below 45 % flow, marked typical.
  - Feedwater temperature: at LaSalle in 1988 it fell 45 °F in 4 minutes after both recirculation pumps tripped (from 84 % power, 76 % flow), raising the power-to-flow ratio. The board's pump-trip run shows the same climb.
- **[BWRCOEF]** US patent 5,812,621 (Hitachi), which quotes operating BWRs at a Doppler coefficient of −1.6×10⁻⁵ Δk/k per °C and a void coefficient of −7.0×10⁻⁴ Δk/k per % void. A patent's background, not a plant's data book; the owner may want a better source.
- The R-304B chapter list, NRC ML11258A231, to tie each chapter to its accession number: <https://www.nrc.gov/docs/ML1125/ML11258A231.html>

Used while the engine was built; not re-opened in this pass:
- **[PB2], [TT2], [NEA TT]** OECD/NEA, *Boiling Water Reactor Turbine Trip (TT) Benchmark, Volume I: Final Specifications*, NEA/NSC/DOC(2001)1: <https://www.oecd-nea.org/jcms/pl_13532/js/upload/docs/application/pdf/2019-12/nsc-doc2001-1.pdf>
  - Peach Bottom 2 rated: 3293 MWt, 12 915 kg/s core flow, 1686 kg/s steam, 1020 psia dome, 965 psia at the turbine, core exit quality 0.129.
  - Kinetics: β 0.5526 % (end of cycle 2), prompt lifetime 45.085 µs; scram timing.
  - 11 SRVs of 49.13 kg/s each; vessel fluid volume 518 m³; 2 % of fission power deposited straight in the coolant.
  - The TT2 test: 2030 MWt (61.65 %), 10 445 kg/s, 6.798 MPa dome, core average void 0.304; the vessel first responds at 432 ms, flux peaks at 726 ms, and the vessel rises from 986 to 1038 psia.
- **[GE 3.2]** R-304B 3.2, Electro-Hydraulic Control: the pressure regulator's 920 psig setpoint at the turbine inlet.

Physics from textbooks, not plant data: Zuber–Findlay drift flux (C₀ = 1.13, V_gj from the Zuber correlation) and Keepin's U-235 delayed-neutron group shape.

## The live MSR's numbers (29 Nov 2026)

The live MSR (`src/game/plantModel/msr.ts`) is ORNL's Molten-Salt Reactor Experiment on U-235. It shares only decay heat with the other plants; the kinetics carry the precursors round the loop. Tags in brackets are the code's.

Opened in this pass:
- **[KERLIN]** Kerlin, Ball & Steffy, "Theoretical Dynamics Analysis of the Molten-Salt Reactor Experiment", *Nuclear Technology* 10 (1971), OCR text: <https://openmsr.github.io/msr-archive/ocr/NAT_MSREdynamicsAnalysis.txt>
  - Λ 2.4 × 10⁻⁴ s; β 0.00666 with the fuel stationary.
  - Fuel −4.84 × 10⁻⁵ and graphite −3.70 × 10⁻⁵ per °F.
  - Graphite 3.58 MW·s/°F; fuel–graphite heat transfer 0.02 MW/°F; 0.934 of the power in the fuel.
  - Core transit 8.46 s, outside it 16.73 s, coolant loop 21.48 s.
  - 8 MW at 1170 → 1210 °F.
  - Relative stability rising with power.
  - The OCR'd fuel heat capacity (4.19 MW·s/°F) does not fit the flow and volumes, so the code uses the flow × residence instead.
- **[ORNL4233]** Prince et al., *Zero-Power Physics Experiments on the MSRE*, ORNL-4233 (1968): <https://www.osti.gov/servlets/purl/4558029>
  - The six delayed groups (Table 2).
  - Circulation loss 0.212 ± 0.004 % measured (0.222 % calculated with the plena, 0.30 % without).
  - One rod 2.26 %, two 4.05 %, all three 5.59 %; 51 in of stroke.
  - Isothermal coefficient −7.3 × 10⁻⁵/°F measured. The salt desk uses it (`refuel/saltLoop.ts`). The live plant keeps [KERLIN]'s calculated pair.
  - Recirculated precursors felt about 13 s after the pump starts.
- **[TM732]** MSRE Design and Operations Report Part V, Reactor Safety Analysis, ORNL-TM-732: <https://www.osti.gov/servlets/purl/4034157>
  - Rods at 0.5 in/s, dropping from 51 in in 0.8 s.
  - Liquidus about 840 °F (fuel) and 850 °F (coolant).
  - 1200 gpm fuel, 850 gpm coolant.
  - Radiator design: 164 000 cfm, air 100 → 300 °F.
  - Scram above 15 MW and at a 1300 °F outlet; emergency drain at 1300 °F.
  - Freeze valve FV-103 thaws in 5 min.
  - Doors close within 30 s if coolant flow stops.
  - Manual withdrawal needs a period no shorter than 10 s.
- **[TM733]** MSRE operating limits, ORNL-TM-733, as quoted in the search result for <https://media.githubusercontent.com/media/openmsr/msr-archive/master/docs/ORNL-TM-0733REV.pdf>: a positive period of 1 s or less scrams; flux scram 15 MW or less; rods 0.5 in/s; maximum scram time 1.3 s. The PDF itself was not opened.
- **[CF68511]** ORNL-CF-68-5-11, temperature servo and automatic load control tests: <https://openmsr.github.io/msr-archive/ocr/ORNL-CF-68-5-11.txt>
  - The servo works above 1 MW and holds the outlet; demand runs from 500 kW to 8.625 MW.
  - The rod withdraw inhibit holds the period at 25 s or longer; the regulating rod's normal travel is 6 in.
  - The setpoint moves at 5 °F/min, and about 1 MW followed a setpoint change.
  - A −25 °F error took power from about 7.1 to 1.5 MW.
  - 2 → 7 MW took about 50 s with no rod movement.
  - About 1.9 MW with the doors at minimum; a gap near 6 MW where the second blower starts.
- **[HXPERF]** ORNL review of MSRE heat-exchanger and radiator performance: <https://www.osti.gov/servlets/purl/4157686>
  - Exchanger U 656 Btu/h·ft²·°F measured over 279 ft²; radiator 42.7 over 706 ft².
  - 8.0 MW by heat balance (7.34 isotopic); 1200 gpm fuel, 850 gpm coolant.
- **[XENON]** ORNL study of xenon behaviour in the MSRE: <https://www.osti.gov/servlets/purl/4731186>. Full-power xenon on U-235 was 0.26–0.28 % (0.34–0.35 % in run 14). About 50 gpm went through the pump bowl's spray ring.
- **[MSREBENCH]** the MSRE zero-power reactor physics benchmark: <https://www.osti.gov/servlets/purl/1617123>
  - Fuel volumes, m³: lower head 0.283, core 0.708, upper head 0.297, vessel to pump 0.059, pump bowl 0.116, pump to exchanger 0.023, exchanger 0.173, exchanger to vessel 0.062, vessel inlet 0.275; 1.996 in the loop.
  - The downcomer annulus is 2.54 cm wide.
- **[NUCAVG]** MSRE core temperature distributions, <https://www.osti.gov/servlets/purl/4749259>, and Part III Nuclear Analysis, <https://www.osti.gov/biblio/4114686>
  - At 10 MW (1175 → 1225 °F), nuclear means of 1213 °F (fuel) and 1257 °F (graphite).
  - Power coefficient with the outlet held: −0.006 to −0.008 % per MW.
  - Rods 5.6–7.6 % in all; shutdown margin at 1200 °F 3.5 % or more.

Estimated, not found in these sources: see "The live MSR" in docs/decisions-pending.md for the list and the reasoning behind each.

## The Friday desks' numbers (2 Jan 2027)

All from this game's own OpenMC runs (`OPENMC_RUN`), unless it says teaching number. Checks against published work are in `tools/openmc/friday/README.md`.

| Number in the game | Where | Basis |
|---|---|---|
| Core days and boron: first core 376 days, worn fuel outside 373, new fuel outside 310, new fuel in the middle 341 | Fuel shuffle, flux map, Results, the brief | Four burned cores, `tools/openmc/burn`. Burnups and days are 3.5% longer than the raw files: the burn chain leaves out the heat of neutron-capture gammas, 6.9 MeV a fission by our own count |
| k∞ of a bundle layer by enrichment, steam and gadolinia; pin powers; how gadolinia burns away | Bundle bench, TIP traces | Fresh and burned bundles, `tools/openmc/friday`. 3% gadolinia is our choice. On layouts it was not fitted to, the desk's hottest pin can be off by 0.08 |
| Corner rods of 2.0% | Bundle bench | Our choice. Real bundles use weak corner rods for the same reason, the water on two sides |
| Steam up the channel, axial spread, the five limits, 7 and 15 MWd/kg at mid and end of cycle | Bundle bench, TIP traces | Teaching numbers |
| k∞ of an 8.5% pebble by burnup, power by height | Pass count | One pebble burned, four whole cores. No measured curve of 8.5% pebble fuel was found, so it is a prediction |
| 2% of k for control rods and channels | Pass count | Our estimate. The whole cores we ran had neither |

## The live pebble bed's numbers (30 Nov 2026)

The live pebble bed (`src/game/plantModel/pebble.ts`) is China's HTR-10 at Tsinghua's INET, the 10 MWt test module that reached full power in January 2003. It shares decay heat and the kinetics solver with the other plants. Tags in brackets are the code's.

Opened in this pass or the one before it:
- **[TE1694]** IAEA-TECDOC-1694, *Evaluation of High Temperature Gas Cooled Reactor Performance: Benchmark Analysis Related to the PBMR-400, PBMM, GT-MHR, HTR-10 and the ASTRA Critical Facility* (2013): <https://www-pub.iaea.org/MTCD/Publications/PDF/TE-1694_web.pdf>
  - 10 MW; 4.32 kg/s of helium at 3.0 MPa, 250 °C in and 700 °C out.
  - The flow split: 87 % through the bed, 10 % between reflector blocks, 2 % down the rod channels, 1 % the discharge tube.
  - The steam generator: 4.0 MPa and 440 °C steam, 3.47 kg/s, feed at 104 °C. Cavity cooling panels at 50 °C.
  - β = 0.726 %, Λ = 1.68 ms; temperature coefficients: fuel −2.13, moderator −16.2, reflector +7.71 pcm/K.
  - The loss-of-flow test without scram at 3 MW: recriticality at 4075 s, the first return peak about 25 % of the start at 4325 s.
  - The rod-withdrawal test without scram is its own benchmark problem (section 2.4).
- **[TE1382]** IAEA-TECDOC-1382, *Evaluation of HTGR Performance: Benchmark Analysis Related to Initial Testing of the HTTR and HTR-10*, chapter 4: <https://www-pub.iaea.org/MTCD/Publications/PDF/te_1382_web/TE_1382_Part2.pdf>
  - Ten control rods and seven absorber-ball units in the side reflector.
  - Multi-pass fuelling; about 27 000 pebbles in the equilibrium core.
- **[MCNP]** Zuhair, Suwoto, Setiadipura & Kuijper, "The effects of fuel type on control rod reactivity of pebble-bed reactor", *Nukleonika* 64 (2019) 131–138, doi:10.2478/nuka-2019-0017: <https://reference-global.com/article/10.2478/nuka-2019-0017>. All ten rods are worth 15.87 % Δk/k in the UO₂ core; the strongest single rod 1.64 %.
- **[GT-ATWS]** Lang & Dong (INET), ATWS analysis for the HTR-10GT, NURETH-16: <https://glc.ans.org/nureth-16/data/papers/13093.pdf>; and their THERMIX study of one rod withdrawn by mistake (summary at <https://hero.epa.gov/hero/index.cfm/reference/details/reference_id/2674540>). The rod moves out at 1 cm/s.
- **[KNS2008]** Jun, Lim, Noh & Lee (KAERI), "The GAMMA Code Assessment of the HTR-10 Safety Demonstration Experiments – CRW ATWS", Transactions of the KNS Spring Meeting, Gyeongju, 29–30 May 2008: <https://kns.org/files/pre_paper/12/22전지수.pdf>
  - Both rod-withdrawal tests started at 3315 kW. 1 mk came out in 20 s; 4.98 mk in 128 s. The circulator tripped at 120 % (3.96 MW).
  - Measured peaks: 149 % at 22 s and 241 % at 30 s. For 1 mk, the return peak was 25 % at 4200 s (calculated 28 % at 4100 s).
- **[HU]** Hu et al., the HTR-10 safety demonstration tests (abstract at <https://www.bohrium.com/scholar/p9151450/Shouyin_Hu>): the blower trip without scram on 15 October 2003, no rod moved, power falling at once on the negative temperature coefficient, the maximum fuel temperature under 1230 °C in both tests. The 3 MW test settled near 200 kW. Also Chen et al., "Post-test analysis of helium circulator trip without scram at 3 MW power level on the HTR-10", *Nucl. Eng. Des.* 239 (2009) 1010–1018, doi:10.1016/j.nucengdes.2009.02.009.
- **[HTR2008]** Dong, Chen et al., "Simulation and Analysis of Helium Circulator Trip ATWS Test at Full Power on the HTR-10", HTR2008: <https://asmedc.silverchair.com/HTR/proceedings/HTR2008/48548/579/334862>. The fuel limit for the first phase of the HTR-10 is 1230 °C; the full-power trip was in July 2005.
- **[PKBENCH]** Ganapol et al., "HTR-10 Multiphysics Point Kinetics Benchmark", M&C 2017: <https://www.kns.org/files/int_paper/paper/MC2017_2017_6/P269S06-04GanapolB.pdf>
  - Table I gives the fuel at 853 °C and the moderator at 827.6 °C at 10 MW. The paper's footnote says all temperatures are in °C.
  - The model takes only the 25 K between them. Its own core-average temperatures run lower: about 607 °C for the fuel and 581 °C for the pebbles, nuclear-weighted. That is closer to what a 250 → 700 °C helium stream allows.
  - The paper's coefficients (−1.9 and −15.7 pcm/K) are close to TECDOC-1694's.

Estimated, not found in these sources: see "The live pebble bed" in docs/decisions-pending.md for the list and the reasoning behind each.

## Safety analysis (read 27 December 2026)

- **GDC 10, 11, 15, 20, 25, 26, 27, 28, 61, 62:** 10 CFR Part 50 Appendix A, <https://www.law.cornell.edu/cfr/text/10/appendix-A_to_part_50>.
- **10 CFR 50.46(b):** 2,200 °F, 17 % oxidation, 1 % hydrogen, coolable, long-term cooling. <https://www.law.cornell.edu/cfr/text/10/50.46>
- **10 CFR 50.63(a):** a set time, from the diesels and the grid; no hours in the rule. <https://www.law.cornell.edu/cfr/text/10/50.63>
- **10 CFR 50.68(b)(4):** racks 0.95 in plain water, or 0.95 with boron counted and under 1.0 without. <https://www.law.cornell.edu/cfr/text/10/50.68>
- **Boron dilution, 15 minutes** from alarm to criticality in Modes 3, 4 and 5: NRC Information Notice 93-32.
- **Rod ejection:** the NRC's TMI-1 study, ML020430129: under 40 cal/g for $1.5, under 70 for $2.0, pulses 65 to 10 ms. Limits: 280 in the old RG 1.77, 230 as the interim one: ACRS letter ML20204A985.
- **Loss of flow:** trip 1.5 s after the pumps lose voltage, 4 % Δk/k of trip worth: Comanche Peak FSAR chapter 15, ML16180A430, Table 15.0-4 and section 15.0.
- **W-3 and its 1.30 limit:** NRC Westinghouse manual §2.2 (WTSM22), pp. 2.2-6 and 2.2-7. The SI form is in MIT 22.313J's notes on flux shape.
- **Decay heat for the safety sums (31 December 2026):** the eleven-term fit in NRC Branch Technical Position ASB 9-2, NUREG-0800 section 9.2.5, p. 9.2.5-9, with 20 % on top (p. 9.2.5-8 asks for 20 % to 1,000 s and 10 % after). <https://www.nrc.gov/docs/ML0523/ML052350549.pdf>
- **From general knowledge, not read again:** 0.38 % and 1.3 % shutdown margins, 4 and 8 hour blackout times, 110,000 gallon tank, Baker and Just, Fink's UO₂ properties, the overtemperature ΔT settings.
