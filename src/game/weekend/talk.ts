/**
 * The first talk of the week, and the talk you don't get. Called when a conversation opens (GameApp), in place of the
 * old pairTalk call, which it still makes. In this order, and only one of them:
 *
 *   1. Somebody has been waiting to talk to you about the last night (aftermath/talk.ts). Work comes first.
 *   2. They aren't speaking to you (issues.ts). Nothing else gets said until this is.
 *   3. This week's first half: they tell you, because you are speaking.
 *   4. The first morning back: their weekend. Anything they have to say about the last night comes just before it.
 *   5. What they would have said anyway, with anything about the last night in front of it.
 */
import type { Line, NpcId } from "../content";
import type { After } from "../aftermath/model";
import { afterTalk, hostTalk, pairTalk, type Talk } from "../aftermath/talk";
import { pairWaiting } from "../aftermath/pairs";
import { NAME } from "../aftermath/words";
import type { Said } from "../aftermath/pairWords";
import type { SiteKind } from "../plantLoops";
import { COLD_NIGHT, coldWords, LEAVE_IT, STILL } from "./coldWords";
import { coldOver, leftIt, saidIt, type Issue, type Issues } from "./issues";
import { NIGHT_ASKS, NIGHT_BYE, NIGHT_WEEKENDS, THATS_ALL, weekendOf, type OnNights, type Teller } from "./weekends";
import { YOU_WERE_THERE } from "./outings/after";
import { dayWeek, nightWeek } from "../calendar";
import { forPlant, socialAfter, wentKey } from "./socials";

type Plant = "holt" | "colt";

/** They have told you about their weekend, this week. */
export const toldFlag = (npc: NpcId) => `wk:told:${npc}`;
/** Jordan's one line on the first night: at the gate if you walked in, on the radio if you didn't. */
export const NIGHT_TOLD = "rot:weekend:jordan";

const teller = (npc: NpcId, plant: Plant): Teller => (npc === "holt" && plant === "colt" ? "colt" : npc);
const lines = (npc: NpcId, all: Said): Line[] => all.map(([text, mood, who, note]) => ({ speaker: who ?? NAME[npc], text, mood: mood ?? "even", ...(note ? { note } : {}) }));

/** The label over something you see rather than hear. The talk box drops their job and their usual hello under it. */
export const LOOK = "You notice";

/** They aren't speaking to you. You can see it, and you can say the thing, or leave it for today. */
export function coldLines(npc: NpcId, issue: Issue, day: number, flags: Record<string, boolean>, plant: Plant): Line[] {
  const who = teller(npc, plant);
  if (flags[leftIt(npc, day)]) return [{ speaker: LOOK, text: STILL[who], mood: "tired" }];
  const w = coldWords(who, issue);
  return [
    { speaker: LOOK, text: w.see, mood: "tired" },
    {
      speaker: NAME[npc],
      text: w.say,
      mood: "tired",
      choices: [
        { id: `cold-own-${npc}-${day}`, label: w.own, reply: w.reply, trust: 5, culture: 4, flag: saidIt(npc) },
        { id: `cold-leave-${npc}-${day}`, label: LEAVE_IT, reply: w.left, flag: leftIt(npc, day), mood: "tired" },
      ],
    },
  ];
}

/** You were at it (socials.ts), and it was theirs. `week` is a part of the campaign, like everywhere in here. */
function wentToTheirs(npc: NpcId, week: number, flags: Record<string, boolean>): boolean {
  const after = dayWeek(week) - 1;
  return !!flags[wentKey(after)] && socialAfter(after)?.host === npc && !!YOU_WERE_THERE[after];
}

/** Their weekend. Close enough and you get all of it, and they ask you back. If you spent it with them, that. */
export function weekendLines(npc: NpcId, week: number, close: boolean, plant: Plant, flags: Record<string, boolean> = {}): Line[] | null {
  const who = teller(npc, plant);
  const went = wentToTheirs(npc, week, flags);
  const w = went ? YOU_WERE_THERE[dayWeek(week) - 1] : weekendOf(who, week);
  if (!w) return null;
  if (!close && !went) return lines(npc, [w.open, [THATS_ALL[who]]]);
  const out = lines(npc, [w.open, ...w.more]);
  out[out.length - 1].choices = w.ask.map(([label, reply], i) => ({ id: `wk-${npc}-${week}-${i}`, label, reply, trust: 2, culture: 1 }));
  return out;
}

export interface Opening {
  after: After | null;
  week: number;
  site: SiteKind;
  plant: Plant;
  issues: Issues;
  /** Colleague or closer (social.ts). */
  close: boolean;
}

/** Returns true when it took the talk, so social.ts adds nothing: one thing in a conversation, never two. */
export function openingTalk(s: Talk, o: Opening): boolean {
  if (s.mode !== "dialogue" || !s.talkNpc || s.flags.endingWalk) return false;
  const npc = s.talkNpc;
  if (hostTalk(s, o.after)) return true;
  const cold = coldOver(o.issues, s.flags, npc);
  if (cold) {
    s.dialogue.splice(0, s.dialogue.length, ...coldLines(npc, cold, s.day, s.flags, o.plant));
    return true;
  }
  if (pairWaiting(o.week, s.day, npc, s.flags)) return pairTalk(s, o.after, o.week, o.site);
  const told = s.day === 1 && !s.flags[toldFlag(npc)] ? weekendLines(npc, o.week, o.close, o.plant, s.flags) : null;
  if (told) {
    s.flags[toldFlag(npc)] = true;
    // The weekend takes the place of "welcome back", which was the same every week.
    s.dialogue.splice(0, s.dialogue.length, ...told);
    if (o.after) afterTalk(s, o.after);
    return true;
  }
  return o.after ? afterTalk(s, o.after) : false;
}

/** The first night after a weekend out, one of the three on site says something about it, whether you went or not. */
export function outingNight(who: OnNights, week: number, flags: Record<string, boolean>, plant: Plant): string | null {
  const after = nightWeek(week) - 1;
  const n = socialAfter(after)?.night;
  if (!n || n.who !== who) return null;
  return forPlant(flags[wentKey(after)] ? n.went : n.missed, plant);
}

/** On the walk in to a night: Mabel locking up, Jordan at the gate. The first night of the week, they tell you theirs. */
export function nightWalkTalk(s: Talk, night: number, week: number, issues: Issues, plant: Plant = "holt"): void {
  const npc = s.talkNpc;
  if (s.mode !== "dialogue" || (npc !== "mabel" && npc !== "jordan")) return;
  const out: Said = [];
  if (coldOver(issues, s.flags, npc)) {
    if (npc === "mabel") out.push([COLD_NIGHT.mabel, "tired", LOOK]);
    else out.push([COLD_NIGHT.jordan, "tired"]);
  } else {
    const line = NIGHT_WEEKENDS[npc][week - 1];
    const out1 = night === 1 && !(npc === "jordan" && s.flags[NIGHT_TOLD]) ? outingNight(npc, week, s.flags, plant) : null;
    if (out1) out.push([out1, "warm"]);
    if (night === 1 && line && !(npc === "jordan" && s.flags[NIGHT_TOLD])) out.push([line, "warm"]);
    out.push([NIGHT_BYE[npc][Math.max(0, Math.min(3, night - 1))], "warm"]);
  }
  if (npc === "jordan") s.flags[NIGHT_TOLD] = true;
  const said = lines(npc, out), mine = said.find((l) => l.text === NIGHT_WEEKENDS[npc][week - 1]), ask = NIGHT_ASKS[npc][week - 1];
  if (mine && ask) mine.choices = ask.map(([label, reply], i) => ({ id: `wkn-${npc}-${week}-${i}`, label, reply, trust: 1 }));
  s.dialogue.splice(0, s.dialogue.length, ...said);
}

/** What Elena says first at the first turnover of a night week, or what you see instead. */
export function turnoverWeekend(week: number, issues: Issues, flags: Record<string, boolean>): { who: "elena" | null; text: string } | null {
  if (coldOver(issues, flags, "elena")) return { who: null, text: COLD_NIGHT.elena };
  const text = NIGHT_WEEKENDS.elena[week - 1];
  return text ? { who: "elena", text } : null;
}

/** Jordan on the radio that night, if you didn't walk past him on the way in. */
export function radioWeekend(week: number, issues: Issues, flags: Record<string, boolean>): string | null {
  if (flags[NIGHT_TOLD]) return null;
  if (coldOver(issues, flags, "jordan")) return COLD_NIGHT.jordan;
  return NIGHT_WEEKENDS.jordan[week - 1] ?? null;
}
