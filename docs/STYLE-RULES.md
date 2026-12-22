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
- No cream or paper backgrounds on a screen.
- The live plant drawing and its still pictures share one map, `src/game/screenPalette.ts`. Change colours there, then run `python3 tools/artkit/dark_screens.py`.

## Two exceptions, on purpose

- Night cameras look like camera feeds.
- The painted memories look like memories.
