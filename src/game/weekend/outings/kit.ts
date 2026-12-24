/**
 * How a weekend is written down (socials.ts). One person asks you somewhere. You go, or you stay home and rest, and
 * neither is wrong. If you go there are a dozen lines or so and two things you can say.
 *
 * House rules, checked by scripts/socials.test.mjs: no exclamation marks, no dashes, no seasons; a spoken line is at
 * most 165 letters and a described one 190; everything Holt says, and everything said about him, has Colt's version
 * beside it. Voices and histories: docs/characters.md. Drafts for the owner (docs/decisions-pending.md).
 */
import type { Line, NpcId } from "../../content";

/** The same at both plants, or Holt's and then Colt's. */
export type Text = string | [holt: string, colt: string];
type Mood = NonNullable<Line["mood"]>;

export interface Beat {
  /** Who is speaking. Null is what you see. */
  who: NpcId | null;
  /** Somebody who isn't one of the seven. */
  as?: string;
  text: Text;
  mood?: Mood;
  /** Only if you went, or didn't go, to an earlier weekend (weeks on the wall). */
  went?: number;
  missed?: number;
  /** The picture changes here, to another painting of the same place (places.ts). */
  place?: string;
}
export interface Say {
  label: string;
  then: Beat[];
}
export type Step = Beat | { say: [Say, Say] };

export interface Social {
  /** The week on the wall it comes after. */
  after: number;
  title: string;
  /** "Saturday, ten in the morning" */
  when: string;
  /** "Mabel's front steps" */
  where: Text;
  /** The painting behind it (places.ts, or one of the homes in socialPlaces.ts). */
  scene: Text;
  host: NpcId;
  /** Who asks you, when it can't be the host. */
  asks?: NpcId;
  /** Who else is there. */
  there: NpcId[];
  ask: Text;
  steps: Step[] | [holt: Step[], colt: Step[]];
  /** What you do with it if you stay home. */
  rest: string;
  /** On the first night after it, from one of the three who are on site: if you went, and if you didn't. Before nights only. */
  night?: { who: "elena" | "jordan" | "mabel"; went: Text; missed: Text };
}

/** What you see. */
export const see = (text: Text, only?: Pick<Beat, "went" | "missed">): Beat => ({ who: null, text, ...only });
/** One of the seven. */
export const by = (who: NpcId, text: Text, mood?: Mood, only?: Pick<Beat, "went" | "missed">): Beat => ({ who, text, ...(mood ? { mood } : {}), ...only });
/** Anybody else. */
export const other = (as: string, text: Text): Beat => ({ who: null, as, text });
/** From this line on, the place looks like this. */
export const now = (place: string, beat: Beat): Beat => ({ ...beat, place });
export const say = (a: [label: string, ...then: Beat[]], b: [label: string, ...then: Beat[]]): Step => ({
  say: [a, b].map(([label, ...then]) => ({ label, then })) as [Say, Say],
});
