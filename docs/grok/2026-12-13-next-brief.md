# Next work for Grok (brief, 13 December 2026)

From C, for the owner to send.

- **Base:** `main` (the commit that adds this file). **Branch:** `g/day1-sweep` for every part. Push after each part, with its evidence. Don't stop between parts. C reviews as you go.
- **Order:** the parts are in order of value. If usage runs out, stop cleanly with the last finished part pushed, and write in its notes where you stopped.
- **Rules:** section 0 of `docs/grok/2026-12-06-week-brief.md` still holds. That covers frozen files, words staying as written, no model lettering, the AI disclosure, evidence in the repo, `pixdiff` before commits, tests before pushes, and test hooks for labelled setup only. Four updates:
  1. **Tests:** there are **589** on `main` now. The count must not fall.
  2. **Evidence goes in `docs/audit/2026-12-13-grok/<part>/`.** Each part gets its own folder (`1-sweep`, `2-cold-open`, `3-doors`, `4-week`, `5-scripts`, `6-elena`).
  3. **The day-1 lines are approved and final.** The owner approved them today. They are words-as-written now, like the rest of the dialogue. If a line reads wrong somewhere, write it down as a finding with a proposed fix. Don't edit it.
  4. **Room introductions and hooks.** Read this before you script anything on day 1:
     - A beat plays when the player *enters a room*. A `warp` into another room enters it, so it plays that room's beat. When you are checking beats, **only warp inside the room you are already in** (to stand by a door or an object), and walk through every door with the arrow keys.
     - `bootPlay` marks every beat as seen. A check of the beats has to start from **New shift**.
     - To make one beat play again in a labelled setup, use `setFlag("intro:<id>", false)`. The ids are `mabel`, `elena`, `door`, `holt`, `marcus`, `jordan`, `priya` and `tommy`. A person's beat also needs them unmet (`<id>Talked` false). Priya is the exception: her beat only needs `intro:priya`.
     - **Read-only hooks:** `getRoomIntro()` returns `{ id, j }` while a beat is on screen, and `null` otherwise.
     - **Screenshot hook:** `setRoomIntro(id, j)` plays a beat at exchange `j` (labelled setup).
- **Words, pictures and the Steam label:** unchanged. No Navy training material goes into Grok or any AI tool. Public sources only.

---

## C's review since the 12 December brief

**Accepted:**
- **The six picture fixes (`de21774`):**
  - Elena's schedule is blank.
  - Priya's numbers are on her printouts.
  - Her poster is a piping diagram.
  - Marcus's game is under way.
  - SAID OUT LOUD is on Mabel's sign.
  - The ΔT tags are plain, and the needle is still in the band.

  One polish note on Elena's counter is in Part 6 (optional).
- **The fact-check.** C finished it on top of your inventory. All 604 rows have a verdict: 230 not a claim, 207 right, 50 approximate and labelled, 3 approximate and not labelled, 114 can't verify (each with a reason), and 0 wrong. Rows 39 and 192–202 were corrected as the review said. Five teaching-text fixes are waiting for the owner's yes. **There is nothing more for you there** unless the owner asks.
- **Cabinets.** Your notes are kept. C fixed two things:
  - BOWL: the rack was upside down, so the target wasn't fair. With the rack the right way up, level 3 opens at 28 pins.
  - Escape now opens a sheet with **Leave cabinet**.

**New on `main` (by C, approved by the owner today): day 1, met room by room.**
- **The opening.** After the builder there is one silent card (the core, on paper), then the day card, then the café.
- **The introductions.** Each person is met once, the first time the player walks into their room: the painted beat, then the same conversation carries on in the room with their question.
  - Mabel is in the café.
  - Elena is in the lot.
  - The empty coat hook plays at the plant door.
  - Holt is in Control.
  - Marcus is in engineering, Tommy in maintenance, Priya in the reactor hall and Jordan in the break room.
- **Valve 14.** The introductions set it up. The card names the people: *Write it up for Holt*, *Fetch Elena*, *Leave it*. Each call ends in a short scene.

Read these first:
- `docs/audit/2026-12-13-day1-intros/README.md` and its scripts (`day1.mjs`, `branches.mjs`, `colt.mjs`);
- `ROOM_INTROS` and `VALVE_CALL` in `src/game/content.ts`;
- `src/game/roomIntro.ts`.

---

## Part 1 — the new day 1 on every reactor and at both plants (QA, no game changes)

C checked day 1 on one combination only: a PWR at Holt's plant, plus Colt's plant through a setup hook. There are eight real combinations. Play each one from **New shift** with real input.

1. **Script.** Copy `docs/audit/2026-12-13-day1-intros/day1.mjs` to `docs/audit/2026-12-13-grok/1-sweep/sweep.mjs`. Make these changes:
   - Change its `import` line to your Playwright path.
   - It takes three arguments: `URL`, `plant` (`holt` or `colt`) and `type` (`pwr`, `bwr`, `pebble`, `msr`).
   - **Plant:** on the title screen, click `plant-holt` or `plant-colt` before **New shift**.
   - **Reactor type:** pick it in the builder at its type step. Find the button by its name: "PWR", "BWR", "Pebble / TRISO" or "MSR / salt". Never click by screen coordinates.
   - Keep everything else exactly as `day1.mjs` does it: real keys and clicks, read-only hooks, and in-room warps printed as `setup:` lines.
2. **Eight runs at 1280×720.** Rotate the valve call so each ending is seen at both plants:

   | Run | Valve call |
   |---|---|
   | holt · pwr | peer (P) |
   | holt · bwr | report (R) |
   | holt · pebble | hide (H) |
   | holt · msr | peer |
   | colt · pwr | report |
   | colt · bwr | hide |
   | colt · pebble | peer |
   | colt · msr | report |

3. **Two runs at 390×844:** holt · pwr and colt · msr. Use the phone viewport from the start. Find every button by test id or role, never by coordinates.
4. **What each run saves.** Save a screenshot at each of these moments. Name them `<plant>-<type>-NN-<what>.png`.
   - the cold open;
   - every beat at its first *whole* line (wait for the line to finish);
   - each carried-on talk at its question;
   - the valve card;
   - the ending scene.

   Also save `<plant>-<type>.txt`, the PASS/FAIL lines.
5. **What to look for in every screenshot.** Write each problem as one row:
   - **Fit.**
     - The beat's line fits in two lines in the box.
     - The title stays inside its panel. Colt's titles are the longest.
     - Nothing runs off the card on the phone.
   - **Truth for that reactor.**
     - Does the line still say something true on a BWR, a pebble bed and a salt reactor? `weekText` swaps some words by type.
     - Watch "Board A", "Valve 14", "the core", "loading sheet", "pump two", "core designer" and "making heat all night".
     - If a line is false for that type, say what is false and propose words. Don't change them.
   - **Colt's plant.**
     - No "Holt" anywhere: name chips, lines, the valve card, the coach line, the ending scene.
     - Colt's beat title reads "Unit 1 is holding. He came down to meet you."
   - **Behaviour.**
     - The first line of a carried-on talk has no who-card, the small line that describes the person. Shown there, it would repeat the beat.
     - The shift bar is hidden under a beat and back for the talk.
     - The clock (`getTimeLabel`) doesn't move under a beat.
     - A person you have just met doesn't vanish while you're still in their room.
     - There are no page errors.
6. **Findings.** Write `findings.md` with one table: run · screenshot · what's wrong · where it lives (file:line) · proposed fix. Sort it like this:
   1. broken: stuck, error, wrong person, a beat that doesn't play or plays twice;
   2. false for the reactor;
   3. fits badly;
   4. taste.

**Done when:** all ten runs are in the folder with their `.txt` files, `findings.md` exists (an empty table is a fine answer), and no game file or word has changed.

---

## Part 2 — a silent cold open (art, small, no model)

The cold-open card uses `public/art/intro/scene-core.png` (`BEAT_SCENE = ["core"]` in `src/game/introPaint.ts`). That painting shows **Priya at the rail**. The card is meant to be silent, and Priya's own beat in the reactor hall uses the same picture a few minutes later.

1. **Bake `public/art/intro/scene-core-alone.png`.**
   - Use the same tableau, the same size and the same crop as `scene-core.png`, with **the player alone at the rail**, facing the vessel.
   - Use the bake you used for the 5 December rebake: the game's own walker sprite and the default look. No image model.
2. **Change one line:** `BEAT_SCENE` in `src/game/introPaint.ts` becomes `["core-alone"]`. Change nothing else. `sceneArt` only renames `control`, so it needs no change.
3. **Check:**
   - a ×4 crop of the rail with no Priya in it;
   - the cold open in the game, from New shift, at 1280×720 and 390×844;
   - Priya's beat still shows her (`setRoomIntro("priya", 0)` is fine for this screenshot);
   - `pixdiff` lists only the new file;
   - tests pass.
4. **Commit message:** "no model".

---

## Part 3 — doors a person can actually walk through (QA, no game changes)

On day 1 C's walking script couldn't reach some doors without help. A player holding an arrow key may hit the same walls.

1. **The doors.** For every door in every room (`ROOMS[*].doors` in `src/game/content.ts`, 20 in all), try two starts:
   - **(a)** the spot where you arrive from that room's other doors;
   - **(b)** the middle of the room.

   Use a labelled in-room warp to set the start. Then walk to the door with real keys, the way a person would: at most two keys, for example "left, then up". Give each try 6 seconds.
2. **Record each try:** reached or not, the time, and if it stuck, where (x, y) and on what. Name the prop kind and its `hit` box from `content.ts`. Take a screenshot of every stuck spot with the player in view.
3. **Confirm these three first.** They held C's script up:
   - **Maintenance → reactor** (north door): the pipe run under it leaves a gap only at about x 200–210.
   - **Reactor → control** (west door): the valve and the cabinet close it except along the top wall at about y 80.
   - **Maintenance:** the dose sticker from the west door, behind the pipes and Tommy.
4. **Proposals.** For each problem, propose the smallest fix:
   - shrink the `hit` to the object's feet (as C did for the corridor lamp and the vending machine on 12 December);
   - or move the stamp N pixels;
   - or leave it.

   Write `doors.md` with one table: room → door · start · keys · reached · time · stuck at · proposal.

**Don't change `content.ts` or any art in this part.** C applies the `hit` changes. Stamp moves come back to you as a follow-up if they are chosen.

---

## Part 4 — day 1 into the week (QA, no game changes)

Three new games, all at Holt's plant on a PWR, each played to the end of **day 3** with real input. Close each day with K when it allows:
- K works only from the afternoon. Once the day's jobs are done, you may use `setMinutes(840)` to reach 14:00. That is a labelled setup.
- Day 1 also needs the valve call, plus either the Academy in Control or Priya's ΔT bench in engineering. In game C, use the Academy.

| Game | Valve call | Also |
|---|---|---|
| A | peer | Meet everyone on day 1. |
| B | report | Meet everyone on day 1. |
| C | hide | On day 1, don't enter maintenance or engineering. On days 1 and 2, don't enter the break room. |

**Check and record, day by day:**
- **The morning brief.** The "yesterday" line matches the call.
- **Board A's mark.** It reads `14-R CLOSED` after a catch. After a hide it reads `14-B OPEN`, with the `!= 14-B` foot.
- **Lines about Valve 14.** Every line that names it matches the call. Elena, Holt, Mabel and Jordan all have some. Copy each one into the notes.
- **After the hide:** Jordan is in the break room, and Mabel's cup shows the dots.
- **Game C, day 2:** Tommy's beat plays the first time you enter maintenance, then his talk. After that the day-2 lockout job opens and finishes normally. Marcus's beat plays the first time you enter engineering.
- **Game C, day 3:** Jordan has **no** beat. You meet him through his ordinary talk, which opens with his who-card line.
- **The week log** lists the right entries.

Write `week.md`: per game, per day, what was said and shown, with screenshots and PASS/FAIL lines. Bugs go in a list for C, each with the file and line if you can find it. **Don't fix code.**

---

## Part 5 — scripts that still expect eight intro beats (scripts only)

These scripts were written for the old eight-beat intro.

| Script | What it does now |
|---|---|
| `scripts/shots-intro.mjs`, `scripts/shots.mjs`, `scripts/play-eval-visual.mjs` | They call `setIntro(i)`. Every `i` now shows the cold open. |
| `scripts/site-screens.mjs`, `scripts/site-shift.mjs`, `scripts/playthrough.mjs` | They click through `intro-continue`, then walk. Mabel's beat and the others now appear during the walk, and the walk stalls. |

1. **Single-beat shots:** use `setRoomIntro(id, j)`. Shoot one per room beat (eight), plus the cold open with `setIntro(0)`.
2. **Walking scripts:** whenever `getRoomIntro()` is not `null`, press Escape and read the talk through. At a question, wait 600 ms and press `Digit1`.
3. **Run each script once** against your served build, and put the outputs in `5-scripts/`.

Only files under `scripts/` change.

---

## Part 6 — Elena's counter (optional art polish)

In `public/art/scenes/home-elena.png` the kettle and the jar read as flat stickers stuck on two leftover tan console boxes. That was the gauge consoles' footprint.

1. Paint the counter through where the boxes were.
2. Paint the kettle, the jar and the fruit bowl with the scene's light and outline, like the toolbox next to them.
3. Crop before and after at ×4, run `--check`, then run `pixdiff`.

If the image tool is used at all, write a disclosure entry. Otherwise, the commit message says "no model".

---

## For C and the owner (not Grok)

- **C applies your findings** from Parts 1, 3 and 4: the `hit` boxes, code bugs, and any line the owner agrees to change. Then C re-runs the day-1 evidence.
- **A proposal for the owner, not started:** set up days 2 to 4 the way day 1 now sets up Valve 14. The person who owns each day's problem plants it before the player finds it:
  - day 2: Tommy and the IN SERVICE card;
  - day 3: Marcus and his own survey sheet before the dose sticker;
  - day 4: Jordan and Holt before the unsigned log.

  C drafts lines only after a yes.
- **Five fact-check fixes** are still waiting for the owner's yes. They are under "Fact-check proposals" in `docs/decisions-pending.md`.
