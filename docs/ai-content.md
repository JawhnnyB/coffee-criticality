# AI content inventory

Groundwork for a Steam disclosure. Steam stays paused. This file is not the disclosure.

Source: `docs/decisions-pending.md` on this branch, plus the git history of the files named there. Newest first. A row is here only when that file names the asset or the line set. The 11 December paragraphs (places, homes, the café evening, the ΔT plate) are on `g/week-1207` and are not in this branch's decisions file, so they are not rows.

**Tool** is who produced the shipped pixels or the lines. `Grok Imagine` means an image model drew pixels that shipped. `Grok` means Grok painted or wrote them without an image model. `Claude` means Claude drafted the lines or the code that paints the picture. `none` means the entry is a decision, not an asset.

**Owner** is what `docs/decisions-pending.md` actually says. `pending` means the file still asks for a yes. `approved` means the file records a yes. `requested` means the owner asked for the work and no later yes/no is written down.

## Every disclosure entry

| Entry in `docs/decisions-pending.md` | Rows |
|---|---|
| Night Watch, second version (23 Dec) | camera pictures and loops (Grok Imagine), repairs and words (Claude) |
| One look for the plant's screens, Radiation, Pennsylvania (22 Dec) | radiation, results, core map, core cam and region wording (Claude, pending); power maps and charts drawn in code from our own OpenMC runs |
| Page numbers, readable words, in-game browser (22 Dec) | regulation notes, source notes, diagram labels, browser wording (Claude, pending) |
| Day 1, met room by room (13 Dec) | room-intro lines, valve call and endings, Colt's versions |
| Look crops (6 Dec) | look stills |
| Engineering fixes, Look stills, quiet lot (6 Dec) | engineering desk, lot, intro rebake |
| Room pictures rebaked (5 Dec) | intro tableaux, room stills, room cards |
| Warm floors (5 Dec) | corridor and engineering floors |
| Quiet floors (5 Dec) | five rooms, replaces the 4 Dec measured pass |
| Lot, reactor hall, maintenance, parlor, break, engineering, corridor, control measured passes (4 Dec) | one row each; five of them superseded |
| Mabel's parlor, break room, engineering, corridor, control room (2 Dec) | one row each; Imagine was allowed and did not ship |
| Story plates (30 Nov) | six paintings |
| Talk faces, Gen 4 (29–30 Nov) | eight sheets and eight masters |
| Live pebble (30 Nov) | pebble teaching lines |
| Live MSR (29 Nov) | MSR teaching lines |
| Live BWR (29 Nov) | BWR teaching lines |
| Live plant (28 Nov) | PWR plant lines |
| Academy, rebuilt (28 Nov) | `curriculum.ts`, `nuclearLab.ts` |
| Scrapbook finale (28 Nov) | `FINALE` in `socialPlaces.ts` |
| Crew's places (28 Nov) | `socialPlaces.ts`, 19 code-painted scenes |
| Talk faces with feeling (28 Nov) | anime sheets, Gen 4 placeholders (later replaced) |
| Look pass, café and cast (26 Nov) | café, chibi, one night-walk line |
| Approved 26 Nov | storylines and `docs/reactor-refuelling-by-type.md` |
| Cycle exchanges (25 Nov) | `floor-talk-draft.md`, `coltVoiceCycles.ts` |
| Floor between them (25 Nov) | `docs/floor-talk-draft.md` |
| Tying the game together (25 Nov) | `docs/cohesion-draft.md` |
| Crew dialogue rewrite (24 Nov) | `docs/crew-dialogue-draft.md`, `docs/characters.md` |
| Night grade (23 Nov) | no asset |
| Crew moments (23 Nov) | `docs/crew-moments-draft.md` |
| Night Watch plates fix (21 Nov) | entry says the branch was not merged; the webp set on main is the next row |
| Night Watch cameras (20 Nov) | code cameras, and the webp plates that later landed |
| Night Watch and the Plant Monitor (20 Nov) | night-watch lines |
| Crew scenes, cabinets, outage (18 Nov) | social scenes, outage, cabinet lines |
| Text for owner review (top of the file) | early desk lines, covered by the 20 Nov standing approval |

## The table

| Asset | What it is | Tool | Date | Owner |
|---|---|---|---|---|
| `public/nightwatch/plates/`, `public/nightwatch/loops/` | Night camera pictures (17 rooms, every problem and oddity), three desk paintings, ten short loops. Generated images and video; cut to size, brightened and looped by `tools/artkit/night_plates.py`. They replace the 20 and 21 Nov plates. | Grok Imagine | 23 Dec 2026 | normal pictures approved 23 Dec; the rest requested |
| `reference/night-cameras/repairs/` | Generated pictures corrected in code: heaters, freeze valve, clearance tag, two blowers, cup, glove, and five outage pictures not in the game yet. On 24 Dec the flooded cavity's low water and dropped wrench were made again from its approved normal picture, and its loop was drawn, by `tools/artkit/night_cavity.py`. | Grok Imagine, then Claude | 23 Dec 2026 | pending |
| `src/game/nightwatch/sites.ts`, `turnover.ts`, `carryover.ts`, `nightCoach.ts`, `NightShift.tsx` | Names, descriptions and explanations of every night problem, Jordan's and Elena's new lines, the pause and coach text. | Claude | 23 Dec 2026 | rules requested 23 Dec; wording pending |
| `tools/artkit/crew_faces.py`, `public/art/ui/faces-crew/`, `public/art/ui/portraits/` | The crew's and player's faces, drawn by code from the walking sprites. No image model. | Claude | 22 Dec 2026 | look approved 22 Dec |
| `src/game/NuclearDesk.tsx` card names and colour notes | Four card names and the two notes for pebble and salt; the rod note was approved with the samples. | Claude | 22 Dec 2026 | wording pending |
| `src/game/siteText.ts` `typeLine` | Priya's plant-type line for the BWR, pebble and salt picks (her PWR line with the names swapped). | Claude | 21 Dec 2026 | approved 21 Dec (owner asked for the change) |
| `src/game/Core3D.tsx`, `kWord` in `src/game/core3dModel.ts` | Labels, one-line reactor descriptions and notes in the 3D core view on the reactor design screens. The pictures are drawn by code from OpenMC results; no image model. | Claude | 21 Dec 2026 | pending |
| `UI.jobsDoneEarly` in `src/game/uiStrings.ts` | One line of interface text: the next step once the morning's jobs are done. | Claude | 14 Dec 2026 | pending |
| `INTRO`, `ROOM_INTROS` talk lines and `VALVE_CALL` in `src/game/content.ts`; day-1 lines in `src/game/dayCoach.ts`; the day-1 block in `src/game/coltVoice.ts` | Cold-open narration, the new lines in the carried-on first talks, the valve card's labels, the three endings, the wait lines, the coach lines, Colt's versions. Kept lines from the old intro are not new. | Claude | 13 Dec 2026 | approved 13 Dec |
| `public/art/gen/stills/` Look stills, 320×180, and `reference/unused-public/art/gen/stills/` (café, control, corridor, engineering, break room, gate, the six unused 80×48 plates) | A Look is a 1:1 crop, not a scaled thumbnail. Break room padded with plaster. Lot framed on the van. | Grok | 6 Dec 2026 | pending |
| `public/art/rooms/engineering/` | Coffee ring on the fuel desk, soft oil stain, lamp pool shaped to the lamp. | Grok | 6 Dec 2026 | pending |
| Lot, maintenance deck, reactor deck, intro lot, bench, wing, core, gate pictures | Striped grass and plank grain removed. Vessel and pipes stay the code drawing. | Grok | 6 Dec 2026 | pending |
| Intro tableaux, 80×48 room stills, 48×32 room cards | Rebaked from the settled rooms. Walkers are the game's sprites. | Grok | 5 Dec 2026 | pending |
| `public/art/rooms/corridor/`, `public/art/rooms/engineering/` floors | Warmed toward the café. Hard light steps, not a soft oval. | Grok | 5 Dec 2026 | pending |
| `public/art/rooms/control/`, `corridor/`, `engineering/`, `breakroom/`, `parlor/` | Quiet floors. One calm material per room. Replaces the 4 Dec measured-pass pictures. | Grok | 5 Dec 2026 | pending |
| `public/art/rooms/gate/` | Lot measured pass, then the 6 Dec quiet lot. Leaf and stone ramps. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/reactor/` | Reactor hall measured pass. Deck takes the lake ramp. Vessel stays code. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/maintenance/` | Maintenance measured pass. Steel ramp on the deck plates. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/parlor/` | Parlor measured pass. Superseded as a picture by the 5 Dec quiet floor. Marquees kept. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/breakroom/` | Break room measured pass. Superseded as a picture by the 5 Dec quiet floor. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/engineering/` | Engineering measured pass. Superseded as a picture by the 5 Dec quiet floor, then the 6 Dec desk fixes. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/corridor/` | Corridor measured pass. Superseded as a picture by the 5 Dec quiet floor. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/control/` | Control measured pass. Superseded as a picture by the 5 Dec quiet floor. | Grok | 4 Dec 2026 | pending |
| `public/art/rooms/parlor/` from `tools/roomkit/parlor_candy.py` | Hand-painted shell and stamps. Imagine was allowed. This pass did not use it. | Grok | 2 Dec 2026 | pending |
| `public/art/rooms/breakroom/` from `tools/roomkit/breakroom_candy.py` | Hand-painted. Imagine allowed, not used. | Grok | 2 Dec 2026 | pending |
| `public/art/rooms/engineering/` from `tools/roomkit/engineering_candy.py` | Hand-painted. Imagine allowed, not used. | Grok | 2 Dec 2026 | pending |
| `public/art/rooms/corridor/` from `tools/roomkit/corridor_candy.py` | Hand-painted. Imagine allowed, not used. | Grok | 2 Dec 2026 | pending |
| `public/art/rooms/control/` from `tools/roomkit/control_candy.py` | Pass 2 used Imagine once as a reference. That picture was not shipped. Pass 3 is hand-painted. | Grok | 2 Dec 2026 | pending |
| `public/art/plates/plate-standdown.png`, `plate-regroup.png`, `plate-transfer.png`, `plate-finale.png`, `plate-finale-colt.png`, `public/art/scenes/crew-together.png` | Ending cards and the scrapbook's last page, snapped to the cast palette at 320×180. | Grok Imagine | 30 Nov 2026 | pending |
| `HTR_SCENARIOS` in `src/game/plantModel/pebbleBoard.ts`, hints and the model note in `src/game/LivePebble.tsx`, `htrAct` messages | Pebble teaching lines. | Claude | 30 Nov 2026 | pending |
| `public/art/ui/faces-gen4/{mabel,holt,elena,tommy,marcus,priya,jordan,colt}.png` | Eight talk sheets. Face boxes pasted onto the masters. | Grok Imagine | 29–30 Nov 2026 | Mabel and Holt approved; the other six were requested, not separately signed off |
| `tools/artkit/masters/{mabel,holt,elena,tommy,marcus,priya,jordan,colt}.png` | Waist-up references the sheets were pasted onto. | Grok Imagine | 29 Nov 2026 | same as the sheets |
| `MSR_SCENARIOS` in `src/game/plantModel/msrBoard.ts`, hints and the model note in `src/game/LiveMsr.tsx`, `msrAct` messages | MSR teaching lines. | Claude | 29 Nov 2026 | pending |
| `BWR_SCENARIOS` in `src/game/plantModel/bwrBoard.ts`, hints and the model note in `src/game/LiveBwr.tsx`, refused-action lines in `bwrAct` | BWR teaching lines. | Claude | 29 Nov 2026 | pending |
| `SCENARIOS` in `src/game/plantModel/board.ts`, the panel hints, the "What this model is" note, and the bench note in the live-plant UI | PWR teaching lines. | Claude | 28 Nov 2026 | pending |
| `src/game/academy/curriculum.ts` | 15 topics, 20 predict questions, 5 floor scenarios, 15 Priya lines. | Claude | 28 Nov 2026 | pending (approximations were accepted the same day; the text itself is still marked for approval) |
| `src/game/nuclearLab.ts` term lessons | Prompt period, peaking names, xenon half-lives, β wording, mirrored pin. | Claude | 28 Nov 2026 | pending |
| `FINALE` in `src/game/socialPlaces.ts` | Scrapbook last-page lines. | Claude | 28 Nov 2026 | pending |
| `MEMORIES`, `HOMES`, crew-page lines, and `nextHint` in `src/game/socialPlaces.ts` and `src/game/social.ts` | Gift memories, home visits, invitations. | Claude | 28 Nov 2026 | pending |
| `public/art/scenes/` except `crew-together.png` | 19 paintings from `tools/roomkit/social_scenes.py`. Code, not an image model, on this branch. | Claude | 28 Nov 2026 | pending (two details still open: young Mabel's hair, Tommy's child) |
| `public/art/ui/faces/*.png` from `tools/artkit/anime_faces.py` | Anime talk faces. | Claude | 28 Nov 2026 | pending |
| `public/art/ui/faces-gen4/*.png` as first painted by `tools/artkit/gen4_faces.py` | Placeholder set. Replaced the next day by the Imagine sheets above. | Claude | 28 Nov 2026 | superseded |
| `public/art/rooms/cafe/` from `tools/roomkit/cafe_candy.py`, and `tools/artkit/chibi.py` | Café candy room and the chibi cast. | Claude | 26 Nov 2026 | requested |
| `GameApp.tsx` `startNightWalk` café toast | "Go on, love. The light will be on when you're done." | Claude | 26 Nov 2026 | pending |
| Cycle 2 and 3 storylines, and `docs/reactor-refuelling-by-type.md` | Storyline approval and the refuelling note. | Claude | 26 Nov 2026 | approved |
| `docs/floor-talk-draft.md` (28 new exchanges) and `src/game/coltVoiceCycles.ts` | Cycle exchanges and Colt's versions. | Claude | 25 Nov 2026 | storylines approved 26 Nov; line-by-line approval is not written down |
| `docs/floor-talk-draft.md` | Floor talk between the crew. | Claude | 25 Nov 2026 | pending |
| `docs/cohesion-draft.md` | Five cohesion fixes, the new lines. | Claude | 25 Nov 2026 | pending |
| `docs/crew-dialogue-draft.md`, `docs/characters.md` | Cast rewrite outside frozen `sim.ts`. | Claude | 24 Nov 2026 | pending |
| Night-grade options | A scoring question. No lines and no pictures. | none | 23 Nov 2026 | pending |
| `docs/crew-moments-draft.md` | Ten short scenes plus Jordan's introduction. | Claude | 23 Nov 2026 | pending |
| `public/nightwatch/plates/*.webp` (25 files) | Camera plates on main. `docs/grok/night-watch-plates/log.md` says each plate was image-to-image. The 21 Nov entry in `decisions-pending.md` still says that branch was not merged and that the feeds were code-only. The webp files are on this branch anyway. | Grok Imagine | 22–23 Nov 2026 | requested 20 Nov; the written entry was not updated when the files landed |
| `src/game/nightwatch/cameras.ts` | Code-drawn camera base, before the plates. The disclosure says no generated art in this pass. | Claude | 20 Nov 2026 | requested |
| `src/game/nightwatch/model.ts`, `src/game/NightWatch.tsx` | Event titles, shift log, desk lines, Elena's log line. | Claude | 20 Nov 2026 | approved (standing approval of 20 Nov) |
| `src/game/socialScenes.ts` | 21 crew scenes. | Claude | 18 Nov 2026 | approved 20 Nov |
| `src/game/OutageApp.tsx` | Outage explanation and the three verdicts. | Claude | 18 Nov 2026 | approved 20 Nov |
| `src/game/GameApp.tsx` `noteCab`, `src/game/cabLevels.ts` `LADDERS`, tier names in `src/game/social.ts` | Cabinet unlock lines and tier names. | Claude | 18 Nov 2026 | approved 20 Nov |
| Early desk lines at the top of `docs/decisions-pending.md` (`whyThermal`, `voidStep`, and the lists above the 18 Nov section) | Teaching and control copy. | Claude | 18 Nov 2026 | approved 20 Nov (the standing approval covers the earlier lists in this file) |

Physics drawings, overhead sprites, and the computed Academy diagrams are named in the story-plate entry as not touched by the image model. They are not rows.

| Claude | 21 Dec 2026 | approved 21 Dec | ΔT hold range, fuel Priya line, scale line, this-site labels, pebble ~7 MPa, loading-sheet cold open, Friday desk prompt, week-2 Day 1 and Jordan greet |
| Claude | 22 Dec 2026 | pending | Monday on the new flow: lines in `src/game/flow/monday.ts` not marked OWNER, `src/game/flow/Letter.tsx`, the week 10 laptop card and lock lines |
| Claude | 22 Dec 2026 | requested | Code-drawn close-ups in `src/game/flow/art.ts` (Mabel's wall, the valves, the handwheel, the four plants), the log stand and the shut laptop in `render.ts`. Code, not an image model |
| Claude | 22 Dec 2026 | pending | The neutron screen's words in `src/game/neutrons/` (in the game since 23 December). Its numbers are OpenMC's |
| Claude | 23 Dec 2026 | pending | Night Watch, second version: problem titles, looks, reasons and log lines in `src/game/nightwatch/sites.ts`, coach and turnover lines |
| Claude | 23 Dec 2026 | pending | The ten weekly pairs: `src/game/aftermath/pairWords.ts`, `src/game/aftermath/words.ts`, `src/game/nightwatch/handover.ts`, Colt's versions in `coltVoice.ts` |
| Claude | 23 Dec 2026 | pending | Weekends, silences and ten more accidents: `src/game/weekend/weekends.ts`, `src/game/weekend/coldWords.ts`, `src/game/aftermath/ownWords.ts`, the Monday morning lines in `pairWords.ts`, Colt's versions in `src/game/coltSpills.ts` |
| Claude | 23 Dec 2026 | requested | The ropes, signs and new floor tiles in `src/game/aftermath/rope.ts`. Code, not an image model |
| Claude | 23 Dec 2026 | pending | Ten weeks and the hard night: openers in `src/game/nightwatch/rotationScenes.ts` and Colt's version, the ending card in `src/game/campaign.ts`, one of Mabel's lines in `weekends.ts`. The jellyfish problem and its picture (`f-jelly.webp`, Grok) are gone at the owner's request |
| Claude | 23 Dec 2026 | pending | Tuesday to Friday: lines in `src/game/flow/days.ts` not marked OWNER, and the one-night opener and van line in `src/game/nightwatch/rotationScenes.ts` |
| Claude | 23 Dec 2026 | pending | 23 reactor lessons in `src/game/academy/lessons.ts`, Priya's lines in `src/game/ReactorBuilder.tsx`, and the words under the neutron charts |
| Claude | 23 Dec 2026 | requested | Code-drawn close-ups in `src/game/flow/art2.ts` (pumps, lock board, meter, lockout, door list), and `scene-control-sat.png`, which moves pixels already in Holt's picture. Code, not an image model |
| Claude | 23 Dec 2026 | pending | Weeks 3 to 19 by day: every line in `src/game/flow/weeks/`, the mornings after in `src/game/flow/plan.ts`, week 9's own-number endings in `src/game/campaign.ts`, Colt's versions beside each line |
| Claude | 23 Dec 2026 | requested | Code-drawn close-ups and job pictures in `src/game/flow/art3.ts`, and six meeting paintings (`scene-control-elena`, `scene-control-jordan`, `scene-bench-priya`, `scene-core-jordan`, `scene-threshold-holt`, `scene-threshold-colt`) that put the crew's own sprites in rooms already painted (`tools/artkit/scene_meets.py`). Code, not an image model |
| Claude | 24 Dec 2026 | pending | Weeks 3 to 19 rewritten: every line in `src/game/flow/weeks/`, the weekend stories and silences in `src/game/weekend/`, about 450 lines in `src/game/aftermath/pairWords.ts` and `ownWords.ts`, Colt's versions beside them or in `coltVoice.ts` and `coltSpills.ts` |
| Claude | 24 Dec 2026 | pending | Nineteen weekends: `src/game/weekend/outings/` |
| Grok Imagine, corrected by Claude | 24 Dec 2026 | pending | Two weekend pictures: `out-porch`, `out-league` (sources in `reference/painted/scenes/`) |
| Claude | 24 Dec 2026 | pending | The other weekend pictures, drawn by code (`tools/roomkit/outings.py`), and the motion in every painted scene (`src/game/motion/`) |
| Claude | 24 Dec 2026 | pending | The go-karts, and five pictures of race day: `tools/roomkit/karts.py`, `tools/roomkit/raceday.py`, `public/art/scenes/karts.png`, `raceday.png`, `out-track*.png` |
| Claude | 24 Dec 2026 | requested | Nineteen places in `public/art/scenes/` (`out-*.png` and `home-holt.png`), drawn by `tools/roomkit/outings.py`. Code, not an image model |
| Claude | 24 Dec 2026 | pending | The crew's walk, breathing and blinks: `tools/artkit/chibi.py`, `public/art/gen/sprites/*_move.png`. Light in the lot by the hour, and the steam at valve 14: `src/game/render.ts`, `src/game/pixel.ts` |
| Claude | 24 Dec 2026 | pending | The lot, the plant map and the van: `tools/roomkit/gate_candy.py`, `public/art/rooms/gate/candy.png`, `public/art/ui/plant-map-*.png`, `look_gate.png`. The talking mouths: `tools/artkit/crew_faces.py`, `faces-crew/*-say.png` |
| Claude | 24 Dec 2026 | pending | Seven rooms furnished again, their light, close-ups and door cards: `tools/roomkit/furnish.py`, `public/art/rooms/*/plant*.png`, `look_*.png`, `glimpse_*.png`, `reactor_plate.png`, `maintenance_plate.png`. Replaces the 2 December paintings of the same rooms. Code, not an image model |
| Claude | 24 Dec 2026 | pending | Words on the parts of the 3D plant: `tools/plant3d/plants/pwr.py`, and the page in `tools/plant3d/viewer/`. The shapes are made by code, with no image or 3D model generator. In the game on `c/plant3d-game` |
| Claude | 25 Dec 2026 | pending | Words on the parts of the 3D boiling water reactor: `tools/plant3d/plants/bwr.py`. The shapes are made by code, with no image or 3D model generator. In the game on `c/plant3d-game` |
| Claude | 25 Dec 2026 | pending | The words round the 3D plant: the button and its notes in `src/game/Core3D.tsx`, and the boiling water board's in `src/game/LivePlant3D.tsx` |
| Claude | 25 Dec 2026 | pending | Words on the parts of the 3D pebble bed and molten salt reactor: `tools/plant3d/plants/pebble.py`, `msr.py`. The shapes are made by code, with no image or 3D model generator |
| Claude | 23 Dec 2026 | pending | The core loading desk, the flux map and the burned cores: words in `src/game/reload/ReloadDesk.tsx`, `FluxMapDesk.tsx` and `BurnResults.tsx`. 24 Dec: a line for Priya at the fourth outage, and PWR fuel numbers in weeks 7 and 9 (`flow/weeks/w07.ts`, `w09.ts`, `aftermath/pairWords.ts`). Also 24 Dec: Priya's lines about her limit and reduced power, and Monday's line about it in `GameApp.tsx`. The numbers are OpenMC's, or worked out from them by `solver.ts` |
| Claude | 24 Dec 2026 | pending | What people say when you call a wrong list right, and when you own up to it: `src/game/flow/missed.ts` |
| Claude | 24 Dec 2026 | pending | Mabel's arcade: ten games in `src/game/cabs/`, every word in them (the start and end tickets, `hosts.ts`, `src/game/loadRules.ts`), and the new lines in the arcade list and on the evening card |
| Claude | 24 Dec 2026 | pending | The arcade's pictures: `tools/roomkit/cabs.py`, `public/art/cabs/`. The prize case and the small screens on the cabinets: `tools/roomkit/furnish.py`, `public/art/rooms/parlor/`. Code, not an image model |
| Claude | 24 Dec 2026 | pending | Being shown how: every step in `src/game/cabs/lessons.ts`, and Delay's practice, `src/game/cabs/delay.ts` |
| Claude | 24 Dec 2026 | pending | Endless zombies: Tommy's lines in `src/game/cabs/hosts.ts`, the prompts and end cards in `src/game/cabs/hordePlay.ts`. Its pictures (dogs, crawlers, guns, boards, coffees, the raffle, the bench) are in `tools/roomkit/cabs.py`. Code, not an image model |
| Claude | 25 Dec 2026 | pending | All the music and sound: ten songs in `src/game/sound/songs.ts`, 122 effects, eleven of them voices, in `effects.ts`, six places in `rooms.ts`. Written as code and made by the game as it loads. No recordings, no samples, no audio model. Nobody has listened to it yet |
| Claude | 25 Dec 2026 | pending | Two sentences saying the boiling water core has longer runs: the OpenMC tab in `src/game/ResultsApp.tsx`, and "This game's own OpenMC runs" in `src/game/academy/curriculum.ts` |
| Claude | 25 Dec 2026 | pending | The title picture and where the evenings happen: `title-dawn` and `eve-*` in `public/art/scenes/`, made by `tools/roomkit/evenings.py`, and their motion in `src/game/motion/scenes.ts`. Code, not an image model |
| Claude | 25 Dec 2026 | pending | New words in the first day: the line under the game's name (`src/game/uiStrings.ts` `hook`), Mabel handing you the letter and the letter itself (`src/game/flow/Letter.tsx` `LETTER`), what the floor's k is (`src/game/flow/monday.ts` `K_FIRST`, `K_SHORT`), and the picture descriptions in `src/game/flow/eveningPlaces.ts` |
| Claude | 26 Dec 2026 | pending | Mabel's counter after hours: `eve-cafe` and `eve-counter` in `public/art/scenes/`, made by `tools/roomkit/evenings.py`. Code, not an image model |
| Claude | 26 Dec 2026 | pending | New words: Monday evening at Mabel's (`src/game/flow/monday.ts` `eveningScene`, around the owner's two lines, which are unchanged), Tuesday and Thursday evenings with Elena (`src/game/flow/days.ts` `laterEvening`), and the settings screen (`src/game/uiStrings.ts`) |
| Claude | 26 Dec 2026 | pending | Thicker cuts of the three faces, made by `tools/artkit/thicker.py`. Departure Mono is Helena Zhang's, under the SIL Open Font License, and the changed one is named CC Departure |
| Claude | 26 Dec 2026 | pending | Week 1's talks: what everybody says on the way past and what you can answer, Mabel's first words about last evening, Holt's about yesterday's note (`src/game/flow/weekTalk.ts`). The owner's lines in it are marked and unchanged |
| Claude | 26 Dec 2026 | pending | Friday by the lake, all ten day weeks: your two answers, what they say to each, and good night (`src/game/flow/lakeTalk.ts`). Each week's opening line was already here |
| Claude | 26 Dec 2026 | pending | Something for you to say in each of week 1's evenings (`ask` in `src/game/flow/monday.ts` and `days.ts`) |
| Claude | 26 Dec 2026 | pending | Weeks 3 to 19: what you can answer on the way past, at Mabel's in the morning and in every evening, and what each person says back (`src/game/flow/weekAsks.ts`, more than 500 lines), what they say if you come back the same day (`weekTalk.ts` `AGAIN_LATER`), and what you see when somebody comes over to join a talk (`floorTalks.ts` `SEEN_HERE`). Two older lines moved or changed: Elena's daughter's in `weeks/w05.ts`, the badge in `weeks/w19.ts`, and Holt's passing line on week 17's Wednesday |
| Claude | 26 Dec 2026 | pending | Night weeks: what you can answer on the walk in, and four different good nights each (`src/game/weekend/weekends.ts` `NIGHT_ASKS`, `NIGHT_BYE`) |
| Claude | 26 Dec 2026 | pending | The reactor builder: the page where you pick the reactor, the heat page and "What that does to k" (`src/game/ReactorBuilder.tsx`, `src/game/heatLink.ts`), Priya opening it and what's said when you sign for a different reactor (`src/game/flow/days.ts` `whichReactor`, `SIGNED_NEXT`), and the line in the letter about picking again on Friday (`src/game/flow/Letter.tsx`) |
| Claude | 26 Dec 2026 | pending | The evening card's words about the arcade (`src/game/flow/EveningCard.tsx`, `NightWatch.tsx`) |
| Claude | 26 Dec 2026 | pending | The lamps in Control and Maintenance hung from the ceiling, and Engineering's floor lamp moved: `tools/roomkit/furnish.py`, `public/art/rooms/`. Code, not an image model |
| Claude | 27 Dec 2026 | pending | The floor's k: what each thing you did is called, the lists of what heats it, cools it and shuts it down, what to do next, how it holds 1.000, Mabel's line when it gets too hot, the Kind and Straight tags, and what the morning says about last night's number (`src/game/flow/floorMoves.ts`), and the page and messages they're on (`src/game/flow/FloorK.tsx`) |
| Claude | 27 Dec 2026 | pending | The Safety analysis screen: every case's name, story, rule in plain words, method, what it leaves out and verdict, for the PWR, BWR, salt and pebble bed (`src/game/safety/cases.ts`, `SafetyPage.tsx`), and the two lines beside its button in the builder (`src/game/ReactorBuilder.tsx`). Its numbers come from `safety/physics.ts` and OpenMC runs, not from the words |
| Claude | 31 Dec 2026 | requested | Corrections the owner asked for: spelling, and sentences whose numbers were wrong, in the Academy, codex, safety page, Radiation, NRC pages, the reactor trainer and week 5's Thursday (`docs/audit/2026-12-31-review/README.md` lists them), and one new line on the title when the browser refuses saves (`src/game/uiStrings.ts` `noSaves`) |
| Claude | 2 Jan 2027 | pending | The bundle bench's words: the fourth rod ("Lowest enrichment (2.0%)"), the paragraph at the top, and the reasons beside k∞, axial peaking and pin peaking (`src/game/refuel/bwrBundle.ts`, `RefuelDesks.tsx`). Also the middle-of-cycle and start-of-cycle lines for the BWR in the brief (`src/game/campaign.ts`) and the paragraph on the TIP trace: power sinks by mid-cycle, then climbs |
