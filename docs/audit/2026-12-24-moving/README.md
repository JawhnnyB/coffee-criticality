# The paintings move (24 December 2026)

The owner asked for a 30 or 60 second loop in each picture, and for more animation in the game. Grok had run out for the week after two of the nineteen weekend pictures, so the motion is drawn by code on top of the paintings (`src/game/motion/`).

- `engine.ts`: how things move. Bulbs, lamps, candles, steam, rain, water, leaves, flags, birds, blinking, bowling.
- `scenes.ts`: what moves in each picture.
- `LivePainting.tsx`: puts it on the screen, over the still picture.

Every scene is a 60-second loop, twelve pictures a second, on the painting's own pixels. It is worked out from the clock, so no video files ship with the game. With reduced motion on, the still picture stays.

## Which pictures

All 19 weekend places, the 13 places and homes of the crew, the scrapbook's crew picture, and the six memories (an old-film flicker only).

## Grok's two weekend paintings

- `out-porch` was kept. Some roof lines that ran on into the sky were painted out.
- `out-league` was kept, with one change: it had seven large pins standing on the divider between lanes 9 and 10. They were painted out, and the lanes under them were rebuilt.

## Colors

The step that presses a painting into the game's colors only knew indoor ones, so green grass turned gold and blue sky turned gray. It has outdoor colors now (`OUTDOOR` in `tools/roomkit/outings.py`), and all 19 places were made again with them.

## Checks

- `scripts/motion.test.mjs`: every place moves, the loop has no seam, nothing flashes, and the bowling pins fall on the lane the ball went down.
- `moving.mjs`: 19 weekends on a 1280x720 screen and 6 on a phone-sized one, with real clicks. The moving picture sits exactly on the still one, changes about twelve times a second, and is gone when reduced motion is on.
- The crew's scenes were played for all seven people at 1280x720 (`docs/audit/2026-11-28-social/social.mjs`). The first run stopped waiting on a talk box partway through. A second full run passed, apart from sign-in addresses this workspace can't reach.

Not checked: a real phone.

## Watch it

`moving-scenes.mp4` is a minute of thirteen of them. To make the full loops: `node tools/roomkit/loops.mjs --out DIR`.
