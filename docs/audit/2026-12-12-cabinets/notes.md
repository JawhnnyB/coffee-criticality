# Cabinet proof, 12 December 2026

Real keys and clicks. `openCab` was the only hook. Flags were read after a run, never set. No game file was changed.

The ladder is `src/game/cabLevels.ts`. A clear score on level 1 unlocks level 2. A clear score on level 2 unlocks level 3. Golf and bowl also wait on the host's trust for level 3 (`recordCab`). DELAY, LOAD and PHYS have no ladder. Board (`floor`) opens the parlor list.

## Reached level 3

| Cabinet | How | Clear | Picture |
|---|---|---|---|
| ROD.BANK | Shift+1, Shift+2, Shift+3 withdraw A–C to 228. Shift+4 until D is 128–136, then wait. Level 1 ended "Critical". Level 2 and 3: insert or withdraw bank D to keep ρ inside the band. Both ended "Held critical". | score 7, then 7. Flags `cab:rods:2` and `cab:rods:3`. | [rods-prove-l3.png](rods-prove-l3.png) is the level 3 board. [rods-prove-l1-end.png](rods-prove-l1-end.png) and [rods-prove-l2-end.png](rods-prove-l2-end.png) are the two clears. |
| PLOT.CAB | Click the beds. Pest first, then ripe, then dry, then seed, then dirt. | Basket 114 cleared level 1 (needs 6). Basket 102 cleared level 2 (needs 8). Next open was Level 3. | [plot-level-after.png](plot-level-after.png) |
| CATCH.CAB | Click Start hunt. Click the red lie on the canvas. Space signs a board with no red lie. | One session: 2/5, 1/5, 1/5, then 5/5 (unlocks level 2), 2/5, then 4/5. Flags after that hand: `cab:catch:2` `cab:catch:3`. The next open in that same session was Level 3. | [catch-cleared-l1.png](catch-cleared-l1.png) is the 5/5. [catch-cleared-l2.png](catch-cleared-l2.png) is the 4/5. That card still says Level 2, because the badge is the level just played. The unlock is the flag and the next open. |

## Played, not level 3

| Cabinet | What happened | Where it stuck |
|---|---|---|
| BOWL.CAB | Mouse down on the lane charges the shot. Mouse up rolls the ball. Straight full-power shots scored 6 pins. A medium hold scored 15. One left or right arrow before a medium hold also scored 15. [bowl-p-500.png](bowl-p-500.png) is an 11-pin card. | The ladder wants 5, which is `floor(pins / 4) >= 5`, so 20 pins. Best card was 15 (recorded score 3). Level 2 never opened. Level 3 would also wait on Jordan. |
| PEBBLE.CAB | Opened at Level 1. [pebble-open.png](pebble-open.png). Drops were clicked. No hopper finished in the catcher. | Still level 1. Needs a recorded score of 5, then 6. |
| FISH.CAB | Opened at Level 1. [fish-open.png](fish-open.png). A click on the water spawned a fish. The pointer was not held on it long enough to fill a creel. | Still level 1. Needs 4 in the creel, then 5. |
| GOLF.CAB | Opened on Cafe green, level 1. [golf-open.png](golf-open.png). Strokes were taken. The five-hole card never came up. | Still level 1. Needs a recorded score of 8, then 8, and Mabel's trust for level 3. |
| HORDE.CAB | Opened on round 1. [horde-open.png](horde-open.png). Fire was held. The run was left before the death card, so no kill total was recorded. | Still level 1. Needs 20 kills, then 30. |

## No level 3 to reach

| Cabinet | What the screen did | Why |
|---|---|---|
| DELAY.CAB | [delay-prove.png](delay-prove.png). "Hold the slope." No level badge before or after a click and Space. | `cabLevels.ts` does not ladder DELAY. The file is frozen. |
| LOAD.CAB | [load-prove.png](load-prove.png). No level badge. | LOAD is not laddered. |
| PHYS.CAB | [phys-prove.png](phys-prove.png). No level badge. | PHYS is not laddered. |
| Board (`floor`) | [floor-prove.png](floor-prove.png). The parlor list, mode `cabs`. No level badge. | `openCab("floor")` opens the hall. It is not a game with a score. |

## Bugs for C

Escape on a cabinet does not leave it. `GameApp.tsx` listens for Escape in the capture phase, calls `stopImmediatePropagation`, and opens the pause sheet (`data-testid="hold-pause"`). `keyGate.ts` says Escape leaves the cabinet. The cabinet's own Escape handler never runs. While that pause flag is set, the cabinet loops (rods, and the others that check it) do not advance. A later click on `hold-resume` clears it. Not patched.

Holding Shift to withdraw a rod bank does not freeze ROD.BANK. Shift+1–4 is how level 3 was reached.

## Not done

Pebble, fish, golf and horde were not carried to a clearing score. Bowl was, and the best card was 15 pins. Teaching text was not changed.

**Later the same day (C, `c/bowl-fair`, merged to main):** two of the notes above are out of date.
- Bowling was not a target problem. The rack was drawn upside down, so no strike was possible, and level 1 was the hardest level. The rack, the drift and the targets are fixed: 28 pins on each lane. See `docs/audit/2026-12-12-bowl/`.
- `cabLevels.ts` is not frozen. `DelayGame.tsx` is. DELAY has no ladder by design.
