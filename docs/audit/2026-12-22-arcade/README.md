# Arcade look, 22 December 2026

Branch `g/arcade-look`. No image model. Pictures only.

| Step | Done | Commit | Screenshot |
|---|---|---|---|
| 1. Cabinet screens | yes | bbf2a79 | [1-parlor.png](1-parlor.png), [1-hall.png](1-hall.png), [1-cards/](1-cards/) |
| 2. Inside the games | yes | 77ebbfa | [2-before/](2-before/), [2-after/](2-after/), [2-narrow/](2-narrow/) |
| 3. Bench bar | yes | 4dbdb1e | [3-bench.png](3-bench.png), [3-bench-safe.png](3-bench-safe.png) |
| 4. Sweep | yes | (this commit) | [4-sweep/](4-sweep/) |

## 1

`tools/artkit/cab_screens.py` repaints only the dark window. The case, marquee and buttons stay. The prop and the matching `pN` file are the same pixels. The parlor walk uses those windows inside `public/art/rooms/parlor/candy.png`.

The maintenance clipboard (the atlas stamp) is a paper tag board, not a cabinet screen. It was left. `cab_lototo.png` and the parlor BOARD cabinet show the tag on the valve.

The old attract-mode blocks in `roomLife.ts` sat on the glass. They would have covered the new pictures, so they are gone. A lamp on the button deck still blinks.

`pixdiff` reports pixels only inside each window: props and `pN` at (7, 12)–(31, 22), LOTOTO at (8, 12)–(24, 28), candy bounded by (388, 13)–(494, 237).

## 2

The playfields import `src/game/arcadePalette.ts`. That file is the screens table. Good is green. Bad is red. Heat runs green, then blue, then purple, then red.

The parlor hall is paper, because it is the world and not a screen. Its colours are the same hex as before, named `HALL` in that file, so the game files have no loose colour codes.

PHYS and HORDE print text that sits on moving things onto a solid `#100c14` strip. HORDE walls are drawn from the wall grid, in graphite, so the cells you cannot walk stay visible. The words are unchanged.

Seen at 1440×900 while each game was playing (`2-after/`), and again at 390×844 (`2-narrow/`). The thing you hit, catch or avoid sits off the ground: the lie is red, the fish is green on blue water, the zeds are red, the pest is red.

## 3

The temperature bar in `PixelSchematic.tsx` is blue, then pipe blue, then purple, then pipe red, then red, hot at the top. Colour-safe still uses the old seven bands and the old ticks. The pipes, the orange HEAT label and `schematicMath.ts` were not touched.

## 4

Every screen in the list was opened at 1440×900. The shots are in `4-sweep/`. Nothing was fixed. The screens that still break `docs/STYLE-RULES.md` are in [4-breaks.md](4-breaks.md), with the file and the line.


