/** Every game Cabinet.tsx can run, by its cabinet. */
import { bowl } from "./bowl";
import { catchIt } from "./catch";
import { delay } from "./delay";
import { fish } from "./fish";
import { golf } from "./golf";
import { horde } from "./horde";
import type { Base, Cab } from "./kit";
import { LESSONS } from "./lessons";
import { load } from "./load";
import { pebble } from "./pebble";
import { phys } from "./phys";
import { plot } from "./plot";
import { rods } from "./rods";

const taught = <T extends { id: string }>(g: T) => ({ ...g, lesson: LESSONS[g.id as keyof typeof LESSONS] });
export const CAB_GAMES: Record<string, Cab<Base>> = Object.fromEntries([bowl, catchIt, fish, golf, horde, load, pebble, phys, plot, rods].map((g) => [g.id, taught(g as unknown as { id: string })])) as unknown as Record<string, Cab<Base>>;
/** Delay's own screen is DelayGame.tsx, which stays as it is. This only teaches it, and then hands over. */
export const PRACTICE: Record<string, Cab<Base>> = { delay: taught(delay) as unknown as Cab<Base> };
