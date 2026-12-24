# Walking, lighting and animation in the plant (24 December 2026)

The owner asked how the walking animation, the in-game walking, the lighting and the animations are, and whether there was anything Claude wanted to perfect that day. This is what was found, and what was changed.

## What was found

- **Walking was the weakest thing in the game.** Four pictures, and the feet moved two pixels. The floor goes by at 17 pixels a step, so everybody slid. Arms hardly moved.
- **Some people slid without walking at all.** Someone going back to their post moved across the floor standing still (`sim.ts` moves them and doesn't say so).
- **Nobody was alive when they stood still.** No breathing, no blinking.
- **The lighting is good in six of the nine rooms.** The café, parlor, corridor, control room, engineering and break room have painted light that follows the hour.
- **The lot didn't follow the hour.** It's the only room outdoors, and dawn looked like noon.
- **The reactor hall and the maintenance wing have no painted light.** They're clean, but flat.
- **The steam at valve 14 was broken.** It drew a sheet of four puffs squeezed into one, so it looked like four black rings.

## What was changed

- **Eight pictures to a stride**, with real strides, knees, arms that swing, and a rise and fall of one pixel (`tools/artkit/chibi.py`, `<who>_move.png`). Standing, each person is pixel for pixel who they were. Mabel takes shorter steps, in a skirt.
- **Your foot lands when you hear it land**, and the crew's steps are measured on the floor, so a foot goes forward when the person does (`src/game/gait.ts`). `sim.ts` wasn't touched.
- **Everybody breathes and blinks**, each in their own time. With reduced motion on, they hold still.
- **The lot follows the hour.** Gray blue before sunrise with the lamps and windows on, plain at noon, warm late in the day. People have shadows that are long when the sun is low.
- **The steam is steam.**

## Not changed

- Painted light for the reactor hall and the maintenance wing.
- The lot itself, which is mostly one flat field. It has no paths, and it's the plainest place in the game.

## Checks

- `scripts/gait.test.mjs`: a foot is on the floor in every picture, strides are real, steps match the sound and the floor, breathing and blinking, reduced motion, and the sun's shadows.
- `walk.mjs`: all nine rooms in a real browser with keys pressed, the lot at three hours, and reduced motion.

Not checked: a real phone.

`before-and-after.mp4` is the old walk over the new one. `lot.jpg` is the lot at 06:40, 07:05, noon and 16:15.
