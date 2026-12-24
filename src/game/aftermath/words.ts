/**
 * The words that are the same whichever week it is. Each week's own are in pairWords.ts. Drafts for the owner
 * (docs/decisions-pending.md). Pure.
 */
import type { Line, NpcId } from "../content";
import { caughtInTime, dodgedDay, hostOf, mendedOn, ownedDay, type Accident, type After } from "./model";
import { ownWords } from "./ownWords";
import type { FirstHalf, Place } from "./pairs";
import { pairWords, type PairWords, type Said, type SpillWords } from "./pairWords";

export const clockAt = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(Math.floor(minute) % 60).padStart(2, "0")}`;
export const NAME: Record<NpcId, string> = { mabel: "Mabel", holt: "Holt", elena: "Elena", tommy: "Tommy", marcus: "Marcus", priya: "Priya", jordan: "Jordan" };
export const WEEKDAY = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** The words for a week's last night: the pair's, or the week's own when the pair was put right by day. */
export const spillWords = (week: number, site: After["site"], first: FirstHalf): SpillWords => (first === "fixed" ? ownWords(week, site) : pairWords(week, site));
export const afterWords = (a: After): SpillWords => spillWords(a.pair.week, a.site, a.first);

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
export const BRIEF_QUIET: BriefWords = {
  title: "Four nights, and nothing to report.",
  holt: "Holt: I read your night log twice and found nothing to ask you about. That is rare. Thank you.",
};

/** The first line under Monday's title: what the night week did. */
export function fromTheNights(a: After | null): string | null {
  if (!a) return null;
  if (a.accident) return `From your last night: ${afterWords(a).cause}, ${clockAt(a.accident.start)}.`;
  if (caughtInTime(a)) return `Your last night: ${afterWords(a).cause}. You called it.`;
  if (a.trip) return `From your nights: a reactor trip on night ${a.trip.night}, at ${clockAt(a.trip.at)}.`;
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
export function ownLabel(a: Accident, first: FirstHalf, w: SpillWords): string {
  if (first === "left" && w.rope.own) return w.rope.own;
  return `${clockAt(a.start)}. ${a.looks === 0 ? "I never opened that camera." : "I had it on my screen, and I didn't see it."}`;
}

/** Monday morning, when you called it in time: what it came to, and what's left to do. Neither answer is the wrong one. */
export function cleanLines(a: After, day: number): Line[] {
  const { clean } = afterWords(a);
  const who = NAME[hostOf(a).npc];
  const thanks: Said = a.first === "fixed" ? [] : pairWords(a.pair.week, a.site).thanks.caught.map((t) => [t, "warm"]);
  const lines = said(who, [...thanks, ...clean.lines]);
  lines[lines.length - 1].choices = [
    { id: `am-own-${day}`, label: clean.yes.label, reply: clean.yes.reply, trust: 4, culture: 3, flag: ownedDay(day) },
    { id: `am-dodge-${day}`, label: clean.no.label, reply: clean.no.reply, trust: 4, culture: 3, flag: dodgedDay(day) },
  ];
  return lines;
}

/** Days later, when you missed it: they say what they know (and their half, if they had one), then ask for yours. */
export function ropeLines(a: After, day: number): Line[] {
  if (caughtInTime(a)) return cleanLines(a, day);
  const w = afterWords(a);
  const again = a.dodged.length > 0;
  const lines = said(NAME[a.spill.host.npc], again ? [[w.rope.again, "tired"]] : w.rope.lines);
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
    { id: `am-dodge-${day}`, label: w.rope.dodge, reply: w.rope.dodged, trust: -4, culture: -4, flag: dodgedDay(day), mood: "tired" },
  ];
  return lines;
}

/** How the rest of the crew looks while they talk about it. */
export const DURING_MOOD: Record<Place, Line["mood"]> = { engineering: "wry", reactor: "tired", parlor: "wry", breakroom: "wry", jordan: "soft", tommy: "soft", elena: "soft", priya: "soft", holt: "wry" };

export const TRIPPED = [
  "We had it back by Sunday night. Every rod went in, and everything that should have started, started. That's the plant doing its part.",
  "Read the cause before you read the time. The cause is the part we get to change.",
];
export const ALL_QUIET = "Four nights, and nobody called me once. I woke up at three anyway, love. I lay there and listened to the phone not ringing.";

// ---------------------------------------------------------------------------------------------------------------
// While it lasts

const SHUT: Partial<Record<Place, string>> = {
  engineering: "Engineering is roped off.",
  reactor: "The reactor hall is roped off.",
  parlor: "The parlor is roped off.",
  breakroom: "The break room is roped off.",
};

/** The next step under the day's list, until you've answered. */
export function whereTheyWait(a: After): string {
  const who = NAME[hostOf(a).npc];
  switch (a.spill.place) {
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
export function ropeToast(a: After, waiting: boolean, day: number): string {
  const shut = nightRope(a.spill.place);
  if (waiting) return `${shut} ${NAME[hostOf(a).npc]} wants a word.`;
  const opens = mendedOn(a);
  return `${shut} ${opens <= day + 1 ? "It opens tomorrow." : `It opens on ${WEEKDAY[opens]}.`}`;
}
export const nightRope = (place: Place): string => SHUT[place] ?? "";

/** The week's log. */
export function toldLog(a: After): string {
  const who = NAME[hostOf(a).npc];
  if (caughtInTime(a)) return `Saw to it with ${who}: ${afterWords(a).cause}.`;
  return a.first === "left" ? `Told ${who} my half: ${afterWords(a).cause}.` : `Told ${who} what I saw: ${afterWords(a).cause}.`;
}
export function dodgedLog(a: After): string {
  const who = NAME[hostOf(a).npc];
  return caughtInTime(a) ? `Agreed with ${who} to leave it a day: ${afterWords(a).cause}.` : `${who} asked what I saw. No answer.`;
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
export function overLine(place: Place, cameraName: string, first: FirstHalf): string {
  if (place === "jordan") return `Jordan is off tonight ${first === "fixed" ? "with a fever" : "while they read his badge"}. Tommy has the floor. He'll walk for a call, not for a hunch.`;
  return `The ${cameraName[0].toLowerCase()}${cameraName.slice(1)} is roped off from your last try. The cleanup crew has that camera. Jordan is helping them, so his walks take longer.`;
}

/** Called in time: what you can see of it from the gate, and what the plant paper makes of it. */
export const CLEAN_DAWN: Record<Place, string> = {
  engineering: "Past the gate, one person is carrying a short rope toward Engineering.",
  reactor: "Past the gate, one person is carrying a short rope toward the reactor hall.",
  parlor: "The parlor sign is off, and somebody's up a ladder already, whistling.",
  breakroom: "There's one light on in the break room, and a handwritten sign on the door.",
  jordan: "Jordan waves from the café window. He's got a cup in each hand.",
  tommy: "Tommy's boots are in a yellow bag by the gate. He's standing next to them in his socks, on the phone with his wife.",
  elena: "Elena is asleep in her van, sitting up, with the night log on her knees.",
  priya: "Priya's light is still on in Engineering. She's asleep at the desk with her glasses on.",
  holt: "There's one set of wet footprints going up to the café door.",
};
export const CLEAN_HEADLINE: Record<Place, string> = {
  engineering: "Called in time. Engineering shuts for one morning.",
  reactor: "Called in time. The reactor hall shuts for one morning.",
  parlor: "Called in time. The parlor is off for one morning.",
  breakroom: "Called in time. The break room shuts for one morning.",
  jordan: "Called in time. Jordan rests for one morning.",
  tommy: "Called in time. Tommy rests for one morning.",
  elena: "Called in time. Elena sleeps in on Monday.",
  priya: "Called in time. Priya sleeps in on Monday.",
  holt: "Called in time. The director dries his shoes.",
};

/** The lot at dawn, before the day week. `spilled` is the accident's own line, if there was one. */
export function dawnLeft(spilled: string | null, trip: boolean, quiet: boolean): string {
  if (spilled) return spilled;
  if (trip) return "For a few hours this week you could hear birds from here. A plant shouldn't be that quiet.";
  if (quiet) return "Nothing is roped off. Nobody is running. It's the best view on the site.";
  return "";
}
