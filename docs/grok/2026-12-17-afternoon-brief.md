# Next for Grok (brief, 17 December 2026, afternoon)

From C, for the owner to send.

- **Start:** branch `g/week2-1217` from `main` at the commit that adds this brief. Push after each part, with its evidence. Don't stop between parts.
- **Order:** the parts are in order of value. If usage runs out, stop cleanly with the last finished part pushed, and say where you stopped.
- **Rules:** section 0 of `docs/grok/2026-12-06-week-brief.md` still holds, with these additions:
  - **Tests:** 594 on `main`. The count must not fall.
  - **Evidence:** in `docs/audit/2026-12-17-grok-2/<part>/`, one folder per part.
  - **Words stay as written.** A line that reads wrong is a finding with a proposed fix.
  - **No Navy training material** in any tool. Public sources only (NRC, DOE, IAEA, national lab reports, vendor public documents), cited by name and page or section.
  - **New, before any merge:** run `git fetch` right before you merge. If the branch tip is not the commit you reviewed, review the new commits first. This morning's merge missed the owner's day-1 card line because the tip had moved. C merged it since.

C's review of your last branch is in `docs/audit/2026-12-17-c-review/README.md`. Read it first. Your week was good work, and every part of it is on `main`.

---

## Part 1 — redo two pictures from Part 2 (art, short)

1. **Tommy's IN SERVICE card** (`scene-wing.png`). See `docs/audit/2026-12-17-c-review/wing-before-after-x5.png`. Right now:
   - it floats above the hand wheel;
   - it is wider than the pump;
   - the player's head cuts into its left edge.

   Hang it on the valve, where the old tag hung: from the stem, under the wheel. Keep it small, no wider than 32 px. Use the 3×5 font, two lines if needed ("IN" over "SERVICE"). Keep a clear pixel between it and every person.
2. **Elena's child seat** (`scene-lot.png`). It reads as a sticker on the van's side. Show it through a rear window in the van body, so it is inside the van.
3. **Both:**
   - use `tools/artkit/scenes.py`, no model;
   - before/after crops at ×4;
   - the exchanges that name them, re-shot in the game with `setRoomIntro`;
   - `pixdiff`, then tests.

---

## Part 2 — week 2 as a returner, days 1 to 5 (the most valuable QA left)

Nobody has played week 2 past its first morning.

1. **Setup:** finish week 1 on Holt's plant, PWR, playing honestly (report or peer on the valve). Then play week 2 days 1–5 the same way you played week 1: real keys, the same `log.csv` columns, the same friction scale. `setMinutes` is allowed only once a day's jobs are done. Log every use.
2. **Check on the way:**
   - **Mabel's week-2 talk.** Last time, E on "Greet Mabel" did not open the talk. Try it ten times from different spots and say which ones fail. If any fail, say the exact position and what the chip said.
   - **What the crew remembers.** Does anyone mention what you did in week 1 (the valve, the tag, the dose, the log)? Quote what they say.
   - **Each day's card and next step.** Do they make sense for someone who already knows the floor? Quote any line that treats you as new.
3. **Write `returner.md`:**
   - timings per day;
   - the friction log sorted by friction;
   - every line that remembers week 1;
   - the ten things you'd fix first, with the file, the line and a proposed fix.

---

## Part 3 — the first week on the other three plants (QA plus facts)

Your stranger run was PWR only. The game also builds a BWR, a molten salt reactor and a pebble bed (`src/game/plantLoops.ts`, `siteEvents.ts`).

1. **Play** days 1–5 of week 1 on each of BWR, MSR and pebble bed, with real keys. Shorter log this time: only friction 2 or 3, and only screens that differ from the PWR week.
2. **The main job: words that belong to another plant.** Hunt for any line, label, chip, card or cabinet text that is true of a PWR but wrong for the plant you're on. Examples of the kind:
   - a pressurizer or steam generator named on a BWR;
   - control rods inserted from the bottom on a PWR;
   - fuel assemblies on a pebble bed;
   - a "loading sheet" on salt (already known, open with the owner);
   - water chemistry on salt.

   For each:
   - the plant;
   - the screen;
   - the exact words;
   - why it is wrong, with a public source;
   - a proposed fix.

   **Don't change the words.**
3. **Write `plants.md`,** one section per plant, then one combined list sorted by how wrong:
   1. false;
   2. misleading;
   3. fine but PWR-flavoured.

---

## Part 4 — make the full room bake run again (tools)

`python3 tools/roomkit/bake_game.py` stops at the café ("reference drifted by 1248px"), then the corridor (2021px). You traced it to props written as `{ x, y, w, h }` instead of `t(...)`: the café chairs and table, the corridor lamp and cabinet. Until this works, every room change needs the piecemeal rebuild you did for the step plate.

1. Teach the parser in `tools/roomkit/` to read `{ x, y, w, h }` props the same way the game does (`src/game/content.ts`). Change only tools, not the rooms.
2. Run the full bake. Every room must match its reference with 0 drift.
3. Run `pixdiff`. No picture under `public/` may change, except a stamp's file name if the reindex renames one without changing its pixels. If one is renamed, say which and why, and check the game still loads it (`?v=` bump).
4. **Then:**
   - tests;
   - typecheck;
   - one screenshot of each room at 1280×720 (labelled `warp`) compared with `main`.

   Put a note in `bake.md`.

---

## Part 5 — the ending and the nights (QA)

Your phone pass stopped at the dusk walk. Your soak skipped nights and the long idles.

1. **The ending.** Play from dusk to the week's ending card and its montage at 1280×720, 390×844 and 375×667. Screenshot every ending screen. Use the same checks as your phone pass:
   - overflow;
   - text under 12 px;
   - buttons under 44 px;
   - anything out of reach;
   - covers.
2. **One night shift,** played normally, with heap, frames over 50 ms and DOM nodes sampled every 60 s.
3. **Three 20-minute idles,** each sampled the same way:
   - standing in play;
   - inside a cabinet game;
   - on the desktop.
4. **Write `ending-nights.md`:**
   - the screens;
   - the samples as CSV, plus a chart as a PNG;
   - a verdict: under 20% heap growth, no page errors, no lost save.

---

## Part 6 — only if C's fix branch is up

If the owner asks C to apply this morning's findings, C pushes them on a branch named `c/week-fixes`, with a review brief in `docs/grok/`. If that branch exists on the remote when you finish Part 5, do that review. If not, stop after Part 5.

---

## For C (not Grok)

C applies:
- this morning's code findings (see `docs/audit/2026-12-17-c-review/README.md`);
- this brief's Parts 2, 3 and 5 findings;
- any wording the owner approves.

Owner decisions waiting:
- whether week 2 opens with the cold open (it skips it now, on purpose);
- the builder's falling-core verdict;
- Friday's flux-map wording;
- Holt's day-4 afternoon;
- days 2–4 set up the way day 1 sets up Valve 14.
