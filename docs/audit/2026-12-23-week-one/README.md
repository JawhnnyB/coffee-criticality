# Week 1 on the new flow, the builder and the lessons (23 December 2026, Claude, `c/week-one`)

Plan: `docs/GAME-FLOW.md`, build step 2. Played in the test build with real keys, clicks and taps. Pictures: `computer-tue-wed.png`, `computer-thu-fri.png`, `phone.png`, `builder-1280.png`, `builder-390.png`, `lessons-390.png`.

| Check | Result |
| --- | --- |
| The whole week, title to night 1, in one sitting (`week.mjs`), four times: two at 390x844, two at 1280x720 | Pass, 0 page errors. One run per plant, with all three calls tried on Tuesday, Wednesday and Thursday |
| The five evening games, opened from their evenings | All open |
| Friday alone on all four plants (Friday reached by hook) | Pass |
| Closing the game and reopening it: after every look, and with the note in hand, Tuesday to Thursday | Pass, 12 of 12. Same room, same line in the notebook |
| Friday's repair after three write-ups | Pass. "A second coffee pot" and "Fix what you left" were picked in play. What each of the four does on the nights is covered by `scripts/flow-week.test.mjs` |
| Monday again (`../2026-12-22-monday/edges.mjs`): reload at every beat, week 2, starting over, the lock | All pass |
| Longest talk | 10 presses, counting the presses that finish a line early |
| Every word readable: every screen of two whole weeks, and 27 desktop screens (`scripts/readable-audit.mjs`) | 0 real findings (see below) |
| Pictures whole, four plants at 1280x720 and 390x844 (`scripts/crop-audit.mjs`) | 0 faults. The pebble bed at 390x844 was flagged once, on a run where the page was still moving, and passed on its own |
| The builder and 32 lessons, opened at both sizes (`builder.mjs`, `lessons.mjs`) | Pass, nothing off the side, 0 errors |
| The playable copy itself, the whole week at 390x844 | Pass, 0 errors, no missing files. Every computer app and all 32 lessons opened too |
| Unit tests | 677 of 677 (17 new in `scripts/flow-week.test.mjs`) |
| Types and production build | Clean |
| Frozen files | Unchanged |

**What the play turned up, now fixed**

- After Priya's signing, an old relationship scene started by itself, and its choice held the talk open.
- The last tap of a talk could open another one.
- On a phone the notebook ran under Menu, and the dusk walk showed three keys that do nothing, one of them over "Close the week".
- A week that ended in a stand-down was still titled "The floor holds".
- `scripts/crop-audit.mjs` still walked the old eight-page builder.

**What the readability check flags and why it isn't a fault:** the notebook while a full-screen meeting covers it, the hidden copy of a line the canvas is drawing, and lines still fading in on Elena's van.

**Not covered:** a real phone, a gamepad, sound by ear, weeks 2 to 10, and a person who has never played.

To run it: serve a test build on port 8131, then `node week.mjs`. `SIZE`, `TYPE`, `CALLS`, `EVES`, `REPAIR`, `FROM`, `RELOAD=1` and `READ=1` are set as environment variables.
