/** Everything the worker, the tests and scripts/sound-render.mjs can ask for, by name. */
import type { Stereo } from "./dsp";
import { EFFECT_IDS, makeEffect } from "./effects";
import { makeRoom, ROOM_IDS } from "./rooms";
import { perform } from "./score";
import { SONG_IDS, SONGS, type SongId } from "./songs";

export { loudness } from "./dsp";
export type Kind = "songs" | "rooms" | "fx";
export const RATE: Record<Kind, number> = { songs: 32000, rooms: 32000, fx: 44100 };
export const IDS: Record<Kind, string[]> = { songs: SONG_IDS, rooms: ROOM_IDS, fx: EFFECT_IDS };
export function render(kind: Kind, id: string): Stereo[] {
  if (kind === "fx") return makeEffect(id, RATE.fx);
  return [kind === "songs" ? perform(SONGS[id as SongId](), RATE.songs) : makeRoom(id, RATE.rooms)];
}
