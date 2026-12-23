/**
 * The words that are the same whichever week it is. Each week's own are in pairWords.ts. Drafts for the owner
 * (docs/decisions-pending.md). Pure.
 */
import type { Line, NpcId } from "../content";
import { dodgedDay, ownedDay, type Accident, type After } from "./model";
import type { FirstHalf, Place } from "./pairs";
import { pairWords, type PairWords, type Said } from "./pairWords";

export const clockAt = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(Math.floor(minute) % 60).padStart(2, "0")}`;
export const NAME: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };
export const WEEKDAY = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

export const afterWords = (a: After): PairWords => pairWords(a.pair.week, a.site);

// ---------------------------------------------------------------------------------------------------------------
// The morning brief

export interface BriefWords {
  title: string;
  holt: string;
}

export const BRIEF_TRIP: BriefWords = {
  title: "Unit 1 is back. It did not hold all weekend.",
  holt: "Holt: We tripped on nights. The log has the time and the cause. That is what a log is for.",
};
/** Somebody dealt with the first half, so the second never came. */
export const BRIEF_FIXED: BriefWords = {
  title: "Something did not happen last week.",
  holt: "Holt: It would have failed on nights. You stopped it by day, which is cheaper. Thank you.",
};
/** You called it on the last night. */
export const BRIEF_CAUGHT: BriefWords = {
  title: "Unit 1 held all weekend. That was you.",
  holt: "Holt: You called one on nights before it got out. I expected a closed room today. Thank you.",
};
export const BRIEF_QUIET: BriefWords = {
  title: "Four nights, and nothing to report.",
  holt: "Holt: I read your night log twice and found nothing to ask you about. That is rare. Thank you.",
};

/** The first line under Monday's title: what last week's nights did. */
export function fromTheNights(a: After | null): string | null {
  if (!a) return null;
  if (a.accident) return `From your last night: ${afterWords(a).cause}, ${clockAt(a.accident.start)}.`;
  if (a.trip) return `From your nights: a reactor trip on night ${a.trip.night}, at ${clockAt(a.trip.at)}.`;
  if (a.second === "never") return `From your last night: nothing happened, because of your ${WEEKDAY[a.pair.day]}.`;
  if (a.second === "caught") return "From your last night: you called it before it got out.";
  if (a.quiet) return "From your nights: nothing missed.";
  if (a.small) return `From your nights: day shift fixed ${a.small === 1 ? "one thing" : `${a.small} things`} you missed.`;
  return null;
}

export const ACADEMY_ONLY = "Academy module";
export const BENCH_ROPED = "Academy in Control. Priya's ΔT bench is behind the rope.";

// ---------------------------------------------------------------------------------------------------------------
// The two halves of a talk

const said = (speaker: string, lines: Said): Line[] => lines.map(([text, mood, who, note]) => ({ speaker: who ?? speaker, text, mood: mood ?? "even", ...(note ? { note } : {}) }));

/** The first half: they are tired, or kind, or tidy, and you are standing there. Nothing here says which answer is right. */
export function seedLines(who: NpcId, w: PairWords): Line[] {
  const seed = w.seed!;
  const lines = said(NAME[who], seed.lines);
  lines[lines.length - 1].choices = [
    { id: "pair-speak", label: seed.speak.label, reply: seed.speak.reply, trust: 3, culture: 4, flag: "pair:fixed" },
    { id: "pair-let", label: seed.let.label, reply: seed.let.reply, trust: 3, flag: "pair:left" },
  ];
  return lines;
}

/** What you can honestly say: your half, if you had one, or what your night really did. */
export function ownLabel(a: Accident, first: FirstHalf, w: PairWords): string {
  if (first === "left") return w.rope.own;
  return `${clockAt(a.start)}. ${a.looks === 0 ? "I never opened that camera." : "I had it on my screen, and I didn't see it."}`;
}

/** The second half: they say theirs, then ask for yours. */
export function ropeLines(a: After, day: number): Line[] {
  const w = afterWords(a);
  const again = a.dodged.length > 0;
  const lines = said(NAME[a.pair.host.npc], again ? [[w.rope.again, "tired"]] : w.rope.lines);
  for (const l of lines) if (l.mood === "even") l.mood = "tired";
  lines[lines.length - 1].choices = [
    {
      id: `am-own-${day}`,
      label: ownLabel(a.accident!, a.first, w),
      reply: again ? w.rope.late : w.rope.owned,
      trust: again ? 4 : 6,
      culture: 5,
      flag: ownedDay(day),
    },
    { id: `am-dodge-${day}`, label: w.rope.dodge, reply: w.rope.dodged, trust: -4, culture: -4, flag: dodgedDay(day) },
  ];
  return lines;
}

/** How the rest of the crew looks while they talk about it. */
export const DURING_MOOD: Record<Place, Line["mood"]> = { engineering: "wry", reactor: "tired", parlor: "wry", breakroom: "wry", jordan: "soft", tommy: "soft" };

export const TRIPPED = [
  "We had it back by Sunday night. It shut itself down fast and clean. That's the plant doing its part.",
  "Read the cause before you read the time. The cause is the part we get to change.",
];
export const ALL_QUIET = "Four nights, and nobody rang me once. Do you know how rare that is? I didn't know what to do with myself, love.";

// ---------------------------------------------------------------------------------------------------------------
// While it lasts

const SHUT: Record<Place, string> = {
  engineering: "Engineering is roped off.",
  reactor: "The reactor hall is roped off.",
  parlor: "No power in the parlor.",
  breakroom: "The break room is roped off.",
  jordan: "",
  tommy: "",
};

/** The next step under the day's list, until you've answered. */
export function whereTheyWait(a: After): string {
  const who = NAME[a.pair.host.npc];
  switch (a.pair.place) {
    case "engineering":
      return `${who} is at the rope outside Engineering.`;
    case "reactor":
      return `${who} is in Control, by the reactor door.`;
    case "parlor":
      return `${who} is in the café, by the parlor door.`;
    default:
      return `${who} is in the café.`;
  }
}

/** Walking up to the rope. */
export function ropeToast(a: After, waiting: boolean, tomorrow: boolean): string {
  const shut = SHUT[a.pair.place];
  if (waiting) return `${shut} ${NAME[a.pair.host.npc]} wants a word.`;
  return `${shut} ${tomorrow ? "It opens tomorrow." : "It opens on Thursday."}`;
}
export const nightRope = (place: Place): string => SHUT[place];

/** The week's log. */
export function toldLog(a: After): string {
  return `Told ${NAME[a.pair.host.npc]} my half: ${afterWords(a).cause}.`;
}
export function dodgedLog(a: After): string {
  return `${NAME[a.pair.host.npc]} asked what I saw. No answer.`;
}
export function spokeLog(who: NpcId): string {
  return `Spoke up to ${NAME[who]}.`;
}

// ---------------------------------------------------------------------------------------------------------------
// On the night screens

export const STAYS = "Standing this night again won't undo it.";
export function dayFixes(count: number): string {
  return `Day shift fixes ${count === 1 ? "one thing" : `${count} things`} you missed. ${count === 1 ? "It costs" : "They cost"} you points, not a room.`;
}
export const RESTART = "A reactor that has to be started again. Nobody is hurt.";
export const NOTHING_LEFT = "Nothing. The day crew gets a quiet plant.";

/** On the card before the last night is stood again: it has already happened. */
export function overLine(place: Place, cameraName: string): string {
  if (place === "jordan") return "Jordan is off tonight while they read his badge. Tommy has the floor. He'll walk for a call, not for a hunch.";
  return `The ${cameraName[0].toLowerCase()}${cameraName.slice(1)} is roped off from your last try. The cleanup crew has that camera. Jordan is helping them, so his walks take longer.`;
}

/** The lot at dawn, before the next week. */
export function dawnLeft(w: PairWords | null, trip: boolean, quiet: boolean): string {
  if (w) return w.dawn;
  if (trip) return "For a few hours this week you could hear birds from here. A plant shouldn't be that quiet.";
  if (quiet) return "Nothing is roped off. Nobody is running. It's the best view on the site.";
  return "";
}
