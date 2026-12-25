# Endless zombies, and being shown how (24 December 2026)

The owner: "Check every game for a fun factor. I love every game but not every game feels intuitive. Make sure there is a tutorial for those hard to understand game. Also for the zombie game. Let's create an endless horde mode. Where the doors are unlockable, there are multiple guns on the wall. A MP-40, a pistol to start, a bolt action rifle, a M1 carbine, a M-16, a pump action shotgun, and a LMG as the final gun to unlock with in the reactor hall. Create it with a basic mode, and a endless mode. With crawlers, grenades, dogs rounds that give ammo refil. Give it a full zombies experience."

Branch `c/zombies`, made from `c/arcade`. `zombies.mp4` is 65 seconds of it. `endless.png` is six stills.

## Horde, two ways

**One night** is the basic one: one room, eight hours, ten at night till six. You get the next gun every hour, in the order the owner listed them, and the last hour loads the LMG with uranium. The fourth hour is dogs.

**Endless** is the whole plant with the power out. It's the real rooms, laid where their doors say they are, and nothing was moved.

| | |
|---|---|
| Points | 500 to start. 10 for a hit, 60 for putting one down, 130 with the knife |
| Doors | Break room and Engineering 750, Control 1000, Maintenance 1250. Three ways into the reactor hall, 2000 each, and they're sealed until the power's on |
| Guns on the walls | Bolt rifle 200 and M1 carbine 600 in the main hall, pump shotgun 1000 in the break room, MP-40 1200 in Control, M-16 1800 in Maintenance, LMG 3500 in the reactor hall. You carry two, and go back to the wall for ammo |
| The power | The lock board in Maintenance |
| Dogs | Every fifth round. The last one drops full ammo for everything, and grenades |
| Crawlers | A grenade takes their legs, and from round 4 a few turn up like that |
| Grenades | Two more every round, four at most |
| Boards | Thirteen gaps they pull the boards off. You can put them back, and it pays a little |
| Coffee | Decaf gets you up once. Dark roast is seven hearts. Espresso loads faster, red eye fires faster, cold brew walks faster |
| The raffle | 950, in Engineering. It can give you three guns that aren't on any wall |
| Uranium | 5000, at the bench in the reactor hall. Any gun comes back with three times the damage, half as many rounds again, and one more zombie gone through. The rounds glow Cherenkov blue, with the light coming off them in a cone |
| Drops | Full mags, one shot, double time, scram, boards |

Endless pays tokens like any other run, two for 60 or more. It doesn't open Horde's levels. Mabel's board has your best round.

**What's in the gun** is bottom left, on the branch `c/ammo`: every round, with the next one in the chamber. Fire, and that one goes, its case comes out, and the rest move up. The number is every round you've got, and it goes down on the same step. `ammo.mp4` is 22 seconds of it.

**Seeing what you're shooting.** The owner couldn't make the bullets out in some rooms, and he was right. They were drawn under the dark. `see.mjs` measures how much a bullet stands out from what's behind it, as a contrast ratio, in the eight rooms and in three with the lights on. The main hall was 1.2 to 1, which is next to nothing, and it's where endless starts. Now the lowest average is 5.2 to 1, and the worst single spot is 1.9, in the torch beam on the hall's pale floor. They're drawn over the dark with a bright core and a light of their own, and they flare where they land. They had a dark edge for a while (6.6 and 4.1), and the owner thought it was too much. `bullets-before-after.png` is the main hall and the break room.

The mouse is a red cross hair. On a phone or the keyboard, a red mark shows who's being aimed at for you. It ticks white when you hit one and red when that was the last of it.

**A bug that turned up:** the game aimed at the floor under the mouse, so pointing at a zombie's head hit it 26% of the time, and its boots 46%. Pointing at any part of one hits it now.

## Being shown how

All eleven games have **Show me how** on their first card. It's the real game, one thing at a time, and it waits until you've done it. Nothing in there can be lost, and it pays nothing. It's the big button until you've had it or said no, and it stays there after that. Three to nine steps each.

**Delay** has a practice of its own in front of it, with the same core, the same rod and the same keys, and nothing goes wrong until you're ready. `DelayGame.tsx` is on the list that isn't edited, and it wasn't.

## The fun check

Players with no screen (`scripts/cabs-players.mjs`) played every game, and what was measured was how long you wait with nothing to do, how much being good is worth, and how different two runs are. Four came out flat:

| Game | What was wrong | Now |
|---|---|---|
| Rods | Everybody scored 10, every time. It was critical in the same place every run | The boron's different every run. You get an estimate, and it's an estimate. It costs points to dawdle or to run it up at the trip |
| Pebble | Once you'd let go there was nothing to do, and being good was worth nothing | A bit of helium steers it on the way down. The end card says nobody steers a real one |
| Load | Getting to the end was always exactly 7 | It's graded, so a cool core beats a hot one |
| Horde | Forty was there for everyone, and it was the same every night | Two ways to play. 60 and 75 open the next levels, where it was 40 and 55 |

Every ticket says when you've beaten your best, and by how much you missed it when you haven't.

How often each player clears level 1 of those, over 120 runs (40 for Horde):

| | New | Ok | Good |
|---|---|---|---|
| Rods | 61% | 100% | 100% |
| Pebble | 85% | 98% | 100% |
| Load | 26% | 83% | 93% |
| Horde, one night | 83% | 98% | 90% |

In endless those players get to round 8 or 9 in the middle of the range, and 27 at best, in about four minutes. About one in six of them gets as far as the LMG. They play it safe and shop badly, so a person ought to do better.

## Checked

- `scripts/cabs.test.mjs`, 40 tests. New: every gun, door, coffee and gap in endless can be walked to, and none of them before you've paid; the hall stays sealed without the power; the last dog fills your guns; every lesson can be finished by doing exactly what it says; Tommy has an answer for everything Horde tells him.
- `everywhere.mjs` puts a zombie on 8,680 spots across the plant, wall edges and furniture included, and waits for it to get to you. The first tries found corners one could stand in for ever, and a gap where two could hold each other up. Now there are none.
- 72 endless runs and 216 basic nights, and all of them end.
- `lessons.mjs`: all eleven lessons done in the real game in a browser, and Horde, Rods, Load and Delay at phone size as well. No page errors.
- Both kinds of Horde played in the browser with real keys and both mouse buttons.

## Not done

- Nobody has played it on a real phone, and the picture's small on one held upright.
- Nobody has listened to it. There are 21 new sounds, made by the game.
- How hard it is comes from the players above, not from people.
