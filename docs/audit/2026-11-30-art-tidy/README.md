# Unused pictures stored away, and two pictures put back in their place (30 November 2026, Claude, `c/art-tidy`)

The owner asked for:
1. the images the game isn't using to be stored away;
2. the proper pictures put in place with their parts;
3. a Grok prompt for the art revamp.

This branch is built on Grok's `g/talk-faces` (PR #30), so it carries the new talk faces and story plates.

## What changed

- **157 pictures moved out of `public/`** into `reference/unused-public/`, at the same paths, plus the café's old `atlas.json`. Nothing was deleted. `reference/unused-public/README.md` lists every file and says why it went. `public/` went from 29 MB to 19 MB.
- **53 pictures that the game doesn't show stayed**, because a tool in `tools/` opens them as input:
  - the scene painters read the `*_idle_32`, `*_sit`, `*_up` and `*_side` sheets;
  - the face tools read the `*_talk.png` portraits and the `*_chibi.png` locks;
  - `art/cafe.png`, `wood_floor.png` and `plate_cafe.png` are each read by one old tool.

  They're listed in `moved-and-kept.json`.
- **Delayed neutrons.** The still, and the desk's term cards for "delayed" and "β", now show `plate_delayed.png`. It was drawn for that topic (`tools/drawPillarH.py`: the prompt burst now, a delayed neutron after a wait), but the code had always pointed at the reactor-period graph. See `still-delayed-1100.png`.
- **Control glass.** The corridor's window onto Control now shows `control_plate.png`, the control room with Board A. Before, it showed `control_win.png`, a 48×32 downscale that read as noise at full screen. See `still-control-glass-1100.png`.

  `control_plate.png` itself is rough: an 80×48 room still with a garbled face. Its redraw is in the Grok brief.
- **The Grok brief:** `docs/grok/2026-11-30-art-revamp.md`.
- **The identity-lock note** (`public/art/gen/lock/README.txt`) now says where its two moved files went.

## How "unused" was proved

- **`scan.py`:** every picture path the code can build, plain or from a template. Each template's filled-in values were checked against the code, so `plate_${plant.type}` counts the four reactor plates and not `plate_pwr@2x`. Then every reader in `tools/` and `scripts/` was checked by hand, and anything a tool opens stayed.
- **`stills-used-vs-stored.png` and `stills-in-use.png`:** each part that had a spare picture was looked at side by side with what it shows. Only the two above were wrong. The rest of the spares are placeholders, @2x copies or AI paintings that the shown pictures replaced.
- **`crawl.mjs`:** a browser crawl with labelled test hooks. It goes through:
  - the menu and the paintings viewer;
  - the intro;
  - all nine rooms;
  - 40 of the 41 stills ("scores" has no direct opener);
  - a talk with each person;
  - the Academy, the desk apps and the cabinets;
  - the bench and the ending.

  The results:
  - **before the move** (`crawl-before.json`): 141 pictures requested, none on the move list, nothing failed;
  - **after the move** (`crawl-after.json`): 141 requested, nothing missing, no page errors. The three map names that differ are the Horde cabinet's random map.
- **Tests:** the full suite passes, 474/474 on this branch. The two changed source files typecheck.
