# The game's flow

Approved by the owner on 22 December 2026, all six decisions, with one addition the same evening: the computer comes last. This file is the build plan. Where an older document disagrees about the order of play, this one wins. The frozen files stay frozen.

**Built so far:** all of week 1 (`src/game/flow/`), the computer lock (`src/game/deskLock.ts`), the reactor builder on Friday, the repair Holt pays for, and nights that always follow the week. Evidence: `docs/audit/2026-12-22-monday/` and `docs/audit/2026-12-23-week-one/`. And since 23 December, on `c/ten-weeks`, every later day week too: weeks 3, 5, 7 and 9 of the story and weeks 11 to 19 after it (`src/game/flow/weeks/`). Evidence: `docs/audit/2026-12-23-later-weeks/`.

**Where week 1 differs from this plan:**

- Maintenance has no door on the hall, so on Tuesday you walk through an empty Engineering to reach Tommy.
- The core desk stands beside the vessel on Fridays, so the job is in the room you were just shown.
- “A camera that stops flickering” became “new screens”: nothing flickers in Night Watch, but the picture does blur when you stare at it.
- Two plants sign slightly above k = 1, at the closest setting that has a finished run: the BWR at 1.015 and the pebble bed at 1.014.
- The floor’s k carries over, settled toward 1.000 by the weekend, and so does how long it has been steady (`overWeekend` in `floorCulture.ts`).

**Changed after the owner played week 1 (26 December 2026).** Where this disagrees with the plan below, this wins:

- **The parlor is open every evening from Monday,** every cabinet, before and after the person you spend it with. "One evening a shift" is still one person.
- **A talk is something they say, something you say, and something they say back.** Everybody you pass has one a day, in every day week, and everybody at the lake has one every Friday. The limit of four taps is for talk between two things to do; an answer you pick counts as a thing to do.
- **One talk box everywhere,** and the person is in the room with you. No framed pictures on black, and no black "15:30" screen.
- **Friday's builder offers all four reactors,** whichever one the letter was signed for. A different one goes in when the week changes over (`plant.next`, `changeOver` in `plant.ts`).
- **The builder can put your design through a safety analysis** (`src/game/safety/`): ten accidents for a PWR, each with the NRC rule, why it's asked, our number against the limit, and what the sum leaves out. The button is on the last page, before you sign. It's also a tab in Results on the computer.
- **The floor's k is a balance, and 1.000 is the middle** (27 December). Being straight with people heats it, being kind cools it, and hiding something shuts it down until you say it. It comes halfway back overnight. At 1.006 Mabel stops it, so it can't run away. Steady two mornings running, and somebody stops you when you've read something wrong. A note says what pushed it, the end of the day lists all of it, and K opens a page about it (`floorCulture.ts`, `flow/floorMoves.ts`, `flow/FloorK.tsx`).
- **The morning knows about the evening before,** and Holt knows about yesterday's note.
- **Friday is on the shore,** west of the plant door, and it ends when you press E at Elena's van.

**How the later weeks are built (23 December 2026):** the owner asked for "the future weeks like the first week we have honed a ton of detail on", with each mistake "made to continue on the next day".

- Every day has its own person, two lists that disagree on one line, a third thing that says why, the four choices ("Give them an hour" is one of them now), a hands-on job, evenings, and lines for every person you walk past.
- Every mistake has a morning after. Put it right, and the next morning shows what that did. Leave it, and it is worse each morning until Friday, and you can still go and say it, late.
- Three of each week's mistakes are on nights one, two and three if you left them. The fourth waits for the last night.
- On the Monday, Mabel asks who isn't right this morning. That is the tell.
- Week 9's Thursday is your own number. Say that it all matches, and on a floor that has been steady for two mornings the person you are closest to stops you. On any other floor nobody does, and the game doesn't tell you either. The ending card has a line for each way it can go.
- No week repeats a kind of job inside the week, and the four words come back harder: three points and a crew on the way in week 3, a breaker that isn't on the drawing in week 7, you leading in week 9, you teaching somebody new in week 19.

## The short version

**The game in one sentence:** every shift, something at Unit 1 is quietly wrong; find it, decide who hears about it, and live on the floor you make.

The art, the crew and the writing are already good. Night Watch is already a real game: a clock, one scarce thing (coffee), a judgment to make, a grade. The days have none of that, so everything around them feels loose. This plan gives the days the same kind of loop and hangs every other part of the game on it.

Five changes do most of the work:

1. **You find the problem yourself.** Today the task list names it before you have looked at anything.
2. **Telling someone costs you something.** Today one choice always pays best and nothing is given up.
3. **Each day belongs to one person and opens one room.** Friday opens the reactor hall.
4. **Nights always follow the week.** Today they are one of three buttons on the ending card.
5. **Ten weeks tell one story, and it ends with your own mistake.** Today weeks 2 to 10 repeat the same four problems.

## What I found playing it

I played Day 1 from the title to clock-out with real keys, following only what the screen told me to do. I walked into Day 2 the same way, then opened the later days’ key moments directly and read the code behind them.

| What happens | Why it breaks the flow |
| --- | --- |
| From the first minute the list says “Handle valve 14 (R / P / H)”. | The answer comes before the question. You never notice anything. |
| Peer-check pays 12 culture and 12 trust. Report pays 10 and 8. Hide costs 8 and 6. | One button is always best, so it isn’t a decision. |
| Every Day 1 task was ticked at 07:26. A button then skipped to 14:00, and the day closed at 14:12. | One event in the first half hour, then nothing. |
| Day 1 reached 5 of 5 without meeting Tommy, Marcus or Jordan. | Half the cast is optional on the day meant to introduce them. |
| About 30 lines of talk and seven builder screens come before the first thing you do. | Long wait before play. |
| Designing the reactor on the desktop, then pressing Start shift, makes you build it again. | The first icon a new player clicks wastes their work. |
| Tommy’s lockout opens under “Mabel’s parlor CRT”. | Real plant work looks like an arcade toy. |
| Friday sends you to the Reactor hall. The desk is in Engineering. | The week’s big moment points at the wrong room. |
| The ending card offers nights, next week or the menu as equal buttons. | The best part of the game is easy to miss. |
| Weeks 2 to 10 use the same valve, tag, sticker and log. | By week 2 you know every answer. |
| Eleven cabinets each pay the same kind of small culture bonus. | None of them touches the day’s problem. |

## The spine: Look, Say, Carry

Every shift, day or night, runs the same three steps.

- **Look.** Compare two things that should agree: the board and the paper, the tag and the pump, the meter and the sticker. Tap the one that’s wrong. This is Night Watch’s skill, done on foot, so days train you for nights.
- **Say.** Choose who hears about it and how.
- **Carry.** See what your choice did: to the plant, to the person, and on the cameras that night.

*Diagram: What you leave by day waits for you at night (The loop: three steps a shift, then Friday, then nights)*

Look · Find the thing that disagrees\
Say · Choose who hears it, and pay for it\
Carry · The plant and the person change\
Friday · The core, and one repair you earned\
Nights · What you left is on the cameras\
next week

### The choice

Making the plant safe is never the question. If someone could get hurt, the game stops the work first. What’s left to decide is about people, and every option costs something:

| You | What you get | What it costs |
| --- | --- | --- |
| **Tell them yourself** | Fixed today. They trust you more. | Your evening: you stay and walk it down together. |
| **Write it up** | Counts toward Holt’s three. The problem can be fixed for good. | They hear it from Holt first, and it stings. |
| **Give them an hour** | If they trust you, they write it up themselves. The best result in the game. | If they don’t, nobody says it. |
| **Leave it** | A free evening, and someone is spared a bad day. | It’s waiting for you on nights. |

Holt already says it on Day 4: “One catch is a rumor. Three is a budget line.” So three write-ups in a week let you pick one repair on Friday: an extra pot of coffee for nights, a second rover, a camera that stops flickering, or a problem that stays fixed.

### The score is the title

The game already tracks two things about the floor. This gives them the names on the box.

- **Coffee** is trust: people feel safe with each other.
- **Criticality** is candor: people say the hard thing out loud.

The weaker of the two sets **the floor’s k**, one number in your notebook. Below 1.00, honesty fades when you stop pushing. At 1.00, one person speaking up leads to another, and the floor keeps itself going, the way a critical reactor does. It’s a metaphor, and the game says so. The reactor’s own k stays in Priya’s tools.

### Rules that don’t change

1. The game never names the problem before you’ve had a chance to look.
2. Every choice costs something you wanted.
3. What you leave, you meet again at night. What gets fixed for good stays fixed.
4. One person a day, one job a room, one evening a shift.
5. The clock moves when you finish something. You never wait for it.
6. Never more than four taps of talk between things to do.
7. A mini-game belongs to a person and a day, or it’s an extra.
8. Physics shows up as something you use that same day.

## One shift, beat by beat

A shift is six beats and should take 10 to 12 minutes. Finishing a beat moves the clock, with a short card and a sound of its own, so there’s no empty time to skip.

| Beat | What you do | Sound |
| --- | --- | --- |
| **06:40 Coffee** | One cup with Mabel. She tells you who hasn’t sat down today. | Kettle |
| **06:50 Brief** | Holt gives a place, never the answer: “Something in Control doesn’t add up.” | Paper |
| **07:00 Rounds** | Three stops to look at. One of them is wrong, and you don’t know which. | Boots |
| **10:00 The call** | Walk to the person and choose what to say. | Quiet, then their voice |
| **13:00 The job** | A hands-on job with the person whose day it is. | That job’s own sound |
| **15:30 Dusk** | One evening, one choice: a person, their game, or home. Then the floor writes back in three lines. | Chalk |

**If you miss it.** Calling a wrong stop clean isn’t corrected on the spot. You learn at dusk, or on a camera that night. Calling a clean stop wrong costs ten minutes and a little trust.

**Moving through it.** The task box becomes a notebook with one line in it, plus six small marks for the beats. It says where to go. It never says what you’ll find.

## The first ten minutes

The first thing you do in the game is notice something, inside two minutes.

1. **0:00 The title.** The game's name, one line, Begin. You walk straight into Mabel's café. (Changed 25 December 2026. It used to open on the letter.)
2. **0:45 The café.** Mabel hands you a cup. “Before you go in, love. One thing in this room is wrong. Find it.” The clock, the cups or the chalk wall. You tap it, she laughs, and she chalks your first mark. That was the tutorial.
3. **After Mabel's wall: the letter.** She hands it to you: pick your plant from four pictures, put the hoodie on, go in. The season follows the real date and can be changed in Settings.
4. **2:00 The lot.** Elena at her van, with the night log. Her approved lines, trimmed to four taps.
5. **3:00 Control.** Holt wants a time, a place and what you saw.
6. **4:00 Your rounds.** Board A, the paper log and the valve. Nobody says which one is wrong.
7. **6:30 The call.** The bad line is in the log Elena handed you, and her name is at the bottom. You choose.
8. **8:00 The job.** You and Elena walk the valve down and close it by hand. The hiss stops.
9. **10:00 Dusk.** Three lines, a chalk mark, and the parlor lights come on.

The reactor builder moves to Friday, where it gets a proper stage. Until then you run the standard version of the plant you picked. Anyone who came only for the reactor can open the computer early with a switch in Settings.

## The week: one person and one room a day

Your five days already lean this way. This makes it the rule, so players learn the rhythm and look forward to their favorite day.

| Day | Whose day | What’s wrong | The job |
| --- | --- | --- | --- |
| **Monday** | Elena | Board and paper disagree | Walk the valve down and close it |
| **Tuesday** | Tommy | A tag that lies about a pump | Isolate, lock, tag, try |
| **Wednesday** | Marcus | A number off by a decimal | Say the number: the ΔT bench |
| **Thursday** | Jordan and Holt | A log nobody signed | Rebuild the night, sign only what you saw |
| **Friday** | Priya | Nothing’s hidden: today is the core | Design the unit, then that plant’s Friday job |
| **Friday dusk** | Everyone you earned |  | The walk along the lake, then Elena’s van |
| **Nights** | Jordan on the radio | Whatever you left behind | Night Watch, 00:00 to 06:00 |

Mabel opens every shift and closes every evening. The dawn paper after the last night becomes Monday’s first line.

### The plant as levels

In week 1 your badge opens one more place each day, so you meet people a few at a time and the map grows as you do. Every room has one job and one thing in it that shows what you did.

| Place | Opens | What it’s for | What changes in it |
| --- | --- | --- | --- |
| **Café** | Monday | Start of every shift | Chalk marks on the north wall |
| **Lot and lake** | Monday | The way in and the way home | Who’s waiting at dusk |
| **Hall** | Monday | The hub: every door leads off it | The notice board |
| **Control** | Monday | Looking and nights | Board A, the camera wall |
| **Parlor** | Monday evening, all of it | Every evening | Toys leave the shelf as you give them |
| **Maintenance** | Tuesday | Hands-on work | Tommy’s lock board, steam |
| **Engineering** | Wednesday | Numbers | Marcus’s gauge, the drawings |
| **Break room** | Thursday | Hearing the truth | Who sits next to whom |
| **Reactor hall** | Friday | The reveal | The core itself |

The reactor hall is your best picture. All week its door in Control stays locked with blue light under it. On Friday Priya opens it. The core desk moves in there beside the vessel, which also makes Friday’s directions true.

## The crew: what each person does in play

Looking works on people too. Each person has a tell: something small they do when they’re carrying a problem. By week 4 a good player spots trouble in the café, before the board shows it.

| Person | What they’re for | Their tell | The mistake that comes back |
| --- | --- | --- | --- |
| **Mabel** | Opens and closes the day. Points at people, never at problems. | She goes quiet and kind. | The tank level she explained away. She tells you in week 3. |
| **Elena** | Your second set of eyes. Runs your first night. | Her van door is left open. | Two valve numbers swapped. |
| **Tommy** | Fixes things for good. Teaches with his hands. | He stops talking to the pumps. | A small leak under a rag. |
| **Marcus** | Makes you say the number. | His pencil taps. | The wrong number in the meeting. |
| **Priya** | The core, and why it looks that way. | Her boots are clean. | A high reading she waves off. |
| **Jordan** | Your voice on nights. Tells you how the floor feels. | He gets polite. | A log signed without reading it. |
| **Holt** | Turns three write-ups into one repair. | He sits down. | A log tidied before a review. |

Every one of these mistakes is already in your character notes, where people tell you about them. In this plan each one happens again, in front of you, with your name on what comes next. That’s what turns the backstory into the plot.

**You** are the new engineer. The badge choice stops being a menu of labels and becomes your look, plus one line Mabel remembers.

## Mini-games: jobs, evenings, extras

Every mini-game gets one of three places. Players should be able to tell which kind they’re in from the frame alone.

### Jobs: on the floor, part of the story, no cabinet frame

| Job | Day | Status |
| --- | --- | --- |
| The look | Every day | New. Grows out of CATCH and Night Watch. |
| Walk the valve down | Monday | New and small: turn, watch the needle, stop. |
| Isolate, lock, tag, try | Tuesday | Rebuild. Today it’s a tag hunt in an arcade frame. |
| ΔT bench | Wednesday | Already built |
| Rebuild the night | Thursday | New and small: put events in order, refuse the blank. |
| Core job by plant type | Friday | Already built. Moves to the reactor hall. |
| Night Watch | Nights | Already built |

### Evenings: with a person, for trust and their toy

| Person | Game |
| --- | --- |
| Mabel | GOLF |
| Jordan | BOWL |
| Elena | FISH |
| Tommy | CATCH, which also sharpens your looking |
| Marcus | ROD.BANK |
| Priya | PEBBLE |
| Holt | None. You can sit with him. That’s all he wants. |

### Extras: the back wall, high scores only

HORDE, PLOT, DELAY, LOAD, PHYS, Daily Night, Endless Night and the loading puzzles. They stay in the game and stop paying the floor, so the story never depends on them.

### How a job gets harder

Each job follows four steps, the pattern Koichi Hayashida described for Super Mario 3D Land’s levels ([Nintendo Life](https://www.nintendolife.com/news/2012/04/super_mario_3d_land_director_shares_level_design_inspirations)): learn it safely, use it for real, get surprised by it, then show you own it.

Tommy’s lockout, as the example:

1. **Week 1, learn:** four words, one pump, no clock.
2. **Week 3, use:** an outage, three pumps, a clock.
3. **Weeks 5 and 6, twist:** you push Try and the pump turns over. There’s a second breaker that isn’t on the drawing.
4. **Weeks 8 and 9, own it:** Tommy’s knees are bad. You lead, and his apprentice watches you.

## Ten weeks and the ending

> **Changed by the owner, 23 December 2026:** "The game should run week 1 be day shift, week 2 is night shift only. Then week 3 is day shift only." Built on `c/swing-weeks`. Nobody can skip the nights. Every last night has one accident that reaches the next workday.
>
> **And later the same evening:** "I am fine with 10 weeks just to add extra headspace. It allows people to continue playing the game. Also every week should be 4 nights, with the 2nd or 3rd night being the hardest of the week." So the story is ten weeks on the wall, five of days and five of nights, and it ends at dawn after the last night of week 10. The outages are the Fridays of weeks 3, 7 and 9. Your own mistake is still the last one. The same save then carries on into week 11, and that is where the mistakes that don't fit in ten weeks are now: Jordan's, Elena's, Priya's, Tommy's second one and Holt's. Every night week has four nights, so the table's shift and night counts are out of date.

Your ten weeks, the outages at 3, 6 and 9, and the storylines you approved in November all stay. The change is that each week from 4 to 9 belongs to one person’s mistake, and week 10 belongs to yours.

Five weeks are full: five shifts. Five are short: Monday, Wednesday and Friday, with the other days passing on a card. That’s 40 shifts and 22 nights, about 9½ to 11 hours in all.

| Week | Story | Shifts | Nights |
| --- | --- | --- | --- |
| **1** | Learn the floor, one person a day | 5 | 4 |
| **2** | “Give them an hour” appears. You start reading people. | 3 | 1 |
| **3** | First outage. Mabel tells you about the tank level. | 5 | 4 |
| **4** | Everyone’s tired. **Jordan** signs a log he didn’t read. | 3 | 1 |
| **5** | Overtime. **Elena** swaps two numbers. | 3 | 1 |
| **6** | Second outage. **Marcus** has the wrong number, the day before his promotion board. | 5 | 4 |
| **7** | The core that will repeat. **Priya** explains away a high reading. | 3 | 1 |
| **8** | Tommy’s countdown to retirement. **Tommy** hides a small leak. | 3 | 1 |
| **9** | Third outage, and Mabel’s thirty years on the wall. **Holt** tidies a log. | 5 | 4 |
| **10** | The core repeats. The mistake is **yours**. | 5 | 1 |

### Weekends

> **Asked for by the owner, 24 December 2026:** "Create social events and other events. We can turn it into weekend socials the player can opt into." Built on `c/fresh-days`.

After every week on the wall from 1 to 19, one person asks you somewhere. It is asked once, before the next week begins, and you go or you stay home. Both are worth something, and nobody holds it against you.

- **Go:** about 20 lines and two things to say, in a painted place. The people who were there trust you more, and the host talks about it the next time you see them. A later weekend can mention an earlier one.
- **The place moves.** Each painted place is a 60-second loop: rain on the stream, pins going down, a star that falls. The crew's places and homes do it too. With reduced motion on, it's the still picture.
- **Rest before days:** Monday's evening is still yours, even if you tell somebody that day.
- **Rest before nights:** your coffee lasts longer on the first night.
- **Somebody isn't speaking to you:** if it's the host, you weren't asked. You heard about it from somebody else. You can go anyway and say it to their face first, and then it is over.

| After | Who asks | What |
| --- | --- | --- |
| 1 | Mabel | Getting a piano up five steps |
| 2 | Jordan | A league match against nobody |
| 3 | Tommy | Softball, contractors against crew |
| 4 | Priya | The trail, and a bridge that isn't there |
| 5 | Mabel | The fire company's chicken, and a new neighbor's question |
| 6 | Elena | Her daughter is a tree in the school play |
| 7 | Marcus | A large cheese, and his mother on the phone |
| 8 | Jordan | The heron, at five in the morning |
| 9 | Holt or Colt | Dinner at a table for six, or a soccer game |
| 10 | Elena | The width of the pool |
| 11 | Holt or Colt | Breakfast for forty line workers |
| 12 | Tommy | The go-kart race |
| 13 | Marcus | Eight boards against a nine-year-old |
| 14 | Tommy | A boat that hasn't been in the water |
| 15 | Jordan | Six hundred flash cards |
| 16 | Tommy, for Mabel | Forty years married, and the piano |
| 17 | Elena | Shooting stars from the hill |
| 18 | Priya | The last six miles of the trail |
| 19 | Elena, for Tommy | A supper that isn't a party |

### How it ends

In week 10, one number is wrong in the core paperwork you signed. The game doesn’t tell you. What happens next depends on the floor you built.

- **Someone tells you.** The floor’s k reached 1.00. The person you’re closest to walks up with a time, a place and what they saw, which is what Holt asked of you on your first morning. The floor runs without you now. This is the best ending.
- **You find it and say it.** The floor isn’t there yet, but you are. It held because you held it.
- **Nobody says anything.** You see it at 03:00 on your last night, on a camera, alone.

In the first two, the crew ends at the café around two tables pushed together, a scene you already have. Then a new engineer walks in, and Mabel hands you the cup to give them.

The stand-down, the transfer to Colt’s plant and starting again there all stay as they are.

## Where everything else goes

Nothing you’ve built is thrown away. Most of it gets a door into the story.

| Part | Where it goes |
| --- | --- |
| **Desktop** | Mabel’s laptop, shut on the café counter from Monday. It opens when week 10 ends. |
| **Desktop apps** | All of them are on it when it opens. Until then there is no taskbar in the plant. |
| **Reactor builder** | Friday of week 1, at the rail with Priya, and again at each outage |
| **Academy** | Whoever’s day it is hands you one card when you need it. The full course stays at the terminal in Control, from Tuesday. |
| **Overheard talk, trust scenes, crew moments** | Spent on purpose: one in the café, one at dusk |
| **Codex and Scrapbook** | Pages in the notebook |
| **Radiation, Browser, NRC, weather** | On the computer, as reference, never homework |
| **Season and stance** | Season follows the date. Stance comes from what you do. |

### The computer comes last

The computer is the last thing you unlock. The story is the ten weeks on the floor. The computer is what you earn at the end of them, and it turns the game into a tool: every plant, every app, nothing held back.

It’s in plain sight from the first minute. Mabel’s laptop sits shut on the counter, and she says why if you try it. When week 10 ends she slides it across and opens the lid. After that it’s on the title screen for good.

So nothing in the ten weeks may need it. Anything the story uses, such as the reload Priya asks for, has to work from the floor.

## Build order

Each step is playable before the next one starts. From reading the code, all of it can be built without opening the frozen files. Monday will prove that.

1. **One true Monday.** The letter, the café, rounds, the call, the job, dusk. Hand it to someone who has never played, with no help. If they ask what happens on Tuesday, the loop works.
2. **The rest of week 1.** Tuesday to Friday, the reactor hall reveal, and nights that always follow.
3. **Weeks 2 and 3.** Short weeks, “give them an hour”, Holt’s repairs, the first outage.
4. **Weeks 4 to 9.** One mistake a week, on the storylines you’ve approved.
5. **Week 10 and the endings.**

I’d build the loop. Grok can take art for the close-up looks, the tells and the locked reactor door, on its own branches. New lines go to you for approval as always, and count toward the Steam AI disclosure.

## Decisions

All six were approved on 22 December 2026, along with the computer coming last. This is now the build plan, kept in the repo as docs/GAME-FLOW.md.

- [x] **The spine:** Look, Say, Carry, and the eight rules.
- [x] **The score:** Coffee is trust, Criticality is candor, and the weaker one sets the floor’s k.
- [x] **The builder moves to Friday.** The game then opens with people, and the reactor gets a reveal. The other way is to keep it first and cut it to one screen.
- [x] **Fewer nights in short weeks.** Four nights after weeks 1, 3, 6 and 9, and one after the others. Four every week would be 40 nights, about five hours of cameras.
- [x] **The ending is your own mistake,** and whether anyone tells you.
- [x] **New story beats to read:** each person’s tell, which week holds whose mistake, and Mabel’s “one thing in this room is wrong”.
