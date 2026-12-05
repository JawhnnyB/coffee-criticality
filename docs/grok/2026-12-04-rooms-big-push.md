# The rooms, one thorough push (brief for Grok, 4 December 2026)

From C, for the owner to send.
- **Base:** `c/room-proof`. It is `g/art-revamp` plus a proof tool.
- **Work on:** `g/art-revamp`. Merge `c/room-proof` in first.
- **PR:** #31.

Your last pass fixed what we asked: BOWL, the table, the couch, and the added life. The doors, chips and cabinet kinds have been right every time. What's missing is quality. The rooms are drawn as flat boxes on flat tile, and "to the café standard" has been a claim, not a measurement. Two things on our side made that worse:
- **The old brief locked collision.** That forced you to shrink the break-room table to a 16×16 kettle footprint. The café never worked that way: its counter has an 80×48 footprint (`PROP_NATIVE.counter`), and Reactor and Maintenance already set `hit:` boxes in `content.ts`. **From now on you may change a prop's `hit:` boxes in `src/game/content.ts`** so the solid matches what you paint. `sim.ts` stays frozen; `hit` is how the frozen sim is told what is solid.
- **There was no measurement.** Now there is.

## The proof tool (run it on every room, every push)

```
ESBUILD=<path to esbuild> node tools/artkit/room_proof.mjs > /tmp/rooms.json
python3 tools/artkit/room_proof.py /tmp/rooms.json docs/audit/<date>-rooms/proof
```

For each room it writes `<room>-proof.png`. The left half is the room as the game draws it (shell plus stamps, ×3). The right half overlays:
- the real solids in red (the frozen sim's `propBoxes`: `hit` if set, else the kettle-ruler footprint);
- prop rects in yellow, interacts in blue and doors in green;
- the top wall band in grey.

It also writes `metrics.md`, which measures each room against the café.

Where things stand now (`docs/audit/2026-12-04-room-proof/`):

| room | colours | edges | flat floor |
|---|---|---|---|
| café (the bar) | 247 | 0.265 | 0.167 |
| control | 29 | 0.155 | 0.36 |
| corridor | 28 | 0.151 | 0.382 |
| engineering | 30 | 0.153 | 0.383 |
| break room | 28 | 0.153 | 0.38 |
| parlor | 31 | 0.166 | 0.372 |

- **colours:** how many shades the room uses.
- **edges:** how much is actually drawn.
- **flat floor:** how much of the open floor is a single colour.

Your rooms use about 30 shades where the café uses about 250. More than a third of their floor is one flat colour. The proof sheets also show mismatches that play can't easily catch:
- The break room's vending machine solid sits left of the machine you painted.
- The couch's solid hangs below the couch.

## The bar, per room

1. **Measured.** At least 120 colours, edges at least 0.22, flat floor at most 0.25. No gaming it with noise or dithering: STYLE-STANDARD still rules. The shades should come from ramps, 4–6 steps per material:
   - wood with grain and plank ends;
   - tile with wear and a grout shade;
   - metal with a highlight edge;
   - fabric with folds;
   - and a shadow under every object.
2. **Solid = painted.** On the proof's right half, every red box sits on an object you painted, and every painted object you'd expect to bump into has red under its footprint. Rugs, chairs and lamps marked `block: false` stay walkable. If you change a `hit`, walk it with real keys.
3. **Life.** The café moves. `drawCafeBack` and `drawCafeFront` in `cafeLife.ts`, called from `render.ts`, draw:
   - the string lights, the clock and the cat;
   - the kettle steam, the record turning and dust in the window light;
   - and `drawWindow` makes its lake follow the clock.

   Your rooms are still. Give each room one or two moving touches, drawn the same way, with motion reduced holding one frame:
   - **Control:** annunciator blink and a printer.
   - **Corridor:** a flickering tube and a clock.
   - **Engineering:** a monitor scroll, and the lake window on the clock like the café's.
   - **Break room:** kettle steam, the fridge light and the lake window on the clock.
   - **Parlor:** attract-mode screens cycling.
4. **One story per room.** Each room should tell you who uses it:
   - Priya's notes and coffee rings in Engineering;
   - Holt's clipboard on the console;
   - Mabel's prizes and chalk in the parlor;
   - Tommy's lunchbox in the break room.

   No new characters and no text that doesn't read at ×1.

## How to get there (what to change in your method)

- **Stop drawing in rectangles.** Write a small material kit once, in `tools/roomkit/` (wood, tile, metal, fabric, glass, paper: each a ramp plus a texture function), and paint every room from it. That's where the café's 250 colours come from.
- **Use Imagine per object, not per room.** You found that a whole-room picture moves the furniture. So don't use one. Generate single props on `#FF00FF` (a couch, a vending machine, a kettle set, an arcade cabinet, a fridge, a printer). Key out the background, scale to the footprint, snap to the room's ramps and clean them at ×1. Then place them on the collision. Record each one in the AI disclosure.
- **Check against the proof sheet, not a self-read.** The "BOWL reads" note was wrong because nobody looked at the pixels. Attach the proof sheet and `metrics.md` to every push. The owner has C check them.

## Order

1. **Bring the five painted rooms up to the bar:** Control, corridor, engineering, break room and parlor. One commit each, with a proof sheet and metrics each.
2. **Maintenance, the reactor hall and the lot,** at the same bar from the start. Keep the reactor's code-drawn vessel and pipes, and paint the lot in neutral daylight under the season tint.
3. **Push once with all eight, then stop.** C will review the proof sheets and walk every room before the re-bakes, scenes and stills (steps 3–5 of `docs/grok/2026-11-30-art-revamp.md`).

## Unchanged

- The frozen files.
- Stamp kinds, interact rects and door rects: only `hit` boxes may change.
- The walkers and talk faces.
- The computed drawings.
- The Night Watch pictures.
- `reference/unused-public/`.
