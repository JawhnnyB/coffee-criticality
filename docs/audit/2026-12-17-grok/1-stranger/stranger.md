# The first week as a stranger (17 December 2026)

New shift, Holt's plant, PWR, 1280×720. Real keys and clicks. No warp. The day clock was only moved with `setMinutes`, and only after that day's gating job was done. Each use is in [log.csv](log.csv) as a `setup` row and below. No game file was changed. No image model.

The script died once on day 3 (a bug in the player, not the game) and was continued from the save at the maintenance door, still day 3 morning. Days 1 and 2 are the first sitting. Days 3–5 and week 2 day 1 are the continuation. The row-by-row trace is [log.csv](log.csv). Rows that would have said "week 2 never started" were the crash falling through; they are not in the csv. Page errors: 0.

## Timings

Script time, not a person reading every line. A reader would be slower. Enter was never required. Choices were the number keys.

| | |
|---|---|
| Screens before a walk is even offered | 13: title, the desktop handoff, desktop, badge, builder steps 1–5, sign, cold open, day card |
| First moment the game will accept a walk | 18.1 s, and it doesn't: Mabel's beat has the room. First step that moves is the café door at 26.3 s |
| First words I can answer | Mabel's talk, ~22 s. The choice is in that talk |
| Day 1, load to close | 144 s (clock was 08:04 when the jobs were done; close is labelled) |
| Day 2 | 91 s |
| Day 3, from the saved morning, already on site | 43 s |
| Day 4 | 50 s |
| Day 5, map signed to the week ending | 39 s |
| Week 2, desktop to the valve card | 57 s |

Space presses were not one clean counter across the save. The continuation recorded 22. Day 1's cold open is two lines, and each room beat is a few more.

## Against the 12 December feel audit

[docs/audit/2026-12-12-feel/README.md](../../../2026-12-12-feel/README.md) stopped at Holt with 45 screens before a walk, Continue below the fold on five builder steps, and the valve as a toast.

- The way in is no longer hidden. "Start shift" is on the taskbar. 13 screens, not 45, and the beat still holds the café.
- Builder Continue is on the screen at 1280×720. [f01-builder-step.png](f01-builder-step.png) is step 6 of 7. The fold bug is gone.
- The falling core is not gone. Same step: "Creeping down. k is 0.978", and the line still says OpenMC.
- Names match. The chip says Mabel, Holt, Tommy, not Quinn or Reyes.
- Valve 14 is a named card. P on Board A, standing to Holt's left, opens it. Peer plays the scene: Elena comes in with the night log. Not a toast.
- E still prefers a person. At the dose sticker the chip said Tommy while the task was still Holt. At the board, Holt's feet are on Board A's rect, so the chip is Holt until you step left. Both are below.

## Week 2, day 1

| Check | Result |
|---|---|
| Cold open | Does not play. After Sign the unit the game is already on the day card. [f13-week-2-cold-open.png](f13-week-2-cold-open.png), [week2-cold.png](week2-cold.png) |
| Room introductions | None. The café opens straight into walking. [week2-walk.png](week2-walk.png) |
| Mabel | The chip says "E - Greet Mabel", not "Meet". The stranger lines ("I always pour one extra", "I ran this floor for twenty years") were not on screen. One E while that chip was up did not open her talk. [f14-Mabel-week-2.png](f14-Mabel-week-2.png). A walk back from Control later stuck at the hall's north door, so the spoken line was not captured |
| Valve 14 | Still the named card: Fetch Elena, Write it up for Holt, Leave it. [week2-valve.png](week2-valve.png) |

The cup line ("I kept your cup on the shelf all week") cannot play after an honest week. It is gated on every residue mark still being `open`. Catching the valve, the tag, the dose and the log sets them to `caught`, so a returner who did the jobs gets the everyday day-1 line instead. That line is still a returner line ("Back already?…"), not the stranger's.

## setMinutes

| When | Call | Why |
|---|---|---|
| Day 1, jobs done, clock 08:04, canClose false | 1000 | Valve peer-checked and Academy opened. The morning cannot close on its own |
| Day 2, 07:38, lockout hung, canClose false | 1000 | Same |
| Day 3, 07:47, dose reported | 1000 | Same |
| Day 4, log already caught | 900, then 1000 | 900 to reach the afternoon for Holt. He never took the talk (below). 1000 because the day is allowed to close on the clock alone |
| Day 5, map signed, 07:28 | 1000 | Friday can close once the map is signed |

## Friction, highest first, then earliest

3. **Week 2 has no cold open.** The loading-sheet card is skipped and the day card is already up ("You know this floor"). [f13-week-2-cold-open.png](f13-week-2-cold-open.png). `src/game/GameApp.tsx` around 380–388: if the week is a return, intro mode is forced to the brief.

2. **The first unit signs a falling core, and it says OpenMC.** Step 6 of 7, Continue is visible, the verdict is "Creeping down. k is 0.978… OpenMC stubs." [f01-builder-step.png](f01-builder-step.png). Same finding as 12 December. Words not changed.

2. **The dose sticker offers Tommy.** Day 1, maintenance, task is still Holt. Standing where the sticker is, the chip is "E - Greet Tommy". [f02-standing-by-the-dose-sticker.png](f02-standing-by-the-dose-sticker.png). A person in reach beats the sticker (`GameApp.tsx` around 1087, `nearLabel.ts` `npcOverObject`).

2. **The sticker is one tile.** On day 3, at 200,135 the chip was empty. One step to the right, 221,151, it said "E - Dose sticker — 40" and E opened the card. [f08-dose-sticker.png](f08-dose-sticker.png). The job is easy to walk past.

2. **Friday's task names the wrong room, and the chip names the wrong job.** The day card says "Flux map today." The next step says the reactor hall. The desk that opens the map is in Engineering, and the chip says "E - Fuel shuffle desk" on a day when no fuel moves. Priya, who has to see it, is in the reactor after you sign. [f12-show-Priya.png](f12-show-Priya.png). `sim.ts` `interactLabel` for `shuffle` (around 1132) always says "Fuel shuffle desk" on day 5. `sim.ts` is frozen, so the proposed change is a label outside it.

2. **Day 4 closes without Holt.** The card says close the day with him. He stands at the back of Control (230, 210) while the unsigned log is the board. E there is the paper, not Holt. [f11-afternoon-Holt.png](f11-afternoon-Holt.png). `canCloseShift` (`sim.ts` around 1912) treats 16:20 as enough even when `holtAfternoon` is false, so the talk is skippable. The 1000-minute setup used that.

2. **Week 2, E on "Greet Mabel" did not open the talk.** The chip was right. The box never came. [f14-Mabel-week-2.png](f14-Mabel-week-2.png). Could be the key not landing. Worth a second look before calling it a game bug. The stranger greeting was not what was on offer.

2. **The lockout is a picture with a clock.** "Catch it in the picture." The orange tag was findable and the pump stayed quiet. [f03-LOTOTO-board.png](f03-LOTOTO-board.png), [f04-lockout-result.png](f04-lockout-result.png). Not a wall. A first try without knowing orange-means-SVC would burn the clock.

1. **Board A and Holt share a rect.** Holt's post is x 120, y 140, on the bottom of Board A. P while the chip says Holt peer-checks Holt and does not open the valve. Stepping to the left of the board (chip "E - Board A") opened the card on the first P. Not shot this run; the earlier miss is why the step exists.

1. **Day card.** Holt's line is in the page. The job list is painted, including "You have seen their faces" before any of them have been met. Owner's words. Not changed. [day-card.png](day-card.png).

0. **The rest of the floor.** Lot, plant door, engineering, maintenance, reactor, control, all by walking. Day 2 hunt, day 3 report, day 4 log, day 5 flux map (three misses or the peak, then Sign), dusk, the week ending, and week 2's valve card. Corridor north door is x 160, not 192.

## Ten to fix first

Words stay. These are proposed lines, not edits.

1. **Week 2 cold open, the day card.** `src/game/GameApp.tsx` around 380–388. Stop forcing intro → brief for a returning crew. Room intros are already off (`roomIntro.ts` `roomIntroDue`, the returning flag). Let the loading-sheet card play, then the day card.
2. **Mabel's cup line never plays after an honest week.** `src/game/content.ts` around 828. `welcomeBack` requires every mark `open`. Catching sets `caught`. Proposed gate: not `hid`, instead of all `open`. Proposed line, already written: "There you are. I kept your cup on the shelf all week. Same chair, if you want it."
3. **Builder verdict.** The step that says "Creeping down. k is 0.978" and "OpenMC stubs." Proposed: a default that holds, and Priya doesn't name the tool. Continue can stay where it is.
4. **Sticker vs Tommy, day 1.** Maintenance, dose sticker. Don't let Tommy's reach cover the sticker, or let the sticker win when the task is not him. Proposed chip, when you are on the tile: "E - Dose sticker".
5. **Friday's room and the chip.** Day card and objective. Proposed next step: "Engineering — the flux map desk. Find the peak." Proposed chip: "E - Flux map", not "Fuel shuffle desk". Priya's line can stay; say she is in the reactor hall.
6. **Holt in the afternoon, day 4.** He is at the back of the room (`week.ts` occupancy, day 4, x 230 y 210) and the day can close without him (`sim.ts` `canCloseShift`, frozen). Proposed: he stands at Board A once the log is caught, and the close waits for that talk. Proposed chip: "E - Holt".
7. **Holt vs Board A, day 1.** Same overlap. Proposed: inside Board A's rect, the chip stays "E - Board A" until the valve is handled. P already does the right thing once the chip is the board.
8. **Dose sticker reach.** One tile at x 224, y 128. Proposed: a slightly larger reach, and the chip from the lane below it, not only from inside the tile.
9. **Lockout hunt.** The orange tag is the lesson, and it worked. Proposed caption, if it needs one: "The orange tag says SVC. It should not be on a dead pump." Not a blocker.
10. **Day 1 card, "You have seen their faces."** Painted list, owner's line. Proposed replacement, not applied: "You have not met them yet. Stand where they work."

## What went well

Mabel's beat, then her talk, then the rooms in order. Elena's peer scene on Valve 14 is the best minute of day 1. The lockout hunt is fair once you know to look for orange. The flux map signs after a few taps in the middle and does not pretend fuel moved. Week 2 remembers the crew: no room intros, the chip says Greet, and Valve 14 is still a named card.
