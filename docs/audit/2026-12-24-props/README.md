# The desks, the lamps and the arcade (24 December 2026)

The owner asked whether the desks and the other props around the plant could use a touch-up in the new design, and what looked out of place. The café and the lot set the bar. This is what fell below it, room by room, and what was done.

## What looked out of place

- **Everywhere:** lamps whose legs didn't touch them, plants made of squares, desks and tables with legs and nothing else, doors that were dark slabs, and dashes and stains on the floors that meant nothing.
- **Reactor hall and maintenance:** the same sitting-room table lamp on a steel floor, a filing cabinet beside a reactor, and landscape paintings on the walls.
- **Control room:** the chair lay on top of its rug, the Academy's terminal was a brown slab with its paper hanging in the air, valve 14 couldn't be read, and Board A's sign was a black patch on the wall.
- **Engineering:** half a plant outside the wall, and the pin cell drawing flat on the floor.
- **Break room:** a sofa that read as a toaster, a snack machine shorter than you, and nothing at all on the right-hand side.
- **Main corridor:** the red runner climbed the control room door.
- **Mabel's parlor:** twelve copies of one flat box, and a chair by itself.
- **The dose sticker** was lying on the floor.
- **The Looks and the door cards** still showed the old rooms.

## What was done

`tools/roomkit/furnish.py` paints seven rooms: the parlor, the corridor, Control, Engineering, the break room, the reactor hall and maintenance. It writes each room's sheet, its light, its close-ups and its lines in `src/game/roomAtlas.ts`. Everything you use is where it was.

- Work lights on tripods and hanging bay lights in the two halls. A rack of radiation monitors where the filing cabinet was, lockers and a tool chest in maintenance, and a safety sign in place of each landscape.
- Desks with drawers and things on them. The fuel desk has next cycle's core on it. The ΔT bench has a hot tank, a cold tank and the water between.
- Doors with frames, signs and mats. The control room can be seen through the glass from the reactor hall.
- Twelve arcade cabinets, each its own color, with the same twelve games on the screens. The screens stay lit when the room is dark.
- The light in the four small rooms and the parlor is soft, with no hard edges to it.

Changed in the game's code: the runner stops at the door, Board A's sign stands on the board, the printer's paper comes out of the printer, the blue light at a locked reactor door starts at the foot of the door, and the light that flickered on the fridge is a microwave clock.

## Things you now walk round

The bench in the corridor, the armchair and lamp in Engineering, and the hall's panel used to let you walk through them. They don't now. The break room's sofa is wider, and there's a card table and a stool.

## Checked

- `scripts/props.test.mjs`: every picture is on its sheet, everything that stops you can be seen, every door and everything you use can still be reached, nobody stands inside the furniture, and the painter paints the same thing twice.
- `props.mjs`: every room in a real browser, desktop and phone size, early and late.
- The locked doors, the three kinds of rope and the new floor in Engineering were forced on and looked at in the new rooms.

## Not done

- Nobody has played it on a real phone.
- The old pictures are still in `public/art/rooms/`. Nothing in the game loads them but the empty window masks.
- The café wasn't touched.
