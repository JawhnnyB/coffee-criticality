# Concept: the cast as 8-bit sprites (28 November 2026)

The owner felt the detailed chibi sheet (`../2026-11-28-anime-cast/`) was wrong. They pointed at 8-bit games instead: the One Piece 8-bit game, and the thousands of 8-bit characters out there.

`sheet.png` shows the nine people drawn to NES rules, shown at 10×. The painter is `tools/artkit/eightbit_cast.py`, where each grid in the file is the sprite, pixel for pixel.

## The rules, held strictly

- **Size:** 16×24 sprites. The head is 11 of the 24 rows.
- **Colour:** NES palette colours only. Each person uses six at most, counting the black outline, since an NES character is two overlapping 3-colour layers. There are two extra skin tones (tan, deep) where the NES palette has nothing that fits, which is what Shovel Knight did too.
- **No smoothing:** flat colour, no gradients, no anti-aliasing.
- **Shapes:**
  - a black outline;
  - 1-pixel arms;
  - 1×2 black eyes;
  - a 2-pixel mouth.
- **Identity** comes from silhouette and colour:

| Person | What marks them out |
| --- | --- |
| Mabel | silver bun, smiling eyes, apron, copper kettle |
| Holt | sandy side part, stern brows, navy suit, red tie, clipboard |
| Elena | ponytail with a red scrunchie, mustard jacket, lineup card |
| Tommy | yellow hard hat, stubble, blue overalls, brass lock, wrench |
| Marcus | orange hair and beard, rust sweater, tablet |
| Priya | black hair with a blue sheen, bindi, green sweater, blueprint roll, big boots |
| Jordan | red-brown hair with a tuft, grin, orange shirt with a teal stripe, coffee |
| Colt | silver hair and beard, sage zip-up, white hard hat |
| You | glasses, orange hoodie, satchel, coffee |

## Limits of this pass

- **The One Piece sprites themselves weren't viewable here.** The image tools won't show copyrighted characters, and the pages found describe them only in text. So this follows documented NES constraints and 8-bit sprite practice, not a side-by-side. A screenshot from the owner would let the next pass match it closely.
- **Not in the game.** If approved, the next steps are:
  - walk frames in four directions;
  - a sitting pose;
  - talk faces in the same 8-bit style;
  - the people in the scene paintings redrawn to match.
