# The pebble bed in 3D (25 December 2026)

Claude, on `c/plant3d-pebble`, on the owner's PC. Task 2 of `docs/pc/2026-12-25-plant3d.md`. Built on `c/plant3d-game`, not on `main`, because the kit and the button are there. Not merged.

| Check | Result |
|---|---|
| `build.py pebble`: 49 parts, 12 pipes, 2 loops | Every check passed. 47,960 triangles (limit 90,000), 1.56 MB (limit 3) |
| The helium loop, and the pebbles' own loop | Both close, pipe by pipe |
| Does the checker still catch mistakes? | It found two helium channels running through the hot gas duct, now moved aside. Ending the connecting vessel 57 cm early on purpose: 1 fault |
| Sizes | 25 with a source, 11 placed |
| In the game at 1280x720 and 390x844, by real clicks, and with reduced motion | Pass. 16 to 17 kinds of part answered a tap |

`pebble-sheet.jpg` is what `build.py pebble --pictures` makes. `game.jpg` is the game.

**What changed in the kit.** `kit.py` can now make a pipe that carries another pipe (`sleeve`), and a loop can run slower than another (`pace`): pebbles are slower than helium. `check.py` has this plant's joints in `NESTED`, with reasons.

**What changed in the game.** The camera turns about the middle of the plant, since this one stands to one side of its core. Coming closer goes to the core. The dots of flow are hidden by walls according to the size of each plant's own pipes.

**Temperatures.** Helium, 250 and 693 °C, is from `htrPresetFull`. That model has no steam or feedwater, so those are the design's 440 and 104 °C, and the screen says so.

**Known limits**
- The size of the hot pipe, the length of the duct and the heights of the two vessels against each other are placed, from figures 4.1 and 4.6 by eye.
- The two helium channels beside the duct stand aside for it. The report gives them evenly spaced and does not say how the duct gets past.
- Pebbles are moving dots in their pipe, not to scale. The pipe itself is drawn thicker than it is.
- The boxes for burnup checks, fresh fuel and used fuel are one part, "Pebble machine".
- With the vessels shut, a few dots still show through the wall where helium runs just behind it.
- **Not checked:** a real phone.
