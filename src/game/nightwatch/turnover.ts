/**
 * Elena's 06:00 turnover. Five lines in her voice, and five cooler ones when the day log was hidden: she is still
 * fair about the night, but she has not let the day log go. Voice: docs/characters.md.
 */
import { CATEGORY_LABEL, clock, grade, looksAfter, type GradeLetter, type Night } from "./model";

export const ELENA: Record<GradeLetter, string> = {
  A: "You caught them before the board did. Thank you. That's exactly why I asked for you.",
  B: "A good night, and a clean log. Keep walking the quiet cameras. They're the ones that fool you.",
  C: "You made six. What you missed was already on a camera. Let's look at it together.",
  D: "I'm taking the chair. You're not in trouble. You're tired, and this one needs standing again.",
  F: "The plant doesn't get a second board, and neither do we. Go home, sleep, and we'll stand it again.",
};

export const ELENA_CURT: Record<GradeLetter, string> = {
  A: "Good catches. Logged. We still need to talk about the day log.",
  B: "Acceptable. I won't pretend I'm not still bothered about the day log.",
  C: "You reached six. The misses stand. So does the day log.",
  D: "Not good enough tonight. Stand it again. Then we'll talk.",
  F: "I've relieved you. The night isn't done, and neither are we.",
};

export const TRUST_DELTA: Record<GradeLetter, number> = { A: 3, B: 2, C: 1, D: 0, F: -2 };

const RANK: Record<GradeLetter, number> = { F: 0, D: 1, C: 2, B: 3, A: 4 };

export const ELENA_RELIEVED = "I've got the chair. Get some sleep. We'll stand it again, the two of us.";
export const ELENA_RELIEVED_CURT = "I've got the chair. The night isn't done.";

export function openerLine(night: number, again: boolean): string {
  return again ? `Night ${night}, again. Elena wants it stood properly.` : "18:00 turnover. Quiet board. At midnight the watch desk is yours.";
}

/** Everything caught, but nothing on the first call before the board knew. The reason it isn't an A. */
export const ELENA_LATE = "You caught everything. Next time, get one on the first call, before the board knows. You will.";
/** One false report is still a B. The log is not clean, so she does not say it is. */
export const ELENA_B_FALSE = "A good night, with one call too many. When you're not sure, send Jordan. He likes the walk.";
/** A B with one small thing missed: the log is not quite clean. */
export const ELENA_B_SMALL = "A good night. One small thing got by you, and days will pick it up. Small is where I like them.";
/** A C with nothing missed: it was the false reports. */
export const ELENA_C_FALSE = "You made six, and you missed nothing. It was the false calls. When you're not sure, compare the picture first.";

export interface NightFacts {
  early: number;
  missed: number;
  falseReports: number;
}

/** What Elena says at six. She never says anything the log does not. */
export function elenaLine(letter: GradeLetter, curt: boolean, why?: string, facts?: NightFacts): string {
  if (why === "relieved") return curt ? ELENA_RELIEVED_CURT : ELENA_RELIEVED;
  if (letter === "C" && why != null && why !== "dawn") return curt ? "You didn't make it to six." : "Six is the end of the night. This one ended early. We'll stand it again together.";
  if (facts && !curt) {
    if (letter === "B" && facts.falseReports > 0) return ELENA_B_FALSE;
    if (letter === "B" && facts.missed > 0) return ELENA_B_SMALL;
    if (letter === "B" && facts.early === 0) return ELENA_LATE;
    if (letter === "C" && facts.missed === 0) return ELENA_C_FALSE;
  }
  if (facts && curt && letter === "C" && facts.missed === 0) return "You reached six. The false calls stand. So does the day log.";
  return (curt ? ELENA_CURT : ELENA)[letter];
}

/** How many times this night has been stood already. Each try deals a different night. */
export function attemptsOf(flags: Record<string, boolean>, nightNo: number): number {
  let k = 0;
  while (flags[`night:${nightNo}:try:${k + 1}`]) k++;
  return k;
}

/** Store the best grade. A night is done only at C or better. Replays change nothing. */
export function recordNight(flags: Record<string, boolean>, n: Night, nightNo: number, replay: boolean) {
  const g = grade(n);
  if (replay) return { ...g, trust: 0, done: false };
  flags[`night:${nightNo}:try:${attemptsOf(flags, nightNo) + 1}`] = true;
  let best = -1;
  for (const letter of Object.keys(RANK) as GradeLetter[]) {
    if (flags[`night:${nightNo}:grade:${letter}`]) best = Math.max(best, RANK[letter]);
  }
  if (RANK[g.letter] > best) flags[`night:${nightNo}:grade:${g.letter}`] = true;
  const done = g.letter === "A" || g.letter === "B" || g.letter === "C";
  if (done) flags[`night:${nightNo}:done`] = true;
  return { ...g, trust: TRUST_DELTA[g.letter], done };
}

export interface TurnRow {
  id: string;
  time: string;
  camera: string;
  cameraId: string;
  camIndex: number;
  /** The safety function it put at risk. */
  call: string;
  title: string;
  how: string;
  look: string;
  why: string;
  /** The picture with the problem fully in it. */
  picture: string;
  missed: boolean;
  prevented: boolean;
  fromDays: boolean;
  /** For one that came from the week: which day, and what you did. */
  day: string;
  looks: number;
}

export function turnoverRows(n: Night): TurnRow[] {
  const cams = n.watch.cameras;
  return [...n.events]
    .filter((e) => e.prevented || n.minute >= e.start)
    .sort((a, b) => a.start - b.start)
    .map((e) => {
      const missed = !e.prevented && e.caughtAt === null && e.doneAt !== null;
      const idx = Math.max(0, cams.findIndex((c) => c.id === e.def.camera));
      const who = e.by === "jordan" ? "Jordan found it" : "you called it";
      return {
        id: e.def.id,
        time: clock(e.start),
        camera: cams[idx]?.name ?? e.def.camera,
        cameraId: e.def.camera,
        camIndex: idx,
        call: CATEGORY_LABEL[e.def.accept[0]],
        title: e.def.title,
        how: e.prevented
          ? "It never happened. You called the grid problem in time."
          : e.caughtAt !== null
            ? `Caught ${clock(e.caughtAt)}, ${e.early ? "before the board knew" : e.tries ? "not on the first call" : "after the alarm"}: ${who}.`
            : missed
              ? e.def.id === "lhra-door" && e.spill
                ? "Missed. Jordan came across it and shut it himself."
                : e.def.consequence === "trip"
                ? "Missed. It tripped the reactor."
                : n.over?.why === "dawn"
                  ? "Missed. The day shift found it at six."
                  : "Missed. It was still there when the night ended."
              : "Still open at the end.",
        look: e.def.look,
        why: e.def.why,
        picture: e.def.visual,
        missed,
        prevented: !!e.prevented,
        // The week's pair is told as two halves above the list (aftermath/left.ts).
        fromDays: !!e.fromDays && !e.spill,
        day: e.fromDays && !e.spill ? (e.note ?? dayOf(e.def.id, n.night)) : "",
        looks: looksAfter(n, e.def.camera, e.start),
      };
    });
}

/** Where a problem from the week came from (carryover.ts). */
function dayOf(id: string, night: number): string {
  if (id === "valve-14") return "You saw it on Monday and didn't say.";
  if (id === "tag-sticker") return "You left it up on Tuesday.";
  if (night === 2) return "Tuesday's lockout was never finished.";
  if (night === 3) return "It came sooner because nobody corrected Wednesday's dose sticker.";
  return "It came from your days.";
}

/** The harmless things: left alone, or called in by mistake. */
export function oddityNotes(n: Night): string[] {
  return n.oddities.filter((o) => n.minute >= o.start).map((o) => (o.reported ? `You called in ${o.def.name}. It was only ${o.def.name}.` : `You left ${o.def.name} alone. Good.`));
}
