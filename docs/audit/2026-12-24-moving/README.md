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

## The review

The owner asked for a check that everything moves properly, is in proportion, is the right color, and isn't see-through. Every pixel that changes over the minute was mapped for each scene, and the pictures were measured against real sizes.

**Moved, and shouldn't have:** the bow of the boat, the window frame at the party (it twinkled with the stars), the third post in the reeds, the lights on the plant, tree trunks in the woods, the benches in the grandstand, a hay bale behind the flag, half of the stage moon, the goal's net.

**See-through:** the plant's dome at night, the rug at the party, Holt's chair, the counter behind the lamp at Mabel's. Pool light ran across the lifeguard's chair, and dust crossed people's faces and the signs. The mist in the woods began at a hard line.

**Out of proportion:** the fire engines and bucket trucks (too small for their own doors), the piano in the pickup (seven feet tall), the pickups and trees at the ball field, the oranges against the soccer ball, the box at the supper, which also had nowhere to sit.

**Wrong color:** gray haze round the party lights, gray sun on the library rug, a gold outfield.

All of these are fixed. `scripts/motion.test.mjs` now has a list of solid things in 14 of the scenes that must stay put, and it fails on the version from before the review.

## The race and the lake

The owner said the lake had "a pier with an x" that didn't fit, and that the racetrack felt empty.

- **The lake.** The pier was two camp stools, drawn standing in the water. They are on a bank now, with striped seats and the thermos between them.
- **The race.** Five go-karts drive laps, no two the same shape, as the story says (`tools/roomkit/karts.py`). The picture follows the story. A line in a weekend can now change its picture (`now` in `src/game/weekend/outings/kit.ts`).
- **Race day, close up.** The owner loved the race and said the other three pictures weren't as good. They were the same wide view with parked karts in it. They're now closer shots with people in them, and something happens in each (`tools/roomkit/raceday.py`):
  - the grid: two karts roll up to the line, and Tommy, on one knee, pushes one pedal and then the other while his kid looks at the wheel
  - the crash: you wave the flag, the blue kart goes into the bales and throws hay, and the other four slow down and stop behind it
  - pulling over (new): the smallest kart turns off onto the grass and its engine quits
  - going back: the driver climbs out, walks over, and gets down on one knee the way Tommy did
- What happens once plays once, when its line comes up. After that the picture repeats like the others. If a picture is slow to load, it starts already settled.
- `race.mjs` plays that weekend with real clicks and checks the five pictures come in order. `race-and-lake.mp4` shows them, and the lake.

## Checks

- `scripts/motion.test.mjs`: every place moves, the loop has no seam, nothing flashes, solid things stay solid, race day happens once and ends as its still picture, and the bowling pins fall on the lane the ball went down.
- `moving.mjs`: 19 weekends on a 1280x720 screen and 6 on a phone-sized one, with real clicks. The moving picture sits exactly on the still one, changes about twelve times a second, and is gone when reduced motion is on.
- The crew's scenes were played for all seven people at 1280x720 (`docs/audit/2026-11-28-social/social.mjs`). The first run stopped waiting on a talk box partway through. A second full run passed, apart from sign-in addresses this workspace can't reach.

Not checked: a real phone.

## Watch it

`moving-scenes.mp4` is a minute of fourteen of them. To make the full loops: `node tools/roomkit/loops.mjs --out DIR`.
