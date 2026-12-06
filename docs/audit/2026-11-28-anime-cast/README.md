# Concept: the cast as colourful anime chibi (28 November 2026)

The owner didn't think the 64×64 portrait prototype captured what we want. They shared `reference-from-owner.png`, a sheet of chibi pixel characters, and asked for "a more colorful anime esque sheet of characters".

`sheet.png` is our nine people in that direction: Mabel, Holt, Elena, Tommy, Marcus, Priya, Jordan, Colt and you. It is painted by `tools/artkit/anime_cast.py`. Nothing is copied from the reference: these are our cast, in a style like it.

## Rows

- **Top:** each person as they'd stand in a room, 48×64, shown at 5×.
- **Bottom:** the talk-box face, cropped from the same art, shown at 6×.

## The style

- Chibi proportions: the head is about 45% of the height.
- Big eyes: a coloured iris that darkens toward the top, a pupil, two highlights, and a heavy lash line flicked out at the corner.
- Hair with volume: a spiky fringe, side locks, five tones and an anime shine band.
- Saturated, hue-shifted colour: shadows lean violet and lights lean warm.
- A near-black outer outline, with softer coloured lines inside.
- Each person has their own eyes and a prop:

| Person | Eyes | Prop |
| --- | --- | --- |
| Mabel | smiling | the dented copper kettle |
| Holt | stern | the agenda on a clipboard |
| Elena | amber | the lineup card and a torch |
| Tommy | half-lidded | the wrench and the brass lock |
| Marcus | sharp, one brow up | a tablet with a trend on it |
| Priya | — | a blueprint, a torch, the big boots |
| Jordan | — | two coffees and the lane-two pin |
| Colt | — | a hard hat under his arm |
| You | — | glasses, satchel, coffee |

## Not in the game yet

The game still uses the 32×64 sprites and the 48×48 faces. If the owner approves, moving the game over means, for each person:
- walk cycles in four directions;
- a sitting pose;
- talk faces in moods;
- the scene paintings repainted with the new sprites.
