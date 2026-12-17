# Re-review, merge, then the next high-impact work (brief, 17 December 2026)

From C, for the owner to send.

- **Start:** `c/day1-fixes` for Part 0. Once that is merged, branch `g/week-1217` from the new `main` for Parts 1–5. Push after each part, with its evidence. Don't stop between parts.
- **Order:** the parts are in order of value. If usage runs out, stop cleanly with the last finished part pushed, and say where you stopped.
- **Rules:** section 0 of `docs/grok/2026-12-06-week-brief.md` still holds, with these additions:
  - **Tests:** 594 on `c/day1-fixes`. The count must not fall.
  - **Evidence:** in `docs/audit/2026-12-17-grok/<part>/`, one folder per part.
  - **Words stay as written,** including the approved day-1 lines. A line that reads wrong is a finding with a proposed fix.
  - **Room introductions play when you walk into a room.** A warp into another room plays that room's beat. `bootPlay` marks every beat as seen. `getRoomIntro()` reads the beat on screen. `setRoomIntro(id, j)` plays one for screenshots (labelled setup).
  - **The day clock only moves while you walk.** An end-of-day or `setMinutes` hook is fine as labelled setup once the day's jobs are done. Log every use.
  - **No Navy training material,** in any tool. Public sources only.

---

## Part 0 — re-review C's fixes, then merge (blocking)

Your review (`docs/audit/2026-12-14-grok-review/review.md`) was right on both failures. C fixed them and one more. Read `docs/audit/2026-12-17-fixes/README.md`.

1. **Marks.** After a hide, Mabel's dark tag sits centred on top of her bun. Before you meet Jordan, his "!" tag sits centred on top of his hair. Judge the screenshots, as you did.
2. **Phone card.** Run `docs/audit/2026-12-17-fixes/card.mjs` (copy it, change the Playwright import). At 390×844, 375×667, 360×740 and 414×896, all three calls must be on screen without scrolling. Then tap **Leave it** at 390×844 and see the hide scene.
3. **Day cards.**
   - Day 2's list says "MAINTENANCE WING - HANG…" with a dash, not "?".
   - On days 1–5 at 1280×720, Holt's line is clear of the line under it once it has finished typing.
   - Day 3's and day 4's long items wrap inside the card.
   - At 390×844, Holt's line sits under the picture.
   - Day 1's second item now reads "Meet them where they work. See the shoes you have to fill." These are the owner's words, from 17 December, and they fit on one line.
4. **Everything else:**
   - tests (594);
   - typecheck (no new errors);
   - `pixdiff` (no new pictures since your review);
   - `day1.mjs` (44 PASS);
   - `branches.mjs` (28 PASS);
   - `docs/audit/2026-12-14-fixes/fixes.mjs` (15 PASS);
   - `fit.mjs` (3 PASS);
   - `scripts/playthrough.mjs` (33 scenes, 0 failed).
5. **Write `docs/audit/2026-12-17-grok/0-review/review.md`,** one row per check.
6. **If every row passes:**

   ```
   git checkout main
   git pull
   git merge --no-ff c/day1-fixes -m "Merge c/day1-fixes: Grok's day-1 sweep, C's fixes, Grok's review"
   git add docs/audit/2026-12-17-grok/0-review
   git commit -m "Re-review of c/day1-fixes: all checks pass"
   git push origin main
   ```

   **If any row fails:** don't merge. Push the review on `g/review-1217`, say which rows failed, and **stop**. Parts 1–5 need the merged `main`.

---

## Part 1 — the first week as a stranger (the most valuable thing you can do next)

Roadmap steps 96 and 97: read the first hour as a stranger, and make the first two hours strong. Nobody has played a whole week, start to finish, since the day-1 introductions came in.

1. **The run.** New shift at Holt's plant, PWR, at 1280×720.
   - Play day 1 through day 5 to the end of the week with real input, as a first-time player would.
   - Then start week 2 and play its day 1 until you can walk.
   - Read-only hooks are for logging only.
   - The only setup allowed is the labelled end-of-day hook or `setMinutes`, once a day's jobs are done.
2. **Log as you go:** `log.csv` with real time · game time · screen or room · what you were trying to do · what happened · friction 0–3 · the exact words on screen if they confused you.
   - 0 = smooth;
   - 1 = paused to think;
   - 2 = had to try things;
   - 3 = stuck, or would quit.
3. **Measure:**
   - screens before you first walk;
   - real time to the first choice;
   - real time per day;
   - Space or Enter presses per day;
   - how often the next step said something you couldn't act on.

   Feel audit numbers from 12 December are in `docs/audit/2026-12-12-feel/README.md`. Compare against them.
4. **Week 2, day 1:**
   - The cold open plays.
   - **No** room introductions play.
   - Mabel's talk greets you as someone coming back, not as a stranger.
   - Valve 14 is still a named card.
5. **Write `stranger.md`:**
   - the timings;
   - the friction log sorted by friction, then by how early it happens;
   - the ten things you'd fix first, each with the screen, the file and line if you can find it, and a proposed fix.

   Words stay. Propose new words, don't write them in.

**Done when:** the whole week plus week 2's day 1 is logged, with a screenshot at every friction 2 or 3, and no game file has changed.

---

## Part 2 — every introduction's picture shows what its lines talk about (art)

The owner asked which introductions feel most human. The answer was the ones with something concrete: Elena's child seat, Mabel's warm chair, Tommy's card on the pump. The pictures should carry those objects. Each line also has a camera `focus` point that pans the painting while it plays. A line about the van's child seat should land on the child seat.

1. **Audit first.** For each of the eight room beats in `ROOM_INTROS` (`src/game/content.ts`) and each exchange:
   - Take a screenshot with `setRoomIntro(id, j)` at 1280×720, after the line has finished typing.
   - Fill in `audit.md`: beat · exchange · what the line names (an object, a person, a place) · is it in the picture (yes / no / too small to read) · does the camera land on it.

   **Lines that name things:**
   - **Mabel:** the warm chair, the kettle, the cup, the door people hover by.
   - **Elena:** the van, the child seat in its back, before sunrise.
   - **The door:** the empty coat hook, the yellow hard hat on the other peg, the open door, the lit board.
   - **Holt:** Board A.
   - **Marcus:** two gauges, one under his hand and one on the wall reading lower, his pencil.
   - **Jordan:** the break room, bowling after shift.
   - **Priya:** the core, the rail.
   - **Tommy:** pump two, the IN SERVICE card on its flange, his lock.
2. **Fix the gaps that matter most.** Start with every "no" on a line the camera lands on.
   - Bake the objects into the tableaux with the same tool and look (`tools/artkit/scenes.py`). Use small painted sprites or props from the room kits, in the scene's palette.
   - No image model. If you do use the image tool, write a disclosure entry.
   - You may change **only** the `focus` and `zoom` numbers of an exchange so the camera lands on its object. Never change the words.
   - Each changed picture needs:
     - a before/after crop at ×4;
     - the exchange re-shot in the game;
     - `pixdiff`.

     Then tests.
3. **The Colt version.** If you change `scene-control.png`, change `scene-control-colt.png` the same way.

**Done when:** `audit.md` exists, every exchange whose line names a thing has that thing visible and the camera on it (or a reason why not), and the checks above are in the folder.

---

## Part 3 — the game on a phone, screen by screen (QA, no game changes)

C fixed the valve card on phones. Nobody has walked every screen at phone size.

1. **Screens:**
   - title;
   - desktop and its start bar;
   - every builder step;
   - badge;
   - cold open;
   - day card;
   - every room beat;
   - walking with the task card open and closed;
   - a talk with choices;
   - the valve card and its ending scene;
   - Academy;
   - each cabinet game;
   - the map;
   - the Esc sheet;
   - the end of a day;
   - the week review;
   - the ending.
2. **Sizes:** 390×844 and 375×667, with touch input where the game offers it.
3. **On every screen, check:**
   - horizontal overflow;
   - text under 12 px;
   - buttons under 44 px tall;
   - anything you can't reach without scrolling, or can't reach at all;
   - anything covering something else (for example, SOUND ON over the card's top line at 375×667);
   - touch controls covering what you need.
4. **Write `phone.md`:** screen · size · problem · screenshot · file and line if you can find it · proposed fix. Sort it like this:
   1. can't continue;
   2. hard to use;
   3. looks wrong.

**Done when:** every screen is listed at both sizes, even if the answer is "fine", and no game file has changed.

---

## Part 4 — the soak run (roadmap 91, shortened)

`scripts/value-week.mjs` (22 November) plays a week and samples memory. It predates the room introductions, the named valve card and the Esc sheet.

1. **Bring it up to date.** Scripts only:
   - When `getRoomIntro()` is not `null`, press Escape and read the talk through. At a question, wait 600 ms and press `Digit1`.
   - Use the `call-report` / `call-peer` / `call-hide` test ids on the valve card.
   - Write to `docs/audit/2026-12-17-grok/4-soak/` instead of the November folder.
2. **Ten runs of the full week** at 1280×720 in one browser. Rotate the valve call (report, peer, hide). Every third run, reload mid-week and use Continue.
3. **Record per run:**
   - finished or not;
   - page errors;
   - the save after Continue (same day, same flags);
   - JS heap at the start and end of each day;
   - frames over 50 ms per minute.
4. **Write `soak.md`:**
   - a table;
   - a heap-over-runs chart as a PNG made with Python;
   - a verdict: heap growth under 20% over the ten runs, no lost saves, no page errors.

   Anything worse goes to C as a finding, with the run, the day and the steps.

---

## Part 5 — a step-over plate on the maintenance pipe (optional art)

The pipe under the maintenance north door is now walked over (`block: false` on that `pipe_h` and `pipe_corner`). It would read better with a small steel step-over plate across the pipe in the doorway, as real plants have.

1. Paint it in the room kit's style at the doorway, x 144–208, y 80–96.
2. Rebuild the room's atlas the way the kit does.
3. Check it in the game at 1280×720, with the player standing on it.
4. Run `pixdiff`.

No model. Don't change any hit boxes.

---

## For C (not Grok)

C applies:
- the fixes from Parts 1, 3 and 4;
- any focus or zoom change from Part 2 that needs code;
- any line the owner agrees to change.

Days 2–4 set up the way day 1 sets up Valve 14 is still waiting for the owner's yes.
