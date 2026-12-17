# Scripts — room beats, not the old eight-card intro (13 December 2026)

Only `scripts/` changed. Each script was run once. Outputs are in this folder. The copies under `docs/preview/ui-qa/` and `docs/audit/2026-11-18-site/` were put back, so this folder is the record.

## Shot scripts

`setIntro(i)` for any i is the cold open now. These three shoot that with `setIntro(0)`, and one frame of each room beat with `setRoomIntro(id, 0)`. The ids are `mabel`, `elena`, `door`, `holt`, `marcus`, `jordan`, `priya`, `tommy`.

| Script | Output | What the frames are |
|---|---|---|
| `scripts/shots-intro.mjs` | `shots-intro/` | Cold open plus the eight beats, at 1100×720 and 1920×1080. The old cafe-pan pair is gone: those indices were the cold open. |
| `scripts/shots.mjs` | `shots/` | Same nine, then the builder, the rooms, the catch cabinet, and Academy. |
| `scripts/play-eval-visual.mjs` | `play-eval-visual/` | Cold open, eight beats, and a second Mabel beat after boot. Page errors: none. |

Checked by eye: `shots-intro/intro-cold-1100x720.png` is the player alone at the rail. `intro-mabel-1100x720.png` is Mabel's café line. `intro-holt-1100x720.png` is Holt in Control.

## Walking scripts

Whenever `getRoomIntro()` is not null, the script presses Escape and reads the talk. At a question it waits 600 ms and presses 1.

| Script | Output | Result |
|---|---|---|
| `scripts/site-screens.mjs` | `site-screens/` | `room beat cleared`, then `walked in`. Every desktop app opened. Page errors 0. `SCREENS_EXIT:0`. |
| `scripts/site-shift.mjs` | `site-shift/` | Eight runs (four reactors, two sizes). Each one logged `room beat cleared` and `walked in`, then the lot, the corridor, and Control. `SHIFT_EXIT:0`. Page errors 0. |
| `scripts/playthrough.mjs` | `playthrough/` | 33 scenes, 9 failed. The walk did not stall: the lot and Control were reached at both sizes. Exit 1 is those 9 scene checks, listed below. |

Mabel's beat plays as you enter the café, so it is cleared before the later "find Mabel and press E" step. Her talk is already done, and that step looks for her name on screen. `site-shift` treats `mabelTalked` as met and keeps walking. `playthrough` still marks the Mabel scene failed, then walks on.

The reactor-hall key path in `site-shift` is still false on some runs (`hall: false` while the room is Control). That is the door from Part 3, not a beat. A few seconds of walking after it did land in the reactor hall on the pace check. No page errors.

`playthrough` failures, both widths unless noted:

- Mabel not in range. The beat's talk was already read.
- Holt's dialogue did not open. His beat was read on the way into Control, so the later E is a second talk and he was not in range.
- The incident card did not open, so the catch (and the desktop hide, which is a second shift) had nothing to click.
- LOAD.CAB was not reached. The script was still in the corridor.

No game file was edited. Tests after this change: 589 pass, 0 fail.

Part 6 followed this pass. The counter is in `docs/audit/2026-12-13-grok/6-elena/`.


