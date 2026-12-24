# Weeks 3 to 19, played on the real screens (23 December 2026, Claude)

What was asked: combine the ten weeks with week 1, give every later day week the detail week 1 has, carry each mistake into the next day, and make sure that it is really in the game.

## How it was checked

- `node week.mjs <part 2..10> [dt|ph]` plays one later day week in Chrome, Monday to Friday. It is put beside each thing by a hook and does the rest by hand: every look, call, job and evening. `kits.mjs` reads the answers out of the game's own files.
- All nine weeks were played at 1280x720 and at 390x844, over the four reactor types, with Holt and with Colt, and with every kind of call.
- Seven of the nine weeks (all but 9 and 13) were played again, Monday to Thursday, after a bad last night, when a room or a person is out until Wednesday or Thursday (`AFTER=left` or `AFTER=fixed`).
- Week 1 was played again at both sizes (`../2026-12-23-week-one/week.mjs`).
- `scripts/flow-weeks.test.mjs` holds the rules. All 742 tests, the type check and the production build pass, and the new weeks' words are in the built files.

## What it found, now fixed

- The new weeks were left out of the build, because `package.json` says that no file has side effects.
- After a bad last night, somebody could be waiting at a rope while the notebook sent you to them somewhere else. Whoever the day needs is at their post now.
- With Engineering shut, Marcus stood on top of Jordan, and Priya wasn't where the text said.
- In a job, the button moved when somebody said a longer line, so on a phone the next press missed it. The box is as tall as its longest line from the start now.
- Three meetings showed the wrong person in the painting.

## What it doesn't cover

- The player script is placed next to things. It doesn't walk between rooms in weeks 3 to 19.
- Nobody but me has read the words. They are drafts.
- It hasn't been played on a real phone, only in a phone-sized window.
- The steady buttons came last. After them, only week 17 (phone) and week 1 (both sizes) were played again.

## Pictures

- `mornings-phone.jpg`: a mistake left alone on Tuesday, on each morning after it (weeks 5 and 13).
- `one-day-week-15.jpg`: a Monday after a bad last night, from the tell to dusk.
- `jobs-phone.jpg`: week 17's jobs.
