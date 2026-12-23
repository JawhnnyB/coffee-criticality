# One pair a week (23 December 2026)

Branch `c/pairs`, from `c/aftermath`. The owner: "I want one potential spill over throughout the weeks, how does each week have its own possible spill over and why? So the game treats each event as pairs instead of single isolated moments. Set the accident that spills over to happen on the last night of the watch and no other."

## The rule

Each week has one pair. The **first half** is something small by day, and it belongs to the person `docs/GAME-FLOW.md` gives that week to. The **second half** is the accident, and it can only come on the last night.

- **Speak up by day:** it is fixed, and the last night is quiet about it.
- **Let it go, or never get there:** Jordan mentions it on the radio on nights 1, 2 and 3, a little worse each time. Then it happens.
- **Call it on the last night:** it stops there.
- **Miss it:** the next week loses a room or a person. On Monday that person tells you their half and asks for yours. Say it and it is put right the next day. Shrug and it is Thursday.

Nothing else on any night spills over. A miss is only an accident when it is the pair (`spill` in `nightwatch/model.ts`).

## The ten

| Week | By day | Last night | The next week | Why one becomes the other |
| --- | --- | --- | --- | --- |
| 1 | Mon: valve 14 is weeping | Valve 14 lets go | Engineering roped off | Packing that weeps is wearing out |
| 2 | Wed: Tommy asks for an hour, with a fan card on his bench | Transformer fire | Parlor dark | A transformer cools itself with its fans |
| 3 | Tue: Mabel thinks a tank gauge is stuck, "don't quote me" | The waste tank runs over | Break room roped off | The gauge read 60% while the tank filled |
| 4 | Wed: Jordan signs a sheet he didn't read | Radiation door swings open | Jordan off the floor | The bad latch was on the sheet |
| 5 | Tue: Elena, hour fifteen, writes 38 for 83 | Hot seal leaks | Reactor hall shut | A hot reading was logged as a cool one |
| 6 | Thu: Marcus uses 30 days for 3, the day before his board | Fuel pool overheats | Engineering shut, for the air | Three-day fuel makes over twice the heat of thirty-day fuel |
| 7 | Wed: Priya decides a rising monitor is just old | It was right | Reactor hall shut | The reading was the first sign of the leak |
| 8 | Tue: Tommy ties a rag round a drip | Boot prints down the hall | Tommy off the floor | He walked through it all week |
| 9 | Wed: Holt leaves "second try" out of the diesel log | Emergency bus dead | Parlor dark | Nobody looked at a diesel that "started" |
| 10 | Thu: you sign your own sheet without reading it | The plant follows your wrong number | Reactor hall shut, when the ten weeks begin again | Everyone trusted your name |

Weeks 5, 7 and 10 use a problem that fits the reactor: pump seal, recirculation seal, water in the helium or freeze valve air; tube leak, steam line radiation, cavity radiation or charcoal bed; boron, feedwater, blower or pipe heater.

Decay heat check for week 6 (Way-Wigner, one year at power): about 0.32% of full power at 3 days and 0.13% at 30, a ratio near 2.4. The game says "more than twice".

## Also fixed

- **Every week dealt the same four nights.** The deal never knew which week it was, so week 5's night 2 was week 1's night 2, and every first night was the lesson. Now each week has its own, and only week 1 teaches.
- A transformer fire or a waste leak is never dealt by chance on a story night. They still turn up in the Daily Night and Endless.

## How it was checked

- `scripts/aftermath.test.mjs`, 20 tests: only the last night can hold the accident, for all four reactors and all ten weeks; every other room can still be reached; nobody waits inside a rope or on somebody else's spot; every line fits its box; the first half never says which answer is right.
- 6,400 dealt nights: always one problem to a camera, always over before six, always five problems on the last night.
- Scripted players who let the first half go: a new one misses the second in 12 to 50% of weeks, a practised one in about 1%. These are scripts, not people.
- Played with real keys in Chrome, from the talk by day to the Monday after: weeks 3, 5 and 9 at 1280 x 720, week 10 at Colt's plant, week 2 fixed by day at 390 x 844, and week 7 on the salt reactor, called in time.
- `sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts` and `DelayGame.tsx` are untouched.

## Not done

- `docs/GAME-FLOW.md` wants one night, not four, after the short weeks. The rotation is still four every week. When that changes, the last night is one number (`LAST_NIGHT` in `aftermath/pairs.ts`), and a one-night week will need its three radio lines somewhere else.
- The week 10 endings in the plan (somebody tells you, you find it, nobody says anything) are not built. This pair is the ground for them.
