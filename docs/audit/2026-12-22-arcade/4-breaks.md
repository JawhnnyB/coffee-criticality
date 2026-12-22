# What still breaks the two looks

Step 4. Nothing here was changed. A screen is listed only when it is a plant display (a diagram, a chart, a camera that is not the night-watch exception) and it still uses colours from outside the screens table, or a cream paper ground.

Paper that is the world was left off this list on purpose: the title, the badge, the opening, the rooms, the talks, the morning jobs, the pause map, the scrapbook, the end of day, the ending, and the laptop's own paper (Settings, Music, News, NRC, the radiation note). Night cameras are the exception in the rules, so the night watch is not listed. The plant cutaways go through `screenPalette.ts`, which this pass did not touch.

## The bench drawing, apart from the bar

`3-bench.png`. The temperature bar is the new ramp. The pipes are not. They still take `bandColor()`, which reads the old teal-to-red bands.

- [src/game/PixelSchematic.tsx](../../../src/game/PixelSchematic.tsx) line 219, `bandColor` for the hot and cold legs
- [src/game/schematicMath.ts](../../../src/game/schematicMath.ts) line 6, `BANDS` (frozen; not edited)
- [src/game/PixelSchematic.tsx](../../../src/game/PixelSchematic.tsx) line 32, ground `#1c1410` instead of `#100c14`
- [src/game/PixelSchematic.tsx](../../../src/game/PixelSchematic.tsx) line 34, orange `#e8963a` on the HEAT mark

Colour-safe bands were left on the old ramp, as the step asked. That path is not a break.

## Friday desks

`4-sweep/friday-desk.png` is the PWR shuffle. The card is cream paper, and the flux colour is a green-to-red blend, not green, blue, purple, red. The other three desks were not opened: the unit built for the sweep is a PWR, and a second pass through the builder did not finish. Their colours are in the file below.

- [src/game/FuelShuffle.tsx](../../../src/game/FuelShuffle.tsx) line 9, `heat()`
- [src/game/FuelShuffle.tsx](../../../src/game/FuelShuffle.tsx) line 75, paper `#f3e6d0`

The other three Friday desks use the same paper shell, and their own off-table colours:

- [src/game/refuel/RefuelDesks.tsx](../../../src/game/refuel/RefuelDesks.tsx) line 14, paper `#f3e6d0`
- [src/game/refuel/RefuelDesks.tsx](../../../src/game/refuel/RefuelDesks.tsx) line 159, pin colours `#ead48c`, `#d9822b`, `#6f8f6a`
- [src/game/refuel/RefuelDesks.tsx](../../../src/game/refuel/RefuelDesks.tsx) line 254, water `#4f86ad` and `#c9dce8`
- [src/game/refuel/RefuelDesks.tsx](../../../src/game/refuel/RefuelDesks.tsx) line 506, salt chart ground `#fff8ea`

## Core map, results, the monitor, CORE CAM

Opened from the desktop.

- Core map cells, [src/game/ReactorApps.tsx](../../../src/game/ReactorApps.tsx) line 315: fresh fuel is cream `#f3e6d0`, then gold `#c9a227`, then wood `#6a4a32`
- Results meter, [src/game/ReactorApps.tsx](../../../src/game/ReactorApps.tsx) line 228: track `#dcc8aa`, fill leaf `#6b8f71`, gold `#c9a227`, or `#b85c4a`
- Plant monitor, [src/game/PlantMonitorApp.tsx](../../../src/game/PlantMonitorApp.tsx) line 21: ground `#16110d`, letters gold `#e8c450`, alarm `#b85c4a`
- CORE CAM, [src/game/camDraw.ts](../../../src/game/camDraw.ts) line 19: screen `#1c1410`, and the rest of `COL` (steel `#3d5c66`, gold `#c9a227`, copper `#c4783a`, cream `#f3e6d0`)

## Academy diagrams

Modules 1 to 15. The charts use a warm kit, not the screens table.

- [src/game/academy/Diagrams.tsx](../../../src/game/academy/Diagrams.tsx) line 46, `C` (`#16110d`, cream `#f3e6d0`, copper, sky `#8cd2fa`, leaf `#8cb094`, gold `#e8c450`)

## DELAY

The playfield is still the old palette. The file is frozen, so it was not edited.

- [src/game/DelayGame.tsx](../../../src/game/DelayGame.tsx) line 321, ground `#16110d`
- [src/game/DelayGame.tsx](../../../src/game/DelayGame.tsx) line 337, cream `#f3e6d0` on the moving marks
- [src/game/DelayGame.tsx](../../../src/game/DelayGame.tsx) line 356, bad `#b85c4a` and leaf `#6b8f71`
