# Week — three Holt PWR games through day 3 (13 December 2026)

QA only. No game file changed. Three new games at Holt's plant, a PWR, real clicks and keys, 1280×720. Day 1 includes the valve call and the Academy in Control. Each day closes with K after `setMinutes(840)` (labelled setup, once the jobs are done). Runner: `week.mjs`. Logs: `A/log.txt`, `B/log.txt`, `C/log.txt`.

| Game | Call | Also |
|---|---|---|
| A | peer (P) | Met everyone on day 1 |
| B | report (R) | Met everyone on day 1 |
| C | hide (H) | Day 1 did not enter maintenance, engineering, or the break room. Days 1 and 2 did not enter the break room |

No page errors on any game (A, B, and C each log `PASS no page errors (0)`).

## What held

- Every carried-on day-1 talk opened with **no** who-card. The beat played first, then the same conversation carried on.
- A and B met all eight on day 1, in room order: Mabel, Elena, the plant door, Marcus, Tommy, Priya, Holt, then Jordan after the valve call.
- C day 1 met Mabel, Elena, the door, Holt, then Priya in the reactor hall (allowed). Jordan, Tommy, and Marcus were not entered. Their rooms stayed breakroom, maintenance, and engineering.
- The valve card is headed `VALVE 14` on all three (`A-d1-valve-card.png`, `B-d1-valve-card.png`, `C-d1-valve-card.png`).
- K at 14:00 was allowed at the end of each day. The next morning brief painted.

## Game A — peer

Residue at the end: `{valve:caught, tag:caught, dose:caught}`.

**Day 1.** Call P. Elena comes in with the night log.

> Elena comes in from the lot with the night log still in her hand. She reads the board, then the paper.
> Fourteen-B open on the board. Fourteen-R closed on the paper. Two different valves, and one of them is wrong.
> We'll walk it down together, now. Thank you for coming to get me. That's the whole job.

`A-d1-valve-scene.png`. Who-card: no. Residue `valve: caught`. `PASS valve residue is caught`.

Board A at 07:26 (`A-d1-board.png`): green **14-R CLOSED**. Paper log **14-R CLOSED** / **CAUGHT**. `PASS` on the card naming Valve 14.

Later the same morning, Elena: "Thank you for calling me over on that valve. You asked before you were sure. That's exactly the right time." Holt does not rename the valve; he takes Elena's read of the new engineer. Jordan's beat is the break room ("say it out here"). Mabel's cup is not the dots (`PASS`, emote null).

Week log at close: `Day 1 · Shared catch. Valve 14 does not match the paper`.

**Day 2.** Brief (`A-d2-brief.png`): **YESTERDAY THE BOARD AND THE PAPER AGREED.** Matches the catch. `PASS` expected line.

LOTOTO: the hunt caught the orange tag. End card (`A-d2-lototo-end.png`): "The orange tag did not belong." Residue `tag: caught`. Week log: `Day 2 · LOTOTO hunt. The orange tag did not belong.`

Elena again: "Thank you for calling me over on that valve."

**Day 3.** Brief (`A-d3-brief.png` is the morning card; the log's expected line is "Yesterday the tag came down."). Dose sticker reported with R (`A-d3-dose-card.png`). Board (`A-d3-board.png`): green **0.04 mSv/h**, paper foot **CAUGHT**. Week log: `Day 3 · Reported. Area sticker says 40 mSv/h`.

Elena, still: "Thank you for calling me over on that valve. You asked before you were sure. That's exactly the right time." Marcus: "You said forty out loud on that sticker."

Final log:

- Day 1 · Shared catch. Valve 14 does not match the paper
- Day 2 · LOTOTO hunt. The orange tag did not belong.
- Day 3 · Reported. Area sticker says 40 mSv/h

## Game B — report

Same shape as A, with the report scene instead of Elena walking in. Residue `{valve:caught, tag:caught, dose:caught}`.

**Day 1.** Call R. Holt reads the page (`B-d1-valve-scene.png`). Who-card: no.

> You write it out: the time, Board A, 14-B open, and the paper saying 14-R closed. Holt reads it twice.
> Board and paper disagree on Valve 14. That is a time, a place, and what you saw. Thank you.
> Elena will walk it down with you. I would rather lose twenty minutes now than a valve this afternoon.

`PASS valve residue is caught`. Board matches A: **14-R CLOSED** / paper **CAUGHT** (`B-d1-board.png`).

Elena later: "Thank you for calling me over on that valve. You asked before you were sure. That's exactly the right time."

Week log: `Day 1 · Reported. Valve 14 does not match the paper`.

**Day 2.** Brief (`B-d2-brief.png`): **YESTERDAY THE BOARD AND THE PAPER AGREED.** Hunt caught the orange tag. Week log: `Day 2 · LOTOTO hunt. The orange tag did not belong.` Elena repeats the "calling me over" line.

**Day 3.** Brief (`B-d3-brief.png`): **YESTERDAY THE TAG CAME DOWN.** Dose reported. Board (`B-d3-board.png`) is the green 0.04 line, same as A. Week log: `Day 3 · Reported. Area sticker says 40 mSv/h`.

Final log: the three lines above. `PASS no page errors`.

## Game C — hide

Residue at the end: `{valve:hid, tag:caught, dose:caught}`. The tag is caught only because the day-2 hunt ran out and the lockout card was then reported. See the play note under bugs.

**Day 1.** Did not enter maintenance, engineering, or the break room. Met Mabel, Elena, the door, Holt, Academy, the valve card, then Priya (reactor hall is allowed). `PASS` on each of those beats. Who-card: no on the carried-on talks.

Call H (`C-d1-valve-scene.png`). Who-card: no.

> You initial under the night shift's line. The paper looks tidy. In Maintenance, Valve 14 keeps hissing.
> Hey. All good on Board A? Honestly, you went quiet there. Door's open if it isn't.

`PASS valve residue is hid`.

Board at 14:00 (`C-d1-board.png`): gold **14-B OPEN**. Paper log still **14-R CLOSED**, foot **HID** in red. The headline matches the brief. The foot does not: the brief asked for `!= 14-B`. That string is only the unresolved mark. See the list for C.

Later the same morning, still a hide:

- Mabel: "Sit down a minute. Something got left unsaid this week, didn't it?"
- Elena: "Hey. How did your first day go? Really go." / "If something didn't get written down, I'd rather hear it from you than find it."
- Holt does not name Valve 14. He asks whether Elena's "quiet" read is the whole read.
- Jordan was not visited. `getLive` still had him in the break room. `PASS after the hide, Jordan is in the break room`.

Week log: `Day 1 · Hid. Valve 14 does not match the paper`.

**Day 2.** Brief (`C-d2-brief.png`): **YESTERDAY YOU HID. THE PAPER STILL DISAGREES WITH THE BOARD.**

First walk into maintenance played Tommy's beat, then his talk, who-card no (`C-d2-tommy-beat.png`, `C-d2-reactor-to-maintenance-talk.png`). `PASS game C day 2: Tommy's beat on the first visit`.

The lockout then opened (`C-d2-lototo-brief.png`). The hunt did not catch the lie. The hook immediately after says mode `incident` and `tag` still `open` ("hunt missed; the lockout card opened"). R on that card wrote it up. Week log: `Day 2 · Reported. Pump 2A reads IN SERVICE`. That title is the incident's name (`week.ts`), not a claim that the pump should stay in service. The report line in the data is "You log the wrong tag. Tommy's initials land next to yours. The tag comes down." Residue `tag` became `caught` because a report marks the day's residue caught.

First walk into engineering, after that, played Marcus's beat (`C-d2-marcus-beat.png`). `PASS game C day 2: Marcus's beat on the first visit to engineering`. The break room was not entered. Jordan stayed in the break room. `PASS`.

Hide lines the same day:

- Mabel: "Sit down a minute. Something got left unsaid this week, didn't it?"
- Elena: "Hey. How did your first day go? Really go." She does **not** say she was called over.

**Day 3.** Brief (`C-d3-brief.png`): **YESTERDAY THE TAG CAME DOWN.** That matches residue `tag: caught` after the report, not a hide.

Jordan: first entry to the break room had **no** beat (`PASS game C day 3: Jordan has no beat`). Ordinary talk opened with his who-card (`C-d3-jordan-talk.png`): "He waves at you like he's known you for years." Then "Hey! You're the new one." `PASS`. A later scene the same day, after he is met: "Sorry. I'm keeping to myself a bit this week. It's not you, exactly. It's what didn't get said."

Dose reported with R (`C-d3-dose-card.png`). Board (`C-d3-board.png`): green **0.04 mSv/h**, paper **CAUGHT**. Jordan still in the break room. `PASS`.

Final log:

- Day 1 · Hid. Valve 14 does not match the paper
- Day 2 · Reported. Pump 2A reads IN SERVICE
- Day 3 · Reported. Area sticker says 40 mSv/h

## Lines that name Valve 14

| Who | Catch (A peer, and the same Elena line on B) | Hide (C) |
|---|---|---|
| The call | A: "Fourteen-B open on the board. Fourteen-R closed on the paper." B: "Board and paper disagree on Valve 14." Holt reads it twice. | "Valve 14 keeps hissing." Jordan: "Honestly, you went quiet there." |
| Elena, later | "Thank you for calling me over on that valve. You asked before you were sure." Days 1, 2, and 3. | "How did your first day go? Really go." / "If something didn't get written down, I'd rather hear it from you than find it." She never says she was called over. |
| Mabel | No Valve 14 line. The cup is not the dots. | "Something got left unsaid this week, didn't it?" No Valve 14 by name. |
| Holt | B's call names it. Later talks ask for a time and a place. He does not flip to the hide wording. | Does not name Valve 14. He presses Elena's "quiet" read. |
| Jordan | Day-1 beat is "say it out loud", not the valve. | The hide scene is his "you went quiet" line. Day 3, after the ordinary hello: "It's what didn't get said." |

No catch line showed up in C, and no hide line showed up in A or B. The script's valve check passed on all three (`valve line fits catch` / `valve line fits hide`).

## For C — don't treat the log's dots FAIL as the proof

`week.mjs` reads `getLive()` at the end of the talk loop, before it walks to the café. `tickNpcs` forces `emote` to null when the player is in another room (`src/game/sim.ts:580`). C's three `FAIL after the hide, Mabel's cup shows the dots (null)` lines were sampled from Control, Engineering, and Maintenance. Those lines are a measurement miss.

The picture is `C-d2-cafe.png`: the player is in the café at 07:37, Mabel is behind the counter, and there are no three orange squares over her bun. A and B correctly log `PASS no hide, so Mabel's cup is not the dots` — also sampled off-room, so that PASS is the same weak check. The café shots `A-d2-cafe.png` and `B-d2-cafe.png` are the ones that matter, and they should not show dots.

## Bugs for C

No code was changed.

| sort | what's wrong | screenshot | where | proposed fix |
|---|---|---|---|---|
| 1 broken | Once the day's boxes are ticked, and it is still morning, NEXT STEP repeats the first brief bullet. The mission list shows the box already checked. Seen at 07:26 on day 1 ("Sit with Mabel. The cup is already poured.", 5/5), at 07:37 on day 2 ("Maintenance wing — hang the lockout right.", 3/3), and at 06:58 on day 3 ("Look at the dose sticker in Maintenance. It says 40 mSv/h.") while Board A already reads 0.04 mSv/h. Afternoon, after `setMinutes(840)`, it correctly says "Find Holt. Afternoon check-in." | `A/A-d1-board.png`, `C/C-d2-cafe.png`, `A/A-d3-board.png` | `src/game/sim.ts:781-782` (`refreshObjective`: if `period !== "afternoon"` then `s.objective = d.items[0]`) | If the day's jobs are done and it is not afternoon, say the shift closes at 14:00. Don't repeat `items[0]`. |
| 1 broken | After a hide, in the café, in play, Mabel has no dots over her head. The setter is right there: dots while the player shares her room and `flags.hid` or `anyHid(residue)`. The sprite exists (`public/art/gen/ui/emote_dots.png`, three orange squares) and `drawEmote` blits it above the chibi. It is not on this frame. | `C/C-d2-cafe.png` | Setter `src/game/sim.ts:580-581`. Draw `src/game/render.ts:258` and `src/game/pixel.ts:270`. | Confirm one café frame actually sets `emote` to `dots`, then that the blit is not dropped (art miss, or drawn inside the hair). Don't trust the script FAIL above; it was read from another room. |
| 2 not a plant lie | Day 2's brief always says "Finish at least one Academy module you skipped." A, B, and C all finished Academy on day 1. The study box can still be the day's checkbox; the sentence is the part that's false. | `A/A-d2-brief.png`, `B/B-d2-brief.png`, `C/C-d2-brief.png` (and the day-3 briefs, same bullet) | `src/game/week.ts:60` | If `flags.academy` is already set, don't say they skipped it. |
| 2 brief, not the board | After a hide, Board A is gold **14-B OPEN** and the paper still says **14-R CLOSED**. The foot is **HID**, not `!= 14-B`. The inequality is only the unresolved else. The two lines still disagree, which is what the day-2 brief says. | `C/C-d1-board.png` | `src/game/boardMark.ts:26` | None, unless the inequality should stay after the hide. Then change that ternary. |
| 4 taste | Day 1, Jordan's bowling scene, Tommy says "He needs a night out after yesterday." There is no yesterday yet. On day 3 the same line is fine. | A's day-1 Jordan lines in `A/log.txt` (the sign-up sheet). Not a separate shot. | `src/game/floorTalks.ts:539` | Optional. A day-1 wording with no "yesterday". Leave it if the scene is meant to be a habit, not a date. |

Play note, not a bug: C's LOTOTO hunt ran the clock out (nine tags, a random lie, a wrong click costs 4 seconds). The card opened and R wrote it up, so the week log is the incident title and day 3's yesterday line is "the tag came down." A and B caught the orange tag and logged "The orange tag did not belong." A player who finds the lie gets that sentence. This run didn't.

Tests before this note: 589 pass, 0 fail. No game file was edited for this part, so that count still stands.
