# Day 1 sweep — 13 December 2026

Ten runs from New shift, real clicks and keys. Eight at 1280×720, two at 390×844 (`390/`). Reactor type was picked in the builder by the button's name. Valve calls: holt·pwr peer, holt·bwr report, holt·pebble hide, holt·msr peer, colt·pwr report, colt·bwr hide, colt·pebble peer, colt·msr report. The phone pair is holt·pwr and colt·msr.

Every run reached the end: each beat played once, the carried-on talk had no who-card, the shift bar hid under the beat and came back, the clock did not move under Mabel's beat, Priya stayed in the hall, and there were no page errors. Colt's chip, title, lines, toast, valve card and ending say Colt, never Holt. His beat title reads "Unit 1 is holding. He came down to meet you." and it stays inside the panel, including on the phone.

`weekText` does not rewrite these lines. A new shift is week 0, and `fridayJob` returns `legacy` for week < 1 (`src/game/refuel/byType.ts:24`), so the day-1 words are the same on every reactor.

Watched and not false, on every type: "the core", "making heat all night", "core designer" (the job the builder just signed), "pump two" (the pump in the maintenance room, which is the same room on every type), "Board A", "Valve 14". A BWR loading sheet is a real core-loading document, so that line is not false there.

The `.txt` files mark three Colt checks FAIL. Those checks were looking for Holt's wording. The screen shows the approved Colt lines, and names no Holt:

- The sticker toast is "Colt wants to show you Board A himself. He's in Control." (`src/game/coltVoice.ts:347`). Nothing opens.
- His last talk line is "First job, if you'll take it: read Board A against the night shift's paper log. Shout if they argue." (`src/game/coltVoice.ts:339`), not "Board A is yours this morning."
- A report ends "Colt reads it, then thanks you" and still names Valve 14 (`src/game/coltVoice.ts:345`). It does not say "reads it twice."

| sort | run | screenshot | what's wrong | where it lives | proposed fix |
|---|---|---|---|---|---|
| 2 false for the reactor | holt-pebble, holt-msr, colt-pebble, colt-msr, and 390/colt-msr | `holt-pebble-01-cold-open.png`, `holt-msr-01-cold-open.png`, `colt-pebble-01-cold-open.png`, `colt-msr-01-cold-open.png`, `390/colt-msr-01-cold-open.png` | The cold open still says "Your loading sheet is signed." A pebble bed is not loaded from an assembly sheet. An MSR has no assemblies; the fuel is the salt. | `src/game/content.ts:338` | Don't change it until the owner says so. Pebble: "You signed how the pebbles move. Unit 1's core, on paper, with your name at the bottom." MSR: "You signed the salt. Unit 1's core, on paper, with your name at the bottom." |
| 3 fits badly | all eight desktop runs | `holt-pwr-18-jordan-beat.png` (same wrap on every desktop `*-18-jordan-beat.png`) | Jordan's first line wraps to three lines. The third sits on the bottom edge of the panel. The words are still readable. | `src/game/IntroScreens.tsx:230` (12px font floor) and `:236` (the phone lifts the box by 12; desktop does not). The line is `src/game/content.ts:551`. Leave the words. | Lift the speech box when the name plus the line need a third row, the way the phone already tries to, so the third line stays inside the panel. |
| 3 fits badly | 390/holt-pwr and 390/colt-msr | `390/holt-pwr-02-mabel-beat.png`, `390/holt-pwr-18-jordan-beat.png`, `390/colt-msr-14-holt-beat.png` | On the phone, a first line that wraps to three is clipped by the bottom of the card. Mabel, Elena, Marcus, Tommy, the director and Jordan do this. The cold open, the door and Priya stay inside (two lines). The valve card, the talks and the ending scene do not run off. Colt's title stays inside its panel. | `src/game/IntroScreens.tsx:230` and `:236`. The 12px font floor is taller than the slot the 12px lift was measured for. | Same box: on a narrow stage, don't force 12px if that shoves the third line off the card, or lift the box by more than 12. Don't change the lines. |
