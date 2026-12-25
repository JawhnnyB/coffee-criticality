---
name: plant3d
description: Build or change a 3D reactor plant for Coffee & Criticality with tools/plant3d (Blender's Python, no window). Use for the BWR, pebble bed, molten salt or PWR plant model, its checks, pictures or viewer, or for putting a plant model in the game.
---

# Building a plant in 3D

Work in `tools/plant3d`. Run everything with `.venv/bin/python`. If `.venv` is missing, run `./setup.sh`.

1. Read `kit.py`, `plants/pwr.py` and the plant's part of `SIZES.md`. Copy the shape of `pwr.py`: `build()` returns the plant, its loops and one line about it.
2. Look up what `SIZES.md` marks "find". Use public documents only (NRC, IAEA, ORNL, OSTI). Open the page and check each number. Add it to `SIZES.md` with its link.
3. Every size goes through `plant.size(what, metres, source)`. A layout choice nobody published says `"placed"`. Never give a made-up number a source.
4. Pipes only go from port to port. Lines that leave the scene end at `plant.leaves(...)`. Give `through(...)` for every part of a loop, so the flow can be drawn.
5. `build.py <plant>` until it says "every check passed". The faults are plain words: fix the model, not the checker. If two parts are meant to overlap, add the pair to `NESTED` in `check.py` with a reason.
6. Then look: `build.py <plant> --pictures --view`, open `out/<plant>-sheet.png`. Ask: does each pipe go where it should, can you see inside when it is open, would somebody who works there recognize it?
7. Words on parts (`tell`) are one or two short sentences in plain American English, about what the part does. They are AI-drafted: list the file in `docs/ai-content.md` as pending.

The origin is the middle of the bottom of the fuel, in metres, z up. The game's own core drops in there, so leave its space empty. Core sizes: `src/game/core3dData.json` and `RADIUS` in `src/game/core3dScene.ts`.

Temperatures come from the game's live plant models in `src/game/plantModel/` at full power. If a model has no value for a line, leave its role out of `temps(...)` and it shows bare metal.

## The owner's rules for this repo

- Never edit `src/game/sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts` or `DelayGame.tsx`.
- Work on a new branch from the latest `main`, named `c/plant3d-<what>`. Push it. Do not merge to `main`.
- `AGENTS.md` is written for Grok Build's sandbox, not for you.
- No number on a player's screen without a run or a public source behind it.
- No image models. No Navy training material. Do not download or share MCNP or its data.
- Evidence (what was run, what passed, one picture) goes in `docs/audit/<date>-<what>/README.md`. Say what was not checked.
- Teaching text says "Teaching model" and never claims to be a real plant's drawing.
