# The molten salt reactor in 3D (25 December 2026)

Claude, on `c/plant3d-msr`, on the owner's PC. Task 3 of `docs/pc/2026-12-25-plant3d.md`. Built on `c/plant3d-pebble`. **This branch holds all four plants and the button.** Not merged.

| Check | Result |
|---|---|
| `build.py msr`: 87 parts, 16 pipes, 2 loops | Every check passed. 59,170 triangles (limit 90,000), 1.76 MB (limit 3) |
| The fuel loop and the clean salt loop | Both close, pipe by pipe |
| The drain line | Joined from the vessel, through the freeze valve, to each of three tanks |
| Does the checker still catch mistakes? | It found the flow distributor cutting into the core can. The report says it is half-round, and now it is. Moving a heat exchanger pipe 40 cm on purpose: 1 fault |
| Sizes | 32 with a source, 8 placed |
| In the game at 1280x720 and 390x844, by real clicks, and with reduced motion | Pass for all four plants |
| Unit tests, `tsc`, `vite build`, `eslint` on the changed files | 868 of 868. The rest pass, with one lint warning that was already there |

`msr-sheet.jpg` is what `build.py msr --pictures` makes. `game.jpg` is the game.

**A wrong link, corrected.** `SIZES.md` gave https://www.osti.gov/servlets/purl/4034157 for ORNL-TM-728. That page is ORNL-TM-732, the safety analysis. The sizes here were read from the copy of TM-728 now linked there. It is a scan with rough text, so each size was read in its table.

**Temperatures** are from `msrPresetFull` in `src/game/plantModel/msr.ts`: fuel salt 654 and 635 °C, clean salt 576 and 543 °C.

**Known limits**
- Where things stand follows figures 4.5 and 5.2 by eye. The drain tanks are drawn closer to the reactor than they were.
- The core can is drawn 1.5 cm wider than it was, to clear the game's graphite blocks.
- The drain pipes are drawn thicker than they are, so that the freeze valve can be seen.
- Left out: the steel cell, thermal shield, heaters, insulation, freeze flanges, baffles, off-gas system, blowers and ducts.
- The drain does not run in 3D when you drain the live plant. The live boards for salt and pebbles do not have the 3D view.
- **Not checked:** a real phone.
