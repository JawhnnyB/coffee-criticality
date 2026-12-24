/**
 * Where the weekends happen (outings/). Painted by tools/roomkit/outings.py at 320x180, like the rest of
 * public/art/scenes, in this game's own colors. Places with nobody in them: the people are in the words, and their faces are beside the words.
 * Two outings go to homes that were already painted (socialPlaces.ts).
 */
import { BACKDROPS, type Backdrop } from "../socialPlaces";

const at = (id: string, alt: string): [string, Backdrop] => [id, { id, src: `/art/scenes/${id}.png`, kind: "place", caption: "", alt }];

export const OUT_PLACES: Record<string, Backdrop> = Object.fromEntries([
  at("out-porch", "A small yellow house with five wooden steps up to the porch. A pickup is backed up to them with a piano under a quilt."),
  at("out-league", "A bowling alley on league night, every lane lit, with balls on the rack."),
  at("out-ballfield", "A small-town ball field late in the day: a backstop, bleachers, and pickup trucks along the outfield fence."),
  at("out-stones", "A stream in wet woods, in the rain, with flat stones just showing across it."),
  at("out-firehall", "A fire company lot at dusk. Two fire trucks are parked on the grass, and there are long tables under strings of lights."),
  at("out-school", "A school stage with a painted moon, five plywood trees, and rows of folding chairs in the dark."),
  at("out-reeds", "The lake before sunrise, with mist on the water and a heron by a post in the reeds."),
  at("home-holt", "A dining room with one lamp on. A long oak table is set for two at one end, and a dog is asleep under it."),
  at("out-soccer", "A field behind a school in the morning, with a small goal, corner flags and a bag of oranges."),
  at("out-pool", "An indoor pool with light moving on the ceiling, lane ropes, and a bench along the wall."),
  at("out-bucket", "A street before dawn. Bucket trucks are parked outside a firehouse with its door open and its lights on. Half the houses behind are dark."),
  at("out-track", "Go-karts racing round a dirt track at a fairground. It's laid out in hay bales, with a grandstand full of people and a yellow flag."),
  // The same track at other times in the story (outings/second.ts says when).
  at("out-track-grid", "Five homemade go-karts at the start line, in front of a full grandstand. Tommy is down on one knee beside the smallest one, reaching for a pedal."),
  at("out-track-crash", "The third turn, close up, from behind the yellow flag. The blue go-kart has gone into the hay bales, and there's straw everywhere. The other four have stopped behind it."),
  at("out-track-over", "The third turn. The smallest go-kart has pulled over onto the grass. The blue one is still in the hay bales."),
  at("out-track-help", "The third turn. The smallest go-kart stands empty on the grass. Its driver is down on one knee beside the blue one, with a hand out to the boy in it."),
  at("out-library", "A town library. Eight chessboards are set out on tables between tall bookshelves, with sun coming in from high windows."),
  at("out-boatyard", "A boatyard by the lake. An old wooden boat stands on wooden props with its paint peeling."),
  at("out-study", "Mabel's café after closing. The chairs are up on the tables, except at one, where a lamp shines on a stack of index cards."),
  at("out-party", "A small front room at night, with paper lights, an upright piano with a cat on it, and a table with a cake."),
  at("out-hill", "A dark hill under a sky full of stars, with a blanket on the grass. The plant is lit up far below, and one star is falling."),
  at("out-trailend", "The end of a ridge trail: a low stone wall, a bench, and a wide valley with a river and one thread of steam."),
  at("out-supper", "A fire hall set for supper, with long tables, strings of lights, and a painted bedsheet that says FOUR WORDS."),
]);

export const placeOf = (id: string): Backdrop | undefined => OUT_PLACES[id] ?? BACKDROPS[id];
