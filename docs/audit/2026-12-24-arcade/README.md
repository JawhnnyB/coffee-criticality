# Mabel's arcade and the prizes (24 December 2026)

The owner, after asking how Horde and each of the mini games play and whether the prizes are in yet: "I want to merge the props to main and fix them on a new branch. Give them proper animations and a better overall experience." The props are on main (`17162172`). This is the new branch, `c/arcade`.

`arcade.mp4` is every game being played, eighty seconds.

## What was wrong

- **Horde:** you started inside a wall on three of its maps, rounds could wait for ever on one zombie, you were a rectangle, and it was silent.
- **Catch:** the words under a board told you the answer, and a board with nothing wrong still showed the wrong thing.
- **Golf:** the first hole's par couldn't be made, and Mabel's board kept your worst round.
- **Bowling:** it knocked down eight, every time.
- **Fishing:** the bowfin was never landed in testing.
- **Pebble:** dropping them anywhere, with no timing at all, still cleared it about half the time.
- **Plot:** one tap could count twice.
- **Load:** five turns, and catching two leaks won it whatever else you did.
- **Phys:** its first board couldn't be won. Its k was fissions over captures, with no ν in it, and the rod changed nothing. In 200 tries steering by the k on the screen, nobody held it.
- **The prizes** worked, but in the story you couldn't get to them, and the levels you'd opened went back to 1 every week.
- **The pause card** inside a cabinet was cream words on cream paper.

## What's there now

Ten of the eleven games are rebuilt on one base (`src/game/cabs/`). Every one has a start ticket, sound, someone beside the screen who notices what you do, a finish that prints what you scored and what it paid, and controls for a keyboard, a mouse and a thumb.

| Game | What it is now |
|---|---|
| Horde | The plant's own rooms at night, with your own character and a torch. Eight rooms, six guns. They come through the doors, find their way round the furniture, and climb over it if they get stuck |
| Golf | Five holes with a van, two kettles, a bridge and a fan. Every par has been made by a player that plays fair, on all three speeds of green |
| Bowl | A real lane. The ball and the pins are weights that knock into each other |
| Fish | Ten kinds. Cast, wait for it to go under, then pull and let go. Big ones count for two |
| Plot | Nine beds, a can that runs out, four crops that grow, and beetles |
| Catch | Eight kinds of board. The rule is along the top. One or two in every five have nothing wrong with them |
| Rods | The same physics as before, drawn: rods over fuel, a rate dial, a count trace, and counts you can hear |
| Pebble | A pebble that lands beside the core comes back to your hand, up to three passes |
| Load | Eight turns. The town asks for two or three lines at once and you can see the next turn's |
| Phys | A pin held at k = 1, a core kept level, then a critical search by counting histories. All four reactors |

**Delay** is the one that hasn't changed. Its file is on the list that isn't edited.

**The prizes:** there's a glass case in the parlor you can walk up to, with the six toys in it. In the story you can also open it from the evening, and from the ticket a cabinet prints. Levels and prizes stay with you from week to week.

**The arcade list** in the pause menu has the real cabinets on it, and says what level each is on.

## The numbers

Players with no screen played every game at every level (`scripts/cabs-bots.mjs`). "New" is slow and misses things, "ok" is most people, "good" is quick. These are how often each clears level 1:

| | New | Ok | Good |
|---|---|---|---|
| Golf | 58% | 96% | 96% |
| Bowl | 87% | 97% | 100% |
| Fish | 26% | 93% | 100% |
| Catch | 85% | 97% | 100% |
| Load | 22% | 90% | 94% |
| Pebble | 83% | 85% | 88% |
| Phys | 87% | 100% | 100% |

They're a guide to which game is harder than which, and not a promise about people. Horde, Plot and Rods were cleared by nearly all of them.

Tokens pay the same as before: one for a run, two for clearing it, three a day from each cabinet. The six prizes come to 38.

## Checked

- `scripts/cabs.test.mjs`, 23 tests: every run ends, every sound exists, every par can be made, the bowfin can be landed, every door in Horde leads to you, Phys can be won in all four reactors, levels carry into next week, and the art paints the same twice.
- 180 runs of Horde looking for a round that never ends. The first time, 15 of them stalled. Now none do.
- `arcade.mjs`: all ten played in the real game in a browser, and all ten opened at phone size. No page errors.
- In the story, in week 3: the evening, the prize case, buying the kettle, and golf with Mabel.

## Not done

- Nobody has played it on a real phone.
- Nobody has listened to it. The sounds are made by the game and checked for being there, not for being nice.
- How hard each game is comes from the players above, not from people.
