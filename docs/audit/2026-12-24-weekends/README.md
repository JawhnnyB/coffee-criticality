# Fresh days and weekends, played on the real screens (24 December 2026, Claude)

What was asked: make every day's dialogue new, deepen each character, don't repeat events, add weekend socials the player can choose, avoid cheesy lines, and use nuclear terms properly.

## How it was checked

- `node outings.mjs [dt|ph]` plays every weekend from the question to the last line, before a day week or a night week. It ran in a phone-sized window with Holt, at 1280x720 with Holt and with Colt, and once more staying home every time. Two were played with somebody who wasn't speaking to you.
- `node week.mjs <part 2..10> [dt|ph]` plays a rewritten day week, Monday to Friday. All nine were played at both sizes, and three more times with another reactor (molten salt with Colt, boiling water with Colt, pebble bed with Holt).
- In 24 seconds of the first night, coffee fell from 100% to 61% after a weekend out and to 71% after a weekend asleep.
- `scripts/socials.test.mjs` holds the rules for the weekends.

## Facts looked up

| In the game | Source |
| --- | --- |
| No more than 16 hours of work in 24 | 10 CFR 26.205(d)(1) |
| You need 80% on the written operator exam | NRC, Licensing Process for Operators |
| A high radiation area is over 100 millirem in one hour at 30 cm. One where you could get over 1 rem in an hour is kept locked | NRC glossary. The 1 rem line is from 10 CFR 835.502, which is the Energy Department's rule |
| Line crews bring back a nuclear plant's outside power first | NERC EOP-005-1, R11.4: "high priority" |

The rest of the terms are from general knowledge. They were not checked one by one.

## What it doesn't cover

- Nobody but me has read the words. They are drafts.
- The player script is placed next to things. It doesn't walk between rooms.
- It hasn't been played on a real phone.
- The night shifts themselves weren't played again, apart from the first minute of night 1.

## Pictures

- `places.jpg`: the nineteen new places, in the outdoor colors they got later the same day. `out-porch` and `out-league` are Grok's paintings.
- `phone.jpg`: a weekend on a phone.

Redrawn after JawhnnyB saw the bowling pins out of line with the lanes:

- Bowling: the lanes, gutters, arrows, pins and score signs now share one ruler, so each set of ten pins stands on its own lane under its own sign.
- Ball field: the foul lines run from home plate through first and third, and the bleachers are in foul ground.
- Soccer field: the lines meet at the corner flag, and the goal stands on the goal line.
- Track: the bales follow both edges of the turn, and the caution flag is a square dish towel.
- Library: the tables make a horseshoe that opens toward you, as the story says.
- Bucket trucks: the booms are folded down over their own trucks.
- Smaller: the firehouse sign, the load in the truck at the porch, a rudder on the boat, the heron's neck and the chairs at Holt's table.
