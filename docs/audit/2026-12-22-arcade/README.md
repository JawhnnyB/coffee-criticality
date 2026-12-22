# Arcade look, 22 December 2026

Branch `g/arcade-look`. No image model. Pictures only.

| Step | Done | Commit | Screenshot |
|---|---|---|---|
| 1. Cabinet screens | yes | (this commit) | [1-parlor.png](1-parlor.png), [1-hall.png](1-hall.png), [1-cards/](1-cards/) |
| 2. Inside the games | | | |
| 3. Bench bar | | | |
| 4. Sweep | | | |

## 1

`tools/artkit/cab_screens.py` repaints only the dark window. The case, marquee and buttons stay. The prop and the matching `pN` file are the same pixels. The parlor walk uses those windows inside `public/art/rooms/parlor/candy.png`.

The maintenance clipboard (the atlas stamp) is a paper tag board, not a cabinet screen. It was left. `cab_lototo.png` and the parlor BOARD cabinet show the tag on the valve.

The old attract-mode blocks in `roomLife.ts` sat on the glass. They would have covered the new pictures, so they are gone. A lamp on the button deck still blinks.

`pixdiff` reports pixels only inside each window: props and `pN` at (7, 12)–(31, 22), LOTOTO at (8, 12)–(24, 28), candy bounded by (388, 13)–(494, 237).
