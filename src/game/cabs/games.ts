/** Every game Cabinet.tsx can run, by its cabinet. */
import { bowl } from "./bowl";
import { catchIt } from "./catch";
import { fish } from "./fish";
import { golf } from "./golf";
import { horde } from "./horde";
import type { Base, Cab } from "./kit";
import { load } from "./load";
import { pebble } from "./pebble";
import { phys } from "./phys";
import { plot } from "./plot";
import { rods } from "./rods";

export const CAB_GAMES: Record<string, Cab<Base>> = { bowl, catch: catchIt, fish, golf, horde, load, pebble, phys, plot, rods } as unknown as Record<string, Cab<Base>>;
