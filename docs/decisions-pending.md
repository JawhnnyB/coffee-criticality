# Decisions pending owner review

Conservative choices made so the work could continue. Nothing here is a tuned sim number.

## The review (31 December 2026, Claude, the owner said to apply it and push to main)

Everything changed and why: `docs/audit/2026-12-31-review/README.md`. Three things to know:

- **The safety page reads worse than it did**, because its decay heat was too low. It uses the NRC's own curve now. The same rules are still met.
- **The salt desk is tighter.** Its temperature coefficient had no source. It's ORNL's measured −13.1 pcm/°C now, not −20. **My choice:** the band stayed at 645 to 655 °C. If salt Fridays feel too hard, widen the band, not the number.
- **American spelling everywhere**, and "3.1%" with no space. **My choice:** Mabel's "love" and "fellow" stayed. That's how she talks.

## Safety analysis (27 December 2026)

You asked for the accidents the NRC looks at, which ones we can model properly, what your PC can run, and whether our reactor meets the rules. It's a screen now: "Run the safety analysis" on the last page of the builder, and a tab in Results on the computer.

**How far to trust each one**

| Case | Rule | Who works it | How good |
|---|---|---|---|
| Every pump stops | GDC 10, 20 | The game, from your design | Good. Normal margin 2.09, about what plants with this correlation had |
| Rods pulled by mistake | GDC 10, 20, 25 | The game's plant model | Good for the whole core. No bunching of power near the rods |
| A rod thrown out | GDC 28 | OpenMC for the rod, the game for the pulse | Checked: 41 and 71 cal/g for $1.5 and $2.0 rods. The NRC's 3D study says under 40 and under 70 |
| Pure water by mistake | GDC 10, 26 | The game | Good. It's one line of algebra |
| Strongest rod sticks | GDC 26, 27 | OpenMC | Good for a fresh core. The worst one is third from the edge on the diagonal side (group 5-3), 1,162 ± 86 pcm |
| The core pushes back | GDC 11 | OpenMC, your first 60 runs | Good, but see the water below |
| All power lost | 10 CFR 50.63 | The game | Estimate: water and decay heat only. The decay heat is the NRC's own curve since 31 December |
| Fresh fuel in the pool | 10 CFR 50.68 | OpenMC | Good, short of the code's own bias |
| The pool loses cooling | GDC 61 | The game | Estimate |
| The biggest pipe breaks | 10 CFR 50.46 | The game | Only how long there is with no water. It gives no verdict, on purpose |

**What it found**

- Unit 1 had no trip for a slow rod pull. The margin went to 1.09 against 1.30. Real plants have an overtemperature ΔT trip for it, so the plant model has one now (`plantModel/model.ts`, `OTDT`). It can trip the board in the Reactor Trainer when the water is too warm for the power, as it would in a plant. Its settings (1.15, 0.0224 per °F, 0.00115 per psi) are typical, not one plant's.
- Our rack can't hold 5 % fuel under 0.95 in plain water. It meets the rule by the other route, counting boron.
- Our fresh core's warm water adds reactivity at no power, because it has no absorber rods and leans on boron. The fuel's pushback covers it. The `glass_*` cases in the kit would show the fix.
- 1,300 MWe on this core needs flow near the top of the slider, or the pump case falls short. That's a real reason bigger plants have bigger cores.

**Choices to check**

- Sizes that are typical and not from one plant: pump coastdown (half the flow in 12 s), peaking (1.55 up and 1.55 across), 47 tonnes in each steam generator, 110,000 gallons in the tank, a 1,500 tonne pool.
- 230 cal/g is the NRC's 2007 interim limit. Regulatory Guide 1.236 (June 2020) replaced the old guide; I couldn't open the guide itself to read its final number.
- **The rules are moving.** The NRC proposed changes to 50.46 and 50.68 on 16 July 2026 (91 FR 44560). I found no final rule on 27 December 2026. Re-read both before a release.
- The OpenMC numbers on screen now were counted in Claude's workspace with OpenMC 0.16 and fewer neutrons. `tools/openmc/safety` is the same deck for your PC, with about ten times as many. The four weakest stuck rods (near the middle, about nothing each) were run before the starting point was fixed; they don't set the answer.

## Text for owner review

Every line that changes with the reactor this site is lives in `src/game/siteText.ts`, keyed by `pwr`, `bwr`, `pebble`, `msr`. PWR values are the sentences that were already on the floor. The other three columns are new and are yours to rewrite.

`nuclearLab.ts` does not contain about 24 separate sentences that name CRDMs, the pressurizer, a steam generator, or the hot and cold legs. A search of that file found two: the νΣ_f step that ends at the steam generator (`steamPath`), and the vessel paragraph that names the downcomer and the hot-leg nozzle (`vesselPlain`). The coolant lesson also has the step `PWR: keep it liquid. Pressure is a promise.` (`coolantStepPwr`). `speak()` swaps a lesson string only when it is exactly the PWR sentence. Other nuclear-lab lines stay as written.

Keys in `src/game/siteText.ts` (each key exists for pwr, bwr, pebble, and msr):

| Key | Where it is read |
|---|---|
| heatLeaves | Academy page "Heat has to leave" (`GameApp.tsx`) |
| windowReactor | Still `window_reactor` (`GameApp.tsx` StillStage) |
| loopHeader | `LoopSchematic.tsx` |
| loopCaption | `LoopSchematic.tsx` |
| anatomy | Academy extra "anatomy" (`GameApp.tsx`) |
| fluids | Academy extra "fluids" (`GameApp.tsx`) |
| vesselPlain | Nuclear desk, via `speak()`, when the lesson text is the PWR vessel paragraph |
| coolantStepPwr | Nuclear desk, via `speak()`, when the step is the PWR coolant sentence |
| steamPath | Nuclear desk, via `speak()`, when the step is the PWR steam-generator sentence |
| fastSalt | Still `msr_fast` (`GameApp.tsx`) |
| hallFloor | Still `reactor` and the pause-map hall line is `hallBlurb()` |
| vesselNames | Academy page "The vessel has names" (`GameApp.tsx`) |
| whyThermal | Nuclear desk, Σ_s1→2 lesson, "why": the PWR sentence says "this site is a PWR". Added 18 Nov by Claude. |
| voidStep | Nuclear desk, MTC lesson step: the PWR sentence says "This site is a PWR. Void is not a knob here", which is wrong on a BWR. Added 18 Nov by Claude. |

`scripts/site-text.test.mjs` now checks every lesson field on every non-PWR site and fails if any still says the site is a PWR.

`hallBlurb()` in the same file replaces only the reactor-hall pause line. Other rooms keep `ROOM_BLURB`.

### Card that said chloride

Chosen: the fast-salt card matches the drawing, which is the fluoride CNRS MSFR.

- `src/game/content.ts` still `msr_fast` title and body.
- Academy page "Salt, three ways": "Fast chloride (no graphite)" became "Fast fluoride, the MSFR (no graphite)".
- `siteText.msr.fastSalt` says fluoride, thorium blanket, not a chloride pool.

Other options: leave the card saying chloride and change the drawing, or show both chemistries. Not chosen, because the drawing was already tested as the MSFR and the brief said to change the card.

### What was left in place

- Reactor Design buttons in `ReactorBuilder.tsx` still name CRDMs, the steam generator, and the pressurizer on the PWR choice. Those lines label the choice. They are not a claim about a plant already signed.
- `PlantHud.tsx` already had a line list per type. It was not copied into `siteText.ts`.
- The Academy page "The vessel has names" still has the PWR sentence in `content.ts`. The screen reads `siteText` instead, so a non-PWR site does not show the PWR sentence. The content.ts sentence was not rewritten, so the PWR words stay the source.

## Night Watch, second version (23 December, Claude)

Evidence: `docs/audit/2026-12-23-night-watch/`. The owner asked for the calls, the wider problem list, the coffee rule, the mechanical check of the pictures and the bug fixes, and approved putting them in on 23 December. Still to read:

- **Words.** Every problem's title, what Jordan sees and why it matters (`src/game/nightwatch/sites.ts`), the coach and pause lines, and four new Elena lines in `turnover.ts` (`ELENA_LATE`, `ELENA_B_FALSE`, `ELENA_C_FALSE`, `ELENA_RELIEVED`). They replace lines that could contradict the log. All drafted by Claude.
- **"Main transformer fire."** Grok drew it fully on fire, so the problem is named for the picture.
- **The locked high radiation door is a radiation barrier.** The NRC files it under worker radiation safety, apart from the fuel, coolant and containment barriers. Simplified on purpose.
- **Problems left by day take a place in the night** instead of adding to it, so a hard week is not also a longer night. The hidden tag is now one problem, the IN SERVICE sticker; "tag missing" had no picture of its own.
- **A hidden day log** leaves the first pot empty for an hour. It used to take a pot away.
- **An hour of the night is a real minute,** down from 75 seconds.
- **The Friday repair "an extra pot of coffee for nights"** (GAME-FLOW.md) needs a new meaning now that cups have no limit. Suggested: the next pot is ready sooner.

## Controls

Chosen: `siteControls.ts` maps operator input onto the power, flow, and rods the bench already writes. The sim files were not edited.

- PWR: the bench numbers pass through.
- BWR (changed 18 Nov by Claude): power is the bench's own power. `benchStep.ts` already gives the BWR the largest coolant coefficient, standing in for voids, so more recirc flow cools the core, adds reactivity, and power climbs to a new rest point with the delayed-neutron lag. The earlier `bwrPower(flow, rods)` formula replaced that power after each frame, so the panel, the run and the band hold disagreed. It was removed. Checked on screen: rods 80, recirc 70% gave 60% power, recirc 120% gave 84%.
- Pebble: a "Pass a pebble" button raises burnup by 8 MWd/kg and discharges at 90. The panel outlet (changed 18 Nov by Claude) is the thermal model's hot temperature, inlet plus Q / (ṁ cp): 735 °C at full power and full blower, hotter at lower blower, cooler at lower power. HTR-PM is about 250 °C in and 750 °C out (Zhang et al., Engineering 2016).
- Salt (fixed 18 Nov by Claude): "Open the freeze valve" is a shutdown. From the moment it is ordered the band hold stops counting and the run cannot pass. Fission heat falls with the salt level, and when the salt is gone the run ends as a scram with the line "Fuel salt drained. Fission stopped. Decay heat goes to the drain tank. Teaching only." That line is new text for owner review. Before the fix, the hold kept counting and the run ended "BAND.HELD" at 93% power. βeff is shown as 0.55 × β. Display only.

The per-frame decision is `siteStep()` in `siteControls.ts`, a pure function with tests that run the real bench.

The day-incident machine in `sim.ts` was not used for these controls. It is part of the frozen shift story.

## Shift events

Chosen: the twelve events live on Reactor Control as "A call from the plant". They do not join the week incident list in `sim.ts`. That list has its own rates, and those files are frozen.

A right response ends the call. A wrong response sets `ended`, which the panel prints as "Worse." A scram writes scram. The tube mark stays on the hall face after you leave the bench.

Changed 18 Nov by Claude, with an explicit outcome row per event (`OUTCOMES` in `siteEvents.ts`):

- One pump tripping halves the flow (bench flow 50%, the slider floor). It used to write flow 0, which overheated the core and scrammed it even after the right answer. A PWR has other loops still pumping. A BWR keeps one recirc pump and natural circulation.
- Wrong answers that a real plant trips on now scram: holding full power after an RCP trip, a stuck-open spray valve, a frozen salt line, and thawing the freeze valve with the rods pulled.
- "Freeze-valve heater fault" was backwards. The MSRE freeze valve is held frozen by cooling air, and heat opens it. The event is now "Freeze-valve cooling air lost": the plug warms, and if it opens, the drain is the designed shutdown. Its title, panel, hall, right and wrong lines are new text for owner review.

Other option: roll the events on the game clock inside `sim.ts`. Not chosen.

## Hall sound

Chosen: Web Audio oscillators in `audio.ts`, driven by `hallTone()` in `siteAudio.ts`. No samples. PWR and BWR are a pump hum plus a hiss. Pebble is a blower whine. Salt is a cooler drone plus a heater tick. A scram leaves a low decay-heat fan. Gain is 0 when sound is off, and 0 in the cafe (distance 1). The mute flag is the existing `cc.mute` setting.

Other option: one shared hum for every type. Not chosen, because the brief asked for a different loop per type.

## Character sheets

Chosen: redraw the eight walk sheets by hand in `scripts/draw-cast.mjs`. Same frame, 128×192, four frames, three rows. Feet stay in the bottom of the cell, the same footprint the rooms already use. Faces are eyes, a one-pixel nose, and a mouth. No snout.

The player sheet keeps the tintA6 key colours (`#5a9438`, `#98c860`, `#3a6824`, `#7a4028`, `#c47840`, `#f5c9a0`, `#2a1810`, `#3b2318`) so the hoodie picker still recolours the shirt and the hair. Those keys are not all in `palette.ts`. NPC sheets use palette colours only. Cherenkov blue is not on any person.

Other options: leave the old sheets, or paint the player in palette colours and lose the hoodie picker. Not chosen. The old walk sheets are in `reference/old-sprites/`. The other sprite files (idle, loco) were not the sheets the walker draws, so they were left where they were.

Changed 18 Nov by Claude: every front and back head had a light pixel at each top corner. On Mabel's grey hair the cream highlight read as two horns. The corners are now plain hair with one shine across the crown, buns are rounded, and Mabel's highlight is `muted` grey. Run `node scripts/draw-cast.mjs` to rebuild the sheets.

Done 26 Nov by Claude: the intro scenes and the badge are re-baked from these sheets (`tools/artkit/scenes.py`, `intro_mock.py`), so intro and play show the same people. Mabel has a seated pose (`_sit.png`), and Colt's plant has its own control-room scene. Evidence: `docs/audit/2026-11-26-art/02-intro-before-after.png`.





## Crew scenes, cabinet levels and the Refuelling Outage (18 November, Claude)

The owner asked for a progressing social environment, progressing mini games, and fuel shuffling, and chose: a new outage mode beside the 6×6 puzzle; preset published data plus the player's own OpenMC results; progress saved as flags; Claude drafts the text and the owner approves it.

### Text for owner review

**Approved by the owner on 20 November 2026** ("You have my approval to push anything that needs my approval"). This covers every item in this section and in "Choices made without the owner" below, and the earlier text lists in this file.

- `src/game/socialScenes.ts`: 21 scenes (three per person), every line and choice. Marked DRAFT in the file.
- `src/game/OutageApp.tsx`: the outage's explanatory lines, including the result verdicts ("Yours is as long or longer, and no more peaked." and the two others).
- `src/game/GameApp.tsx` `noteCab`: "CATCH.CAB level 2: 40 s clock." style unlock lines, and "level 3 is cleared. Mabel sets it up once they trust you."
- `src/game/cabLevels.ts` `LADDERS[*].what`: the few words for each level ("quicker fish", "the lane drifts").
- Tier names in `src/game/social.ts`: New, Colleague, Trusted, Close.

### Choices made without the owner (most conservative option)

- **Tiers** come from trust gained since the first morning (6, 14 and 24 points), with day gates: Trusted from day 2, Close from day 4. Nobody is close by Tuesday. The first conversation with each person never carries a scene, because it belongs to the introduction.
- **Scenes** are added after what the person would have said anyway, never in place of it, so incident and goal lines are untouched. sim.ts's own pickChoice applies their trust, culture and flags.
- **Cabinet levels:** seven cabinets have three levels each; DELAY (frozen file), LOAD and PHYS (tested teaching models) stay at one. Level 3 at GOLF (Mabel) and BOWL (Jordan) also needs the host at Trusted. The clear scores are a first guess and need a playtest: catch 4/5 boards, rods a full hold, pebble 5 then 6, fish 4 then 5 of 6, golf 8 of 10, bowl 5 then 6, horde 20 then 30 kills, plot 6 then 8 harvests.
- **The outage opens** when Priya's Trusted scene hands it over (flag `outageOpen`), or from day 4 if that never happens.
- **The outage saves** in its own browser key (`cc.outage.v1`), not in the game save. Flags record what matters to the story: `outage:c2:done`, `outage:c2:beat`.
- **The pass line** compares your loading with the plant's own pattern in the same simulator, not with the 1.435 FΔH limit, because the simulator does not model pins. Both numbers are shown.
- **OpenMC:** `tools/openmc/beavrs_lattice.py` was written and syntax-checked here, but not run. This environment has no OpenMC and no nuclear data. Someone with OpenMC should run one type and paste it in before this is called done.

## Night Watch and the Plant Monitor (20 November, Claude, under the owner's standing approval)

- **Night Watch** (`src/game/NightWatch.tsx`, `src/game/nightwatch/`): a desktop app once Unit 1 is designed. Five nights, unlocked in order. A survived night sets `night:<n>:done` and gives Elena +2 trust (she relieves you at six). Night Watch runs on its own clock. The day's clock is not touched.
- **Radiation on both boards** is shown against its own normal level (×N), not in dose units, following the rule that player-visible dose values need an approved source.
- **Pressures** are each type's published nominal values: PWR 15.5 MPa primary and 6.9 MPa steam; BWR 7.0 MPa; HTR-PM helium 7 MPa; MSRE cover gas 5 psig. Temperatures come from the game's thermal model.
- **The Plant Monitor** alarms only on a reactor trip, core ΔT above its band, or power above 104%. The ΔT band is the trainer's target, so low ΔT at low power is normal and not an alarm. Its alarm flashes its icon (desk, Start menu and phone grid), its taskbar tab and the Start button. The Start button flashes too, because the frozen default desk does not pin the monitor.
- **New text** (approved under the standing approval, listed here for reference): event titles and shift-log lines in `nightwatch/model.ts`, and the desk lines, summary lines and Elena's "Walk me through the log." in `NightWatch.tsx`.

## Night Watch cameras: realistic footage (20 November, owner's request)

- **The owner's exception:** the camera feeds are the one realistic part of the game, on purpose ("the only real esc part of the game… more eerie but also immersive"). They are not bound to the palette, and only the feeds are: the window around them, the buttons and the annunciator wall stay in the game's style.
- **How they are made:** drawn in code (`src/game/nightwatch/cameras.ts`), no photos and no generated art. 480×270 frames: one-point-perspective rooms, shaded pipes and vessels, ceiling lights with floor pools, safety signs. Then a camera pass: a grade per space, grain, scanlines, lens vignette, a slow rolling bar, the auto-gain breathing, static and torn bands while switching, and emergency lighting (dark with a red cast) after a trip.
- **Colour or infrared:** spaces that are lit around the clock (turbine hall, containment, valve rooms, aux corridor, yard) are colour. The dark spaces (BWR drywell and torus, steam tunnel, reactor cavity, intake) are infrared black and white, where a beacon reads as a bright bloom rather than red. Cherenkov blue appears only in the fuel pool.
- **People in the plant:** Jordan, the night rover, walks two rounds a night along a fixed route and calls each space in on the radio log under the feed. He is not an anomaly, so reporting him is a false report. Elena's headlights come up the access road on the yard camera at 05:45, and the gate calls her in.
- **Sound:** a 60 Hz transformer hum, an HVAC rush, and a burst of static on every feed change. The hum rises a little while alarms are lit. It goes through the game's master mute.
- **Needs the owner's eye:** whether infrared on the five dark spaces makes events too hard to see (the tests check every event still changes the picture), and the new radio lines in `nightwatch/model.ts`.
- **Plates fix (21 November, Grok, branch `g/nw-plates`, not merged):** The state crops were invisible because `blitFeather` erased itself. The mask is now built once and applied once, at 960×540. Every state box is the measured change plus 8 px (`scripts/measure-states.mjs`). Signs are baked into the photos (`scripts/bake-signs.mjs`); photo frames do not call `marks()`. Regenerated: open door, bare freeze valve, dark heater zone, pool (cell grid), cavity floor (concrete, no gravel), low pool, tool bag, hard hat composited onto the corridor, and an eight-frame rover walk. The hard-hat oddity still flashes the turbine camera, so that night shows the code hat on the turbine photo; the corridor hat plate is not what that oddity draws. Frame time at 4× CPU is 6.0–6.7 ms (was 28–60). The 8 ms target is met for `paintCamera`. `vite preview` still looks for `dist/server/server.js`, which the Vercel preset does not emit; `node scripts/preview-built.mjs` serves the Nitro build. Both production nights reached 06:00 (page errors 0, failed requests 0). Night 3 showed the open door and the turbine hard hat; the chair was not drawn. Evidence: `docs/audit/2026-11-2x-plates-fix/`.


## Crew moments (23 November 2026, Claude draft, needs the owner)

- Ten short scenes that play only when the week's record says something happened (Valve 14 reported or hidden, the tag, the dose, the log, catches, hides, maintenance done), plus Jordan introducing himself as the night rover on day 5.
- Every line is in `docs/crew-moments-draft.md`. Not approved yet. They count as AI-drafted dialogue for the Steam disclosure unless the owner rewrites them.

## Night grade: should an A need an early catch? (23 November 2026)

- A careful player who only answers alarms can get an A on a night with no silent event (night 3, 1×: five late catches, score capped at 100). Options: leave it; cap a night with no early catch at B; or start the score at 90 so early catches are needed to reach A. Claude's suggestion: cap at B, since catching things before the board is the game's whole idea.

## Crew dialogue rewrite (needs the owner)

24 November 2026, Claude. The owner asked for the whole cast to read as people, not slogans: genuine thank-yous, genuine "I made a mistake", and what would have broken. Every line of crew dialogue outside the frozen `sim.ts` is rewritten from a character sheet.

- Character sheet: `docs/characters.md` (history, wants, fears, mistake, voice, relationships; who tells which story, so none is told twice).
- Every new line, generated from the code: `docs/crew-dialogue-draft.md`.
- Unchanged: all 65 choice ids, trust and culture values and flags (script-checked, 0 differences); when lines play; what each scene teaches.
- New test `scripts/dialogue-fit.test.mjs` walks 966 conversation states and checks every line fits a phone and is spoken by the right person.
- Still in the old voice because `sim.ts` is frozen: Mabel's three-hides line and Tommy's lockout result line.

Decision: approve as written, or mark lines to change. This also counts toward the Steam AI disclosure (AI-drafted dialogue), like the crew moments.

## Tying the game together (needs the owner)

25 November 2026, Claude. The owner asked for all five cohesion fixes. Every new line: `docs/cohesion-draft.md`. Checks: `docs/audit/2026-11-25-cohesion/`.

1. **The crew remembers you.** A new week keeps trust, who you've met, scenes, moments, gifts and outage progress (`crewCarry.ts`, in the machine profile). "New week, as a stranger" starts fresh. A returning week skips the introductions and the trust day-gates. Decision: is keeping full trust right, or should it cool a little over the days off?
2. **The move to nights is scenes:** Elena's van, the days off with a text from Jordan or Mabel, and each night opened by a different person (Elena, Jordan, Mabel's thermos, Holt's call).
3. **The reloads are linked:** signing Friday's shuffle opens the outage, and the outage can lay the real core out by Friday's plan. Decision: the faithful translation busts the real core's limit (about 2.3 against 1.37). Kept as the lesson. Alternative: tune the translation so it lands near the limit.
4. **Transitions:** the plant shrinks into its taskbar tab and grows back; cards and the desk ease in; reduced motion turns it off.
5. **Narration rewritten** on the ending, end-of-day footer, shore and dawn. `sim.ts` lines and the title tagline unchanged.

## The floor between them (needs the owner)

25 November 2026, Claude. Every line: `docs/floor-talk-draft.md`. Checks: `docs/audit/2026-11-25-floor/`.

- **Floor culture** from two numbers your choices move, trust and calling each other out: Guarded, Respect, Comfort, Distrust, Fear (`floorCulture.ts`). Comfort was added to the three named: trust without calling out. Decision: keep Comfort? Are the thresholds (4 and 4) right after a real week?
- **What you walk in on:** the 2nd and 3rd talk with each person each week, 14 exchanges × 5 cultures, each ending with back-them-up or name-it (`floorTalks.ts`). They take priority over relationship scenes on those talks, as asked. Each person is described by two others on the crew page. Decision: in later weeks the same 14 situations replay in that week's culture; write new ones for week two and up?
- **Tokens and toys** (`parlorPrizes.ts`, `PrizeShelf.tsx`): tokens from the eight levelled cabinets, at most 3 a cabinet a day, kept across weeks; six toys, one per person but Holt, each unlocked by that person's cabinet. Decision: prices (6 to 7) and the daily cap.
- **Bug fixed:** relationship scenes and crew moments never played after day 1 in a normal week (`s.ended` is set every evening). Worth a human playtest of a full week now that they do.

## Two plants and the ten-week campaign (25 November 2026, `c/two-plants`)

Draft and full Holt → Colt line list: `docs/two-plants-draft.md`. Evidence: `docs/audit/2026-11-25-plants/`.

- Colt's first name: Russell ("Russ"). Placeholder until the owner names him.
- Colt borrows Holt's portrait and sprite. He needs his own art.
- Week 1 now ends in a flux map. The first fuel shuffle is week 3 (owner's plan: shuffles at weeks 3, 6, 9).
- Colt's floor starts 3 points ahead on trust and candor; Fear there takes three hides instead of two.
- Stand-down: Fear at the end of a Holt's-plant week. Transfer: Fear again at the end of the stand-down week.
- Cycle numbers (boron, EFPD, MTC) are typical-PWR teaching numbers, not tuned to the sim.
- Pre-existing, not new: on the morning brief, Holt's line overlaps the first checklist item when it runs to two lines. The stand-down lines are kept no longer than the originals.

## Cycle exchanges, Friday plan, Colt's art (25 November 2026, `c/two-plants`)

Evidence: `docs/audit/2026-11-25-cycles/`. BWR and other types: `docs/reactor-refuelling-by-type.md`.

- 28 new overheard exchanges (14 for weeks 4–6, 14 for weeks 7–10), all in `docs/floor-talk-draft.md`, with 101 Colt versions in `src/game/coltVoiceCycles.ts`. Owner approval pending; counts toward the AI disclosure.
- New story beats I invented for cycles 2–3 that touch the characters' lives: Marcus's promotion to senior, Elena offered a day job in training, Tommy's retirement countdown (211 days) and his apprentice, Mabel's thirty years on the wall and the spare chalk going to Priya, Holt sitting in the break room. Change any of them freely.
- Friday plan on the real core: two rules added (unpoisoned fresh fuel to the outer flats, most-burned fuel in the centre), "holds" now means within 10% of the plant's own pattern in the same simulator (the model reads the plant's own pattern at 1.45, above the 1.367 assembly limit), and Priya's pass (simulated annealing, about 15 s) to finish the job. The 10% margin is my choice.
- Colt's portrait and sprites are recolours of Holt's (grey hair, short grey beard, sage zip-up, no tie). Placeholder quality until the art pass.

## Approved 26 November 2026

- The owner approved the cycle 2 and cycle 3 storylines (Marcus's promotion, Elena's day job, Tommy's retirement and keychain, Mabel's chalk going to Priya, Holt in the break room).
- The owner approved the BWR plan and the pebble-bed and molten-salt advice in `docs/reactor-refuelling-by-type.md`. Step 1 is built on `c/two-plants`:
  - BWR: the bundle bench at outages (weeks 3, 6, 9) and TIP traces in between.
  - Pebble bed: the pass-count review every Friday, no outages (HTR-PM's published numbers as the teaching reference).
  - Molten salt: the salt loop every Friday, no outages (MSRE as the teaching reference).
  - The Refuelling Outage desk app stays PWR-only; signing a BWR bundle doesn't open it.
- Still open: the BWR teaching limits (axial 1.45, pin 1.30, hottest pin 1.80, start-of-cycle k∞ 1.16, enrichment 3.9–4.4%), the pebble limits (6,500 pebbles a day through the burnup meter, 105 GWd/t for any pebble, 1.6 kW a pebble), and the salt band (645–655 °C). All are my teaching choices. Evidence: `docs/audit/2026-11-26-types/`.

## Look pass: the café and the cast (26 November, Claude)

The owner asked for Mabel's café to be "beautiful and stunning, pixel art candy almost", and for the characters to go back to having "more charm, personality, and love in each design".

Chosen:
- **Cast:** chibi walkers drawn by hand in `tools/artkit/chibi.py`, with big heads and real faces (Mabel's eyes smile shut, Holt's brows are level, Jordan's are crooked). Each has a shape you can name from across the room: Mabel's bun and apron, Tommy's hard hat, Marcus's flannel and beard, Priya's top bun and lanyard. Same 128×192 sheets and footprint. The player keeps the tintA6 key colours, and the glasses sit on the eye rows so the toggle still works. The 17 November generator is kept at `reference/old-sprites/draw-cast-1117.mjs`.
- **Café:** painted in `tools/roomkit/cafe_candy.py` on the same collision, plus a small table and the record player as two new solid props. The two spare armchairs are solid now too; only the teal one is for sitting.
  - Painted light and shade maps (`candy-light.png`, `candy-shade.png`) are blended over the room in flat steps, so people walk through the window light and the lamp pools.
  - `src/game/cafeLife.ts` adds the moving parts: bulbs, the clock showing the shift's time, the cat, steam, dust and the record. Reduced motion holds all of it still.
- The intro café tableau, the badge and the plates are re-baked with the new cast. The intro café is now the painted room.

Light by the hour (27 Nov, owner's ask): there's no window shaft now. The window gives a gentle glow, and the pendants and reading lamp give warm light. The clock (`src/game/daylight.ts`) runs dawn, sunrise, morning, midday, golden hour, sunset, dusk and night. A shift (06:40 to 16:48) opens on the sunrise and ends in the sunset. At night the window light is a cool white and the lamps are at full.

Still open:
- Night in play (27 Nov, owner's ask): each night's opener now offers **Walk in through the café**. It's a walk at 18:00 from the café, across the lot and through the hall to the watch desk in Control, and the watch starts on arrival. **Straight to the desk** keeps the old way. On the walk, Mabel is closing up and Jordan is on the lot; the rest of the crew has gone home. Evidence: `docs/audit/2026-11-27-night`.
- **Dialogue for approval (AI-drafted; counts toward the Steam AI disclosure):** on the night walk, the café toast reads: Mabel's closing up. "Go on, love. The light will be on when you're done." (`GameApp.tsx`, `startNightWalk`). Approve, rewrite or cut.
- The corner site plan is replaced by a mission board (the day's goals in order, the next thing marked). The pause screen's plant map is unchanged.
- Other rooms keep the old room kit. The café is the target look; tell me which room is next.
- The portraits (48×48) were already in this style and are unchanged.
- The cat is new decor with no name and no story. Say if it should have either, or none.

The player's look (28 Nov, owner's ask: "something feels off about his new design"):
- **Diagnosis:** the glasses were 1-px outline posts that read as a squint; the picker's brown hair was a step off the outline, so his head looked like a helmet; his mouth pouted; and he had no signature item while every NPC has one.
- **Fixed:** bold square glasses in their own key colours (so the no-glasses toggle is exact), a tousled cut with a tuft, a smile, and hair that uses the portrait's ramps for every choice.
- **Chosen without the owner:** the satchel as his signature item (variant C), because it's the one item that reads from the back and side. The other kits (dosimeter badge, travel mug, or all three) are one env var away: `CHIBI_PLAYER_KIT=badge,bag,mug`. See `docs/audit/2026-11-28-player/variants.png` and say if you'd rather have B, D or E.

## The Academy, rebuilt (28 November 2026, Claude, `c/academy`)

The owner asked for everything in the education review to be fixed, academically sound, with visuals that match the physics. Done on `c/academy`; evidence is in `docs/audit/2026-11-28-academy/`. These are the owner's calls:
- **Approve the teaching text.** All of it is AI-drafted: 15 topics, 20 "predict" questions, 5 floor-culture scenarios and 15 Priya lines in `src/game/academy/curriculum.ts`. Priya's lines count as dialogue for the Steam AI disclosure. Many are adapted from the old Academy lines.
- **The term-lesson corrections** in `nuclearLab.ts` change existing teaching text:
  - prompt period Λ/(ρ − β);
  - the peaking names;
  - xenon half-lives;
  - β wording;
  - a mirrored pin's P_NL = 1.
- **Approximate numbers — decided 28 Nov:** the owner said approximations are fine if they are near the expected value, as long as the trainer makes it clear. Each one is now marked "≈ approx." with how near it is, in the Academy and on the ΔT bench. They are:
  - fresh-lattice k∞ ≈ 1.3;
  - M² ≈ 60 cm²;
  - the xenon peak's size after a trip;
  - BWR pressure, which still needs a primary source.
- **ROD.BANK now plays real physics:**
  - level 1 is a startup (withdraw A→D in overlap, go critical under 1 DPM);
  - levels 2–3 hold critical at power against drift.

  Its old "SCRAM for a worth spike" ending is gone. Say if the levels should feel different.
- **Existing dialogue was left alone.** Old lines that still say "Teaching model only" were not edited, because dialogue changes are yours: Priya's lines in `sim.ts`, `refuel`, and `siteText.ts`. Trim them if you like.
- **Teaching limits** (from the open list): the shuffle's "assembly peaking under 1.5" is now named for what it is, and the codex states the real F_Q and F_ΔH limits beside it.

## The live plant (28 November 2026, Claude, `c/plant`)

The owner asked for a technical build instead of art: a real-time plant model. Done on `c/plant`. The engine is in `src/game/plantModel/`, the board is `src/game/LivePlant.tsx`, and it opens from the Reactor Trainer with **Live plant** (on the bench and on the "No plant yet" screen). Tests: `scripts/plant-model.test.mjs` (30). Evidence: `docs/audit/2026-11-28-plant/`. None of the frozen files are touched. The board never writes to the shift's run state, and the audit checks that.

What it runs: six-group kinetics with a source, Doppler and moderator feedback, xenon and samarium, decay heat, the Academy's rod worths, boron, a lumped loop with steam generators and pump heat, the turbine and the condenser steam dumps, the pressurizer at Westinghouse setpoints, and the startup and power trips with P-6, P-10 and the rod stops. It reuses the Academy's physics, so the bank position where the core goes critical is the same in both.

These are the owner's calls:
- **Teaching text for approval (AI-drafted; counts toward the Steam AI disclosure):**
  - the three scenario lines (`SCENARIOS` in `plantModel/board.ts`);
  - the short hints under each panel;
  - the "What this model is" note;
  - the bench note that says the live plant is the reference PWR, not the player's design.
- **Units.** The board shows °F and psig, as a Westinghouse board does, with °C and MPa beside them. The rest of the game leads with °C. Keep it this way, or lead with °C here too?
- **A separate plant.** The bench says it "does not keep a separate toy plant". The live plant is separate on purpose: it is the Academy's reference PWR, and it opens for every design type. Keep it open to everyone, or show it only when the player built a PWR?
- **Progress.** Nothing is saved yet. Should a finished startup, or a load cut held on program, count toward missions or a scrapbook page? It would be stored in save flags only.
- **A correction to what I told you.** I said the plant trips on a fast startup rate. A Westinghouse plant doesn't. The startup rate is a meter, and over 1 DPM is a procedure limit, so the board shows it as an alarm. The startup trips are:
  - source range high flux (10⁵ cps);
  - intermediate range high flux (25 %);
  - power range low setpoint (25 %);
  - the power range positive rate trip (5 % in 2 s).
- **Tuned numbers.** Some numbers are typical sizes, not one plant's, and the code marks them "typical":
  - the coolant node masses;
  - the fuel's average temperature (620 °C at full power);
  - the steam generators' heat capacity;
  - the pressurizer bubble's stiffness;
  - the charging controller's gains;
  - the PORV and safety valve capacities;
  - the shutdown banks' worth (3500 pcm);
  - boron worth (−8 pcm/ppm), Doppler (−2.8 pcm/K) and the moderator coefficient (−20 pcm/K), all fixed for the whole cycle.

  Say if any should be one plant's numbers instead.
- **Left out, on purpose:**
  - flux shape and axial offset;
  - the overpower ΔT trip (overtemperature ΔT went in on 27 December 2026);
  - reactor coolant pump trips;
  - steam generator level;
  - the Tavg mode of the steam dumps;
  - two-phase pressurizer physics.

  Each could be added next. The Tavg-mode dumps would let a large load rejection ride through without a trip.

## The live BWR (29 November 2026, Claude, `c/bwr`)

The owner asked for the live plant for every reactor type, BWR first. Done on `c/bwr`. The engine is `src/game/plantModel/bwr.ts`, a GE BWR/4 sized to Peach Bottom 2. The board is `src/game/LiveBwr.tsx`, on a **Boiling water** tab beside **Pressurized water** in the Live plant. The Reactor Trainer opens the BWR tab when the player's design is a BWR. Tests: `scripts/bwr-model.test.mjs` (19). Evidence: `docs/audit/2026-11-29-bwr/`. None of the frozen files are touched. The board never writes to the shift's run state, and the audit checks that.

These are the owner's calls:
- **Teaching text for approval (AI-drafted; counts toward the Steam AI disclosure):**
  - the three scenario lines (`BWR_SCENARIOS` in `plantModel/bwrBoard.ts`);
  - the short hints under each panel and the map legend (`LiveBwr.tsx`);
  - the "What this model is, and what it leaves out" note;
  - the messages the board gives back when an action is refused (`bwrAct` in `bwr.ts`), and the rod-block line ("Withdraw stopped; clear it, then press again.");
  - the bench note, now "The live plants are reference reactors, a PWR and a BWR, not your design".
- **The TT2 spike is too small.** Replaying Peach Bottom's 1977 test, the model gets the pressure wave and the timing of the power peak, but the peak is 1.35× against the measured 4.5×. Closing that needs an axial core (several nodes, with the top of the core collapsing hardest at end of cycle). Leave it as a known gap (written up in the audit README, not on the board), or make the axial core a next step?
- **Units.** Like a GE board: psig, inches of level from instrument zero, °F with °C beside it, MWt and percent. The rest of the game leads with °C. Same question as the PWR: keep it, or lead with °C?
- **Who sees it.** The BWR opens for every player, like the PWR. Keep both open to everyone, or show only the player's own type?
- **Progress.** Nothing is saved yet. A finished startup to Run, or a pump trip handled (rods in to the 80 % rod line), could count toward missions or a scrapbook page, stored in save flags only.
- **A behaviour choice.** A rod block now drops the withdraw signal, so the player must press again once it clears. Without that, holding OUT against the IRM block lets the rods creep each time feedback dips the needle under 108. The engine still allows the creep if a caller keeps asking; the board doesn't.
- **Tuned numbers.** Marked "typical" in the code; say if any should be one plant's numbers:
  - rod worths: eight groups of 3000, 2500, 2000, 1600, 1200, 900, 700 and 600 pcm, 24 notches each, and rods-out core reactivity +6900 pcm;
  - Peach Bottom's bypass capacity, assumed 25 % (it is not in the benchmark; the TT2 pressure rise runs 73 psi against 52 with it);
  - SRV lift 1105 psig and reseat 1080 psig (the tech specs give the valve count and total capacity, not individual set points);
  - the APRM 120 % clamp and the 12 % Startup rod block (the 15 % setdown scram is the tech specs');
  - the stability corner's edge (the 80 % rod line below 45 % flow);
  - recirculation pump limits (30 % minimum speed, 1 %/s, 5 s coastdown) and natural circulation near 28 % flow;
  - the feedwater controller's gains, the void time constants, the level's free surface area and the metal's heat capacity;
  - Doppler and void coefficients held fixed for the cycle (they come from a patent's background section; a better source would be welcome).
- **Left out, on purpose:**
  - the density-wave oscillations themselves (the map only marks where they can happen);
  - spatial flux and an axial core;
  - the downcomer's separate inventory;
  - containment;
  - the rod worth minimizer and rod sequence control;
  - single-loop operation.

  The oscillations would be the most striking addition, but they need the axial core first.

Not checked this pass: GE R-304B 5.4 (APRMs). The fetch needed an approval nobody was there to give, so the 12 % setdown rod block stays marked typical.

## The live MSR (29 November 2026, Claude, `c/msr`)

The owner asked for the molten salt reactor next, with scientific guesses where the data isn't published, rounded to a sensible figure. Done on `c/msr`. The engine is `src/game/plantModel/msr.ts`, ORNL's MSRE on U-235. The board is `src/game/LiveMsr.tsx`, on a **Molten salt** tab. Tests: `scripts/msr-model.test.mjs` (19). Evidence: `docs/audit/2026-11-29-msr/`. None of the frozen files are touched, and the board never writes to the run state.

These are the owner's calls:
- **Teaching text for approval (AI-drafted; counts toward the Steam AI disclosure):**
  - the three scenario lines (`MSR_SCENARIOS` in `plantModel/msrBoard.ts`);
  - the hints under each panel, the loop map's captions, and the "What this model is" note (`LiveMsr.tsx`);
  - the messages `msrAct` gives back;
  - the inhibit line ("Withdraw inhibit: period under 10 s. Clear it, then press again.");
  - the bench note, now "a PWR, a BWR and the MSRE".
- **The model's estimates.** Each is rounded and marked "(estimate)" in the code. Say if any should change:

  **Thermal and layout**
  - Coolant heat capacity rate: 0.13 MW/°F, from 850 gpm, about 120 lb/ft³ and 0.55 Btu/lb·°F.
  - Air: 0.05 MW/°F at full flow (the design's 164 000 cfm, about 6 % lower as run). Blowers give 1.0 (both), 0.6 (one) or 0.1 (natural draft) of full air flow. The radiator's UA scales with air flow to the 0.6 power. These were sized so one blower carries about 6 MW and the doors at minimum about 2 MW, as the load tests found.
  - The heads are 0.35 m deep each; the axial sine reaches zero 0.1 m beyond them.
  - The downcomer counts at 0.1 of the core's shape: it sits at the core's edge, where the radial flux has nearly reached its zero.
  - Radial weighting κ = 1.3 for the salt and 1.65 for the graphite, sized so the nuclear means land where ORNL's 2-D calculation put them.
  - Cell splits: the exchanger shell 2.25 s; the coolant's exchanger tubes 1.3 s and radiator 4.7 s.
  - Air in at 100 °F.

  **Neutronics**
  - Rods-out reactivity: +1000 pcm at 1200 °F, fuel stationary, no xenon. With the shims at 40 in, this puts the regulating rod near 33 in at zero power and 40 in at full load.
  - Neutron source: about 10 mW with every rod in.
  - Xenon without stripping would be worth about 1.5 %; full-power thermal flux 1 × 10¹³. The stripping constant is then fitted to the measured 0.27 %.

  **Pumps, controls and protection**
  - The fuel pump comes up with a 2 s lag and coasts down with 5 s.
  - Natural circulation is 0.012·√(core rise in °F) of full flow: about 6 % at 300 kW, 17 % at 7 MW.
  - Coolant natural circulation is 2 %.
  - Servo gains: 0.5 MW/°F, 60 s reset, 20 s lead on the period. They were sized to the error tests.
  - The servo drops to Start when the fuel pump stops.
  - The doors take 100 s for full travel and drop shut in 10 s on a load scram. The blowers take 5 s to spin up.
  - The load scram trips at 900 °F radiator salt; the radiator freezes after 30 s under 850 °F.
  - A drain takes 10 min once the plug has thawed; the drained core is −30 000 pcm.
- **The one fitted number.** HEAD = 0.6 is how strongly the heads, which hold salt but no graphite, take part. It is fitted so circulating costs the measured 0.212 %, and the model gets 0.210 %.
- **A gap to know about.** With the servo out, 2 MW → full load takes about 95 s in the model against ORNL's "about 50 s". At its measured UA, the heat exchanger cools the salt only about 10 °F per pass. Leave it, or look for what the real loop had that this one lacks, such as better mixing or a different blower sequence?
- **Behaviour choices:**
  - A drain also scrams the rods and stops the pump.
  - The servo can't ask for less than 0.5 MW, so after a load scram in Run the salt slowly warms until the player switches to Start. The real controller had that same floor.
- **Units.** Like the MSRE's own logs: °F (with °C beside), MW, inches and gpm. The same question as the other two plants.
- **Progress.** Nothing is saved yet. Stopping the pump at zero power, a startup to Run, or riding out a pump trip could count, stored in save flags only.
- **Left out:**
  - U-233 fuel;
  - cover gas and circulating bubbles;
  - plate-out;
  - the drain tanks' cooling;
  - refilling;
  - flux-shape changes.

## The live pebble bed (30 November 2026, Claude, `c/pebble`)

The owner asked for the pebble bed next. Done on `c/pebble`. The engine is `src/game/plantModel/pebble.ts`, China's HTR-10. The board is `src/game/LivePebble.tsx`, on a **Pebble bed** tab. Tests: `scripts/pebble-model.test.mjs` (16). Evidence: `docs/audit/2026-11-30-pebble/`. None of the frozen files are touched, and the board never writes to the run state.

These are the owner's calls:
- **Teaching text for approval (AI-drafted; counts toward the Steam AI disclosure):**
  - the three scenario lines (`HTR_SCENARIOS` in `plantModel/pebbleBoard.ts`);
  - the hints under each panel, the core map's captions, and the "What this model is" note (`LivePebble.tsx`);
  - the messages `htrAct` gives back, including the test switch's ("…as for the 2003–2005 demonstrations. The manual scram still works.");
  - the inhibit line ("Withdraw inhibit: period under 30 s. Clear it, then press again.");
  - the bench note, now "a PWR, a BWR, the MSRE and the HTR-10 pebble bed".
- **The model's estimates.** Each is rounded and marked "(estimate)" in the code. Say if any should change:

  **Neutronics**
  - Rods-out reactivity: +8500 pcm, isothermal at 250 °C, no xenon. This puts the bank 113 cm in at hot zero power, 63 cm at the 3 MW test state and 41 cm at full power.
  - The ten rods move as one bank over 220 cm, S-shaped in worth, falling in 8 s. Near mid-stroke the bank is worth about 144 pcm/cm, so a startup takes short taps.
  - Axial power shape, top to bottom: 0.85, 1.15, 1.2, 1.0, 0.8, peaking a little above the middle where the gas is still cool. Temperatures are weighted by its square.
  - Xenon: saturated about 2.7 %; full-power flux about 2.5 × 10¹³, so σφ ≈ 5 × 10⁻⁵/s and 1.9 % at full power.
  - Neutron source: about 10 mW with every rod in.

  **Thermal**
  - Pebbles: 27 000 of about 0.2 kg at 1.6 kJ/kg·K, so 8.6 MJ/K in all.
  - Reflector 25 MJ/K; carbon bricks, barrel and vessel 40 MJ/K.
  - Pebble to helium: 0.036 MW/K per layer at full flow (the graphite about 55 K over the gas), rising with flow to the 0.6 power.
  - The fuel follows its pebble with a 5 s lag.
  - Bed conductivity 1.2 + 4 × 10⁻⁹ T³ W/m·K (conduction plus radiation, T in kelvin).
  - Natural convection between layers 0.002 MW/K; bypass helium to the reflector 0.02 MW/K; reflector to vessel 0.002; cold helium along the vessel 0.01.
  - Vessel to the cavity panels 0.0011 MW/K, sized to about 200 kW with the vessel near 230 °C.
  - The hottest fuel is the hottest layer's, plus 40 % of that layer's rise over the one above it (the channel near the axis).
  - At hot zero power the blower's own heat holds the loop at 250 °C.

  **Hardware and protection**
  - The blower ramps 2 %/s by hand, down to 10 %, and coasts down with a 10 s time constant on a trip.
  - Without feedwater the steam generator stops cooling over about 2 minutes.
  - Trips: 120 % power, 750 °C outlet, 350 °C inlet, the blower lost above 5 % power. The inhibit is a period under 30 s. The HTR-10's own setpoints were not in the sources; Lang & Dong's HTR-10GT study used 123 % flux and an 800 °C outlet.
  - Alarms under them: 105 % power, 720 °C outlet, 300 °C inlet, 1100 °C fuel, flow under 25 %.
  - Pebble traffic: 25 fresh balls a day at full power and about 125 passes, five passes each.
- **The one fitted number.** REFL_FIT = 3 sets how fast the core's heat soaks into the graphite wall. It is chosen so that after the blower trip at 3 MW the power comes back near the measured 4075 s. The model's fission power is back above 1 % of the start at 3850 s.
- **Gaps to know about:**
  - **Rod-withdrawal peaks.** The model peaks at 133 % for 1 mk in 20 s (measured 149 %) and 134 % for 5 mk over 128 s (measured **241 %**). With no feedback at all, point kinetics gives only 152 % and 173 % for those ramps. So the measured peaks are at or past what any point model can give from a straight ramp. Most likely the ex-core chambers next to the pulled rod read high, or the rod's worth came out faster than a straight line. Leave it as documented, or find TECDOC-1694's reactivity-versus-time table and drive the test from that?
  - **Return peaks** run about two thirds of the measured ones (17 % against 25 % of the start).
  - **Long term.** Four hours after the blower trip the model is at about 100 kW and still cooling, with the panels taking 170 kW. The test settled near 200 kW.
  - The point-kinetics benchmark's 853/827.6 °C at full power is much hotter than this model's core averages (607/581 °C). Only the 25 K between them is used. See facts.md.
- **Behaviour choices:**
  - The power trips read fission power, as neutron detectors do. A scram can be reset with the blower off once fission has died away.
  - The test switch lifts the inhibit and every automatic trip, but not the manual scram.
  - One bank for all ten rods. The real plant drives them singly or in groups, and the absorber balls aren't modelled.
  - **Every board's hold buttons** now release only what they pressed (`Hold` in `LiveParts.tsx`). Before, pressing IN right after OUT could be cancelled at once by OUT losing focus. The other three boards' audits were re-run with it.
- **Units.** °C, MW, kg/s and cm, as the HTR-10's papers use. The same question as the other plants.
- **Progress.** Nothing is saved yet. Riding out the blower trip to recriticality, a startup from hot zero power, or holding power on the blower alone could count, stored in save flags only.
- **Left out:**
  - the flux shape changing, and the detectors' view of a pulled rod;
  - the absorber balls;
  - the pebbles' burnup spread and the fuel handling itself;
  - air or water getting in;
  - helium pressure and inventory;
  - the steam side beyond a heat sink.

## The crew's places: gift memories, close-scene places, homes (28 November 2026, Claude, `c/social`)

The owner asked for three things, in order and for every character: (1) a memory each gift brings back, (2) the close (tier 3) scenes set somewhere that means something, (3) an evening at each person's home once you're close and they have your gift. Mabel's café was the art baseline. Done on `c/social`; evidence is in `docs/audit/2026-11-28-social/`. These are the owner's calls:
- **Approve the new dialogue (counts toward the Steam AI disclosure).** All of it is AI-drafted and lives in `src/game/socialPlaces.ts`:
  - six memories of three lines each (`MEMORIES`), played inside each toy's gift scene after the line that names the memory;
  - six home visits (`HOMES`), each with one invitation line, four lines that evening, and a two-way question (twelve choice replies);
  - the crew-page lines for each memory and each evening;
  - one new hint in `social.ts nextHint` ("Win their toy at Mabel's parlor...").
- **New canon in those lines.** Please confirm or change each one:
  - Mabel's husband waited up for 40 years of night shifts and is still alive, offstage. He has no name.
  - Mabel knocked the control room kettle off the console at 3 a.m. in her first winter.
  - Jordan cleared out his old locker at 2 a.m. He still has an unopened box from that plant, labelled OLD JOB.
  - Tommy's kid was seven when they gave him the keychain, wrapped in the Sunday comics. The kid said "So you come home with all your fingers." This does not claim to be where his ten-fingers rule comes from.
  - Elena's evening is half four to five to twenty past.
  - Marcus has slide nine framed at home, and plays chess.
  - Priya has a plant drawing at home with a red circle for every mismatch she has walked.
- **Places chosen for the close scenes:**
  - Mabel: the café at closing, at the chalk wall.
  - Holt: the board room at dusk.
  - Elena: the pipe gallery before the lineup. This was picked over "her van after shift" because her scene happens at the lineup card.
  - Tommy: the shop after shift.
  - Marcus: the board room the morning after.
  - Priya: her desk at night.
  - Jordan: the lanes after close. This is a bowling alley in the parlor's purple and neon, not the BOWL.CAB cabinet.

  Holt gets a place but no home, because he takes no gifts.
- **One home each, once.** The visit plays on the first talk after tier 3 is heard and the gift is given. The invitation is said at work, then the evening plays at once (you can't decline). It's stored in a save flag, `home:<npc>`, alongside the other social flags.
- **Art.** The 19 paintings are `public/art/scenes/*.png`, 320×180, shown at 4× on a 1280×720 screen. They are painted by `tools/roomkit/social_scenes.py` with `tools/roomkit/scenekit.py`, which is built out of `cafe_candy.py`: same canvas, outline, palette, light from the top-left, and lighting in flat steps. Memories are graded to sepia. Running `python3 tools/roomkit/social_scenes.py --check` repaints them and fails if a pixel differs. Two details are open:
  - The young Mabel in her memory is her own sprite with chestnut hair.
  - Tommy's seven-year-old is a small hand-drawn figure, not a sprite.

  Say if either should change.
- **Test hook.** `setTrust` was added to `window.__controlsTest` for labelled audit setup.

### The scrapbook and the last page (28 November 2026, same branch)

The owner asked for a showcase of these paintings, both before and after they're earned, and wanted it to be an end goal you can actually reach.
- **Where it is.** On the pause page, the Scrapbook button opens it. It is also counted per person in the crew list.
- **What's on each page.** There are 20 pages, grouped by person.
  - A locked page shows a dark mosaic of its painting and says how to earn it.
  - An earned page shows the painting. Opening it reads back what was said over it.
  - A page earned this session is marked NEW, and the painting shows "NEW PAGE" the first time it plays.
- **It's kept on this machine across weeks.** It lives in the profile section `album`, not the save, so a new week doesn't wipe it. `profile.ts` gained that section, since `save.ts` is frozen. Pages already in this week's save are added when the scrapbook opens.
- **The last page (needs the owner).** Once the other 19 are in, the next talk with Mabel brings everyone to the café after shift. Everyone gets one line, and there's a closing choice. All of it is AI-drafted: `FINALE` in `src/game/socialPlaces.ts`. The painting is `crew-together`.
- **To decide:** should finishing the scrapbook unlock anything else, such as a title-screen change or an ending plate? Right now the café evening and the full book are the reward.

## Talk faces with feeling (28 November 2026, Claude, `c/social`)

The owner likes the overhead sprites as they are, but said the talk faces showed no emotion, and asked for the anime direction so the faces would animate. Done; evidence is in `docs/audit/2026-11-28-faces/`. No dialogue changed. To decide:
- **Each person's look:** the art is in `public/art/ui/faces/*.png`, painted by `tools/artkit/anime_faces.py`. Say which faces need work.
- **The anime marks:** sparkle, heart, vein and sweat drop. Keep, cut, or change which moods get one?
- **Your own face:** it stays the old style for now, because your look is customisable. Should it get the same treatment, with one sheet per hair, hoodie and glasses combination?
- **The old 48×48 faces** (`public/art/ui/portraits/*`) are still used by the intro's briefing panel and by your face. Should they be retired once you get a mood sheet?

Also: the talk box now has a `data-line-mood` attribute, for audits.
- **Gen 4 / DS trainer-card faces (same evening):** a second set, `public/art/ui/faces-gen4/*.png`, painted by `tools/artkit/gen4_faces.py`, switched by **Talk faces** on the pause page. Anime stays the default. Pick one to keep as the default, or keep both as a player option. If the DS set wins, it could also cover your own face.

## Talk faces, the Gen 4 set (29 November 2026, Grok, `g/talk-faces`)

The owner approved Mabel and Holt, then asked for the other six. The eight sheets in `public/art/ui/faces-gen4/` replace the procedural placeholders. Anime stays the default until you say otherwise. The **Talk faces** button still switches.

**How the pictures were made (Steam AI disclosure).** An image model drew one waist-up reference per person, in a chunky handheld portrait style, using our cast and nobody else's characters. Each reference was keyed, scaled to 80×80, and snapped to a palette of at most 15 colours. On 30 November the same model drew the six expressions from each master. Only the face box was pasted back onto the master, so hair, clothes and props are the master's pixels in every frame. Talk opens that mouth; blink shuts those eyes. The masters are `tools/artkit/masters/*.png`. The paste is `tools/artkit/paste_faces.py`.

Each person has a skin ramp that is not their clothes: Mabel's face is no longer the cardigan orange, Elena's is not the mustard jacket, Jordan's is not the bowling shirt, and Priya's red patches were repainted as an even deep brown. Holt's tie is maroon `#a82a3a`. Marcus's tablet has a trend line. Jordan has a small lane pin.

`tools/artkit/gen4_faces.py` is not the source anymore. The face test still checks the sheet size and the 15-colour limit. It no longer checks that the old painter can repaint these PNGs.

**To decide:** should the DS set be the default talk face?

**Story plates (30 November 2026, Grok).** The five ending cards and the scrapbook's last page are painted in the same outlined palette as the talk faces. They are `public/art/plates/plate-standdown.png`, `plate-regroup.png`, `plate-transfer.png`, `plate-finale.png`, `plate-finale-colt.png`, and `public/art/scenes/crew-together.png`. An image model drew each one from the face masters. They were then snapped to the cast's colours at 320×180. The overhead sprites, Mabel's café room, the Night Watch cameras, and the computed physics drawings were not touched. `plates.py` no longer overwrites the five cards. `social_scenes.py` no longer repaints the café evening.

**Memory scenes, batch 1 (6 December 2026, Grok).** Imagine was approved for the crew scenes. An image model drew the six flashbacks from the face masters in `tools/artkit/masters/`. After the review, Mabel and Marcus were kept and only re-graded, with no vignette. Elena was painted again as a camper van in a car park before dawn; that painting was brightened so the dawn survives the sepia grade. After the next review, Jordan was painted again with Mabel's and Marcus's pictures as style references: one fluorescent tube is dark, and the bag and the open locker stay above the talk box. Tommy was edited again so the comic book left his hands and torn comics paper sits by the cake; the flat band under the table was then painted as a table edge and floorboards. Priya's handwheel was drawn by hand on the snapped picture, the top of the wheel only, in a pipe sepia already in the picture, with three paint drips. Marcus's chart was redrawn by hand inside the middle box: an L and five single pixels, in `#1c120c`. The paintings are kept in `reference/painted/scenes/`. Each was cropped to 16:9, box-sampled to 320×180, and graded to the sepia ramp with no vignette. The stamped word is `9` on the corner of Marcus's slide, in the game's 3×5 font. Signs in the paintings were blank. The code-drawn scenes were not repainted.

**Places, homes, and the café evening (11 December 2026, Grok).** Imagine was already approved for the crew scenes. An image model painted the seven places, the six homes, and `crew-together`, with the kept memories `flash-mabel`, `flash-marcus` and `flash-jordan` as the style. `place-marcus` was painted a second time so only one person stands at the board. The paintings are kept in `reference/painted/scenes/`. Each was cropped to 16:9, box-sampled to 320×180, and snapped to the scene palette, at most 64 colours. The words `SAID OUT LOUD`, `FW FLOW -1.3 PCT`, `SINCE MAY`, `1.38`, `1.36`, `14`, `41`, `OLD JOB` and `9` are stamped in the game's 3×5 font. Signs in the paintings were blank. On 12 December the same pictures were corrected by hand, with no new image-model batch: Elena's counter gauges were painted out and a kettle, a jar and a fruit bowl put in their place, and the schedule's day letters were blanked; Priya's home drawing is a piping diagram (lines, bow-tie valves, two tanks, three red circles, no letters); Marcus's chess is mid-game, with men moved and a few taken; `SAID OUT LOUD` was moved onto Mabel's sign; `1.38` and `1.36` were moved onto the two printouts. Owner approval is pending.

**ΔT plate (11 December 2026, Grok).** An image model painted the operator's board: two hands, a red-band indicator, a blue-band indicator, and a round meter whose needle sits in a green band. No letters. The painting is `reference/painted/plate_dt.png`. `pixelize.py` box-sampled it to 160×90, snapped it to `PAL`, and wrote `public/art/gen/stills/plate_dt.png`. On 12 December the dark marks on the red tag and the blue tag were painted out by hand, in the source, and the plate was pixelized again. The red and the blue are plain. No new image-model batch. Owner approval is pending.

**Control room (2 December 2026, Grok, step 1 of the art revamp, third look).** Imagine was allowed for this set. Pass 1 painted the shell and stamps by hand and did not use the model. Pass 2 used the model once as a reference for a brighter room. That picture moved the furniture and added a person, so it was not shipped. Pass 3 did not use the model. `tools/roomkit/control_candy.py` paints every pixel by hand. Objects stay on `PAL`, the outline `#3b2318` and `#fff8e4`. Walls and floor use a honey ramp in the café wainscot's family. Lamp light is flat steps (`candy-lamps.png`): a stronger step replaces a weaker one, alphas 22, 40, 64, 86 and 110, the same jumps as the café, not a blended glow. Floor pools stay at 22 and 40. The mask is punched out over Board A, the 14-B plate, the paper sign and the hall glass. There is no window to the sky: `candy-window.png` is empty. The hall glass is a wood window with mullions and a vessel, and the paper sign hangs beside it, not over it. The sign ends above the walk line. The paper-log interact is the floor tiles under that sign (`t(11, 4, 2, 3)`), so the prompt fires there and not mid-floor. The painted A on Board A is gone. The procedure binders moved to the right of the 14-B plate. A cart, a step stool and floor tape are painted on the floor and are not collision. Board A, the console, the chair, the cabinet, the valve, the pipe and the doors did not move. After that look, the three sign lines were dropped 2px so the letters clear the gold frame, and the sign grew 4px so the last line still clears the bottom frame.

**Main corridor (2 December 2026, Grok, step 2 of the art revamp).** Imagine was allowed. This pass did not use the model. `tools/roomkit/corridor_candy.py` paints the shell and the six stamps by hand, on the room's collision. Objects stay on `PAL`, the outline `#3b2318` and `#fff8e4`. Walls and floor use the same honey ramp as control. The hall runner is still the code drawing (`drawHallRunner`) and was not painted into the shell. A door is painted in each exit's collision strip only: lot on the west, control on the north, engineering on the south, break on the east. The north glass looks into control (a board of lamps, not a face and not the sky). `candy-window.png` is empty. Lamp light is the same flat steps as the café and control, and the floor pools stay at 22 and 40. The bench stays walkable because `content.ts` marks it `block: false`. Stamp positions and sizes did not change. The old `atlas.png` is stored with the unused pictures.

**Engineering (2 December 2026, Grok, step 2 of the art revamp).** Imagine was allowed. This pass did not use the model. `tools/roomkit/engineering_candy.py` paints the shell and the nine stamps by hand, on the room's collision. Priya's bench, the fuel desk and the pin-cell sheet stay where they were. Objects stay on `PAL`, the outline `#3b2318` and `#fff8e4`. Walls and floor use the same honey ramp. The north glass is the lake (sky, one cloud, a shore, water, mullions), not a face, and the window mask is the outdoors light. The hall door and the maintenance door are painted in their collision strips only. Lamp light is the same flat steps, and the floor pools stay at 22 and 40. The chair, the lamp, the poster and the whiteboard stay walkable because `content.ts` marks them `block: false`. A rug under the chair is floor, not collision. Stamp positions and sizes did not change. The old `atlas.png` is stored with the unused pictures. A later pass, still with no model, added a drafting lamp and two rolled drawings on the fuel desk, and a parts bin between the desk's legs. Those sit inside the desk's stand-off. Collision was not changed.

**Break room (2 December 2026, Grok, step 2 of the art revamp).** Imagine was allowed. This pass did not use the model. `tools/roomkit/breakroom_candy.py` paints the shell and the three stamps by hand, on the room's collision. The kettle, the couch and the vending machine stay where they were. Objects stay on `PAL`, the outline `#3b2318` and `#fff8e4`. Walls and floor use the same honey ramp. The north glass is the lake, not a face, and the window mask is the outdoors light. The hall door and the core door are painted in their collision strips only. Lamp light is the same flat steps, and the floor pools stay at 22 and 40. Stamp positions and sizes did not change. The old `atlas.png` is stored with the unused pictures. A later pass repainted the table inside the kettle's solid. That solid is the native 16×16, bottom-centred in `t(6, 6, 3, 2)`, not the whole tile rect, so the top, the legs, the kettle and the mugs cannot be stood on. The couch was repainted with a back, arms and two cushions, still on the old stamp. A fridge and a corkboard are on the left wall, a clock is right of the lake, and a bin is in the east margin. Collision was not changed.

**Control room, measured pass (4 December 2026).** No image model. The shell and the stamps are textured from `tools/roomkit/materials.py` (six-step ramps, plank grain, no dither). Holt's clipboard sits on the console. The annunciator blinks and a slip feeds out of the console; reduced motion holds one frame. `hit` boxes in `content.ts` match the painted stamps. Collision rects and door rects did not move. Proof: `docs/audit/2026-12-04-rooms/control/`.

**Main corridor, measured pass (4 December 2026).** No image model. The shell and the stamps are textured from the same ramps. The lamp, the cabinet and the plant `hit` boxes match their stamps. The bench stays walkable. A lake postcard hangs under the CTRL plate. A ceiling tube flickers and a wall clock follows the shift; reduced motion holds one frame. Proof: `docs/audit/2026-12-04-rooms/corridor/`.

**Engineering, measured pass (4 December 2026).** No image model. Same ramps. Priya's notes and two coffee rings are on the fuel desk. The desk, the bench, the cabinet, the plant and the pin-cell sheet `hit` boxes match their stamps. The chair, the lamp, the poster and the whiteboard stay walkable. The bench monitor scrolls, and the lake glass follows the shift clock; reduced motion holds one frame. Proof: `docs/audit/2026-12-04-rooms/engineering/`.

**Break room, measured pass (4 December 2026).** No image model. Same ramps. The table is painted to fill its stamp, with the kettle, two mugs and Tommy's lunchbox, and the `hit` is that stamp. The couch and the vending machine `hit` boxes match their stamps, so the couch solid no longer hangs below the cushions and the vending solid no longer sits left of the machine. Steam rises off the kettle, the fridge light blinks, and the lake glass follows the shift clock; reduced motion holds one frame. Proof: `docs/audit/2026-12-04-rooms/breakroom/`.

**Mabel's parlor, measured pass (4 December 2026).** No image model. Same ramps. Every marquee, including BOWL and the door CAFE, was read back off the pixels after the ramps, letter by letter. Mabel's prize case stays, and a chalk card hangs under the café door. Each cabinet `hit` matches its stamp. The chair stays walkable. The screens cycle in attract mode; reduced motion holds one frame. Proof: `docs/audit/2026-12-04-rooms/parlor/`.

**Maintenance, measured pass (4 December 2026).** No image model. The flat deck plates in `atlas.png` take the steel ramp (grain, not noise). Stamp positions did not move. `hit` boxes match the painted pipes, cabinets, valve, bench and sticker. The lamp blinks; reduced motion holds it lit. Proof: `docs/audit/2026-12-04-rooms/maintenance/`.

**Reactor hall, measured pass (4 December 2026).** No image model. The flat deck plates take the lake ramp. The vessel and the hot and cold legs stay the code drawing, and the vessel `hit` is unchanged. The lamp, the valve and the cabinet `hit` boxes match their stamps. A work light travels the polar crane; reduced motion holds it still. Proof: `docs/audit/2026-12-04-rooms/reactor/`.

**Lot, measured pass (4 December 2026).** No image model. The flat grass takes the leaf ramp and a 16px mow line, and the path takes the stone ramp. Daylight stays neutral; the season tint is still applied when the room is drawn. Roof `hit` boxes were left on their tile rects so the café and hall doors stay open. One lamp flickers; reduced motion holds it lit. Proof: `docs/audit/2026-12-04-rooms/gate/`.

**Quiet floors (5 December 2026).** No image model. This replaces the five measured-pass pictures dated 4 December (control, corridor, engineering, break room, parlor). Those paragraphs describe that pass, not the pictures now. The plank restep and the dress colour patches — the rug swatch, the note, the cork slip, the rose, the pink box, and the lake postcard — are out of those five rooms. Each has one calm floor. Control is grey-blue vinyl with a raised seam every two tiles. The corridor is linoleum with a few scuffs, and the runner is still the code drawing. Engineering is sealed concrete with a few stains under the bench. The break room is a cream and teal checker. The parlor is dark carpet with a small arcade plus. Walls are one material per room. Metal and the cabinets are not planked. Holt's clipboard, Priya's notes and coffee rings, and Tommy's lunchbox stay. Board A's lamps hold steady, and blink only while the board is in a warning state. The printer slip still feeds. Hit boxes, the other room life, the marquees including BOWL, and the reactor, maintenance and lot looks are unchanged. Colour counts are diagnostics. The comparison is each room beside the café at the same scale. Proof: `docs/audit/2026-12-05-quiet/`.

**Warm floors (5 December 2026).** No image model. The corridor and engineering were cold. The materials stay, warmed toward the café. The corridor is warm beige linoleum, a faint two-tone tile and a few scuffs. Engineering is warm sealed concrete, with soft trowel strokes, a coffee ring and an oil spot under the bench. Light on those floors, and the daylight under the break-room window, is two or three hard steps, not a soft oval. LOT, BRK and MAINT sit on dark plates so they read on a light wall. The break-room checker is an eight-pixel dusty tile, not the loud teal. Proof: `docs/audit/2026-12-05-warm/`.

**Room pictures rebaked (5 December 2026).** No image model. The intro tableaux, the 80×48 room stills and the 48×32 room cards are baked again from the settled rooms. The walkers in the tableaux are the game's own sprites. Nothing here was drawn by an image model. Proof: `docs/audit/2026-12-05-rebake/`.

**Engineering fixes, Look stills, quiet lot (6 December 2026).** No image model. The engineering coffee ring sits on the fuel desk, not the floor. The oil spot is a soft stain on the concrete, not a black hole. Engineering lamp light is a hard-edged pool shaped to each lamp, and the floor pool stays at 22 and 40. Full-screen Looks use new 320×180 stills. The 80×48 plates and the 48×32 cards stay. The unused parlor plate is gone. The lot's striped grass and the plank grain on the asphalt, the maintenance deck and the reactor deck are gone. Those floors are the calm paint again: grass, asphalt, the real paint lines, and the deck plates. The intro lot, the bench, the wing and the core were baked again from those rooms, and so were the gate pictures. The reactor vessel and the pipes stay the code drawing. Season tint is unchanged. Proof: `docs/audit/2026-12-06-lot/`.

**Look crops (6 December 2026).** No image model. A Look is a 320×180 window of the room, one pixel for one pixel. The earlier Looks were a mode-down, and that dropped rows, so engineering's MAINT plate read MATTT. The break room is 288 wide, so its Look is padded with the plaster colour rather than scaled. The lot Look is framed on Elena's van. The six 80×48 plates nothing still shows (café, control, corridor, engineering, break room, gate) are stored under `reference/unused-public/art/gen/stills/`. The reactor and maintenance cards still use their plates.

**Mabel's parlor (2 December 2026, Grok, step 2 of the art revamp).** Imagine was allowed. This pass did not use the model. `tools/roomkit/parlor_candy.py` paints the shell and the thirteen stamps by hand, on the room's collision. All twelve cabinets keep their kinds (`cab_catch` through `cab_floor`), so each arcade still opens on its own game. Objects stay on `PAL`, the outline `#3b2318` and `#fff8e4`. Walls and floor use the same honey ramp. There is no window to the sky: `candy-window.png` is empty. The café door is painted in its collision strip only. Lamp light is the same flat steps, and the floor pool stays at 22 and 40. The chair stays walkable because `content.ts` marks it `block: false`. A rug under it is floor, not collision. Stamp positions and sizes did not change. The old `atlas.png` is stored with the unused pictures. A later pass added the missing W. Every marquee, including BOWL and the door CAFE, was checked letter by letter off the pixels. The same pass added a wire of bulbs, a prize case, three posters, a ticket ledge and a patterned rug. None of them are collision.



**Fact-check proposals (12 December 2026, C).** No game text was changed. Five teaching lines disagree with an opened source, and each needs your yes before it changes:
- The fission quiz's gamma share: 5%, or 10% counting capture gammas.
- "Silver-indium-cadmium" rods: the 3411 MWt cores opened use B4C with Ag-In-Cd only in the bottom section.
- The MSR card's "FLiBe + UF4": the MSRE salt also carried ZrF4.
- The model's 33 °C full-power ΔT: Catawba gives 34.7 °C. The Academy's matching "near 292 °C" inlet is 290.4 °C at Catawba.
- Decay heat after a day: the game says 0.5%; the opened page says 0.4%.

Two citations could move: the EOC MTC from SALEM to CATAWBA, and the WTSM21 link. The full list and every verdict are in `docs/audit/2026-12-12-facts/fact-check.md`.

**Corridor lamp and vending machine moved (12 December 2026, C).** No image model and no repaint. The two stamps stood on the red runner, so walking in from the lot ran straight into the lamp. The lamp now stands by the bench (y 124 → 152) and the vending machine just south of the runner (y 128 → 150). Their `hit` boxes are now their feet, not the whole picture. `corridor_candy.py` and `candy.json` carry the new positions. Proof: `docs/audit/2026-12-12-feel/`.

## Day 1, met room by room (13 December 2026, Claude, `c/day1-intros`)

Owner direction, 12 and 13 December: break the day-1 introductions up so each person is met as the way into the room they work in, set up the Valve 14 choice through those introductions, and draft the lines. Proof: `docs/audit/2026-12-13-day1-intros/`.

**What changed.** The opening is one silent card after the builder (the core, on paper), then the day card, then the café. Every other introduction plays once, the first time you walk into that person's room: the painted beat, then the same conversation carries on in the room with their question. There is no second meeting. The beats are `ROOM_INTROS` in `content.ts`; the rules are `src/game/roomIntro.ts`. The world waits while a beat plays. Esc skips a beat to its talk. Returning weeks meet nobody again.

**Approved by the owner, 13 December 2026 (in chat):** all the new lines below, and Colt's versions. The three choices at the end of this entry were not asked about; they stand as made until the owner says otherwise.

**Lines.** Kept word for word from the old intro and first talks: every painted beat except Priya's second line, Mabel's chalk wall and closing, Elena's choices, Holt's choices and "Mabel will tell you…", Marcus's introduction and apology, Priya's sheet line, choices and teaching-model line, Tommy's introduction, two choices and apology. New, AI-drafted (they count toward the Steam AI disclosure):

- Cold open (the player's narration): "Your loading sheet is signed. Unit 1's core, on paper, with your name at the bottom." / "The real one is a short walk east of the café. It has been making heat all night."
- Mabel: "Funny thing. The night operator went straight past my kettle at six. He always stops for a cup." Choice "Why didn't he stop?" → "I don't know yet, love. When they walk past the kettle, they're usually carrying something." (replaces "Who doesn't sit down here?", which her beat already asks).
- Elena: "You're the first new person who's said anything about the seat. Go on, then. Ask." (two old lines joined) / "I'm out here with the night log until the forklifts start. Thirty seconds from the door, if you need me."
- Holt: "One favour on day one. Not how you feel about it, only what you saw. Can you do that?" / "Board A is yours this morning. Read it against the night shift's paper log, line by line."
- Marcus: "Quick test. Mine says forty, the wall says thirty-eight. Which number do you tell the board?" (two old lines joined).
- Priya (met in the reactor hall now, not as the opener): beat title "Heat still has to leave." (her old card's body line) / “Most designers haven't. That isn't a criticism. I'm glad you came down to see it.” (was "Honestly, most designers haven't… It's why I asked you down here": "honestly" is Jordan's word, and she no longer asks you down) / "I don't sign anything I haven't walked. My shoes have more miles on them than my car." (her introduction dropped: she guided the builder).
- Tommy: "Most engineers say the four words and keep walking. You staying a minute, boss?" Choice "Show me how that card should hang." → "Lock first, tag second, then you try it with a witness. You'd be amazed how many stop at tag." (replaces the choice "Isolate. Lock. Tag. Try.", which the beat already has you say).
- Valve card: "R · Write it up for Holt. The time, the place, what you saw. Your name goes on it." / "P · Fetch Elena. She's thirty seconds away in the lot. Two sets of eyes." / "H · Leave it. It's probably the paper. The board stays wrong."
- Valve endings, a short scene in place of the toast. Peer: "Elena comes in from the lot with the night log still in her hand. She reads the board, then the paper." / Elena: "Fourteen-B open on the board. Fourteen-R closed on the paper. Two different valves, and one of them is wrong." / "We'll walk it down together, now. Thank you for coming to get me. That's the whole job." Report: "You write it out: the time, Board A, 14-B open, and the paper saying 14-R closed. Holt reads it twice." / Holt: "Board and paper disagree on Valve 14. That is a time, a place, and what you saw. Thank you." / "Elena will walk it down with you. I would rather lose twenty minutes now than a valve this afternoon." Hide: "You initial under the night shift's line. The paper looks tidy. In Maintenance, Valve 14 keeps hissing." / Jordan: "Hey. All good on Board A? Honestly, you went quiet there. Door's open if it isn't."
- Before Holt or Elena is met, E, P or R at the board or the sticker says: "Holt hasn't handed you Board A yet. He's in Control." or "Elena runs days. Find her in the lot before you start on the board."
- Coach: "Walk north into Control." (was "E talks to Holt."), "E on Board A. Read it against the paper log." (was "P looks closer at what is wrong.", which gave the best answer away), "P fetches Elena. R writes it up for Holt. H leaves it." (was "R reports. H hides. P looks with you.").
- Colt (`coltVoice.ts`): his versions of Holt's three beat lines, the beat title ("Unit 1 is holding. He came down to meet you."), the two talk lines, the two report lines, the report narration and the wait line. Holt's old intro beat had no Colt version, so Colt's plant showed Holt's words there; it does not now.
- Mabel's and Elena's own first talks (still used if someone is met another way) lost "We only had a minute before" and "We only said hello in the lot", since nothing comes before them now.

**Choices made so the work could go on (say if you want them the other way):**
- Tommy, Marcus, Jordan and Priya are optional on day 1. Each one's beat can still play on day 2, the first time you walk into their room while they're there. After day 2, their ordinary first talk introduces them.
- On day 1, people not yet met wait in the room their beat plays in (Priya in the reactor hall, Jordan in the break room, and so on), so nobody walks off before you've met them. The person you have just met stays in that room until you leave it.
- Valve 14 waits until Holt has handed over Board A and Elena has been met. P at the board on day 1 now opens the card (it used to settle the call at once with no card). Other days are unchanged.
- The cold-open card uses the core painting, which shows Priya at the rail. A player-only bake would make the card truly silent; that is art, so it would be Grok's.

## Fixes from the review of Grok's day-1 sweep (14 December 2026, Claude, `c/day1-fixes`)

Owner direction, 14 December: fix what the sweep found and what Grok missed, then Grok reviews and pushes. Proof and the full list: `docs/audit/2026-12-14-fixes/README.md`.

- **One new line of interface text, AI-drafted:** the next step once the morning's jobs are done, "Walk the floor. Look. Afternoon check-in with Holt at 14:00." It reuses "Walk the floor. Look." and "Afternoon check-in with Holt" from the game. Say if you want other words.
- **Words removed, none added:** day 2's list now says "Finish at least one Academy module." (was "…module you skipped.").
- **Elena after a report** now uses her ordinary lines instead of thanking you for calling her over, since Holt sent her. If you'd rather she says something about Holt sending her, that would be one new line for you to approve.
- **Collision:** the pipe under the maintenance north door can now be stepped over; the reactor hall's valve and cabinet block only at their feet. Grok proposed shrinking the break room table, the engineering bench and the Control console too; C kept those as they are, because a player walks round them.
- **Still open for you:** the cold open's "Your loading sheet is signed" on pebble and salt reactors (wording from water reactors, not false), and Tommy's "after yesterday" on day 1.

## After Grok's review of the fixes (17 December 2026, Claude, `c/day1-fixes`)

Proof: `docs/audit/2026-12-17-fixes/README.md`. No words changed in this round. One item for the owner:

- **Day 1's card** said "You have seen their faces. Stand where they work." That fit the old opening, when you met everyone before you walked anywhere. Now you meet them as you walk into their rooms.
  - **Decided by the owner, 17 December 2026 (in chat):** "I approve of that change. Meet them where they work, see the shoes you have to fill or something along that line."
  - **Applied:** "Meet them where they work. See the shoes you have to fill." The words are the owner's. C only split them into two sentences, so this is not AI-drafted text.

## The core in 3D, on the design screens (21 December 2026, Claude, on `main`)

Owner direction, 21 December: build the 3D cores into the Academy, straight on `main`; green is coldest, then blue, purple and red; auto-turn or sliders for the X, Y and Z axes; a top-down view as well as the side; each as a toggle.

Owner direction, later the same evening: not in the Academy. Put it in reactor design, and show the reactor the player is making. It now sits in the builder and the desktop's Design window, and shows only that type.

- **New text, AI-drafted, waiting for your approval:** "Open in 3D", "Back to the design", four one-line reactor descriptions, four notes, the three lines that explain k, and the slider labels. All in `src/game/Core3D.tsx` and `core3dModel.ts`.
- **New library:** three.js 0.149.0 (MIT). It loads only when the view opens.
- **Known limit, stated in the view:** each piece is the top-down map times the height profile, because the 20 December runs saved those separately. Runs with one 3D power map would replace `core3dData.json` through `tools/openmc/core3d.py`.

## Priya names the reactor you picked (21 December 2026, Claude, on `main`)

Owner direction, 21 December: change Priya's wording on the plant-type step. She used to say "This site is a PWR" whatever was picked. The PWR line is unchanged. The others keep her sentence and swap the names:

- BWR: "This site is a BWR. PWR, pebble, and salt are comparison models from the teaching archive. Same law: heat leaves with the courier."
- Pebble: "This site is a pebble bed. PWR, BWR, and salt are comparison models…"
- Salt: "This site is a salt reactor. PWR, BWR, and pebble are comparison models…"

In `src/game/siteText.ts` (`typeLine`); tested in `scripts/site-text.test.mjs`.


## Demo wording (21 December 2026)

Owner-approved wording from the tonight brief applied on `g/demo-b`:
- ΔT hold ranges per reactor
- Fuel and scale Priya lines
- “— this site” labels follow the reactor’s starting value
- Pebble card ~7 MPa
- Cold open drops “loading sheet” for pebble and salt
- Friday desk prompt follows the job
- Week 2 Day 1 and Jordan greet for returning players

## Art samples: two looks for the whole game (22 December 2026, Claude, on `c/art-samples`, not merged)

Owner direction, 22 December: the art styles clash; make samples, wait for approval, then overhaul. The proposal is two looks: warm pixel art for the world, and dark screens in the 3D core's colours for the plant's own displays. The night cameras and the painted memories stay as they are.

- **Sample 1:** Elena's talk face redrawn in the walking sprites' style, six moods (`tools/artkit/crew_faces.py`, `public/art/ui/faces-crew/`). The rest of the crew still have the old faces.
- **Sample 2:** the PWR's fuel rod, assembly and full-core cards in 3D (`src/game/scale3dScene.ts`, `useScale3D.ts`). The other three reactors still have the flat drawings.
- **New line to approve:** "Color is power by height, from OpenMC, in the hottest assembly. Pins in one slice are drawn alike. Not to scale."

Evidence: `docs/audit/2026-12-22-art-samples/`.

## The art overhaul (22 December 2026, Claude, on `c/art-overhaul`, not merged)

The owner approved the samples and the overhaul on 22 December. New words that went in with it, still to be read by the owner:

- Card names: "One pebble", "Pebble pack", "Salt channels", "Graphite blocks".
- Pebble: "Color is power, from OpenMC. The first card is the hottest pebble, with one coated speck enlarged. Not to scale."
- Salt: "Color is power by height, from OpenMC, in the hottest channel. Not to scale."
- Settings: "Talk faces: anime" is now "Talk faces: crew".

Rules: `docs/STYLE-RULES.md`. Evidence: `docs/audit/2026-12-22-art-overhaul/`.

## Page numbers, readable words, in-game browser (22 December 2026, Claude, on `c/sources-browser`, not merged)

The owner asked for all three on 22 December. Words and numbers in it that are AI-drafted and still need a yes:

- **Regulation notes:** the one-line "about" and the main points for ten parts of 10 CFR (`src/game/nrcIndex.ts`). The titles were read on eCFR and nrc.gov and match. The points were read from eCFR, some from copies dated October 2026. This replaces the old rule that no title shows until the owner checks it.
- **ALARA:** the Part 20 page says the NRC proposed replacing the ALARA rule in July 2026 and that no final rule was out at the end of December. Re-check before any release.
- **Notes beside numbers:** the short "what the page prints" lines in the Academy (`prints` in `curriculum.ts`).
- **Four numbers changed** to match their page: listed in `docs/audit/2026-12-22-sources-browser/pages.md`.
- **Short diagram labels and captions** in the Academy, cut or moved so they can be read.
- **Browser wording** (`src/game/browser/BrowserApp.tsx`).
- **New font:** Departure Mono replaces Pixelify Sans everywhere.

Evidence: `docs/audit/2026-12-22-sources-browser/`.
## OpenMC results plates (20 December 2026)

- **Decided by the owner, 20 December 2026 (in chat):** "prepare Grok to design the images for the results due to Grok's high fidelity imagination generation tool". C narrowed this to pictures with nothing readable in them: every chart, map and number is drawn in code from the data.
- **Applied:** four header plates for the "This plant in OpenMC" card on Priya's desk, made with Grok Imagine from OpenMC's geometry slices in `docs/grok/openmc-results/ref/`, box-sampled, snapped to the game palette and written at 320×180 with hard edges and no vignette. No numbers, letters, labels, axes or chart shapes. Paintings kept in `reference/painted/openmc/`.
  - `public/art/plates/plate_openmc_pwr.png`, `plate_openmc_bwr.png`, `plate_openmc_msr.png`, `plate_openmc_pebble.png`
- **Waiting on the owner:** whether to keep the PWR, molten salt and pebble plates as they are. They follow OpenMC's geometry less closely than the BWR plate (round fuel rings instead of square assemblies; a triangular web instead of square graphite stringers; one large cut pebble instead of the bed). See `docs/audit/2026-12-20-openmc/README.md`.

## One look for the plant's screens, Radiation filled in, Pennsylvania (22 December 2026, Claude, on `c/fill-out`, not merged)

The owner asked for all of this on 22 December. Still to be read by the owner:

- **Radiation app wording** (`src/game/radiation.ts`, `RadiationApp.tsx`): AI-drafted lines around sourced figures. Every figure names its source, and the source opens in the Browser.
- **Results and Core Map wording** (`ResultsApp.tsx`, `CoreMapApp.tsx`): AI-drafted lines that say what each OpenMC curve shows.
- **Core Cam wording** (`CoreCamApp.tsx`), and the "PREVIEW" it shows before Unit 1 has ever run.
- **Region:** Pennsylvania, fixed, not a choice. Unit 1 and Lake Master stay made up. `region.ts` holds the weather, daylight, background dose and plants. The save file is unchanged.
- **Daylight:** the painted sky now follows Harrisburg's sunrise and sunset for the season. A winter shift ends in the sunset, a fall one in golden light, a summer one in the afternoon. The room is never painted darker than dawn during a shift.
- **The four painted OpenMC plates are out of the game.** The owner had asked Grok for them on 20 December, then on 22 December pointed at them as clashing. Real power maps drawn from the runs stand in their place. The paintings are still in `reference/painted/openmc/`.
- **Burnup:** the PWR line now has a sourced fuel mass (BEAVRS Table 1, p. 3). The boiling water core still has none, and says so.
- **Grok's `g/arcade-look`** is merged in, except FISH and HORDE, which had lost their drawings to plain blocks. LOTOTO says "red tag" now, because the tag is red.

Evidence: `docs/audit/2026-12-22-fill-out/`.

## Monday on the new flow, and the computer comes last (22 December 2026, Claude, on `c/monday`, not merged)

- **Decided by the owner, 22 December 2026:** the flow in `docs/GAME-FLOW.md`, all six decisions. And: "Let's make the computer screen be either a first to open or last to unlock kind of feature... I think that's the best system to build into, after the rest of the game is experienced." Built as last to unlock: it opens when week 10 ends.
- **My choice, say if you'd rather not have it:** a switch in Settings that opens the computer early. Weeks 2 to 10 are not on the new flow yet, so without it nobody could reach the reactor tools, you included.

Still to be read by the owner (AI-drafted, counts toward the Steam AI disclosure). Lines marked OWNER in the file are the owner's or were approved before:

- **Monday's lines** (`src/game/flow/monday.ts`): Mabel's "one thing on my wall is wrong", Elena's and Holt's last lines, the three looks, the note and its three choices, the valve job, the four evenings, what the floor writes back.
- **The letter** (`src/game/flow/Letter.tsx`): the welcome and one line for each plant.
- **The laptop** (`LAPTOP_LOCKED` in `monday.ts`, and the week 10 card in `GameApp.tsx`): "It's yours now, love. Everyone's put something on it for you."
- **Valve 14's story, made exact:** the order was to shut 14-B, the night crew shut 14-R, and Elena signed the log. Once it is put right, the board and the paper both say 14-B CLOSED (they said 14-R before).
- **Priya's last scene** now counts a reload signed on the floor on an outage Friday, because the computer it used to need is shut.
- **Until Friday is built**, the reactor builder can only be reached from the computer.

Evidence: `docs/audit/2026-12-22-monday/`.

## Where the neutrons go: a sample to replace the builder's extra detail (22 December 2026, Claude, on `c/neutron-life`, not merged)

The owner asked whether the buckling, six-factor and other lessons belong in the reactor builder, whether their pictures match the physics, and for real numbers only. The part-by-part answer is `docs/audit/2026-12-22-builder-physics/README.md`.

- **Approved by the owner, 23 December 2026:** (1) the sample replaces the lesson buttons, the equation, the code listing and the switches in the builder; (2) the k formula goes, and each plant's control offers only settings that have a finished run; (3) the lessons stay in the Academy, with the mistakes fixed and the wrong pictures redrawn from our runs. Built into the game on 23 December (next entry). The neutron counts for the PWR, BWR and salt still need the PC run.
- **Asked for by the owner, 23 December 2026:** burn the fuel, shuffle it and burn it again in OpenMC, so the fuel shuffle has real numbers. The run is `tools/openmc/burn/`.
- **`shuffleModel.ts` is frozen and unchanged.** Its scoring is a teaching formula, not physics. The new solver sits beside it (`src/game/reload/`, next entry but one).
- **Needs a run on the owner's PC:** `tools/openmc/neutron_life/run_all.py`, about two hours, 19 cases. Three are new: the PWR assembly at 3.5, 4.5 and 5.0 %, because the builder offers those and nothing was ever run for them. Done 23 December: all four have one.
- **AI-drafted words to read:** `src/game/neutrons/NeutronLife.tsx` (`FateWords`, `BACK`, `HILL_TEXT`, `WAITING`, `AROUND`) and `KNOB` and `verdict` in `model.ts`.
- **`computeKeff` is still used by the frozen `sim.ts`** for the k it saves in the run history, so removing it from the builder does not remove it from there.

## Night Watch, second version (23 December 2026, Claude, on `c/night-watch-2`, not merged)

- **AI-drafted words to read:** problem titles, looks, reasons and log lines in `src/game/nightwatch/sites.ts`, and the coach and turnover lines.

Evidence: `docs/audit/2026-12-23-night-watch/`.

## Days and nights answer each other (23 December 2026, Claude, on `c/aftermath`, not merged)

- **Asked for by the owner, 23 December 2026:** days and nights that change each other's dialogue and daily tasks, with places shut by spills, and "only the worst accidents that spill over".
- **My choice, say if you want it changed:** which four count (`src/game/nightwatch/harm.ts`). The mildest is the radiation door, and it is also the lesson on the very first night, so a new player can lose Jordan for night 2.
- **My choice:** a place opens the day after you say when it began, or on Thursday if you never do.
- **My choice:** the new grade weights (10, 20, 30) and C at 70 instead of 72, so one accident alone is a C.
- **AI-drafted words to read:** everything in `src/game/aftermath/words.ts` (Holt's briefs, the four talks at the rope, 24 crew lines, the thank-yous, the small events), `src/game/nightwatch/handover.ts`, and Colt's twelve versions in `coltVoice.ts`.
- **When Tuesday to Friday move to the new flow** (`c/week-one`), the first job and the next step need their place there. Until then they show on every day that still runs the old way, which is every week from 2 on.

Evidence: `docs/audit/2026-12-23-aftermath/`.

## One pair a week (23 December 2026, Claude, on `c/pairs`, not merged)

- **Asked for by the owner, 23 December 2026:** one possible spill-over a week, each with its own reason, told as a pair, and only ever on the last night of the watch. This replaces the four kinds of accident above.
- **My choice, say if you want any changed:** the ten pairs. The people and most of the mistakes are the ones approved in `docs/GAME-FLOW.md`. The causes, the days and what each one costs are mine.
- **Changed from the plan:** week 5 is two digits in a temperature, not two valve numbers, because Elena already tells the valve story in her tier 3 scene.
- **AI-drafted words to read:** all of `src/game/aftermath/pairWords.ts` and `words.ts`, and Colt's versions in `coltVoice.ts`.

Evidence: `docs/audit/2026-12-23-pairs/`.

## Day weeks and night weeks take turns, and people have weekends (23 December 2026, Claude, on `c/swing-weeks`, not merged)

- **Asked for by the owner, 23 December 2026:** week 1 is days, week 2 is nights only, week 3 is days only. On the first day of each week everybody tells you about their weekend if you are on good terms, and somebody with a problem with you doesn't talk to you. Every final night has one accident that spills into the next workday, with more accidents written if there weren't enough.
- **Decided by the owner, 23 December 2026:** ten weeks, four nights every night week, and no jellyfish. See the next section.
- **My choice:** how far an accident spills. Called in time: Monday morning, and you decide whether it opens now or tomorrow. Missed, and nobody's fault: until you say when it began, or Wednesday. Missed, and yours: the same, or Thursday.
- **My choice:** what makes somebody stop talking to you (`src/game/weekend/issues.ts`). Elena for the valve, Tommy for the tag, Marcus for the sticker, Holt for the log, Jordan for two things hidden, Mabel for three, anybody for a question you never answered, and anybody who lost 5 trust in a week. It lasts until you say it.
- **My choice:** at night only Elena, Jordan and Mabel are on site, so only those three talk about their weekend on the first night.
- **Moved:** the finale and Mabel's laptop now come at dawn after the last night, not on the Friday before it.
- **AI-drafted words to read:** `src/game/weekend/weekends.ts` (everybody's weekends), `src/game/weekend/coldWords.ts` (when they aren't speaking to you), `src/game/aftermath/ownWords.ts` (ten new accidents), the `clean` parts of `src/game/aftermath/pairWords.ts`, and Colt's versions in `src/game/coltSpills.ts`.

Evidence: `docs/audit/2026-12-23-swing-weeks/`.

## Ten weeks, four nights, and a hard night in the middle (23 December 2026, Claude, on `c/swing-weeks`, not merged)

- **Asked for by the owner, 23 December 2026:** "I am fine with 10 weeks just to add extra headspace. It allows people to continue playing the game. Also every week should be 4 nights, with the 2nd or 3rd night being the hardest of the week. The jelly fish problem should leave."
- **How I read it, say if it's wrong:** the story is ten weeks and ends at dawn after week 10, and the same save can carry on into week 11 and up to week 20. After that, week 1 comes round again.
- **My choice: which mistakes are in the ten weeks.** Five fit: Tommy's valve, Tommy's fan, Mabel's gauge, Marcus's thirty days, and yours. Jordan's, Priya's, Tommy's rag, Holt's and Elena's are in weeks 11 to 20.
- **My choice: the outages** are the Fridays of weeks 3, 7 and 9. Your plan said 3, 6 and 9, and week 6 is nights. All three are before the ending, so the core that is entirely yours is still true at the end. One more comes in week 15.
- **My choice: which night is hard.** The third in weeks 2, 6, 10 (and 14, 18), the second in weeks 4 and 8 (and 12, 16, 20). Week 2's has four problems, and the later ones have five. The last night has three, counting the accident.
- **Changed to fit:** in a PWR, the number you get wrong in week 9 is now the boron for the restart, because the old core has almost none left by then. Marcus's weekends moved so that his answers in the mirror come before his board and the cheese comes after it.
- **AI-drafted words to read:** `rotationScenes.ts` (Jordan, Mabel and Holt on which night is hard), Colt's version in `coltVoice.ts`, the ending card in `campaign.ts` ("You could stop here...", and the one for when the reactor hall is roped off), and one line of Mabel's in `weekends.ts` about the second tune.

Evidence: `docs/audit/2026-12-23-ten-weeks/`.

## Every later day week, written like week 1 (23 December 2026, Claude, on `c/ten-weeks`, not merged)

- **Decided by the owner, 23 December 2026:** the five mistakes in the ten weeks are the right ones, "if made to continue on the next day". Combine the ten weeks with week 1. "Perfect the future weeks like the first week we have honed a ton of detail on. Make sure its applied."
- **Done:** `c/week-one` is merged into this branch, and weeks 3, 5, 7, 9, 11, 13, 15, 17 and 19 each have five days of their own. The old days (valve, tag, sticker, log) are only in week 1 now.
- **My choice, say if you want any changed: the 27 other mistakes.** Only the ten pairs were approved. The rest are mine:
  - Week 3: Elena's schedule takes both cooling trains apart at once. Jordan's missing socket. Marcus's old page in Control.
  - Week 5: Priya's meter that never got set. Elena's hours. Jordan's rope, moved for a cart.
  - Week 7: Tommy's wrong rubber ring. Priya's slot that is already full. Jordan's round he didn't walk.
  - Week 9: Holt's slide that says two. Elena's alarm that was switched off. The apprentice's skipped button.
  - Week 11: Marcus's average. Elena's phone off its hook. Priya's number from the laptop.
  - Week 13: Elena's missing painter. Tommy's loose bolt. Holt's forty signatures.
  - Week 15: Marcus's row five. Priya's gauge that only she can read. The plastic that two people each thought the other had.
  - Week 17: Priya's missing dot. Marcus's clean page. Tommy's tidy shop.
  - Week 19: Tommy's step two. Marcus marking the right answer wrong. Jordan's joke that wasn't one.
- **My choice: a new engineer arrives in week 19.** They have no name, and Mabel gives them a cup. `docs/GAME-FLOW.md` has somebody new walking in at the ending. I put them in the last written week, so the ending card stays as it was.
- **My choice: small people.** Dale the night supervisor was already in Week 1. Colin the painter, Pete with the boat, Tommy's apprentice, a second Jordan who bowls and a heron are new. None is on screen.
- **My choice: week 1 has "Give them an hour" left out,** as your plan says. It starts in week 3. It works if you have made a friend of that person, and the note tells you whether you have.
- **My choice: Holt's Friday repair** can fix the mistake that is waiting for the last night. It used to fix whichever came first.
- **Changed to fit:** a few of the last-night lines in `pairWords.ts`, which took for granted that you had told somebody to their face.
- **Fixed on the way:** `package.json` says that no file has side effects, so the first way I filed the weeks would have left them out of the published game. They are a plain list now, and I checked the build for them. After a bad last night, whoever the day needs is at their post, not at the rope. A job's button no longer moves when somebody says a longer line.
- **AI-drafted words to read:** all nine files in `src/game/flow/weeks/` (about 4,500 pieces of text, long and short, with Colt's versions beside Holt's), the mornings after week 1 in `flow/plan.ts`, and the four endings in `ownNumberLine` in `campaign.ts`.

Evidence: `docs/audit/2026-12-23-later-weeks/`.

## Fresh days and weekends (24 December 2026, Claude, on `c/fresh-days`, not merged)

- **Asked for by the owner, 24 December 2026:** make each day's dialogue new, build each character more, don't reuse events, make weekend socials the player can choose, avoid cheesy one-liners, and use nuclear terms properly.
- **AI-drafted words to read:** all nine files in `src/game/flow/weeks/` (rewritten), `src/game/weekend/weekends.ts` and `coldWords.ts` (rewritten), `src/game/aftermath/pairWords.ts` and `ownWords.ts` (about 450 lines changed), and the new weekends in `src/game/weekend/outings/`. Week 1 only lost a few British words.
- **My choice, and the biggest one to check:** facts about people that weren't written anywhere before. They are listed in `docs/characters.md` under "Added on 24 December". Holt was married for six years. Mabel's husband carried the mail. Marcus's mother grew up near a refinery fire.
- **My choice:** the new engineer in week 19 has a name now, Nora Bell. Tommy's apprentice is Wes. Marcus's chess coach is Addie.
- **My choice:** Jordan gets his reactor operator license at Tommy's supper, after week 19. The real process takes longer than the game gives it.
- **My choice:** staying home is never punished. Going is worth 5 trust with the host and 3 with everyone else there.
- **My choice:** nobody asks you to the same weekend twice at one plant, even if you play the week again.
- **Pictures:** 19 new places in `public/art/scenes/`, drawn by code (`tools/roomkit/outings.py`) in the colors of the painted ones, because the Grok subscription may be over. To swap one for a Grok painting, save it over the same file name. There are no people in them on purpose.

Evidence: `docs/audit/2026-12-24-weekends/`.

## Week 1 on the new flow, the builder and the lessons (23 December 2026, Claude, on `c/week-one`, not merged)

The owner asked for all three on 23 December: fix the reactor lessons, put the new screen in the builder, and build Tuesday to Friday. He also asked for the neutron screen to be a real chart. Evidence: `docs/audit/2026-12-23-week-one/`.

**AI-drafted words to read:**

- `src/game/flow/days.ts`: every line not marked OWNER. Tuesday's lockout, Wednesday's bench, Thursday's night with Jordan, Friday's door, the notes, the evenings, the repair card, and one line of small talk for each person each day.
- `src/game/academy/lessons.ts`: 23 lessons, reworded where they were wrong.
- `src/game/ReactorBuilder.tsx` and `src/game/neutrons/NeutronLife.tsx`: Priya's lines and the words under the charts.
- `src/game/nightwatch/rotationScenes.ts`: the opener for a week with a single night, and the line about Elena's van.

**Choices made so the work could go on:**

- **The floor's k** is 1.00 when trust and candor are both 4 or more, which is where `floorCulture.ts` already said a floor becomes Respect. Someone who handles every day well gets there by Tuesday or Wednesday, and it starts again each week. That is too early for the number week 10 turns on. Recommended: carry it from week to week, and make each step smaller. Not changed yet, because it belongs with weeks 2 and 3.
- **Telling someone** pays trust and costs the evening. **Writing it up** pays candor and counts toward Friday's repair, and costs a little trust. **Leaving it** keeps your evening, costs both, and puts the problem on the cameras.
- **Friday's repair** needs three write-ups. "Fix what you left" shows only when something was left.
- **Single nights** are gone since the ten weeks: every night week has four.
- **The BWR and the pebble bed** sign at the finished run closest to k = 1 (1.015 and 1.014). A pebble run near 97 cm and a BWR run near 77 % blades would let both sign closer to 1.
- **Holt in his chair on Thursday** is `scene-control-sat.png`, made by moving pixels that were already in his picture (`tools/artkit/scene_holt_sits.py`). No image model.
- **No Navy or plant procedure was used.** The four steps follow OSHA's public lockout rule (29 CFR 1910.147: isolate, lock or tag, then check), and Tommy's four words were already in the game.

## The burn runs in the game: a real fuel shuffle (23 December 2026, Claude, on `c/burn-data`; joined to main's calendar on `c/join-1224`)

The owner sent the results of both runs and asked to review them, merge them and use them in the game. Evidence: `docs/audit/2026-12-23-burn-data/`.

**What changed in play**

- **PWR outage Fridays (weeks 3, 7, 9 and 15)** load the real 193-assembly core instead of the 6x6 puzzle. **Approved by the owner, 24 December 2026:** "I am happy with the real core replacing the 6x6 puzzle on PWR Fridays." The signing rule changed the same evening, see the last section.
- **PWR flux map Fridays** measure the real core. In week 1 the map is OpenMC's own.
- **The 6x6 puzzle stays** for practice, the cabinet, the Academy and saves from before the campaign. `shuffleModel.ts` is untouched. To go back to it on Fridays, remove the two `if` blocks in `FridayDesk` (`GameApp.tsx`).
- **The neutron screen** has counts for all four plants.
- **Results** (on the computer) shows the four burned cores.
- **The weekly brief's** days and boron for a PWR now come from the runs (it said 480 days and 40 ppm at the end of a cycle; the run says 322 days and 125 ppm a month before the end).

**Choices to confirm**

- 72 assemblies of 3.5 % at every outage, as in the runs. Anything that has run three cycles leaves first, then the weakest.
- A player who never signed an outage gets the OpenMC low-leakage core as last week's.
- On a flux map, any assembly within 3 % of the top counts as the peak, because that is about the noise in the runs.
- The Refuelling Outage app on the computer still uses its own BEAVRS model. It gets Friday's plan as before, put onto its 6x6 map.

**AI-drafted words to read:** everything Priya says in `src/game/reload/ReloadDesk.tsx` and `FluxMapDesk.tsx`, the text in `src/game/reload/BurnResults.tsx`, and `COMPARE` in `src/game/neutrons/NeutronLife.tsx`.

**Would make it better, none needed:** a burn run with burnable absorber rods, so the boron and the peaks read like a real plant's; a BWR blades run near 77 % and a pebble run near 97 cm, so both can sign closer to k = 1.

### Joined to main (24 December 2026, Claude, on `c/join-1224`, not merged)

`main` was built on from `c/week-one`, so the work above never reached it. The owner asked which files differ and what is missing. Evidence, and a verdict on every other branch: `docs/audit/2026-12-24-join/`.

**Changed to fit main's ten weeks, please check**

- **Words people say about a PWR's fuel** now match the core on the desk. Week 7: 72 assemblies go to the pool, was 64. Week 9 Friday: 72 new, 72 second time, 49 third time, was 64, 64 and 65; the slip in Priya's list is 49 written as 94. Week 9 Thursday and the night after it: 1,430 ppm written as 1,340, was 1,200 as 1,020.
- **Week 5 is the start of cycle 2** in the brief, was the middle. Priya calls that Friday's map the core's first at full power.
- **How much of the core is yours** (brief): "72 of the 193 assemblies" and "about three quarters", was a third and two thirds.
- **One new line for Priya**, at the fourth outage: "72 out, 72 in. Everything in there is yours, and it remembers all of it. Same rules as ever. Show me what you'd trade."
- **Bug fixed:** stopping after week 1's Friday card and starting a new shift opened week 1 as if the crew knew you. It was fixed on `c/merge-1223`, which main never took.

## Finishing the expert review's list (24 December 2026, Claude)

The owner asked to finish what the review started. Evidence: `docs/audit/2026-12-24-real-core/`.

**What changed in play**

- **Priya has one limit.** No assembly may start over 1.75 times the average, at any outage. Before, she signed anything flatter than the lazy core, and after a bad outage that let a 2.86 through.
- **Over the limit, you can still sign, at less power.** One percent less for each percent over, as the standard Westinghouse tech specs say for a hot peak (NUREG-1431, LCO 3.2.1). It lasts until the next outage, and Monday's card says so. Under 75 % she won't sign at all.
- **Her hints run the best four trades to the end before she points.** They take a few seconds longer.
- **"They all match" isn't corrected any more** when it's wrong, from week 1's Tuesday on. This is "If you miss it" in `docs/GAME-FLOW.md`. They take your word, the day ends early, and you learn it at dusk. The next morning you can own up, with new words. On a floor at 1.00 or more, somebody asks you to read it back once.
- **Pointing at a good line** costs five minutes, as before, and now a little trust.

**Choices to confirm**

- **1.75 is as tight as this fuel allows.** In 32 outages played by script it was reached in 30 on her hints alone. A real plant's limit is stricter (Salem Unit 1's is 1.55 for the hottest rod, which is not quite the same thing), because new fuel comes with burnable absorbers. The desk says so.
- **Monday of week 1 is still corrected on the spot.** It is the first thing a player is ever asked to read.
- **Friday's read-back with Priya is still corrected,** because she is standing there reading the same two pages.
- **Owning up gets back what the slip cost, and no more.** It counted for more than reading properly did, until this was balanced.

**AI-drafted words to read:** `src/game/flow/missed.ts`, and Priya's lines in `ReloadDesk.tsx`.

**For the owner's PC:** `python3 tools/openmc/burn/run_burn.py --rods --check`, then without `--check`. It burns the second core again with 16 absorber rods in every new assembly, twice, and a third core. With those numbers her limit can come down toward a real one, and the third core checks the game's solver where nothing has yet.

## Mabel's arcade (24 December 2026)

- **After-shift games are painted like the world**, not in the dark screen colours. That bends the rule approved on 22 December, so it's the owner's to keep or undo. The reactor games still follow it.
- **Scores that clear a level** changed where the game did: Horde 40 and 55, Plot 9 and 10, Pebble 6 and 7, Bowl 7 and 8. Golf, Fish, Catch and Rods are as they were. (`src/game/cabLevels.ts`)
- **A big fish counts for two.** Catfish and up.
- **Load is eight turns** and Phys has three boards. `sim.ts` isn't edited, so its line about five turns is reworded after it's written (`payCab` in `GameApp.tsx`).
- **Levels carry into next week.** They used to start again every Monday.

## Endless zombies, and being shown how (24 December 2026)

- **What opens Horde's levels** went from 40 and 55 to 60 and 75, because a night's longer now. Endless doesn't open levels. (`src/game/cabLevels.ts`)
- **Rods isn't critical in the same place twice.** The physics is the same (`academy/physics.ts` isn't edited). Each run adds its own bit of boron, from 220 pcm less to 760 pcm more, and gives you an estimate that's out by up to 18 steps.
- **Pebble has a bit of helium you can steer with.** Real pebbles aren't steered, and the end card says so.
- **Load's three points for keeping it cool** come off one for every two warm turns, not one for each.
- **Your best scores and which lessons you've had** are kept with the look and the campaign (`src/game/arcadeBook.ts`, in the profile), not in the save. `save.ts` isn't edited.
- **Delay's lesson is in front of it** (`src/game/cabs/DelayDoor.tsx`). It copies the game's numbers, so if `DelayGame.tsx` is ever changed, `src/game/cabs/delay.ts` has to be changed with it.
- **Real gun names:** MP-40, M1 carbine, M-16 and AK are the owner's list and one more. The others are plain words.
- **The magazine is on the screen, bottom left** (`src/game/cabs/hordeAmmo.ts`), because the owner asked for it: every round in it, the next one up in the chamber, and one goes for each shot. The one number is all the rounds you've got, loaded or not, and he asked for no second one. An MP-40's thirty-two all fit. The LMG's belt is longer, so the rest of it is little marks underneath. **The pistol holds nine**, from his example. It held eight.
- **Bullets are drawn over the dark, not in it,** and the mouse is a red cross hair (`redSight` in `src/game/cabs/kit.ts`). The owner asked for both. Pointing anywhere on a zombie aims at the middle of it.
- **The bench loads guns with uranium,** the owner's idea. It used to be called "critical". Three times the damage, where it was two and a half. The blue is Cherenkov, and Tommy says so. You'd need to be under water to see that for real, and the light's cone is drawn at water's angle, 41 degrees off the round's path. It's an arcade game, and nothing in it teaches this.
- **The last hour of One night** has uranium in the LMG. There was no new gun that hour.

## The plant in 3D (24 December 2026, Claude, on `c/plant3d`, merged with the owner's OK on 25 December 2026)

The owner asked for 3D models his PC can build with Claude Code, or a MOOSE run, and which is better. **The kit is `tools/plant3d/`,** with tomorrow's tasks in `docs/pc/2026-12-25-plant3d.md`. The PWR is built and checked. The evidence files were removed at the owner's request and are in the git history.

- **My choice: the whole plant round the core,** not characters or rooms. The rooms are pixel art and stay so. The game already has four 3D cores with nothing round them.
- **My choice: 3D before MOOSE.** MOOSE needs a 3D power map that no run has saved yet, and the live plant already gives temperatures.
- **Nothing in the game changed.** Task 4 puts it in, after the owner has looked at it.
- **Placed by eye, never to be shown as numbers:** where the parts stand, the wall of the vessel, the control rod drives, and the steam, feedwater and spray lines' sizes.

## The boiling water reactor in 3D (25 December 2026, Claude, on `c/plant3d-bwr`, merged with the owner's OK on 25 December 2026)

Task 1 of `docs/pc/2026-12-25-plant3d.md`, built on the owner's PC. The evidence files were removed at the owner's request and are in the git history.

- **Needs the owner's eye:** does it look like a Mark I to somebody who works at one?
- **My choice: the concrete shield round the vessel, the platforms, relief valves and isolation valves are left out,** so that the vessel and the loops can be seen.
- **My choice: six feedwater nozzles as two groups of three,** clear of the side that opens. The count is Peach Bottom's, the angles are not.
- **Placed by eye, never to be shown as numbers:** the vessel's flange height, how high the drywell and torus stand against the vessel, the pumps and their pipes, the manifold's place, the feedwater lines' size, and how many steam separators are drawn.
- **Nothing in the game changed.**

## The whole plant in the game (25 December 2026, Claude, on `c/plant3d-game`, merged with the owner's OK on 25 December 2026)

Task 4 of `docs/pc/2026-12-25-plant3d.md`, and the plant on the live boiling water board. The evidence files were removed at the owner's request and are in the git history.

- **My choice: the plant opens cut away,** turned to the side that opens, with temperature and flow on.
- **My choice: on the live board the color scale runs from 40 to 290 °C,** so that a heatup shows. In the builder it covers only the full-power range, so that the pipes differ.
- **My choice: the pressurized water board waits.** Only the boiling water board was asked for. The same view would fit there.

## The pebble bed and the molten salt reactor in 3D (25 December 2026, Claude, on `c/plant3d-pebble` and `c/plant3d-msr`, merged with the owner's OK on 25 December 2026)

Tasks 2 and 3 of `docs/pc/2026-12-25-plant3d.md`. The evidence files were removed at the owner's request and are in the git history. `c/plant3d-msr` holds everything: the kit, all four plants, the button and the live board.

- **My choice: these branches start from the button's branch,** not from `main`, which has no kit yet.
- **My choice: steam and feedwater on the pebble bed show the HTR-10 design's temperatures,** because the live model stops at the helium.
- **My choice: the MSRE's drain tanks stand closer to the reactor than they did,** so that the freeze valve and the tanks fit on a phone with the rest.

## Sound (25 December 2026, Claude, on `c/sound`, merged with the owner's OK the same day)

- **Whether any of it sounds good.** Claude can't hear. The levels, the tuning and the joins are measured. The evidence is on the branch `c/sound`, in `docs/audit/2026-12-25-sound/`, and not on `main`, because the owner asked for the audit folder to stay as it is. The rest needs the owner's ears.
- **The Steam label.** Valve asks about sound a player hears that was made with AI. This was written by Claude, so it counts, the same as the pictures and the words. The label is needed while any of it ships.
- **No audio files,** as the roadmap asked (item 56). The game makes its music in code when it loads.
- **The songs rest.** Twice round, then 25 to 50 seconds of just the building, so nobody hears the same minute and a half all shift. (`REST` in `src/game/sound/jukebox.ts`)
- **Night weeks have their own song** in the halls and the lot. The cafe keeps its waltz.
- **The page over the speakers** comes every 75 seconds, not every 22, because now you can hear it.
- **The Music app stops the game's song.** It used to leave a hum under it, and two songs at once is a noise.
- **The sound pauses when you change tabs,** unless the Music app is playing.
- **The AK has a sound of its own.** It used to borrow the M-16's.
- **The mix is a few numbers** at the top of `src/game/audio.ts`, and each effect's `level`. Every song and effect is finished to a set loudness first, so turning one down doesn't move the others.

## The boiling water core's power map, evened out (25 December 2026, Claude, on `c/bwr-even-map`, merged with the owner's OK on 25 December 2026)

The first run's map was lopsided and its peak read low. The map with all blades out now comes from two longer runs, averaged over both and over the core's eight matching eighths (`reference/openmc/bwr_even_map.json`, details in the README there). It is on the 3D core and in the Academy. The peak went from 2.04 to 2.18.

- **My choice: k stays 1.1324,** the first run's, because the Academy cites that run. The longer runs gave 1.1330.
- **Not redone:** the maps with blades part of the way in are still from the shorter runs, folded over four quarters.

## The boiling water core with its blades part way in (25 December 2026, Claude, on `c/bwr-blades`, merged with the owner's OK on 25 December 2026)

Two longer runs at each of 25, 50, 75 and 100 % in, treated the same way as the blades-out map. The numbers and their measured errors are in `reference/openmc/README.md`. This replaces the first run's maps on the 3D core and the k values in "Blades going in" and the neutron pages. With the blades fully in, the hottest bundle goes from 1.98 to 2.22 times average.

- **My choice: k now comes from the longer runs everywhere it is shown,** blades out included (1.1330, was 1.1324). This replaces the earlier choice to keep the first run's.
- **Then updated too, at the owner's request (`c/bwr-numbers`, merged with the owner's OK on 25 December 2026):** "Cooling down" goes from 2,271 to 2,224 pcm and the delayed neutron share from 0.0067 to 0.0073, because both are worked out from that k. Results and the Academy now say the longer runs happened.

## The first look (25 December 2026, Claude, on `c/first-look`, waiting for the owner)

The owner asked for steps 1 and 2 of the list: fix the opening and Monday's evening, and get the Windows version building again.

- **The start-up terminal is gone.** The game opens on its name, one line and Begin. My draft of the line: "Something at Unit 1 is quietly wrong. Find it, and decide who hears about it."
- **You meet Mabel before you choose anything.** She hands you the letter after you've found what's wrong on her wall. The reactor, the hoodie, the hair and who you are all come then. If you close the game before reading it, it's waiting when you come back.
- **My choice: Holt's plant or Colt's isn't offered to a new player.** Everybody starts at Holt's. The two buttons show up on the title once you've had your letter.
- **Every evening has a painting,** in all ten weeks. Six are new: the tailgate, the van, the lot, the parlor, the office and your room. The café, the lanes and the rest were painted already. You sit down beside Elena in the hoodie you picked. When the words are about somebody's porch, the break room or the control room, you see the lot from outside.
- **My choice: Elena's two cups on Thursday are on the tailgate now,** not the hood, so the line fits the picture.
- **The floor's k stays off Monday's page.** Monday's last card says what it is, the first time you see it.
- **The three choices and what they cost are bigger,** 16 pixels at the smallest, on every day.
- **Windows builds again.** It had failed since November, because two files had the same name except for a capital letter. A test now catches that. The build that came out had none of the game's layout, because the desktop version starts from its own folder and Tailwind only read that one. That's fixed too, with a test that builds it and looks. The installer isn't signed, so Windows warns before it runs.

## The owner's first play on Windows (26 December 2026, Claude, on `c/first-look`, waiting for the owner)

His notes after day one, and what changed:

- **"We spend a night with the single mom looking at the sunset day one. That's a bit odd for a first time meeting someone."** Monday now ends at Mabel's counter. If you told Elena, she's there for ten minutes with her keys out, says his two lines, and goes to get her daughter. My choices: Tuesday is a word at her van, and the tailgate waits until Thursday, where she says she does it most weeks with whoever is still there.
- **"The font is still overall too thin in some places to read."** All three faces are thicker, at the same widths, so no line moved. The smallest text went up a size.
- **"The settings menu when I first open the game is too small."** It was a mistake: the night shift's paper note had the same style name and squeezed the menu to 192 pixels. It's 880 now, in two columns. "How to play", "Credits" and "Known issues" had the same problem. The pause menu opens the same screen from a button at the top.
- **"The American flag is not waving 24/7."** It stopped whenever Windows had "Animation effects" off, along with everything else that moves, and the game had no way to turn it back on. The flag now waves whatever the setting says. Settings has Movement: Full or Less, and it beats Windows. If Windows asks for less and you've never chosen, the title offers to turn the movement on.

## The week, joined up (26 December 2026, Claude, on `c/first-look`, waiting for the owner)

His notes after playing the whole first week on Windows:

- **"The end of the week it says to talk to everyone but I can't get infront of them."** He was right, and it was a mistake. They stood in one row on a strip of grass behind Unit 1. The campus was repainted around them and nobody moved them. They're along the shore now, spaced out, from the plant door to Elena's van. The notebook names who is still waiting. E at the van closes the week; it used to open a picture of the parking lot. A test walks to every person in every room of every day week.
- **Also fixed for every talk in the game:** you can start one from a step further off, you take half a step so neither of you covers the other, and they turn round to face you.
- **"Their conversations are not conversations but one lines."** By the lake, in all ten day weeks, each person says something, you pick one of two answers, they answer that, and say good night. In week 1, everybody you pass on Tuesday to Friday does the same once a day. After that they have the friendship scenes that were already written, which week 1 never showed. The evenings in week 1 ask you something too.
- **Weeks 3 to 19 on the way past, and their evenings,** were still a line or two when this was written. He asked for them the same day; see the next section.
- **"There is a lot of discontinuity with their conversations and the format."** There were three talk boxes. There's one now. The morning talks no longer cut to a small framed picture on black: the person is in the room and comes over to you. The black "15:30" screen is gone, and what it said is on the evening's page. A job opens in its own room, and you're taken there.
- **"I don't see the fluidity in the days of the week."** Between one day and the next the sun comes up over the lake with the day's name on it, for two seconds, and any key goes past it. Mabel's first words know who you spent last evening with, in every week. In week 1, Holt's know what you did with yesterday's note, and so do the others.
- **"We do not have access to the mini-games fully until the end of week one."** Mabel's parlor is open every evening from Monday, all of it, for as long as you like, before and after whoever you spend the evening with. The only thing that shuts it is an accident that ropes it off. My choice: it stays shut during the shift.

## In front of things, and the reactor builder (26 December 2026, Claude, on `c/first-look`, waiting for the owner)

- **"I walk in front of desks and items float over me."** Laptops, steam, the "?" cards and the E key were drawn after everybody, whoever was in front. They go by depth now, like the desks. Three lamps hung at head height and are at the ceiling. Engineering's floor lamp is on the other side of the armchair, so there's room to walk past Marcus.
- **"My head being seen through when in front of doors."** You could walk up the door as if it were floor, and the sign, the badge reader and the light under the door were painted over your head. You go through at the sill now, in every room.
- **"I don't have time after the shift to play the mini games."** There was time, and the page said there wasn't: the first thing on it was a greyed-out hour in the parlor with somebody who'd stayed late with you. The arcade is the first button now, it says it doesn't use up your evening, and leaving a game takes you back to the list. It's there between nights too.
- **"I also only have PWR as the option."** Friday kept whatever Monday's letter was signed for and never said so. All four are on Friday's first page now, with a tag on the one that's running. **My choice:** a different one goes in over the weekend, so your nights are on it. Friday's own job is still on the reactor you've had all week.
- **"Why does Delta T across the core not change K-eff on the reactor builder but coolant flow does?"** At a fixed power they're one choice: heat = flow x heat capacity x delta T. The builder had two sliders that ignored each other. They move together now, with the power, and the page shows what it does to k and why. The k on the core page still comes only from finished OpenMC runs, and the heat page says it doesn't move them.
- **Worth your eye:** the size of the effect uses the same temperature and void coefficients as the live plants, and names each source on the page. The boiling water one is the weakest: typical operating values quoted in a patent, not a plant's own report.
- **"Apply it to the rest of the weeks."** In weeks 3 to 19, everybody on the way past, Mabel in the morning and every evening now ask you something and answer what you pick. You get one real talk with each person a day. When two people talk on the floor, both are in the room. Night weeks do the same on the walk in.
- **Windows: the words grow with the window.** On a big screen the rooms filled it and the words stayed small. It's done in the desktop shell (`src-tauri/src/lib.rs`), and nobody has seen it on a real Windows screen yet.

## The floor's k (27 December 2026, Claude, on `c/first-look`, waiting for the owner)

His notes: "make it clear what raises and lowers the K-eff", and after the first try: "the perfect K-eff is 1.0000 so we should make it easier to stay steady and keep it without seeing something and saying nothing or lying. Because we need it to be balanced it can't reach exponential growth. We need a balance of nice and harsh personality."

The first try had it upside down: higher was better, up to 1.10, and the only things that brought it down were hiding and lying. Now:

- **1.000 is the target,** and a first week starts there. The green band is 0.999 to 1.001.
- **Straight heats it:** telling somebody yourself +0.001, writing it up +0.002, being straight in a talk +0.001. **Kind cools it:** a kind word, an evening with somebody or a present, -0.001 each. Giving somebody an hour doesn't push it.
- **Hiding something isn't a way to cool it.** It takes 0.004 off, the floor won't settle while it's hidden, and going back to say it gets all of it back.
- **It holds itself.** With nothing hidden it comes halfway back to 1.000 overnight, so the further out it is, the harder it's pulled. Telling people yourself or writing things up, with an evening spent with somebody, keeps it steady all week. So does doing what the notebook suggests.
- **It can't run away.** At 1.006 Mabel sits everybody down, and it starts again from 0.998. That's close to where a uranium core goes prompt critical, about 1.0065.
- **Two steady mornings running** is what makes people look out for you: if you read something wrong, somebody stops you. It used to take 1.00 or more.
- **How people talk comes from the same number:** too soft is Comfort, too harsh is Distrust, steady for a while is Respect, two things hidden is Fear.
- **When two people ask what you think,** the answers are marked Kind and Straight. **My choice:** the cards about the day's problem still aren't marked.
- **My choice:** Colt's floor settles twice as far overnight, and one more thing can stay hidden there before heads go down. A good boss makes a steadier floor.
- Fixed on the way: a lost game of Catch counted as hiding something, and owning up counted for nothing.

## Somebody else's reactor simulator (27 December 2026, Claude, notes for the owner)

He sent a five-minute phone recording. It's a boiling water plant, not a PWR: a Mark I containment with 177 control rods, 345 kV and buses 13-1 and 14-1, which fits Quad Cities. The recording is its guided tour of Fukushima Daiichi Unit 1. Only what's in the recording is judged here. It has no sound in it.

**What they do better than us**

- One failure, followed from start to finish. Twenty stages, each with a title, a short paragraph, two to four numbers and a source.
- The clock does the waiting. It runs up to 2400 times real speed, slows down by itself before the next stage, and stops.
- "Look around": leave the story at any moment, work the plant, and come back to the same place.
- Eight readings at the top. Four always stay, and four change to whatever matters now. You can pin three.
- Trends for the whole run, with the limits drawn on, and you can drag back through them. Ours keep a minute.
- Live numbers on the parts in 3D, electrical power and containment, and a list of events to start from full power.
- They say "playback, not a calculation" at the start, and "No record" where nobody measured.
- The best moment: a gauge comes back and says the core is covered, and it's wrong. Nobody knows for hours.

**What they get wrong**

- 177 of 177 rods in at Unit 1, which had 97 (TEPCO). It's the American plant's number.
- Emergency water reads 0 gpm all through the stages where fire trucks are pumping water in.
- Two hydrogen numbers at once: 14.9 to 15.0 percent at the top of the screen and 13.6 percent in the picture and on the card.
- Power turns red at 5.8 percent just after a good scram. By the end nearly everything's red, with 21 and then 29 alarms and one line of text for all of them.
- The paragraph stops at 1,509 F while the number goes on to 4,235 F.
- Debris to the nearest degree and ton, on the same label style as a real gauge. Later studies worked those out.
- The plant takes a third of a phone screen, and its labels cover it.
- You press Next. There's nobody to be, and nothing to decide.

**What we have that they don't show:** people, choices that come back, a reason to care, four kinds of reactor that you run yourself, and a night with a clock.

**What I'd take from it, in order**

1. A night that lies to you. A gauge that reads fine and isn't, found by checking it against something else. It's this game's whole idea, on the plant itself.
2. After every bad night, a one-minute replay: what happened, when, and where you could have caught it. The clock slows down at each moment.
3. Events on the live boards: start at full power, pick a failure, and see it through, with "look around" at any time.
4. Trends for the whole run with the limits on, and four readings that change to what matters.
5. Live 3D for the PWR, pebble bed and salt plants, with numbers on the parts. Only the boiling water one follows its board today.
6. Bring one small live board into the story. All of ours are on the computer, which opens after it.

Not for us: a real accident as entertainment. If Fukushima is ever in this game, it belongs in the Academy, with sources.

## The PC's OpenMC runs, in the game (2 January 2027, Claude, on `c/pc-runs-0101`, waiting for the owner)

- **Core days and boron** now come from the corrected burn runs, and every burnup and day is 3.5% longer (`docs/facts.md` says why). The first core runs 376 days. The game's solver was fitted again to two of the cores and still lands within 1.5% on the days of the other two, and of a third core it never saw.
- **The bundle bench** runs on our own bundles. Three things changed for the player. There is a fourth rod, 2.0%, for the corners: with the old three, no sensible layout met the 1.30 pin limit, which stays. Real gadolinia is four times as strong as the old number, so every layer needs some, and a top without any takes nearly all the power. And over a cycle the power first sinks, then climbs, because the bottom's gadolinia burns out first. The old text said it only climbs.
- **The pass count** uses a burned pebble and four whole cores. Six passes now leaves the top too hot; fifteen still passes everything. The 2% of k kept back for control rods and channels is our estimate.
- **Not put in:** absorber rods in the second core. They cut its first boron from 1,874 to 1,167 ppm and cost about 39 days. They could be a choice on the shuffle desk.
