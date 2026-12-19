# Week 2 as a returner

One Holt PWR save. Week 1 was finished honestly (valve peered, not hidden), then the same profile played week 2. The save was resumed after the play was killed; it is not two different plants. `setMinutes` is the only clock setup, and only after that day's job was done. Every use is in the log. No game file was edited. No model.

The cold open does not play on a returning week. That is on purpose (`GameApp.tsx` sends a returning week straight to the morning card). It is not scored as friction.

## Timings

Script time is real key time inside one process. A resume starts its clock over. Game time is the floor clock.

Week 1, the process that closed the week (it resumed mid-day 1, so day 1's number is not from the cold open):

| Day | Job done (game) | Close (script s) | Span from the morning card |
|---|---|---|---|
| 1 | Valve peered, Academy opened, 07:53 | 65.3 | resumed mid-day |
| 2 | Lockout, pump stays quiet, 07:39 | 159.4 | 93 s |
| 3 | Dose reported, 07:16 | 194.1 | 34 s |
| 4 | Log caught. Holt's afternoon did not open | 245.0 | 50 s |
| 5 | Flux map signed, 07:28. Ending 17:10 | 285.4 | 40 s |

Week 2 days 2–5, one process, from the break room on day 2:

| Day | Job done (game) | Close (script s) | Span |
|---|---|---|---|
| 2 | Lockout, pump stays quiet, 08:04 | 97.6 | 92 s |
| 3 | Dose reported, 07:14 | 128.4 | 30 s |
| 4 | Log caught. Holt's afternoon did not open | 184.9 | 56 s |
| 5 | Flux map signed, 07:28. Ending 17:10 | 227.3 | 42 s |

Week 2 day 1 was split across resumes (the kettle, then the hall door). The morning card, Mabel's ten tries, and the crew talks are in the first process. The Academy open and the close are in a later one. Jordan was reached on day 2 at 07:18, not on day 1.

`setMinutes(1000)` after days 1, 2, 3, and 5, both weeks. `setMinutes(900)` on day 4 after the log, both weeks, so Holt's afternoon could happen. It did not. A second `setMinutes(1000)` then closed day 4, which the rule allows once the clock is past 16:20 (`sim.ts` `canCloseShift`, day 4 is the log and (`holtAfternoon` or minutes ≥ 980)).

## What the crew remembers

Said on week 2 Monday morning, while valve, tag, dose, and log were all still open. None of them names Valve 14, the IN SERVICE tag, the dose sticker, or the unsigned log.

- Mabel, cafe, chip "E - Greet Mabel": "There you are. I kept your cup on the shelf all week. Same chair, if you want it." / "The chalk's where you left it. The wall's been waiting for you."
- Elena, then the welcome: a scene about Jordan's 02:10 gap (a story, not this player's log), then "You came back. Good. I wasn't sure, after a rotation like that." / "Eat something before you walk the floor. I mean it."
- Holt: "Welcome back. Same favour as last week: times and places." / "I read every line you wrote last week. Twice. Thank you." Then the scene about adjectives versus times and places.
- Tommy: "Look who's back. Four words, boss, before anything else." / "Good to have you back. Honestly. The shop's quieter without an engineer asking questions." Not the lock. `tommyLock` was not set, so the "your lock's still on my board" branch did not play. The hiss toast was stuck on the same chip as the greet.
- Marcus: "You're back. I checked every number I own twice over the days off. Old habit, new reason." / "Bring me the ugly number first this week too."
- Priya: "Welcome back. Your new core's already on my desk. I've read the sheet twice." / "Same deal as last week: we walk it before we sign it."

Jordan, day 2, break room, stood at 110,164, chip "E - Meet Jordan": "Hey! You're the new one. Jordan. Floor tech, bowling captain, finder of the good coffee." He had never been spoken to in week 1, so `jordanTalked` was false and he took the first-meeting branch (`content.ts` 1228), not `welcomeBack`. He does not remember the week.

## Mabel, ten times

Last time, E on Greet Mabel did not open the talk. This time it opened all ten. Her feet were about 210,150 in the cafe. Hold E, except the last, which was a tap.

| Try | Spot | Stood | Dist | Opened |
|---|---|---|---|---|
| 1 | north | 215,137 | 11 | yes |
| 2 | northwest | 215,144 | 21 | yes |
| 3 | west | 213,155 | 16 | yes |
| 4 | east | 239,152 | 14 | yes |
| 5 | northeast | 239,150 | 15 | yes |
| 6 | south, into the chair | 227,172 | 14 | yes |
| 7 | thirty south | 228,171 | 30 | yes. The chair stopped the walk. y+30 was not standable. |
| 8 | southwest | 235,171 | 18 | yes |
| 9 | southeast | 228,171 | 15 | yes |
| 10 | just north, a tap | 228,178 | 21 | yes |

No try had the chip "Greet Mabel" and then did nothing.

## Cards and the next step

Week 2 Monday card still treats a returner as new. Friction 2. Shot `w2-day1-card.png`. The painted card is still "Day 1 · First floor", "Unit 1 is holding. You are not a hero today.", "Meet them where they work. See the shoes you have to fill." (`week.ts` 33–39). `dayVariant` does not rewrite days 1–3.

Days 2–4 cards did not. Day 2: "Tommy has a lockout on pump 2A today." Day 3: "The sticker is a liar or a prayer." / "A dose sticker in Maintenance reads high." Yesterday on the card: "Yesterday the tag came down." Day 4: "A log in Control has no initials. I need to know who stood those hours. Close the day with me." The Thursday line had been rewritten: "Tomorrow is the flux map."

Day 5 card is the flux map: "Measure the core you built." / "Holt: Flux map today. Find where the power actually peaks, and tell Priya before she tells you." / "Reactor hall — the flux map desk. The detectors are in." The HUD next step, the same minute, was still "Reactor hall — fuel shuffle desk. Program the core." Friction 2. Week 1's Friday card was already the flux map, and its HUD already named the reactor hall (friction 1 there, because that script did not yet call a flux-map week a defect).

The desk chip on week 2 Friday was "E - Fuel shuffle desk" while the screen that opened was the flux map, and it signed. Priya was not at the desk. Signing moves her to the reactor hall (`week.ts` 354–356). The next step became "Close the week with Holt." The shift still closed. Day 5's close rule is only `shuffleDone` (`sim.ts` 1913).

Ending card, both weeks, 17:10 on the lot: "THE FLOOR HOLDS. Mabel, Holt, Elena, Jordan, Tommy, Marcus and Priya came down to the shore after shift. Nobody makes a speech. Mabel hands you a cup."

Week 2 builder, fifth continue, friction 2. The same screen as week 1: the verdict that matches "Creeping down" / a k under 1 (`nuclearLab.ts` 541). Words not changed.

## Friction, game only

Sorted high to low. Door misses and "week 2 never started" were the route in the play script (a door rect, a brief still up, the kettle). They are in `log.csv` under the resume sessions. They are not the game.

| Friction | Where | What |
|---|---|---|
| 2 | Week 2 day 1 card | Talks to a returner as someone new. |
| 2 | Week 2 Friday HUD | Card says flux map. Next step says fuel shuffle desk. |
| 2 | Friday desk chip | "Fuel shuffle desk" on the flux map. |
| 2 | Builder continue 5, both weeks | Creeping-down / OpenMC verdict. |
| 2 | Day 4, both weeks | Holt's afternoon never opened. The day closed anyway. |
| 2 | Dose sticker, week 1 | Chip named Tommy while the task was the sticker. The east approach still reported it. |
| 1 | Days 2–5 cards | Read. They do not call you new. Day 3 remembers "the tag came down." |
| 1 | LOTOTO | The hunt is a picture. The pump stays quiet. Both weeks. |
| 0 | Mabel, ten tries | Every one opened. |
| 0 | Cold open, week 2 | Skipped. On purpose. |

## Ten fixes

Words stay as written. A line below is a proposal, not a rewrite. `sim.ts` is frozen, so two of these belong in `GameApp.tsx` after the sim has spoken.

1. Monday's card. `src/game/week.ts` 33–39. `dayVariant` in `src/game/campaign.ts` 383 rewrites Friday and Thursday's "tomorrow" line only. Proposed: a returner day 1 that does not say "First floor", "not a hero", or "shoes you have to fill." The owner's words.

2. Friday's next step. `src/game/sim.ts` 728–729 sets "Reactor hall — fuel shuffle desk. Program the core." whenever day 5 and the map is unsigned. Proposed: in `GameApp.tsx`, after `refreshObjective`, the same kind of override as the jobs-done-early line at 1138. If this Friday is a flux map (`refuel/byType.ts` `fridayJob`), say the card's line, "Reactor hall — the flux map desk."

3. The desk's chip. `src/game/sim.ts` 1132 returns "Fuel shuffle desk" for every day ≥ 5. Proposed: in `GameApp.tsx`, when that interact is the shuffle and the Friday job is a flux map, the chip says "Flux map desk."

4. Who counts as new. `src/game/content.ts` 826–829. `welcomeBack` runs only if you have already talked, it is day 1, and valve, tag, dose, and log are all still "open." Jordan at 1228 says "Hey! You're the new one" when `jordanTalked` is false. Proposed: a returning week should not take the first-meeting branch, and the cup line should not vanish the moment Monday's valve is peered. The cup line did play, at the start of the week, while everything was still open. The owner's words if the sentences change. The gate is the code.

5. The dose sticker. `src/game/content.ts` 1798, rect `t(14, 8, 1, 1)`, beside Tommy. The west door is 1773, `t(0, 6, 1, 4)`; a step west leaves the wing. `GameApp.tsx` 1087–1129 lets the person he is facing take E from the object. Proposed: a hit that includes the aisle east of the pipe, and the sticker wins when he is facing it.

6. Mabel's south side. `src/game/content.ts` 1479, chair `{x:194, y:166, w:28, h:22}`, solid. The other chair on 1477 is `block: false`. The ten talks opened, including off the chair, but the obvious stand (thirty south) is not standable. Proposed: `block: false` on that chair too. Not a fix for "E did nothing." That did not happen this time.

7. The chip and the toast. `src/game/GameApp.tsx` 3785 and 3796 both use `pixel-chip`. Tommy's greet and the hiss toast read as one line. Proposed: the toast gets its own class.

8. Holt on Board A. Morning slot `src/game/content.ts` 272 at 120,140. After the log is caught, `src/game/week.ts` 352 pins him at 112,140, inside Board A's hit. Both weeks, E at 15:11 did not open the afternoon talk (`holtAfternoon` stayed false) and the day still closed (`sim.ts` 1912, minutes ≥ 980). Proposed: stand him south of the board, clear of `{x:64, y:80, w:96, h:48}`. Whether Close should wait for him is the owner's call. The card says "Close the day with me."

9. Friday closes without the people the next step names. `src/game/sim.ts` 1913: day 5 closes on `shuffleDone` alone. Signing the map moves Priya to the reactor hall (`src/game/week.ts` 354–356) while the step says show her the map, then "Close the week with Holt," and the button is already there. Proposed: leave her at the desk until that talk, and do not offer Close on a flux-map Friday until she has agreed.

10. The builder on a returning week. Continue 5, both weeks, friction 2. The sentence is `src/game/nuclearLab.ts` 541 ("Creeping down. k is …"). `ReactorBuilder.tsx` 38 still says the desk stamps OpenMC stubs. Proposed: a returning week does not walk the design again, and does not show that verdict. The wording itself stays until the owner says otherwise.

## What was not a defect

The week 2 cold open being skipped. Mabel's E, this time, from ten spots. The pump staying quiet after the orange tag. The dose, once stood on the east side of the sticker (222,152, chip "E - Dose sticker — 40"). The flux map signing. The ending, "THE FLOOR HOLDS."
