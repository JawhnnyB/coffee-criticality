# Two looks, and nothing else (22 December 2026)

Approved by the owner on 22 December. This sits on top of `tools/artkit/STYLE-STANDARD.md` (pixel grid, whole-number scaling, fonts). Where the two disagree on colour, this file wins.

**Ask one question: is it part of the world, or is it on a screen?**

## The world: warm pixel art

Rooms, people, furniture, faces, paper, menus.

- One-pixel outline, `#3b2318`. Each material has a light, a base and a shadow tone. Light from the top left.
- People look like their walking sprite everywhere. Talk faces, the opening's stills and the builder's Priya all come from `tools/artkit/crew_faces.py`. Never draw a face by hand or with an image model.
- Tall dark eyes with one white glint, a bar of blush, no whites of the eye. Mood is brows, lids, mouth and blush.

## The screens: dark, in the core's colours

Anything the plant displays: 3D cores, plant loops, diagrams, charts, arcade cabinet screens.

One exception, 24 December, still to be approved by the owner: the after-shift games in Mabel's parlor (Horde, Golf, Bowl, Fish, Plot) and Catch are painted like the world, because they're places and things rather than readings. Rods, Pebble, Load, Phys and Delay keep the colours below.

| Use | Colour |
|---|---|
| Ground | `#100c14` |
| Grid, quiet panels | `#1d1724` |
| Machine outlines | `#8d8594` |
| Light line work, labels | `#e2dacd` |
| Coldest or lowest | `#1eff46` green |
| Then | `#245cff` blue (pipes `#3f6dff`) |
| Then | `#a032ff` purple |
| Hottest or highest | `#ff1e2d` red (pipes `#e8283c`) |
| Graphite | `#5b5560`, `#443d49`, `#2b2630` |
| Rods, steel | `#f6efe2`, `#b8b0a4` |

- Heat always runs green, blue, purple, red. Never use these four in an order that says something else about heat.
- Flat power maps (31 December 2026, still to be approved by the owner): gray is average, blue is less, red is more, and a square is brighter the further it is from average (`flat` in `src/game/core3dModel.ts`). Three quarters of the PWR's assemblies fall between 0.8 and 1.35, where the four colours above are equally bright, so the flat map looked like one blue. The 3D cores keep the four.
- No cream or paper backgrounds on a screen.
- The live plant drawing and its still pictures share one map, `src/game/screenPalette.ts`. Change colours there, then run `python3 tools/artkit/dark_screens.py`.

- Which apps are screens: Reactor Design, Reactor Control, Plant Monitor, Core Cam, Core Map, Results, Radiation and the Academy. Settings, Music, News, NRC, the Browser, the outage and Night Watch are paper, which is the world.
- A screen's outer box has the class `plant-screen` (`src/styles.css`). It sets every colour token, so nothing inside needs its own. Never put a hex colour for cream, copper or brown inside one.
- Shared pieces are in `src/game/screens.tsx`: the power map, the line chart, bars and tabs. Lines and small letters use the lighter reds, purples and blues there and in `academy/Diagrams.tsx`.
- Lay out by the window's width (`ps-cq`, `ps-grid`), not the browser's. A class that starts `ps-` and ends in a number is a Tailwind padding, so name columns in words.
- A 3D picture fits its camera to the whole object (`src/game/fit3d.ts`). Check with `node scripts/crop-audit.mjs`: it builds all four plants and fails if any picture touches its edge.

## Words

- Departure Mono, 13 px or larger, 4.5:1 contrast or better. It is a pixel font that keeps B and 8, 5 and S, 2 and Z apart, and it has the Greek and maths signs.
- The 5x7 capitals are for titles. The 3x5 capitals are for signs painted into a room.
- A diagram's labels are 8 units on its 200-unit width, about 38 letters to a line. Anything longer is a caption under it.
- Check with `node scripts/readable-audit.mjs`. It opens every app and the main screens, and lists any text that is too small, too faint or cut off.

## Links and sources

- A number from a document names the page it is printed on (`cites` in `curriculum.ts`). A web page says it has none.
- Links open in the game's Browser (`browser/nav.ts`, `openLink`). The only way out of the game is the button that says "Open outside the game".

## Two exceptions, on purpose

- Night cameras look like camera feeds.
- The painted memories look like memories.
