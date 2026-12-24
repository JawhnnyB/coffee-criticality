# Paint the weekend places (24 December 2026)

- **Owner:** JawhnnyB. **Written by:** Claude.
- **Start from:** `c/weekend-art-brief`. **Work on:** `g/weekend-places`.
- **Image model:** approved by the owner's message for these 19 pictures only. If you have no `imagine_*` tools, stop and say so. Don't draw them with code; that's what is there now.

The 19 places where the weekends happen were drawn by code. They're flat and boxy beside the scenes you painted (`public/art/scenes/place-*.png`, `home-*.png`, `crew-together.png`). Repaint all 19 so they look like yours: same light, same texture, same warmth. Still pixel art, still 320x180, still in the game's colors.

## Rules

1. One commit per picture. Push after each one. If you run out of time or credits, the ones you finished still count.
2. Don't merge to `main`. Claude checks them first.
3. Never edit `sim.ts`, `shuffleModel.ts`, `schematicMath.ts`, `save.ts` or `DelayGame.tsx`. Don't change any story text.
4. Report what really happened. If a picture isn't right, say so.

## Every picture

1. **Layout.** Start from `docs/grok/weekend-places/ref/<id>.jpg` (1280x720). Keep where things are. Replace how they're painted.
2. **Style.** Give the model `reference/painted/scenes/place-jordan.jpg` and `home-mabel.jpg` as style references. Painted light with real falloff, wood grain, worn edges, soft shadows on the ground. No hard vector shapes, no even outlines around everything, no flat fills.
3. **No people.** The crew's faces are shown beside the words, and who comes along changes from game to game. The only exception is a far-off crowd in the grandstand of `out-track`.
4. **No letters or numbers from the model.** Ask for blank signs. The tool stamps the words afterward.
5. **Where things go**, in 320x180 pixels:
   - The thing the picture is about sits inside x 24 to 296 and y 22 to 124.
   - The words cover x 70 to 250, y 128 to 174. A small caption covers x 4 to 102, y 3 to 13.
   - The invitation card shows only y 20 to 160.
6. **Season.** The game never says what season it is. No snow, no autumn leaves, no holiday decorations.
7. **Real things work the way they really work.** Count them and check them before you press the picture in. The owner caught bowling pins that didn't line up with their lanes, so look for that kind of mistake in every picture.

## The 19

Work in this order. The first eight are the ones a new player sees first.

| Picture | What it shows | Check before you keep it | Words to stamp |
|---|---|---|---|
| `out-porch` | A small yellow house, ten in the morning. A pickup backed up to the porch with an upright piano under a quilt in its bed. | Exactly five wooden steps. The truck's tailgate end faces the steps. The piano sits down in the bed. | none |
| `out-league` | A bowling alley on league night, every lane lit, seen from behind the ball return between two lanes. | Every lane has its own ten pins in a triangle, standing on that lane, with one pin in front. One sign centered over each lane. Gutters on both sides of every lane. | lane numbers on the signs; 9 and 10 are the middle two |
| `out-ballfield` | A small-town ball field in long afternoon light. Six pickups along the outfield fence. Hard hats left on the bleachers. | Four bases in a diamond. The foul lines leave home plate and run through first and third. The bleachers are in foul ground. | none |
| `out-stones` | A stream in wet woods, in the rain. A big rock on the bank. | Six or more flat stones across the water, just breaking the surface, close enough to step on. No bridge. | none |
| `out-firehall` | A fire company lot at dusk. Two fire trucks on the grass, long tables, strings of lights, a cinder block pit with coals and chicken. The plant's red lights far across the lake. | The trucks are on the grass, not in the bays. The light strings hang from something. | FIRE CO NO 2 and 1911 on the hall |
| `out-school` | A school stage from the seats. A moon painted on a bedsheet. | Exactly five plywood tree costumes, each standing on its own base. Folding chairs, one with a coat on it. | none |
| `out-reeds` | The lake just before sunrise, mist on the water. A great blue heron standing in the reeds. Two camp stools and a thermos near you. | Two posts in the water, and the heron is by the second one. Its neck and legs look like a heron's. | none |
| `home-holt` | A plain dining room at night with one lamp on. A long oak table set for two at one end, the rest of it empty. A dog asleep under it. A photo on the mantel. | Two places set, close together. Six chairs or fewer. Each chair faces the table. | none |
| `out-soccer` | A field behind a school, nine in the morning. A small goal, a corner flag, a paper bag of oranges, a ball. | The goal stands on the goal line. The flag stands where two lines meet. | SCHOOL on the building |
| `out-pool` | An indoor pool, blue light moving on the ceiling, lane ropes, a bench along the wall, a lifeguard chair. | The ropes are straight, run the same way, and are tied off at the wall. | none |
| `out-bucket` | A street before dawn. Bucket trucks parked nose to tail outside a lit firehouse. | Each boom is folded down on its own truck. Half the houses have lights on and half are dark. Power lines go from pole to pole. | FIRE CO NO 2 and 1911 on the firehouse |
| `out-track` | A dirt kart track at a fairground, marked out in hay bales. A blue kart nosed into the bales at the turn. A small grandstand. | The bales follow both edges of the track. The yellow flag is a dish towel on a broom handle. The kart has four wheels and a seat for one. | none |
| `out-library` | A town library with sun from high windows. | Exactly eight small tables in a horseshoe that opens toward you. One board on each that still reads as chess when it's small. | BIOGRAPHY and LARGE PRINT over the two tall shelves |
| `out-boatyard` | A boatyard by the lake. An old wooden boat, about 24 feet, paint coming off in sheets. | The boat rests on wooden stands and wouldn't fall over. The propeller is under the stern, with the rudder behind it. | BOAT YARD on the shed, SALE on a board |
| `out-study` | Mabel's café after closing. One table under a lamp, with a stack of index cards the size of a brick. | The chairs are upside down on every other table. Match the café in `place-mabel.png`. | SAID OUT LOUD over the tally marks |
| `out-party` | A small front room at night. An upright piano with a cat on top, paper lights, a cake on a table. | The keys are in groups of two and three black keys. The piano is the size of a real upright. | 40 on the cake |
| `out-hill` | A dark hill under a sky full of stars, a blanket on the grass. The plant lit up far below, with steam going straight up. | One falling star, not several. The plant has the same dome as `place-holt.png`. | none |
| `out-trailend` | The end of a ridge trail. A low stone wall, a bench, a folding chair, a wide valley with a river. | One thin thread of steam, a long way off. | none |
| `out-supper` | A fire hall set for supper. Three long tables, strings of lights, the doors open and the trucks outside on the grass. A small box with a ribbon on the middle table. | The bedsheet hangs from the rafters and has room for two words. Places are set down both sides of each table. | FOUR WORDS on the bedsheet, on two lines |

## Pressing one in

```sh
# 1. add the id to PAINTED in tools/roomkit/outings.py, and its words to WORDS
python3 tools/roomkit/outings.py --from work/out-league.png out-league   # crops, shrinks, presses into the colors, keeps the source
python3 tools/roomkit/outings.py --check                                 # must print ok
python3 tools/artkit/contact_sheet.py /tmp/s.png --scale 4 --cols 1 public/art/scenes/out-league.png
```

Look at the sheet. Small things (pins, chessmen, piano keys, bases) must still read at 320x180. If they turn to mush, paint them larger or fewer and press again. A letter in `WORDS` is 3 by 5 times the scale and steps 4 times the scale, so check that a sign's words fit inside the sign.

## When you're done

1. Run `npx tsc --noEmit`, `node --test scripts/socials.test.mjs` and `npm run build`. Paste the real output.
2. Put one sheet of all 19 in `docs/audit/2026-12-24-weekends/places-painted.jpg`.
3. In your report, give one line per picture: kept, or not right and why.
