# Day weeks, night weeks, and weekends (23 December 2026)

Branch `c/swing-weeks`, from `c/pairs`. The owner: "The game should run week 1 be day shift, week 2 is night shift only. Then week 3 is day shift only. Does each first day of each week have a new conversation from each character talking about their weekend if you are on good terms with them? It can be where a person doesn't talk to you when they have a problem or issue with them. I need one accident that spills over into the next workday every final night shift, into the day shift swap. We need to generate more if there is not enough accidents."

## Before

- "New week" on Friday's card skipped the nights completely.
- No weekend talks. Every returning Monday was the same two "welcome back" lines.
- A pair put right by day, or an accident called in time, left nothing for the next workday.

## The calendar (`src/game/calendar.ts`)

Odd weeks are days, even weeks are nights, 1 to 20. The code still counts ten parts (`cw:1` to `cw:10`), because the fuel cycle, the pairs and every save are written in them. Outages fall in weeks 5, 11 and 17. Friday has one way on, the night week. Asking for a new week in the middle of the nights offers those nights again, never the next day week. The finale and Mabel's laptop come at dawn after the last night of week 20.

## One accident, every last night (`aftermath/pairs.ts`, `ownWords.ts`)

If the week's pair was left, it is the pair. If somebody put the pair right by day, it is the week's own, and it is nobody's mistake.

| Weeks | If you let the small thing go | If you put it right by day | Then the day week loses |
| --- | --- | --- | --- |
| 1 to 2 | Valve 14 lets go | A mouse trips a feed pump | Engineering / the break room |
| 3 to 4 | Transformer fire | An oak on the power line and the road | The parlor / Elena |
| 5 to 6 | The waste tank runs over | A contractor's tool bag in the fuel pool | The break room / the reactor hall |
| 7 to 8 | A radiation door swings open | A stuck valve, and a long restart | Jordan / Priya |
| 9 to 10 | A hot seal leaks | Road salt and fog flash the switchyard | The reactor hall / the parlor |
| 11 to 12 | The fuel pool overheats | A storm's leaves block the intake | Engineering / Jordan |
| 13 to 14 | The old monitor was right | The parlor roof blows into the pool | The reactor hall / the parlor |
| 15 to 16 | Boot prints down the hall | The pool gate's seal goes soft | Tommy / Engineering |
| 17 to 18 | The emergency bus goes dead | An old machine wears out | The parlor / the break room |
| 19 to 20 | Your own wrong number | Water in the air lines | The reactor hall / Holt |

How far it spills: called in time, Monday morning. Missed and nobody's fault, until you say when it began, or Wednesday. Missed and yours, the same, or Thursday.

## People (`src/game/weekend/`)

- **On good terms** (Colleague or closer): their whole weekend, and they ask you back. Seven people, plus Colt, each with one story that runs all game.
- **They only know you a little:** the first line.
- **Something is wrong between you:** you see it before they speak, and you can say the thing or leave it. They don't tell you what they've noticed either, so a pair that starts with them goes unsaid.
- **First night of a night week:** Elena at the turnover, Mabel in the café, Jordan at the gate or on the radio.

What it can be about comes only from what you did: the thing you hid from that person, two things hidden (Jordan), three (Mabel), a question about your half you never answered, or 5 trust lost in a week. The crew list on the pause screen says which.

## Fixed on the way

- The walk in to a night said "E - Greet Jordan", and E did nothing.
- Elena's van card ran off the top of a 720-line screen.
- At Colt's plant the brief's list and the greet prompt still said Holt.
- The painted title font has no comma, so titles have none now (tested).

## How it was checked

- 709 of 709 tests, 14 of them new (`scripts/swing-weeks.test.mjs`); typecheck clean; production build works.
- 9,600 nights dealt across all four reactors: one accident on every last night, none on any other, five problems and one to a camera.
- Scripted players on the last night: a new one misses the accident about 1 time in 6, a practised one almost never, and it makes no difference which accident it is. A new player still passes night 4 first time only about 1 time in 4.
- Played with real keys in Chrome from Friday's card through the last night to the Monday after: parts 1 (desktop and phone), 2, 3, 5, 8 (salt reactor) and 10 (Colt's plant, pebble bed). No page errors. Nights 2 and 3 were marked done rather than stood.

Later the same evening the owner chose ten weeks and took the jellyfish out: `docs/audit/2026-12-23-ten-weeks/`. The week numbers above are the twenty-week ones.
