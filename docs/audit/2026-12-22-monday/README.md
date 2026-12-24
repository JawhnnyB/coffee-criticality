# Monday on the new flow (22 December 2026, Claude, `c/monday`)

Plan: `docs/GAME-FLOW.md`. Played in the test build with real keys, clicks and taps, from the title to Tuesday morning.

| Check | Result |
| --- | --- |
| Monday start to finish at 1280x720 and 390x844 (`monday.mjs`), all three calls | Pass, 0 page errors. The floor's k ends at 0.90 told, 0.85 written up, 0.70 left |
| Reload at every beat, week 2, starting over, the lock, the Settings switch (`edges.mjs`) | Pass. Flags and positions set by hook are marked in the script |
| Week 10 opens the computer, and it stays open (`finale.mjs`) | Pass. The week is set by hook |
| Unit tests | 654 of 654 (13 new, `scripts/flow.test.mjs`) |
| Types and production build | Clean |
| Every word readable, 27 screens at 4 sizes, Monday's included (`scripts/readable-audit.mjs`) | 0 findings |
| Pictures whole, four plants at 1280x720 (`scripts/crop-audit.mjs`) | 0 faults. The first run hit its time limit after three plants; molten salt was run on its own (`crop-msr.txt`) |
| The playable copy itself: Monday at both sizes, the week 10 unlock | Pass, 0 errors, no missing files |
| Frozen files | Unchanged |

Not covered: a real phone, a real gamepad, sound by ear, and a person who has never played.
