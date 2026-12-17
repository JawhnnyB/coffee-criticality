# Part 2 — the introduction pictures (17 December 2026)

No image model. Words were not changed. The only numbers changed in `src/game/content.ts` are `focus` on the lines named below. `zoom` was left alone: the painter does not use it.

Shots are at 1280×720, after the line finished typing (`setRoomIntro`, labelled setup). Before: `shots-before/`. After: `shots-after/`. Before/after crops at ×4: `crops/`.

## How the camera actually moves

`introPaint.ts` `focusOy` reads only the second percentage. `oy = round(clamp(y) * 52)`. The scene window is the full 320×128 of a 320×180 picture, starting at that row (`sceneWindow` in the same file). The first percentage and `zoom` are stored on the line and not drawn. A thing at the left or the right stays where it was painted. "The camera lands on it" below means the thing is inside that 128-row window.

## What was painted

All of it in `tools/artkit/scenes.py`, from the room kits and the scene palette. Letters are the 3×5 font, stamped, not painted.

| Picture | What changed |
|---|---|
| `scene-lot.png` | The lot is graded to before sunrise (blue sky, a thin dawn band). The child seat sits in the van's rear instead of on the asphalt beside it. |
| `scene-threshold.png` | The rack is two pegs: an empty coat hook, and a yellow hard hat. The control door is open, and the board in the gap is lit. The rebake also draws the hall runner the tool already draws; the shipped png had drifted from that runner. |
| `scene-control.png` and `scene-control-colt.png` | A stamped **A** on Board A. Same plate on both. Only the person differs. |
| `scene-bench.png` | One gauge up on the wall with the needle down (it reads lower). One gauge under his hand with the needle up. A pencil in front of the hand. |
| `scene-break.png` | A bowling pin and a ball, no letters. |
| `scene-wing.png` | The squiggle tag is an **IN SERVICE** card on the flange. His padlock is still there. |
| `scene-cafe.png`, `scene-core.png` | Not repainted. The chair, kettle, cups and door were already in the café. The vessel and the rail were already in the core. |

`reference/intro/` now matches this bake, including `intro-lot.png`, `intro-door.png` and `intro-you.png` (the wing), which are composites of these pictures. The reference copies of the bench, the break room, control and the threshold were already behind the pictures in the game, so their pixdiff boxes are the whole frame. The game's own files changed only in the boxes in the pixdiff note.

## Every exchange

In the picture: yes / no / too small. Camera: yes if the named thing is inside the window after the focus change.

### Mabel — the café

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | the warm chair | yes — she is in the velvet chair | yes — focus moved from 48% to 78% so the seat is in the window |
| 1 | the coffee (the kettle) | yes — copper kettle on the counter | yes |
| 2 | pouring, the cup | yes — cups under the machine and on the little table | yes |
| 3 | sitting | yes — the chair | yes |
| 4 | the door people hover by | yes — the lot door on the right edge | yes vertically. It stays at the edge because the painter does not pan sideways |

### Elena — the lot

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | before the sun is up, the lot | yes — blue sky, dawn band, the van | yes — focus moved from 64% to 22% so the sky is in the window. At 64% the sky was cropped off |
| 1 | the child seat in the back of the van | yes — the blue seat is in the van, not beside it | yes |
| 2 | her daughter's seat | yes | yes |
| 3 | why she is early | the dawn is still in the window | yes |
| 4 | handovers | Elena, in the lot | yes — the person, not a new object |

### The door

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | the empty coat hook | yes — the left peg is empty | yes — focus 32% |
| 1 | the yellow hard hat on the other peg | yes | yes — focus 28% |
| 2 | the open door, the lit board | yes — the control door is ajar and the lamps in the gap are on | yes — focus moved from 48% to 10%. At 48% the door (the top 16 rows) was above the window |

### Holt — the board

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | Unit 1 holding, Holt | yes — Holt, and the lower half of Board A | yes for him. The line does not say Board A |
| 1 | the board | yes — Board A, with a stamped A | yes — focus moved from 70% to 38%. At 70% only the bottom of the board was in |
| 2 | a catch | Holt | yes — the person |
| 3 | the line | yes — the console beside the board | yes |
| 4 | reading it twice | Holt | yes |

### Marcus — the bench

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | two gauges, one under his hand, one on the wall | yes — needle up in his hand, needle down on the wall | yes — focus 16%, so both are in the window |
| 1 | the wall gauge reads lower | yes — the wall needle points down | yes — focus moved from 42% to 18% |
| 2 | the number he defended (the pencil) | yes — a pencil in front of his hand | yes |
| 3 | say the number first | Marcus | yes |
| 4 | two gauges arguing | yes — both gauges | yes — focus moved from 55% to 14%. At 55% the wall gauge was above the window |

### Jordan — the break

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | out here (the break room) | yes — the room | yes |
| 1 | the break room | yes | yes |
| 2 | break room, anywhere people can hear | yes — the room | yes |
| 3 | keeping one quiet | Jordan | yes |
| 4 | bowling after shift | yes — a pin and a ball, no letters | yes |

### Priya — the core

Not repainted. The vessel and the rails were already in `scene-core.png`, and every exchange's window includes the vessel. The rails sit in the middle of the picture, so they are in each window too.

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | the core, standing next to it | yes | yes |
| 1 | seeing it | yes | yes |
| 2 | feeling it, not the sheet | yes — the upper half of the vessel | yes |
| 3 | it looks still, the heat has to leave | yes — the vessel and the rails | yes |

### Tommy — the wing

| # | The line names | In the picture | Camera |
|---|---|---|---|
| 0 | pump two, his lock | yes — the pump, and the padlock on it | yes |
| 1 | the IN SERVICE card on the flange | yes — the card reads IN SERVICE | yes |
| 2 | that card, on a pump that should be dead | yes | yes |
| 3 | not touching it | the pump is still in the window | yes |
| 4 | boring, his fingers | Tommy | yes |

## Left as they are, and why

- **Sideways pan and zoom.** Changing those numbers would not move the picture. Noted here instead of writing dead numbers. The café door stays at the right edge for that reason. It is still in the window.
- **Mabel's kettle, cups, chair and door** were already painted in the café. Only the chair's line needed the camera moved down onto the seat.
- **Priya.** The core and the rail were already there, and the camera already landed on them.

## Checks

`npx tsc --noEmit` — exit 0.

`npm test` — 594 pass, 0 fail. Output in `test.txt`.

`python3 tools/artkit/pixdiff.py --fix` — `pixdiff.txt`. The pixel lines are the seven pictures above, the three intro composites, and the reference copies. No other tracked picture changed. Untracked cabinet pngs are not this part and were not committed.

`python3 tools/artkit/check.py` — every pair matched except `reference/intro/brief.png` (25482 pixels). The morning-brief mock crops the control picture from row 80, and the only control pixels this part changed are the A plate at rows 26–34, so that failure was already there. It was not "fixed" by rewriting the brief.
