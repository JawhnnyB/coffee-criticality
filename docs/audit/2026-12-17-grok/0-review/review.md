# Re-review of `c/day1-fixes` (17 December 2026)

Branch reviewed: `c/day1-fixes` at `c8c0f03` (parent `15b6c0a`, previous review `9d5804a`). Every row passes. Merged to `main`.

Judged from the game, not from C's screenshots. Copies of the audit scripts are in `scripts/` with only the Playwright import changed. Setup hooks used are labelled in `marks.txt`, `leave.txt`, and the `out-*` logs.

| Check | Result | Evidence |
|---|---|---|
| Marks: after a hide, Mabel's dark tag sits centred on top of her bun | PASS | `mark-mabel-verdict.png`, crop `mark-mabel-head-x3.png`. Three orange dots on a dark tag, centred over the bun, one row above the hair. Not beside the head. Hook said `dots`; the picture is the verdict. |
| Marks: before meeting Jordan, his "!" sits centred on top of his hair | PASS | `mark-jordan-verdict.png`, crop `mark-jordan-head-x3.png`. Orange bang on a dark tag, centred over the hair, one row above it. Hook said `bang`. |
| Phone card: 390×844, all three calls on screen, no scroll | PASS | `card.txt`: scroll 0, Leave it bottom 749, shift bar 810. `card-390x844.png`. `leave.txt`: Write it up 506–598, Fetch Elena 606–673, Leave it 681–749, all inside 844. |
| Phone card: 375×667, all three calls on screen, no scroll | PASS | `card.txt`: scroll 0, Leave it bottom 572, bar 633. `card-375x667.png` shows all three buttons. SOUND ON still covers the kicker ("Just C"). That is the overlap Part 3 already names. The three calls are on screen, so this row passes. |
| Phone card: 360×740, all three calls on screen, no scroll | PASS | `card.txt`: scroll 0, Leave it bottom 645, bar 706. `card-360x740.png`. |
| Phone card: 414×896, all three calls on screen, no scroll | PASS | `card.txt`: scroll 0, Leave it bottom 801, bar 862. `card-414x896.png`. |
| Phone card: tap Leave it at 390×844 and see the hide scene | PASS | `leave-hide.png`, `leave-note.txt`. Mode became dialogue. The line on screen is "You initial under the night shift's line. The paper looks tidy. In Maintenance, Valve 14 keeps hissing." That is the hide scene. `branches.mjs` then counts the same tap as a hide (residue hid). |
| Day 2 list says "MAINTENANCE WING - HANG…" with a dash, not "?" | PASS | `brief-1280-d2.png`. The item reads "MAINTENANCE WING - HANG THE LOCKOUT RIGHT. TEACHING MODEL ONLY." |
| Days 1–5 at 1280×720: Holt's line is clear of the line under it once typing finishes | PASS | `briefs.txt`. Mode stayed `brief`. Each day the line ends at row 148.5, clear of row 158. Shots `brief-1280-d1.png` through `brief-1280-d5.png`. The sentence is fully typed, with a gap above the list. |
| Day 3 and day 4 long items wrap inside the card | PASS | `brief-1280-d3.png`, `brief-1280-d4.png`. Day 3's dose line wraps at "PAPERWORK THING." Day 4's shuffle line wraps at "FUEL MAP IN YOUR HANDS." Both stay inside the panel. Same wrap on the phone card: `brief-390-d3.png`, `brief-390-d4.png`. |
| At 390×844, Holt's line sits under the picture | PASS | `brief-390-d1.png` (days 2–5 match). The line is on its own paper below the picture. `briefs.txt`: top row 220, which is under the 216-row picture. |
| Tests: 594, must not fall | PASS | `tests.txt`. 594 pass, 0 fail. |
| Typecheck: no new errors versus `main` | PASS | `tsc.txt`. Branch and `origin/main` (`7341e91`) both report 0 errors. |
| pixdiff: no new pictures since the review (`9d5804a`) | PASS | `pixdiff-public.txt`. No file under `public/` changed between `9d5804a` and `c8c0f03`. New PNGs are this review's screenshots, not game art. |
| `day1.mjs`: 44 PASS | PASS | `out-day1/result.txt`. 44 PASS, 0 FAIL. |
| `branches.mjs`: 28 PASS | PASS | `out-branches/branches.txt`. 28 PASS, 0 FAIL. Phone Leave it bottom 749, hide counted, residue hid. |
| `fixes.mjs`: 15 PASS | PASS | `out-fixes/result.txt`. 15 PASS, 0 FAIL. |
| `fit.mjs`: 3 PASS | PASS | `fit.txt`. 1280, 1920 and 390: every room-beat line ends inside the panel. |
| `scripts/playthrough.mjs`: 33 scenes, 0 failed | PASS | `out-playthrough/ledger.json`. `scenes 33 failed 0`. |

No game file was edited for this review.
