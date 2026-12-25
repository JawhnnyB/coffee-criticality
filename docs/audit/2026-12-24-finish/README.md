# What still didn't feel finished (24 December 2026)

The owner asked whether the van or the buildings needed a touch-up, and whether there was any talking animation or other issue to deal with to make it feel like a real game. This is what a look round found, and what was done.

## The lot

**Found.** The doors came up to your chest. Some of them stood on top of half a window. Nothing had its name on it. The two ways in from the road, which are the ones everybody uses, were blank wall. The van was a box parked across two spaces. The rest was one green field with the same patch of darker grass repeated.

**Done** (`tools/roomkit/gate_candy.py`). The same place on the same footprints, painted again: doors a person fits through, signs, paths from door to door, a porch at the café and one at the plant, Elena's van with the child's seat in it, two parked cars, benches, picnic tables, a switchyard, a cooling tower, and a different reactor building for each kind of reactor. Steam comes off the tower, smoke comes out of the kitchens, the flag moves, and there are ducks. The parked cars, the switchyard and the picnic tables are solid. Nobody's post is inside any of them.

## Talking

**Found.** Mouths opened and shut on a timer, whatever was being said, and in the opening scenes they stayed open for the whole line. Nobody blinked while they talked. In the room, nothing showed who was speaking, and the talk box often covered them. Colt spoke with Holt's voice, and Tommy's kid with Tommy's. The box said "clock frozen".

**Done.** The mouth follows the letters, with four shapes, and closes at a comma (`chatter.ts` `mouthFor`, `<who>-say.png`). People blink in the middle of a word. Whoever's speaking has a small speech bubble and moves their head, and you turn to look at them. The view moves so you can see you both above the talk box. On a phone the face is half the size and the room moves up. Colt and the children have voices of their own, questions go up at the end, and there are half as many blips, because one for every letter ran together. Your own face is beside what you could say.

## Light

The plant works round the clock, but at ten to seven its rooms were painted as if the lights were off. They're on now. The reactor hall and the maintenance wing had no light at all; they have pools of it, and the reactor's water lights the floor round it.

## The pause screen

The map was colored blocks with names you couldn't read, and Resume was at the bottom of a long page. The map is the painted lot now, with your reactor on it and an arrow where you are. Resume is at the top.

## Smaller things

- A note could land on top of the button that closes the shift.
- On a phone, the task card sat under the walking pad, and the opening conversation sat at the top of a mostly black screen.

## Not done

- **Nobody has heard this.** The voices were changed by reading the code. They need a person with speakers.
- Nobody has played it on a real phone.
- 53 rows in `docs/ai-content.md` still say "pending": words and pictures the owner hasn't signed off.

## Checks

- `scripts/finish.test.mjs`: the mouths, the voices, every building on its own footprint, nobody inside a parked car, and the lot paints the same twice.
- `finish.mjs`: the cars, the talk, the choices, the notes, and the pause screen, on a 1280x720 screen and a phone-sized one.
- `walk.mjs` and `race.mjs` from earlier in the day still pass.

`lot-and-talking.mp4` was filmed in the game.
