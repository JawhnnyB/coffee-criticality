# The whole plant in the game (25 December 2026)

Claude, on `c/plant3d-game`, on the owner's PC. Task 4 of `docs/pc/2026-12-25-plant3d.md`, and the live boiling water board. Not merged.

**The button.** "The whole plant" is beside Angled, Side and Top down in the reactor builder's full 3D view. The camera steps back and the plant appears round the same core. Open it or close it, turn temperature and flow on or off, come closer, tap a part to read what it does. Only the PWR and the BWR have a model, so only they have the button.

**The live board.** The boiling water board has "Show the plant": the same model, run by the plant on the board. Pump speed moves the loops, core flow and voids move the specks in the core, power lights the fuel, the rods move, the pipes change color, and the vessel's water line follows the level gauge.

| Check | Result |
|---|---|
| `builder.mjs`, real clicks at 1280x720 and 390x844 | 17 of 17 at each size. 14 to 19 kinds of part answered a tap |
| The same with reduced motion, 1280x720 | 17 of 17. The picture holds still |
| `live.mjs`, real clicks at 1280x720 and 390x844 | 8 of 8 at each size |
| Pumps from 100 to 70 % on the board | Core flow 100 to 70 %, power 100 to 75 %, in the board and in the 3D view |
| Scram | Power under 1 % in both |
| Unit tests | 862 of 862, 8 of them new (`scripts/plant3d.test.mjs`) |
| `tsc`, `vite build`, `eslint` on the changed files | Pass. One lint warning, in a line that was already there |

`plant.jpg` shows both. `live.mjs` uses two test hooks to get to the trainer desk; the rest is clicks.

**What loads, and when.** Nothing until the button is pressed: then 1.2 MB for the PWR or 2.7 MB for the BWR, once a visit.

**Two faults the clicks did not find, but the pictures did.** Coming closer to the PWR went to the pumps, not the core. The dots of flow were drawn through the drywell's wall. Both are fixed.

**Known limits**
- In the builder, pipe temperatures are the live plant model's at full power. The rod buttons do not change them, and the screen says so.
- The PWR's feedwater lines have no color, because its live model has no feedwater temperature.
- On the board, the blades in 3D move together. On the board itself they move in groups.
- Flow speed is a share of full-power speed. It is not to scale.
- The pressurized water board does not have the plant in 3D yet.
- **Not checked:** a real phone, and a computer with no graphics card.
