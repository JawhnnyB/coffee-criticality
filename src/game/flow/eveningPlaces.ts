/**
 * Where an evening is spent (FlowScreens.tsx EveningScene). Painted by tools/roomkit/evenings.py at 320x180, and moving
 * (motion/scenes.ts). The words were written first, so the place is read from the first line of each evening: a test
 * (scripts/evenings.test.mjs) goes through every evening of every week and says where it lands.
 */
import { BACKDROPS, type Backdrop } from "../socialPlaces";
import { OUT_PLACES } from "../weekend/places";
import type { Evening } from "./model";

const at = (id: string, alt: string): [string, Backdrop] => [id, { id, src: `/art/scenes/${id}.png`, kind: "place", caption: "", alt }];

export const EVE_PLACES: Record<string, Backdrop> = Object.fromEntries([
  at("eve-tailgate", "Looking out through the open back of Elena's camper van at the lake, with the sun going down. She's sitting on the tailgate with her back to you and a paper cup beside her. A child's seat is behind her, with a toy dragon buckled into it. Two cooling towers are steaming across the water."),
  at("eve-van", "Inside Elena's camper van, looking out through the open back at the lake at sunset. There's a child's seat with a toy dragon buckled into it, a string of small lights, and a pair of work boots."),
  at("eve-lot", "The plant's parking lot at sunset. It's empty except for Elena's cream camper van, with its lights on. Two cooling towers are steaming across the lake."),
  at("eve-parlor", "Mabel's parlor after hours. Four cabinets are lit up and playing to themselves: GOLF, CATCH, ROD.BANK and PEBBLE. There are two coins on the glass of the first one."),
  at("eve-office", "An office at dusk with one lamp on. A book is open face down on the desk, there are two chairs in front of it, and the door is open."),
  at("eve-home", "Your room, with the sun still up. Your boots are by the door, a quilt is on the bed, and the clock says ten to six."),
]);

/** What's on the four cabinets, the lanes, and the rest of it, in the words the evenings use. */
const PARLOR = /parlor|\bCATCH\b|ROD\.BANK|\bPEBBLE\b|golf cabinet|machines/;
const LANES = /\blanes?\b|bowl|pinsetter|ball return|your name up on the screen/i;
const VAN = /\bvan\b/;
const CAFE = /counter|caf[eé]|kettle|chalk wall|\bcup|jigsaw|chair for you|stepladder|scone|napkin|spoons|name tags|\bcake\b/i;

/** The place for this evening. `first` is what the narrator says as you get there. `shut` is the parlor roped off. */
export function evePlace(who: Evening, first: string, shut = false): Backdrop {
  if (who === "home") return EVE_PLACES["eve-home"];
  if (/tailgate/.test(first)) return EVE_PLACES["eve-tailgate"];
  if (/office|door is open/.test(first)) return EVE_PLACES["eve-office"];
  if (/by the lake|\blot\b/.test(first)) return EVE_PLACES["eve-lot"];
  if (/hood of the van|van's floor mats/.test(first)) return EVE_PLACES["eve-lot"];
  if (VAN.test(first)) return EVE_PLACES["eve-van"];
  if (LANES.test(first)) return BACKDROPS["place-jordan"];
  if (PARLOR.test(first)) return shut ? OUT_PLACES["out-study"] : EVE_PLACES["eve-parlor"];
  if (CAFE.test(first)) return OUT_PLACES["out-study"];
  // Somebody's porch, the break room, the control room: from outside, at the end of the day.
  return EVE_PLACES["eve-lot"];
}
