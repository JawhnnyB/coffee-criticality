# Decisions pending owner review

Conservative choices made so the work could continue. Nothing here is a tuned sim number.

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
  - the ΔT trips;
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
