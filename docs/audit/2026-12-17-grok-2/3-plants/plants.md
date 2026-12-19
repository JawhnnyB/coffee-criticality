# Week 1 on the other three plants (17 December 2026)

Played days 1–5 on a BWR, a molten-salt reactor, and a pebble bed. Fresh profile each time. Real keys. `setMinutes` only after that day's job (valve and Academy, the lockout hunt, the dose sticker, the unsigned log, the Friday desk). Words were not changed.

The Friday desks that opened were the right ones: BWR `TIP.TRACE` ("No fuel moves this week"), MSR `SALT.DESK` ("The fuel is dissolved in the salt, so nothing moves and nothing is reloaded"), pebble `PEBBLE.DESK` ("About 420,000 pebbles fall slowly through the core"). The morning cards matched those jobs. The builder, the cold open, and the chip on the desk did not.

The walking hall, on all three, did not name a pressurizer, CRDMs, or 16 MPa. The task card stayed on Valve 14. The vessel still was not opened.

Screenshots sit beside this note. A line the regex caught only because the picture said "No steam generator" is not a finding.

## BWR

**False.** Builder, plant type, after BWR was already selected (`bwr-1-builder-1.png`). Priya: "This site is a PWR. BWR, pebble, and salt are comparison models from the teaching archive." The PWR card next to it ("CRDMs on top. Liquid primary ~16 MPa. Steam generator. Pressurizer.") is labeled PWR, so that card is a comparison. Her sentence is not. A BWR boils in the vessel and drives the turbine with that steam. Control rods enter from the bottom. US NRC Reactor Concepts Manual, Boiling Water Reactor Systems, Technical Training Center, Rev 0400, p. 3-4 (ML24011A027): "The power of the core is regulated by movement of bottom entry control rods." USNRC HRTD, General Electric Systems Technology Manual, section 1.4 (ML11258A293): "Current BWRs use only the forced circulation direct cycle." The same section: steam leaving the reactor goes to the turbine; a steam generator belongs to an indirect cycle. Proposed fix: `ReactorBuilder.tsx` line 22, say the type that is selected. The button already renames itself "BWR — this site."

**Misleading.** Builder, fuel (`bwr-4-builder-4.png`). "We will shuffle this in a week. Watch k at rod, assembly, and core." Assemblies are right for a BWR: the same NRC page describes a fuel bundle in a channel, four assemblies around one rod. A shuffle next Friday is not. Week 1's card said "Holt: TIP traces today. Run the probe up the channel and find where the power peaks now." The desk was the TIP trace. Same step, scale screen: "Full-core unlocks Friday shuffle." (`bwr-5-builder-5.png`). And the chip at the desk (`bwr-4-desk-chip.png`): "E - Fuel shuffle desk" while the panel title was "FIND THE AXIAL PEAK." The task card had already been rewritten to "Reactor hall — TIP desk. Find where the power peaks." `sim.ts` line 1132 still returns "Fuel shuffle desk"; `fridayText` in `refuel/byType.ts` rewrites the objective and not the chip. Proposed fix: pass that chip through the same map, in GameApp, and do not edit `sim.ts`. Point the builder's fuel sentence at `fridayJob` the way `dayVariant` already points Thursday and Friday.

**Misleading.** Builder, ΔT. "Hold twenty-eight to thirty-six unless you like the scram bell." That is a PWR band. The BWR drawing on the same builder says "~7 MPa" and "Rods from below." `ReactorBuilder.tsx` line 30. Proposed fix: say the band the slider is actually using.

**Fine.** The BWR drawing's own words, "No steam generator" and "Rods from below," match the two sources above. Not a finding. The regex hit them anyway.

## Molten salt

**False.** Same Priya sentence, after MSR was selected (`msr-1-builder-1.png`). "This site is a PWR." The fuel is dissolved in the salt. The salt desk, later the same week, says so. R. C. Robertson, MSRE Design and Operations Report, Part I, as summarized in Chisholm, Qualls, Raiman et al., "A unique molten salt reactor feature — The freeze valve system," Nuclear Engineering and Design 368 (2020), section 2.1.2: the MSRE had twelve freeze valves, and FV-103 sat on the fuel-salt drain line. There is no PWR primary. Same fix as the BWR line.

**False.** Cold open (`msr-4-cold-open.png`). "Your loading sheet is signed. Unit 1's core, on paper, with your name at the bottom." (`content.ts` line 338). A loading sheet is a map of assemblies. This core has none. The salt desk contradicts it in the same week: "nothing moves and nothing is reloaded." Proposed fix: keep "You signed the core on paper," which the day-1 card already says, and drop "loading sheet" unless the type has fuel elements.

**False.** Builder, fuel (`msr-2-builder-4.png`). "4.5% — this site" and "We will shuffle this in a week. Watch k at rod, assembly, and core." The unit card then says "MSR / salt" and, under that, "Fuel rod," "Assembly," "Buckling + shuffle" (`NuclearDesk.tsx` lines 21–24). Salt is not loaded as rods or assemblies and it is not shuffled. Proposed fix: enrichment options follow the type (4.5% is not "this site" on salt; the pebble option already admits "8.5% — pebble typical"). Scale titles follow the type: salt, channel, loop. No "shuffle" on the core card.

**False.** Desk chip (`msr-6-desk-chip.png`): "E - Fuel shuffle desk." The panel was "SALT.DESK" / "BALANCE THE SALT FOR THE WEEK." The task card already said "Reactor hall — salt desk. Balance the week." Same chip fix as the BWR.

**Misleading.** "Hold twenty-eight to thirty-six" while the slider read "Core ΔT 55 °C." And "Full-core unlocks Friday shuffle" (`msr-3-builder-5.png`) on a week whose Friday is the salt sample. Same two fixes.

**Fine, and the floor was honest.** Day 1's card said "Salt week 1" and "Fresh salt." The hall did not talk like a PWR. The salt desk's own paragraph is the right physics. Not rolled this week, so not scored as seen: `siteEvents.ts` freeze-cooling wrong path, "rods come out while the plug thaws." That line is the bad action in the story. The MSRE did have control rods as well as a freeze valve, so it is not a false component. Leave it until it is on screen.

## Pebble bed

**False.** Same Priya sentence, after Pebble was selected (`pebble-1-builder-1.png`). "This site is a PWR." The button beside it already said "Pebble / TRISO — this site." IAEA ARIS, HTR-PM status report: fuel element type spherical, 60 mm, enrichment 8.5; primary coolant helium; the steam generator is a large helical coil on an indirect Rankine cycle. Not a PWR. Same fix.

**False.** Cold open (`pebble-4-cold-open.png`). "Your loading sheet is signed." HTR-PM fuel is spheres, loaded while the reactor runs. The Friday card this week said "Holt: Discharge review today. Set the pass count and the burnup that sends a pebble out." A loading sheet is the wrong object. Same fix as salt.

**False.** Builder, fuel (`pebble-2-builder-4.png`). "4.5% — this site" next to "8.5% — pebble typical," plus "We will shuffle this in a week" and "rod, assembly, and core." ARIS gives HTR-PM 8.5% enrichment in spheres, not a 4.5% assembly that gets shuffled. The unit card still says "Fuel rod," "Assembly," "Buckling + shuffle" under "Pebble / TRISO · helium." Proposed fix: when the type is pebble, "this site" is the 8.5% pebble, and the scales say pebble, bed, and passes.

**False.** Desk chip (`pebble-6-desk-chip.png`): "E - Fuel shuffle desk." The panel was "PEBBLE.DESK" / "SET HOW THE PEBBLES MOVE." The task card already said "Reactor hall — pebble desk. Set the pass count." Same chip fix.

**Misleading.** "Hold twenty-eight to thirty-six" while the slider read "Core ΔT 475 °C." "Full-core unlocks Friday shuffle" (`pebble-3-builder-5.png`) on a Friday that is a pass count. "1,100 MWe — this site" on the power step: ARIS lists HTR-PM at 500 MWth and about 211 MWe per module. The picker may offer a big core, but it should not call 1,100 MWe "this site" after the player picked a pebble bed.

**Fine but PWR-flavoured.** Not on screen this week. `siteEvents.ts` helium-moisture: "A mark on the steam generator. Helium arrows still move." HTR-PM does have a steam generator on the secondary, so the words are not false. They will read as a PWR until the line says the generator is on the helium loop. `siteText.ts` already says "Steam generator on the secondary side of the helium" on the vessel still. That still was not opened.

## Combined

### False

1. "This site is a PWR" after BWR, MSR, or pebble is selected. `ReactorBuilder.tsx` line 22. All three plants.
2. "Your loading sheet is signed." Cold open, `content.ts` line 338. Salt and pebble. (A BWR can have a loading pattern. Not scored against the BWR.)
3. "4.5% — this site" on salt and on a pebble bed. `ReactorBuilder.tsx` lines 163–168.
4. "Fuel rod" / "Assembly" / "Buckling + shuffle" on the unit card of a salt reactor or a pebble bed. `NuclearDesk.tsx` lines 21–24.
5. Chip "E - Fuel shuffle desk" on a TIP week, a salt week, and a pebble week. `sim.ts` line 1132, shown from GameApp. The desks behind the chip were already correct.

### Misleading

1. "We will shuffle this in a week" on all three. Right for none of these Fridays. Assemblies themselves are fine on a BWR.
2. "Full-core unlocks Friday shuffle" on all three.
3. "Hold twenty-eight to thirty-six" while the slider is at a BWR ΔT, 55 °C of salt, or 475 °C of helium.
4. "1,100 MWe — this site" on the pebble (HTR-PM is about 211 MWe a module).

### Fine but PWR-flavoured

1. A steam generator named on the pebble-bed moisture event. True of HTR-PM's secondary. Not seen this week. Say it is on the helium loop.
2. The PWR comparison card on the type step (CRDMs, 16 MPa, pressurizer). It is labeled PWR. Leave it.

The stored objective "Reactor hall — fuel shuffle desk. Program the core." is still in `sim.ts` lines 728–729. The card the player reads is already the TIP desk, the pebble desk, or the salt desk (`refuel/byType.ts` lines 113–118). Do not treat the card as broken. The chip is the hole in that map.
