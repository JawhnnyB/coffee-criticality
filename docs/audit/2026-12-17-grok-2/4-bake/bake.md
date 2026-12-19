# Part 4 — the room bake reads pixel rects

No model. No room in `content.ts` was edited. No picture under `public/` changed.

## The parser

`tools/roomkit/kit.py` `parse_rooms` only matched `rect: t(...)`. The café's two extra chairs and the little table, and the corridor lamp and cabinet, are `{ x, y, w, h }` pixels. The same helper in `tools/artkit/kit.py` had the same hole. Both now read either form.

`t(c, r, w, h)` stays in tile counts. A pixel rect is stored as pixels / 16, because `draw_prop` multiplies by `TILE` and that product has to land on the pixel. Checked for every one of those five rects: `int(n / 16 * 16) == n`.

The table still draws nothing. There is no table drawer in the kit, same as `laptop` and `shelf`. The maintenance floor patch `kind: "asphalt"` still parses as a prop and still has an empty box, so a full enumerate still skips `p7`. That was left alone.

## Why the old references could not match

Rendering the rooms as they were when `reference/cafe.png` and `reference/corridor.png` were baked (commit `9ce78f8`) is 0 px against those files. The live file is not that bake.

- Café chairs were `t(12, 10, 2, 2)` and `t(15, 11, 2, 2)`. They moved on 26 Nov (`27d0db2`) to `{ x: 194, y: 166, w: 28, h: 22 }` and `{ x: 242, y: 182, w: 28, h: 22 }`.
- Corridor lamp was `t(4, 8, 2, 2)` and the cabinet `t(18, 8, 2, 3)`. They moved on 12 Dec (`3e1d6c5`) to `{ x: 64, y: 156, w: 32, h: 32 }` and `{ x: 288, y: 150, w: 32, h: 48 }`, off the runner.

Drawing the live rects against the old pictures:

| room | px | box |
|---|---|---|
| cafe | 1308 | (194, 163, 271, 210) |
| corridor | 2682 | (68, 124, 322, 200) |

Before the parser fix the same boxes were 1248 px and 2021 px: the old furniture, with nothing drawn on top of it. The crops are `cafe-reference-before-x4.png`, `cafe-kit-after-x4.png`, `corridor-reference-before-x4.png`, `corridor-kit-after-x4.png`.

Those two references were rebaked from the kit, characters included, the same call the checker uses. After that, all eight rooms are 0 px. `reference/maintenance.png` was already the kit with the tread, and it was not rewritten.

## The bake

`python3 tools/roomkit/bake_game.py` exits 0. Log: [bake-log.txt](bake-log.txt).

It checks every room against its reference before it writes. Candy rooms stay on `candy.png`. `pack_atlas.py` does not rewrite `roomAtlas.ts`, and it does not write an atlas whose pixels would move. Reactor, maintenance and the gate each came back 0 px against the sheet that is already shipped.

A full enumerate would reindex the maintenance stamps: the tread sorts in at `p6`, in front of the skipped asphalt patch, and the shipped tread is `p17`. The café chairs would also change size, because 28×22 is not the old 32×32 tile chair. The bake keeps any shipped PNG whose pixels differ, and it does not add the new names (`cafe/p11.png`, `cafe/p12.png`, `maintenance/p7.png`, `maintenance/p16.png`). `roomArt.ts` is kept for the same reason. The game does not draw those procedural stamps. Café, parlor, corridor, control, engineering and the break room draw `candy.png`.

The sprite sheets the baker emits do not match the sheets in `public/art/gen/sprites/`. They were left as shipped. That difference is older than this parser fix.

`pixdiff` against this commit's parent: the only tracked pictures that differ are `reference/cafe.png` and `reference/corridor.png`, in the boxes above. Nothing under `public/`.

## In the game

[cafe.png](cafe.png) and the other `*.png` stills here are 1280×720. Labelled setup, not a walk: `bootPlay`, then `warp` to each room. The script is [rooms.mjs](rooms.mjs). These are the candy sheets, not the kit references, and they are the same pictures `main` draws, because no file under `public/` and no `roomAtlas.ts` line changed.

## Checks

`npx tsc --noEmit` — exit 0.

`npm test` — 594 pass, 0 fail. The count on `main` did not fall.
