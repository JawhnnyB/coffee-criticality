# The boiling water reactor in 3D (25 December 2026)

Claude, on `c/plant3d-bwr`, on the owner's PC. Task 1 of `docs/pc/2026-12-25-plant3d.md`.

| Check | Result |
|---|---|
| `build.py bwr`: 131 parts, 38 pipes, 2 loops | Every check passed. 88,524 triangles (limit 90,000), 2.67 MB (limit 3) |
| `build.py pwr` after the changes to the checker | Every check passed, same 157 parts and 45,064 triangles |
| Does the checker still catch mistakes? | Moved a steam line into the feedwater: 3 faults. Lowered the pumps' suction 60 cm: 2 faults, both "60 cm short" |
| Room for the game's core | No part has a point inside it |
| Sizes | 47 with a published source, 12 placed |
| The viewer at 390x760 and 1280x760, on the graphics card (`viewer.jpg`) | 0 errors, nothing off the side. Opened, came closer, tapped 18 and 25 kinds of part |

`bwr-sheet.jpg` is what `build.py bwr --pictures` makes.

**What changed in the kit.** `check.py` has the BWR's intended joints in `NESTED`, each group with its reason. Overlaps between those pairs are not reported. `pictures.py` stands 6 % further back, because the torus was cut off. The viewer has a color for standing water.

**Temperatures** are from `bwrPresetFull` in `src/game/plantModel/bwr.ts`: steam 286 °C, feedwater 191 °C, and 275 °C for the water going to the core, which the recirculation lines carry.

**Not checked:** a real phone, and whether somebody who works at a Mark I would recognize it.

**Known limits**
- Opening the vessel leaves five inlet nozzles in the air, held by their risers.
- 187 separators are drawn. The real number was not found.
- The vessel's height is placed. Peach Bottom's own table leaves it out as security-related.
- The vents are wider than the header they meet, as published. The fitting that joins them is not drawn.
- The five risers of a loop are joined and checked pipe by pipe. The closed loop that is checked and drawn goes through the middle one.
- Left out: the concrete shield round the vessel, platforms, relief and isolation valves, core spray and the reactor building.
