# Review of c/day1-fixes (14 December 2026)

Branch reviewed: `c/day1-fixes` at `908362a`. Not merged. Two failures: the marks (row 3), and `branches.mjs` (step 3), which is 23 PASS and 5 FAIL, not 28 PASS.

| # | Fix | What was done | What was seen | |
|---|---|---|---|---|
| 1 | Speech box | Ran the fit copy. Looked at Jordan's first line at 1280×720 and at 390×844. | Title "WHERE THE DOOR CAN HEAR." sits above three rows. All three are inside the panel. Fit: 1280 lowest row 202, 390 lowest row 204, inner bottom 206. Also 1920. | PASS |
| 2 | Next step | Day 1, valve call with R, Academy flagged as a labelled setup, then Elena. Then labelled `setMinutes(840)`. | Before 14:00 the next step is "Walk the floor. Look. Afternoon check-in with Holt at 14:00." It does not say "Sit with Mabel". After 840 it is "Find Holt. Afternoon check-in." The task card shows both. | PASS |
| 3 | Marks over heads | Hide, then stood in the café so Mabel is whole in frame. Before meeting Jordan, stood in the break room. Judged the screenshots, not the hook. | The hook is right about the glyph (dots, then "!"). The pictures are not. Mabel's dark tag with three dots sits on the brick up and to the right of her bun, with a gap of wall between the tag and her hair. Jordan's "!" sits up and to the right of his hair, on the floor tile, not on his head. `src/game/pixel.ts` `drawEmote` places the tag at `x + 8`, which hangs it off the right of the head. Shots: `fixes-rerun/mark-mabel-dots.png`, `fixes-rerun/mark-jordan-bang.png`. | FAIL |
| 4 | Elena after a report | Game A: day 1, R, then Elena. Game B: day 1, P, then Elena. | Report: "How are you holding up? First days are long. Have you eaten anything?" No "calling me over". Peer: "Thank you for calling me over on that valve. You asked before you were". | PASS |
| 5 | Day 2 list | `setDay(2)` and looked at the morning brief. | The card says "FINISH AT LEAST ONE ACADEMY MODULE." There is no "you skipped". | PASS |
| 6 | Maintenance door | From the hall, one Down through the south door, one Up back. Then straight down from just inside. Then left from under the door. | Down from reactor (176, 220) enters maintenance at y 38. Up returns to the reactor at y 218. Straight down stops at y 87, about 70 px into the room. Left from x 150 stops at x 135: the pipe west of the door still blocks. The fixes script also walks Up from under the door into the hall, so the low pipe is stepped over. | PASS |
| 7 | Reactor west door | From the hall, Left above the valve post and below it. Left on the post itself. | y 100 and y 145 both reach Control. On the centre line the player stops at the post, x 130. | PASS |
| 8 | Cold open | New shift, the card before the day brief. | The player is alone at the rail, back to us, looking up at the vessel. Priya is not in that frame. Her own beat still plays on the way into the hall (day-1 script). | PASS |
| 9 | Elena's counter | `public/art/scenes/home-elena.png`, and `python3 tools/roomkit/social_scenes.py --check home-elena`. | No tan box edges on the wall. No flat panels on the counter. The jar sits on the counter with the kettle, the tin, and the bowl. Check: ok. | PASS |
| 10 | Walkthrough | `PLAY_URL` pointed at the build, output in `playthrough2/`. | 33 scenes, 0 failed. Ledger: `playthrough2/ledger.json`. | PASS |

## Step 3

- `node --test 'scripts/**/*.test.mjs'`: 593 pass, 0 fail. `test.txt`.
- Typecheck against `main` (`7341e91`) and on this branch: 0 errors and 0 errors. No new errors. `tsc-main.txt`, `tsc-branch.txt`.
- `python3 tools/artkit/pixdiff.py` against `origin/main`: the only public art that differs is `scene-core-alone.png` (new), `home-elena.png` (pixels), `locked/home-elena.png` (pixels). `pixdiff-vs-main.txt`.
- `day1.mjs`: 44 PASS, 0 FAIL. `out-day1b/result.txt`.
- `branches.mjs`: 23 PASS, 5 FAIL. Not 28. `branches-solo.txt`. Ran twice, same five lines. The phone call card's Leave it button ends at y 875 on an 844-tall screen (`out-branches-solo/390-valve-card.png`). The click misses, so the hide never happens: the scene stays on the card, the residue stays open, and it is not counted as a hide.
- `fixes.mjs`: 15 PASS, 0 FAIL. `fixes-rerun/result.txt`. The mark line in that script only checks the glyph. Row 3 overrides it.

## Not on the list

Day 2's brief shows the Academy line in full. Holt's own sentence on that same card is cut off: "Holt: Tommy has a loc". Taste: the dark tag is the right mark, just parked beside the head instead of on it.
