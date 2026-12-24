/**
 * Weekends you can say yes to.
 *
 * The owner, 24 December 2026: "Create social events and other events. We can turn it into weekend socials the player
 * can opt into."
 *
 * One person asks you somewhere every weekend, nineteen in all, one after each week on the wall from 1 to 19. You go,
 * or you stay home and rest. Both are worth something, and nobody holds it against you:
 *
 *   - Go: the people who were there trust you more, and the host talks to you about it the next time you see them
 *     (outings/after.ts, or `night` on the outing).
 *   - Rest before a day week: Monday's evening is still yours, even if you tell somebody and stay late with them.
 *   - Rest before a night week: your coffee, which is your attention, lasts longer on the first night.
 *
 * If the host isn't speaking to you (issues.ts), they haven't asked you. You heard about it from somebody else. You can
 * still go, and say the thing to their face first, and then it is over.
 *
 * It is asked once, when the next week begins. The answer is on the shift's flags. Where you have been is kept in the
 * machine profile per plant, so a later weekend can mention an earlier one. Pure except the store.
 */
import type { NpcId } from "../content";
import { dayWeek, LAST_WEEK, nightWeek, NIGHTS_STOOD, ON_NIGHTS, partOf } from "../calendar";
import { profileGet, profileSet } from "../profile";
import { FIRST_OUTINGS } from "./outings/first";
import { SECOND_OUTINGS } from "./outings/second";
import type { Beat, Social, Step, Text } from "./outings/kit";
import { coldWords } from "./coldWords";
import { coldOver, saidIt, type Issue, type Issues } from "./issues";

export type { Beat, Say, Social, Step, Text } from "./outings/kit";
type Plant = "holt" | "colt";

export const SOCIALS: readonly Social[] = [...FIRST_OUTINGS, ...SECOND_OUTINGS];
export const socialAfter = (week: number): Social | null => SOCIALS.find((s) => s.after === week) ?? null;

export const forPlant = (t: Text, plant: Plant): string => (typeof t === "string" ? t : t[plant === "colt" ? 1 : 0]);

export const wentKey = (after: number) => `wk:out:${after}`;
export const restKey = (after: number) => `wk:rest:${after}`;

/** The week on the wall that has just finished, for a shift at the start of a new one. 0 when there wasn't one. */
export function weekBefore(flags: Record<string, boolean>, nights: boolean): number {
  const part = partOf(flags);
  if (!part) return 0;
  return (nights ? nightWeek(part) : dayWeek(part)) - 1;
}

/** Is there a weekend to ask about, right now? `day` is the day of the day week. */
export function socialDue(flags: Record<string, boolean>, day: number, been: readonly number[] = []): Social | null {
  const nights = !!flags[ON_NIGHTS];
  if (nights ? flags[NIGHTS_STOOD] || flags["rot:reported"] : day !== 1 || flags["flow:tell"]) return null;
  const after = weekBefore(flags, nights);
  // Nobody carries the same piano up the same steps twice.
  if (after < 1 || after >= LAST_WEEK || flags[wentKey(after)] || flags[restKey(after)] || been.includes(after)) return null;
  return socialAfter(after);
}

/** You rested before this week, and this is what it gives you. */
export const restedDays = (flags: Record<string, boolean>): boolean => {
  const w = weekBefore(flags, false);
  return w > 0 && !!flags[restKey(w)];
};
export const restedNights = (flags: Record<string, boolean>): boolean => {
  const w = weekBefore(flags, true);
  return w > 0 && !!flags[restKey(w)];
};
/** On the first night after a weekend asleep, the cameras drain your coffee this much as fast as usual. */
export const RESTED_DRAIN = 0.75;

export const REST_GIVES = {
  days: "Monday evening stays yours, whatever happens on Monday.",
  nights: "You'll be awake for it. Your coffee lasts longer on the first night.",
};

const NAMES: Record<NpcId, Text> = { mabel: "Mabel", holt: ["Holt", "Colt"], elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };
export const nameOf = (npc: NpcId, plant: Plant) => forPlant(NAMES[npc], plant);

/** Who comes to the door of it: the host first, then the rest. */
export const everyone = (s: Social): NpcId[] => [s.host, ...s.there.filter((n) => n !== s.host)];

export interface Card {
  title: string;
  when: string;
  where: string;
  who: NpcId | null;
  line: string;
  go: string;
  goNote: string;
  stay: string;
  stayNote: string;
}

const HEARD: Record<NpcId, NpcId> = { mabel: "jordan", tommy: "jordan", jordan: "tommy", elena: "mabel", marcus: "priya", priya: "marcus", holt: "mabel" };

const list = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/** The question. `cold` is the host's problem with you, if there is one. */
export function cardOf(s: Social, plant: Plant, issues: Issues, flags: Record<string, boolean>, nights: boolean): Card {
  const cold = !!coldOver(issues, flags, s.host);
  const host = nameOf(s.host, plant);
  const near = [HEARD[s.host], "mabel", "jordan"] as NpcId[];
  const teller = nameOf(near.find((n) => n !== s.host && !coldOver(issues, flags, n)) ?? "mabel", plant);
  const who = everyone(s).map((n) => nameOf(n, plant));
  const upset = everyone(s).filter((n) => n !== s.host && coldOver(issues, flags, n)).map((n) => nameOf(n, plant));
  return {
    title: s.title,
    when: s.when,
    where: forPlant(s.where, plant),
    who: cold ? null : (s.asks ?? s.host),
    line: cold ? `${host} didn't ask you. You heard about it from ${teller}. You two still aren't speaking.` : forPlant(s.ask, plant),
    go: cold ? `Go, and say it to ${host} first` : "Go",
    goNote: `Time with ${list(who)}.${!cold && upset.length ? ` You and ${list(upset)} still aren't speaking. You'd have to say it first.` : ""}`,
    stay: "Stay home and rest",
    stayNote: nights ? REST_GIVES.nights : REST_GIVES.days,
  };
}

/** One screen of it: somebody says something, or you do. */
export type Shown = { kind: "beat"; who: NpcId | null; as: string; text: string; mood: Beat["mood"]; place?: string } | { kind: "say"; at: number; labels: [string, string] };

const heard = (b: Beat, been: readonly number[]) => (b.went === undefined || been.includes(b.went)) && (b.missed === undefined || !been.includes(b.missed));

const shown = (b: Beat, plant: Plant): Shown => ({ kind: "beat", who: b.who, as: b.who ? nameOf(b.who, plant) : (b.as ?? ""), text: forPlant(b.text, plant), mood: b.mood, ...(b.place ? { place: b.place } : {}) });

/** Every painting a weekend uses, in case one has to be fetched ahead. */
export function placesIn(s: Social, plant: Plant): string[] {
  const steps: Step[] = Array.isArray(s.steps[0]) ? (s.steps as [Step[], Step[]])[plant === "colt" ? 1 : 0] : (s.steps as Step[]);
  const beats = steps.flatMap((q) => ("say" in q ? q.say.flatMap((a) => a.then) : [q]));
  return [...new Set([forPlant(s.scene, plant), ...beats.flatMap((b) => (b.place ? [b.place] : []))])];
}

/** The evening as far as you've got. `picks` is what you have said so far; the last screen is a question until you answer. */
export function sceneOf(s: Social, plant: Plant, picks: readonly number[], been: readonly number[], cold: readonly [NpcId, Issue][]): Shown[] {
  const steps: Step[] = Array.isArray(s.steps[0]) ? (s.steps as [Step[], Step[]])[plant === "colt" ? 1 : 0] : (s.steps as Step[]);
  const out: Shown[] = [];
  for (const [npc, issue] of cold) {
    const w = coldWords(npc === "holt" && plant === "colt" ? "colt" : npc, issue);
    const name = nameOf(npc, plant);
    out.push(
      { kind: "beat", who: null, as: "", text: `Before anything else, you find ${name}. You say: “${w.own}”`, mood: "even" },
      { kind: "beat", who: npc, as: name, text: w.reply, mood: "soft" },
    );
  }
  let n = 0;
  for (const step of steps) {
    if ("say" in step) {
      const pick = picks[n];
      if (pick === undefined) {
        out.push({ kind: "say", at: n, labels: [step.say[0].label, step.say[1].label] });
        return out;
      }
      out.push(...step.say[pick].then.filter((b) => heard(b, been)).map((b) => shown(b, plant)));
      n++;
    } else if (heard(step, been)) out.push(shown(step, plant));
  }
  return out;
}

/** What going is worth. Small, because it was a Saturday. */
export const trustFor = (s: Social): [NpcId, number][] => everyone(s).map((n) => [n, n === s.host ? 5 : 3]);

/** You went. */
export function wentTo(s: Social, st: { flags: Record<string, boolean> }, plant: Plant, issues: Issues, bump: (npc: NpcId, n: number) => void): void {
  st.flags[wentKey(s.after)] = true;
  for (const npc of everyone(s)) if (coldOver(issues, st.flags, npc)) st.flags[saidIt(npc)] = true;
  for (const [npc, n] of trustFor(s)) bump(npc, n);
  noteOuting(plant, s.after);
}
/** You didn't, and you slept. */
export function restedFrom(s: Social, st: { flags: Record<string, boolean> }): void {
  st.flags[restKey(s.after)] = true;
}

// ---------------------------------------------------------------------------------------------------------------
// The store: where you have been, by plant

export function readOutings(plant: Plant): number[] {
  try {
    const all = ((profileGet("outings") ?? {}) as Partial<Record<Plant, unknown>>)[plant];
    return Array.isArray(all) ? all.filter((n): n is number => typeof n === "number" && !!socialAfter(n)) : [];
  } catch {
    return [];
  }
}
export function noteOuting(plant: Plant, after: number): void {
  const had = readOutings(plant);
  if (had.includes(after)) return;
  profileSet("outings", { ...((profileGet("outings") ?? {}) as object), [plant]: [...had, after] });
}
/** A plant where nobody has met you yet. */
export function clearOutings(plant: Plant): void {
  profileSet("outings", { ...((profileGet("outings") ?? {}) as object), [plant]: null });
}
