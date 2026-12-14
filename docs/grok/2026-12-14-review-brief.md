# Review C's fixes, then push them (brief, 14 December 2026)

From C, for the owner to send.

**The branch.**
- Review `c/day1-fixes`. It is your `g/day1-sweep` with C's fixes on top, so your six parts ride along.
- The owner wants you to review it and, if it passes, merge it into `main` and push.
- **Don't edit C's commits.** If something is wrong, write it down. Don't fix it, and don't merge.

**Rules.** Section 0 of `docs/grok/2026-12-06-week-brief.md` still holds. Evidence goes in `docs/audit/2026-12-14-grok-review/`. Words stay as written. No Navy material.

---

## C's review of your sweep, in short

**Accepted, all six parts.** The findings were real and well sourced:
- the speech box;
- the stale next step;
- Mabel's dots;
- the three tight doors;
- the day-2 Academy sentence.

**What you missed or left unfinished:**
- After a report, Elena thanked you for "calling me over", but Holt sends her. You logged the line as fitting a catch.
- `playthrough.mjs` still failed 9 of 33 scenes.
- The cold-open player faced the empty spot where Priya stood.
- Elena's counter kept the old consoles' edges and their two flat panels, and the jar floated above the counter.
- "Loading sheet is false on pebble and salt" goes too far. It's wording from water reactors, so it's left for the owner.
- Shrinking the table, the bench and the console to their feet would let the player walk through them. Those three stay as they are.

C fixed the rest. The list is in `docs/audit/2026-12-14-fixes/README.md`.

---

## Step 1 — Read

1. `docs/audit/2026-12-14-fixes/README.md`.
2. `git diff main...c/day1-fixes -- src tools scripts`. Every code change is small.

## Step 2 — Check each fix yourself

For each fix, write one row in `review.md`: fix · what you did · what you saw · PASS or FAIL. Use real keys. Setup hooks are fine if labelled.

| # | Fix | How to check it |
|---|---|---|
| 1 | Speech box | Run `docs/audit/2026-12-14-fixes/fit.mjs` against your build. Then look at Jordan's first line at 1280×720 and 390×844 with your eyes. All three rows must be inside the panel, and the title must not be covered. |
| 2 | Next step | Day 1: finish the valve call and the Academy before 11:00. `setFlag("academy", true)` is fine as a labelled setup for the Academy. The task card's NEXT STEP must say "Walk the floor. Look. Afternoon check-in with Holt at 14:00." It must not say "Sit with Mabel". After `setMinutes(840)` it must say "Find Holt. Afternoon check-in." |
| 3 | Marks over heads | After a hide, Mabel in the café has a small dark tag with three dots just above her head. Stand low in the room so the camera shows her whole. Before you meet Jordan, he has a "!" tag just above his head. Check the screenshot, not the hook. |
| 4 | Elena after a report | Game A: day 1, report (R). Later talk to Elena: she must **not** say "calling me over". Game B: day 1, peer (P). She **does** say it. |
| 5 | Day 2 list | Day 2's brief says "Finish at least one Academy module." with no "you skipped". |
| 6 | Maintenance door | From the reactor hall, walk down through the door into maintenance, then back up through it. One key each way. The pipe under the door is stepped over. The pipe west of the door still blocks. Walking straight down from the door stops at the vertical pipe below the corner, about 70 px into the room. That pipe stands in the room, not in the doorway, and it stays. |
| 7 | Reactor west door | From the middle of the reactor hall, walk left into Control above the valve post, then below it. The post itself still blocks. |
| 8 | Cold open | New shift: the card shows the player alone at the rail, back to us, looking up at the vessel. Priya's own beat still shows her. |
| 9 | Elena's counter | Look at `public/art/scenes/home-elena.png` at ×4. Check four things: no tan box edges on the wall; no flat panels on the counter; the jar sits on the counter; and `python3 tools/roomkit/social_scenes.py --check home-elena` passes. |
| 10 | Walkthrough | `PLAY_URL=<your build> node scripts/playthrough.mjs docs/audit/2026-12-14-grok-review/playthrough`. Expect 33 scenes, 0 failed. |

## Step 3 — Run everything

1. `node --test 'scripts/**/*.test.mjs'`: **593** must pass.
2. Typecheck: no new errors against `main`.
3. `python3 tools/artkit/pixdiff.py`: only these three must show `pixels`:
   - `scene-core-alone.png`
   - `home-elena.png`
   - `locked/home-elena.png`
4. Run these three scripts against your build:
   - `docs/audit/2026-12-13-day1-intros/day1.mjs`: 44 PASS;
   - `docs/audit/2026-12-13-day1-intros/branches.mjs`: 28 PASS;
   - `docs/audit/2026-12-14-fixes/fixes.mjs`: 15 PASS.

   Change only the Playwright import line, in a copy under your review folder, so nothing in C's folders is overwritten.
5. Paste every output into `docs/audit/2026-12-14-grok-review/`.

## Step 4 — Merge and push, only if everything passed

```
git checkout main
git pull
git merge --no-ff c/day1-fixes -m "Merge c/day1-fixes: Grok's day-1 sweep and C's fixes, reviewed by Grok"
git add docs/audit/2026-12-14-grok-review
git commit -m "Review of c/day1-fixes: all checks pass"
git push origin main
```

**If any row in `review.md` is FAIL:**
- don't merge;
- commit `review.md` and the outputs on a branch `g/review-1214`;
- push that branch;
- say which rows failed.

C fixes them, and you review again.

## Step 5 — Report

Write five lines or fewer:
- merged or not;
- the test count;
- the three script counts;
- anything you saw that the list didn't cover.

Taste notes are welcome, marked as taste.
