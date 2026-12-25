# What main was missing (24 December 2026)

Asked for by the owner: compare the files, decide what to add. Claude, on `c/join-1224`, from `main` 1716217.

## Why something was missing

`c/burn-data` was joined to the new calendar on `c/merge-1223` on 23 December, but the ten-week branch was built from `c/week-one` instead, and that is what reached `main`. Nothing in the notes says it was left out on purpose.

## Verdict on every branch not in main

| Branch | What it holds | Verdict |
|---|---|---|
| `c/burn-data` | The real fuel shuffle, the flux map, the burned cores in Results, neutron counts for the PWR, BWR and molten salt | **Added here** |
| `c/neutron-life` | The owner's fix from the PC: carbon split into C12 and C13 for libraries without C0 | **Added here** |
| `c/merge-1223` | An older join. One fix main never got: the first week starting over | **Fix added here**, rest not needed |
| `c/arcade` | Ten rebuilt mini games, the mini-games chat's work | **Leave to that chat.** It joins with this branch: only `docs/ai-content.md` and `docs/decisions-pending.md` clash. Together: 835 of 835 tests, types clean |
| `g/night-photos`, `g/image-originals` | Grok's camera pictures | **Nothing to add.** Main uses them, recut by `tools/artkit/night_plates.py`. 38 pictures have no scene yet: 13 outage cameras, 23 story, title, plant and oddity pictures, the desk items and the jellyfish (which the owner took out) |
| `g/demo-c` | A floating skip button and a sticky button row for phones | **Don't add.** Main moved the skip to the pause screen |
| `c/mcnp-models` | MCNP input files | **Don't add.** A side project; the game doesn't use it |
| `g/stash-facts-wip`, `g/stash-talk-faces-portraits` | Unfinished drafts | **Don't add.** Both were finished on other branches |
| 29 branches from October and November | Old history, most already merged by pull request | **Don't add.** Main has moved past them |

## What had to change to fit main

- Four outages (Fridays of weeks 3, 7, 9 and 15) instead of three.
- Words about a PWR's fuel: 72 assemblies and 1,430 ppm, as in the runs. They said 64 and 1,200.
- Week 5 is the start of cycle 2, so its map is the core's first at full power, as Priya says.
- One contrast fault on main: the number on the selected night camera was 4.3 to 1.

## Checks

| Check | Result |
|---|---|
| Unit tests | 812 of 812 |
| Types and build | Clean |
| Fridays of weeks 3, 5, 7, 9, 11, 15 and 17, the desk worked by hand, each signed core carried to the next (`friday.mjs`), at 1280x720 and 390x844 | 14 of 14, 0 errors |
| Starting over after week 1's Friday card (`first-week.mjs`) | Fails on main, passes here |
| Assembly counts over five outages, one sensible layout and five random ones | 72 new, 72 second time and 49 third time from the third outage on, every time |
| Every word readable (`scripts/readable-audit.mjs`), both sizes | 0 findings |
| Pictures whole, PWR (`scripts/crop-audit.mjs`), 1280x720 | 0 faults |

The week, the day and standing beside things are set by hook. Everything on a screen is a real click, tap or key.

Not checked: a whole week from Monday to Friday on this branch, and the other three plants' Fridays by hand (their desks are unchanged from main).

`fridays-wide.jpg` and `fridays-phone.jpg`: Priya's two lists in week 9, the fourth outage before and after, and week 5's flux map.
