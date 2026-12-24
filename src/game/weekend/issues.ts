/**
 * Who isn't speaking to you, and what it is about.
 *
 * The owner, 23 December 2026: "It can be where a person doesn't talk to you when they have a problem or issue with
 * them." So a day week can end with somebody holding something against you: the thing you hid from them, a question you
 * never answered, or a week of being hard to work with. It is worked out once, on the Friday evening, from what really
 * happened (never a hidden dice roll). It is there on your nights, and it is there on the Monday after, until you say it
 * to their face. Nobody has more than one.
 *
 * It costs you more than small talk. Somebody who isn't speaking to you doesn't tell you what they have noticed, so a
 * pair that starts with them goes unsaid (talk.ts). That is how it works on a real floor, too.
 *
 * Kept in the machine profile per plant. What you said about it is on the shift's flags. Pure except the store.
 */
import type { NpcId, Residue } from "../content";
import { afterFor, type Ledger } from "../aftermath/model";
import { pairOf } from "../aftermath/pairs";
import { RESIDUE } from "../flow/model";
import { dayKit, weekText } from "../flow/plan";
import { profileGet, profileSet } from "../profile";

/** `saw`: from week 3 on, something of theirs that you left for them to find. */
export type Issue = "valve" | "tag" | "dose" | "log" | "saw" | "hides" | "half" | "trust";
export type Issues = Partial<Record<NpcId, Issue>>;

/** Whose problem each thing you can hide is. Valve 14's log was Elena's; the tag, the sticker and the log speak for themselves. */
export const HIDDEN_FROM: Record<keyof Residue, { npc: NpcId; issue: Issue }> = {
  valve: { npc: "elena", issue: "valve" },
  tag: { npc: "tommy", issue: "tag" },
  dose: { npc: "marcus", issue: "dose" },
  log: { npc: "holt", issue: "log" },
};

/** Two things kept quiet and Jordan has heard this one before. Three and Mabel's wall has gone quiet. */
export const JORDAN_HIDES = 2;
export const MABEL_HIDES = 3;
/** How much trust has to go in one week before it is a problem and not a bad day. */
export const TRUST_LOST = 5;

export interface WeekEnd {
  flags: Record<string, boolean>;
  residue: Residue;
  hides: number;
  trust: Partial<Record<NpcId, number>>;
}

const CREW: readonly NpcId[] = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];

/**
 * What the crew holds against you as things stand. `start`: their trust when the week began. `book` and `week`: the
 * last night they asked you about this week, if they did. Most serious first; one each.
 */
export function issuesOf(s: WeekEnd, start: Partial<Record<NpcId, number>>, book: Ledger | null, week: number): Issues {
  const out: Issues = {};
  const add = (npc: NpcId, issue: Issue) => {
    if (!out[npc]) out[npc] = issue;
  };
  // They asked what you saw, days ago, and you never told them.
  const a = afterFor(book, week, s.flags);
  if (a?.accident && a.dodged.length && !a.owned && a.first !== "fixed") add(a.spill.host.npc, "half");
  if (weekText(week)) {
    // The pair has a Monday of its own (aftermath/). The other three are a person each.
    for (const d of [1, 2, 3, 4]) if (d !== pairOf(week).day && s.residue[RESIDUE[d]] === "hid") add(dayKit(week, d)!.who, "saw");
  } else for (const k of Object.keys(HIDDEN_FROM) as (keyof Residue)[]) if (s.residue[k] === "hid") add(HIDDEN_FROM[k].npc, HIDDEN_FROM[k].issue);
  if (s.hides >= JORDAN_HIDES) add("jordan", "hides");
  if (s.hides >= MABEL_HIDES) add("mabel", "hides");
  for (const npc of CREW) {
    const was = start[npc];
    const now = s.trust[npc];
    if (typeof was === "number" && typeof now === "number" && was - now >= TRUST_LOST) add(npc, "trust");
  }
  return out;
}

/** Said to their face, this week. It is over the moment you say it. */
export const saidIt = (npc: NpcId) => `cold:own:${npc}`;
/** You walked away from it on this day. They won't be asked twice in one. */
export const leftIt = (npc: NpcId, day: number) => `cold:leave:${npc}:${day}`;

/** What is still between you and them, if anything is. */
export function coldOver(issues: Issues, flags: Record<string, boolean>, npc: NpcId): Issue | null {
  const it = issues[npc];
  return it && !flags[saidIt(npc)] ? it : null;
}

// ---------------------------------------------------------------------------------------------------------------
// From Friday evening until the next Monday it is on the shift's own flags, so a saved night week keeps it

const HELD = "held:";

export function holdIssues(flags: Record<string, boolean>, who: Issues): void {
  for (const [npc, issue] of Object.entries(who)) flags[`${HELD}${npc}:${issue}`] = true;
}

export function heldIssues(flags: Record<string, boolean>): Issues {
  const out: Issues = {};
  for (const k of Object.keys(flags)) {
    if (!flags[k] || !k.startsWith(HELD)) continue;
    const [npc, issue] = k.slice(HELD.length).split(":") as [NpcId, Issue];
    if (CREW.includes(npc)) out[npc] = issue;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The store: what they came into this week holding

type Plant = "holt" | "colt";
interface Page {
  week: number;
  who: Issues;
}

export function readIssues(plant: Plant, week: number): Issues {
  try {
    const p = ((profileGet("issues") ?? {}) as Partial<Record<Plant, Page | null>>)[plant];
    return p && p.week === week && p.who && typeof p.who === "object" ? p.who : {};
  } catch {
    return {};
  }
}

export function writeIssues(plant: Plant, page: Page | null): void {
  profileSet("issues", { ...((profileGet("issues") ?? {}) as Partial<Record<Plant, Page | null>>), [plant]: page });
}
