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
  at("eve-lot", "The plant's parking lot at sunset. It's empty except for Elena's cream and teal camper van, with its lights on. Two cooling towers are steaming across the lake."),
  at("eve-cafe", "The counter in Mabel's café after hours. Elena is on a stool with her back to you, a cup beside her and her keys already out. Mabel is behind the counter, pouring from a copper kettle. The chalk wall behind them says SAID OUT LOUD."),
  at("eve-counter", "The counter in Mabel's café after hours. There's an empty stool beside yours, and a cup somebody has finished with. Mabel is pouring from a copper kettle. The chalk wall behind her says SAID OUT LOUD."),
  at("eve-parlor", "Mabel's parlor after hours. Four cabinets are lit up and playing to themselves: GOLF, CATCH, ROD.BANK and PEBBLE. There are two coins on the glass of the first one."),
  at("eve-office", "An office at dusk with one lamp on. A book is open face down on the desk, there are two chairs in front of it, and the door is open."),
  at("eve-home", "Your room, with the sun still up. Your boots are by the door, and there's a patchwork quilt on the bed."),
]);

/** What's on the four cabinets, the lanes, and the rest of it, in the words the evenings use. */
const VAN = /\bin the van\b|the van backed up|on the dash\b/;
const OFFICE = /new office|'s door is open/;
/** Out at the edge of the lot. Also somebody's porch, the break room and the control room, seen from outside at the end of the day. */
const OUTSIDE = /by the lake|\blot\b|\bthe gate\b|of the van|the van's|\bporch\b|at the house|break room|supervisor's chair|on shift|county people/;
const LANES = /\blanes?\b|bowl|pinsetter|ball return|your name up on the screen/i;
const PARLOR = /parlor|\bCATCH\b|ROD\.BANK|\bPEBBLE\b|golf cabinet|\bcoin\b|a wrench he forgot/;

/** Where you sit down in the picture, and how much light there is on you: the left and top of the cut-out of your back. */
export const SEATS: Record<string, { x: number; y: number; light: [number, number, number] }> = {
  "eve-tailgate": { x: 163, y: 39, light: [0.72, 0.6, 0.7] },
  "eve-cafe": { x: 161, y: 68, light: [0.86, 0.74, 0.68] },
  "eve-counter": { x: 161, y: 68, light: [0.86, 0.74, 0.68] },
};

/** The place for this evening. `first` is what the narrator says as you get there. `shut` is the parlor roped off. */
export function evePlace(who: Evening, first: string, shut = false): Backdrop {
  if (who === "home") return EVE_PLACES["eve-home"];
  if (/tailgate/.test(first)) return EVE_PLACES["eve-tailgate"];
  if (VAN.test(first)) return EVE_PLACES["eve-van"];
  if (OFFICE.test(first)) return EVE_PLACES["eve-office"];
  if (OUTSIDE.test(first)) return EVE_PLACES["eve-lot"];
  if (LANES.test(first)) return BACKDROPS["place-jordan"];
  if (PARLOR.test(first) && !shut) return EVE_PLACES["eve-parlor"];
  // Everybody else is at Mabel's, after she's put the chairs up.
  return OUT_PLACES["out-study"];
}
