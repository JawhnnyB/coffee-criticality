# BOWL.CAB target check, 12 December

Grok's cabinet notes said bowling stuck at 15 pins. I checked the targets and found five problems. I fixed them
on c/bowl-fair. Files changed: MoreGames.tsx (BowlGame only), cabLevels.ts, GameApp.tsx, and the new
stableHandlers.ts. None of the frozen files were touched.

## What was wrong

1. **The rack was upside down.** The four-pin row faced the bowler and the head pin was at the back. A straight
   roll passed 9 px from the two middle pins, and the hit radius was 8.94 px. So a strike could not happen.
2. **Level 1 was the hardest level.** The drift was 8 and 14, which moves the ball 1 to 2 px over the whole lane.
   Nobody can feel that. On the drifting levels it even nudged the ball into the pins.
3. **The power bar kept its last value** from one frame to the next.
4. **A ball between two pins touched neither.** Pins in a row stand 18 px apart, so a ball exactly between them
   missed both. A head-on roll took only two pins.
5. **Pausing restarted every cabinet, not just bowling.** GameApp passed new callback functions on every render.
   Each cabinet's game loop restarts when its callbacks change. So the pause card, a toast or a clock tick put the
   pins back up, and the first roll in the first second after opening was lost.

## What changed

| | Before | After |
|---|---|---|
| Rack | head pin at the back | head pin facing the bowler |
| Contact | 8.94 px (d² < 80) | 9.27 px (d² < 86) |
| Drift by level | 0, 8, 14 | 0, 80, 120 |
| Targets (score, pins) | 5 and 6 (20 and 24 pins) | 7 and 7 (28 pins on each lane) |
| Power at a new frame | last value | 0.5 |
| End card | pins only | also "Level 2 opens at 28 pins." or "Level 2 cleared at 28 pins." |
| Cabinet callbacks | new on every render | one identity for GameApp's life (stableHandlers.ts) |

Spacing stays 18 by 16. I tried 16 by 14 (closer to a real lane's proportions) and it was too generous.
With 18 by 16, rolling one aim step left into the pocket beats rolling dead centre, as in real bowling.

## Model (10,000 games per row, from the BowlGame code)

| Lane | Beginner reaches 28 | Decent player reaches 28 |
|---|---|---|
| Level 1, dry | 53% | 95% |
| Level 2, drift 80 | 8% | 83% |

A straight roll that never touches the arrows gets 24 on both lanes, so the end card shows it is 4 short.
Level 2 needs the player to read the drift and aim two steps left.

## Real-input play (bowl.mjs, play.txt)

Real mouse holds for power and arrow keys for aim. The only hooks used are the labelled setup ones, bootPlay and
openCab. One player never aims ("straight"). The other aims at the pocket and sends the second ball toward the
side with more pins standing ("reader").

- Level 1: straight 24, reader 30 (clears Level 2).
- Level 2: straight 24, 24; reader 27, 27. An earlier run at the same settings got 28 once.
- Page errors: 0.

## Pause check (pause.mjs, pause.txt)

- I rolled 300 ms after opening, then paused and resumed. The lane was the same pixel for pixel afterwards.
- I paused in the middle of a roll. After resuming, the roll finished: 100 pin pixels were left of 484.
- Page errors: 0.

scripts/stable-handlers.test.mjs covers the callback fix (4 tests).
