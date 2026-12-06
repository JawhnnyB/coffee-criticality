/**
 * The scrapbook: every painted moment you've earned with the crew (socialPlaces.ts), kept on this machine across
 * weeks (profile section "album"; a new week wipes the save, not this). Nineteen pages, one per painting: six gift
 * memories, seven close scenes, six evenings at home. Fill them all and Mabel gets everyone to the café: the
 * twentieth page.
 *
 * A page is added when its moment starts (social.ts addScene). Pages earned before the scrapbook existed come in
 * from this week's save flags (backfillAlbum).
 */
import type { Line, NpcId } from "./content";
import { profileGet, profileSet } from "./profile";
import { TOYS } from "./parlorPrizes";
import { SCENES } from "./socialScenes";
import { BACKDROPS, CLOSE_PLACE, FINALE, FINALE_ID, HOMES, MEMORIES, type BackdropKind } from "./socialPlaces";

export const ALBUM_ORDER: NpcId[] = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];
export const FIRST: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };

export interface Page {
  id: string;
  npc: NpcId | null;
  kind: BackdropKind | "finale";
  title: string;
  /** How to earn it, shown while it's locked. */
  how: string;
  /** What was said over it, shown once it's earned. */
  lines: Line[];
}

function pagesFor(npc: NpcId): Page[] {
  const first = FIRST[npc];
  const out: Page[] = [];
  const toy = TOYS.find((t) => t.npc === npc);
  if (toy) {
    const m = MEMORIES[toy.npc];
    out.push({
      id: `flash-${npc}`,
      npc,
      kind: "memory",
      title: "A memory",
      how: `Win the ${toy.name.toLowerCase()} at Mabel's parlor and give it to ${first}.`,
      lines: [toy.scene[m.after], ...m.lines],
    });
  }
  const close = SCENES[npc].find((sc) => sc.tier === 3);
  out.push({
    id: CLOSE_PLACE[npc],
    npc,
    kind: "place",
    title: close ? close.title : "Close",
    how: `Earn ${first}'s trust until you're close. Close scenes start on day 4.`,
    lines: close ? close.lines : [],
  });
  if (toy) {
    const h = HOMES[toy.npc];
    out.push({
      id: `home-${npc}`,
      npc,
      kind: "home",
      title: h.title,
      how: `Be close to ${first} and give them their toy. They'll ask you round.`,
      lines: [h.invite, ...h.visit],
    });
  }
  return out;
}

export const PAGES: Page[] = ALBUM_ORDER.flatMap(pagesFor);
export const FINALE_PAGE: Page = {
  id: FINALE_ID,
  npc: null,
  kind: "finale",
  title: FINALE.title,
  how: "Fill the other nineteen pages. Then talk to Mabel.",
  lines: [FINALE.invite, ...FINALE.lines],
};
export const ALL_PAGES: Page[] = [...PAGES, FINALE_PAGE];

export function readAlbum(): string[] {
  try {
    const o = profileGet("album") as { pages?: unknown } | undefined;
    const pages = Array.isArray(o?.pages) ? o.pages : [];
    return pages.filter((x): x is string => typeof x === "string" && x in BACKDROPS);
  } catch {
    return [];
  }
}

/** Pages added this session, for the "new page" mark. */
export const freshPages = new Set<string>();

/** Add a page; true if it's new. */
export function addToAlbum(id: string): boolean {
  if (!(id in BACKDROPS)) return false;
  const have = readAlbum();
  if (have.includes(id)) return false;
  profileSet("album", { pages: [...have, id] });
  freshPages.add(id);
  return true;
}

/** Pages this week's save already shows you earned (from before the scrapbook, or a save brought from elsewhere). */
export function backfillAlbum(flags: Record<string, boolean>): string[] {
  const added: string[] = [];
  for (const npc of ALBUM_ORDER) {
    if (npc !== "holt" && flags[`gift:${npc}`] && addToAlbum(`flash-${npc}`)) added.push(`flash-${npc}`);
    if (flags[`social:${npc}:3`] && addToAlbum(CLOSE_PLACE[npc])) added.push(CLOSE_PLACE[npc]);
    if (npc !== "holt" && flags[`home:${npc}`] && addToAlbum(`home-${npc}`)) added.push(`home-${npc}`);
  }
  return added;
}

export function albumCount(have: string[] = readAlbum()): { got: number; of: number } {
  return { got: PAGES.filter((p) => have.includes(p.id)).length + (have.includes(FINALE_ID) ? 1 : 0), of: ALL_PAGES.length };
}

/** The café evening is due: all nineteen pages in, and not yet had. */
export function finaleDue(have: string[] = readAlbum()): boolean {
  return PAGES.every((p) => have.includes(p.id)) && !have.includes(FINALE_ID);
}

/** How many of one person's pages you have, and of how many. */
export function personCount(npc: NpcId, have: string[] = readAlbum()): { got: number; of: number } {
  const mine = PAGES.filter((p) => p.npc === npc);
  return { got: mine.filter((p) => have.includes(p.id)).length, of: mine.length };
}
