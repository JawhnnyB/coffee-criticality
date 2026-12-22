# What is still broken before a demo (21 December 2026, Claude)

Every open finding from the 12–18 December reports, checked against `main` at 416f0e5, plus a fresh look at the reactor builder. Real clicks and keys. Warps, day jumps and clock jumps are setup. Scripts are beside this file; they need the harness on port 8093.

## Works

- A new game, day 1 to Friday, the flux map and the ending, by keys, with no page errors. The clock was jumped each day after the jobs were done.
- All four reactors: builder, 3D view, sign-off. Priya now names the one that is picked.
- Board A opened 12 times out of 12, from six spots. "Leave it" worked 10 times out of 10 (five at 390×844).

## Still broken, worst first

1. **The day has a long empty stretch.** Day 1's jobs were done at 08:04. The day can close from 14:00. The clock moves 0.36 game minutes per second walking and 0.05 standing, so that is 16.5 real minutes of non-stop walking, or about two hours standing. Nothing on screen offers a way to skip ahead. Every earlier playthrough jumped the clock here, so none of them recorded it. (`gap.mjs`; `sim.ts` 1674, 1869, 1907.)
2. **The desk refuses a core and then lets you sign it.** Clicking Continue on the defaults: BWR k 0.948, "Dies out… The desk does not sign this." Pebble k 1.227, "Runs away… The desk does not sign this." PWR 0.978 and salt 0.987 say "Creeping down." Then "Sign the unit" works on all four. (`builder.mjs`; `nuclearLab.ts` `computeKeff`, `verdictWords`.)
3. **The Back/Continue bar floats over the page.** It sits about 120 px above the bottom of the window on steps 3–7 and hides k values or equations at 1280×720, 1440×900, 1920×1080 and 390×844. In since 12 December (Claude, 3e1d6c5). (`fit.mjs`; `ReactorBuilder.tsx` `sticky bottom-0` inside `pb-28`.)
4. **Pebble ΔT slider.** It starts at 475 °C and the slider stops at 350. One key press drops it to 349, outside its own 450–500 band. (`plants.mjs`; `ReactorBuilder.tsx`, ΔT step.)
5. **Continue is off the screen on the reactor-choice step.** At 1280×720 it is under the window's edge. At 390×844 it is at 1,167 px; it was 881 before the 3D preview went above it on 21 December (Claude).
6. **Water-reactor words on the other reactors**, still in the code: "Your loading sheet is signed" (salt, pebble); "Hold twenty-eight to thirty-six" (all three); "We will shuffle this in a week" and "Full-core unlocks Friday shuffle" (all three); "4.5% — this site" (pebble, which starts at 8.5); "1,100 MWe — this site" (pebble); the desk chip "Fuel shuffle desk" on Fridays with another job. The pebble card says ~6 MPa and the panel says 7.0.
7. **Week 2 treats a returning player as new.** Monday's card is still the first-day card.
8. **Phone, not re-tested here, same code as 17 December:** end-of-day buttons below the fold at 375×667, 9–10 px labels, the sound button over some headers, small badge swatches.

## Off the list

- Tommy's IN SERVICE card and Elena's child seat: both in the pictures since 19 December.
- The dose sticker answers from an area about four tiles wide, not one tile. Marcus stands in front of it, so from the south E talks to him.
- Holt's Thursday talk opens if you see him after 14:00. The day can still close without it from 16:20.
- The `branches.mjs` script failed in two of three runs, at different steps. The direct tests above did not, so this reads as the script's timing.
