# Fixes from C's review of Grok's day-1 sweep (14 December 2026)

Branch `c/day1-fixes`, on top of Grok's `g/day1-sweep` (all six of Grok's parts are kept). The owner asked C to fix what the sweep found and what Grok missed or left unfinished, then hand the branch to Grok to review and push.

## What changed

| Fix | Where | Proof |
|---|---|---|
| The speech in a room beat now starts five rows under the title, so a three-row line (name first) ends inside the panel. On a phone, rows are 13 px (the 12 px font floor stays). Jordan's third row sat on the panel's edge; on a phone several lines ran under it. | `src/game/IntroScreens.tsx` `lineBox` | `fit.txt`: every line of every beat at three sizes ends at row 202 (desktop) or 204 (phone); the inner bottom is 206. `speech-box-1280.png`, `speech-box-390.png` |
| The next step no longer repeats the first job once the morning's jobs are done. It says "Walk the floor. Look. Afternoon check-in with Holt at 14:00." | `src/game/GameApp.tsx` (sim.ts is frozen), `src/game/uiStrings.ts` `jobsDoneEarly` | `result.txt` |
| The marks over people's heads (Mabel's dots after a hide, "!" before you've met someone, Mabel's cup) were placed from the top of the 64-row sprite frame, but the people are about 40 rows tall, so a mark floated a head and a half up, often off the top of the screen. They are now placed from each sprite's real head, on a small dark tag so the orange reads on the café's orange planks. | `src/game/pixel.ts` `drawEmote`, `src/game/render.ts` | `mark-mabel-dots.png`, `mark-jordan-bang.png` |
| Elena thanked you for "calling me over" after a report too, but after a report Holt sends her. Now only a peer-check gets the thanks; after a report she talks about her day (her existing lines, no new words). | `src/game/content.ts` | `result.txt`, `scripts/room-intro.test.mjs` |
| Day 2 asked you to "finish at least one Academy module you skipped" even if you hadn't skipped one. It now says "Finish at least one Academy module." (words removed, none added). | `src/game/week.ts` | `scripts/room-intro.test.mjs` |
| Maintenance: the pipe crossing under the north door left an 8 px gap to the reactor hall. The part under the door is now a low pipe you step over. The run west of the door and the drop below the corner stay solid. | `src/game/content.ts` (`block: false` on that `pipe_h` and `pipe_corner`) | `result.txt`, unit test |
| Reactor hall: the valve and the cabinet beside the west door had full-sprite boxes that closed the door except along the top wall. Both now stop at their feet, as the corridor lamp and the vending machine do. The valve post still stands in front of the door's centre line, so you step round it. | `src/game/content.ts` | `result.txt`, unit test |
| The cold open: the player faced the empty spot where Priya had stood. Re-baked with the player alone at the rail, back to us, looking up at the vessel. No model. The bake is now in the tool as `scene_core_alone()`. | `public/art/intro/scene-core-alone.png`, `tools/artkit/scenes.py` | `cold-open-before-after.png` (Grok's above, this below) |
| Elena's counter: the old consoles' right and left edges were still on the wall, two flat panels and their shadow were still on the counter, and the jar floated 8 px above the counter. Edges painted out with the wall beside them, the panels given the counter's grain from further along, the jar set on the counter. Pixels copied from the same picture only: still 64 colours. Locked mosaic rebuilt; `social_scenes.py --check` passes. | `public/art/scenes/home-elena.png`, `locked/home-elena.png` | `elena-grok-then-fixed.png` (Grok's above, this below) |
| The walkthrough script (`scripts/playthrough.mjs`) failed 9 of 33 scenes after the room beats came in. It now checks that Mabel and Holt are met on the way into their rooms, steers with the arrow keys toward points it reads (it never sets anything), stands at Board A and opens the named card with P, and clicks the named buttons. | `scripts/playthrough.mjs` | `playthrough-ledger.json`: 33 scenes, 0 failed |

## Not changed, on purpose

- **The break room table, the engineering bench, the Academy console in Control.** Grok's door walk allowed at most two keys, so it marked these as blocked. A person walks round them, and shrinking a table or a desk to its feet would let the player walk through its top. They stay.
- **The radiation sticker in maintenance.** Reachable from the north side and round Tommy. It stays where it is.
- **"Your loading sheet is signed"** on pebble and salt reactors. It is wording from water reactors rather than false. A neutral line that fits all four would be the owner's call; nothing is changed until then.
- **Tommy's "after yesterday" on day 1.** Dialogue; owner's call.

## Results

- `result.txt`: 15 PASS, 0 FAIL (`fixes.mjs`, real keys; setups labelled).
- `fit.txt`: 3 PASS.
- `playthrough-ledger.json`: 33 scenes at 1280 and 390 wide, 0 failed.
- Re-run on this branch: `docs/audit/2026-12-13-day1-intros/day1.mjs` 44 PASS, `branches.mjs` 28 PASS (it now waits for the talk to hand back to walking before standing at the board), `colt.mjs` 6 PASS.
- Unit tests 593 pass (589 before, plus four for these fixes). Typecheck unchanged from `main`. `pixdiff` lists only the two pictures and the locked mosaic.
