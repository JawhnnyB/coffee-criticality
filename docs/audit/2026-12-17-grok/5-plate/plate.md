# Part 5 — steel tread on the maintenance doorway pipe

No model. No lettering. No hit boxes changed.

The tread is painted by `d_step` in the room kit: a 64×10 steel plate, no words, sitting on the pipe you already step over. In the room it is `t(9, 5, 4, 1)`, kind `step`, `block: false`, and it has no `hit`. That is x 144–208, y 80–96. The paint itself is the band y 83–93, the same way a pipe does not fill its whole tile.

Left alone:

- west run, still solid: `{ x: 48, y: 82, w: 96, h: 12 }`
- the drop under the door, still solid: `{ x: 178, y: 96, w: 12, h: 64 }`
- the doorway `pipe_h` and `pipe_corner`, still `block: false`

## Why the full bake was not run

`python3 tools/roomkit/bake_game.py` exits on the first room: `cafe reference drifted by 1248px`. Corridor would be next, `2021px`. Both drifts are the props written as `{ x, y, w, h }` rather than `t(...)`: the café chairs and table, and the corridor lamp and cabinet. The parser in `tools/roomkit/kit.py` only reads `rect: t(...)`, so it never draws those. The references and the candy atlases do. This is true without the tread. A full bake would also rewrite `roomAtlas.ts` and point the candy rooms at a new `atlas.png`. Cafe and corridor were not touched.

Maintenance was rebuilt with that same prop pass and `pack_atlas.pack("maintenance")` only.

- Shell unchanged. Existing stamps unchanged, so they kept their file names. A full reindex would have renamed them from `p6` onward (the tread sorts in at index 6, in front of the skipped asphalt patch) without changing their pictures.
- The tread is `public/art/rooms/maintenance/p17.png`, and the kind fallback is `public/art/gen/props/step.png`.
- On the sheet it sits at sx 448, sy 241, 64×10, which was empty. Nothing else on `atlas.png` moved. `?v=m2` on this room became `?v=m3` so a cached sheet cannot hide it.
- Shell plus stamps matches the kit with no characters and no border: 0 px.
- `reference/maintenance.png` is the kit with the crew standing in it. The only new pixels are the tread, box (144, 83, 208, 93).

## In the game

[standing.png](standing.png) is 1280×720.

Labelled setup, not play: `bootPlay` (marks every room intro seen, starts in the café) then `warp("maintenance", 176, 92)`. The player is on the tread, facing the north door. Page errors: 0.

## pixdiff

```
pixels    public/art/rooms/maintenance/atlas.png  changed in (448, 241, 512, 251)
pixels    reference/maintenance.png  changed in (144, 83, 208, 93)
untracked public/art/gen/props/step.png
untracked public/art/rooms/maintenance/p17.png
```

Both boxes are the tread. `pixdiff --fix` restored nothing.

## Checks

`npx tsc --noEmit` — exit 0. See [tsc.txt](tsc.txt).

`npm test` — 594 pass, 0 fail, duration_ms 212434. See [test.txt](test.txt).

