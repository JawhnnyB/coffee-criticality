/**
 * The calendar. Day weeks and night weeks take turns, four nights to a night week.
 *
 * The owner, 23 December 2026: "The game should run week 1 be day shift, week 2 is night shift only. Then week 3 is day
 * shift only." And the same evening: "I am fine with 10 weeks just to add extra headspace. It allows people to continue
 * playing the game. Also every week should be 4 nights."
 *
 * So the story is ten weeks on the wall: five of days, five of nights. It ends at dawn after the last night of week 10,
 * and the same shift can carry on into week 11. Everything written for the weeks after that is still there.
 *
 * The campaign (campaign.ts) counts in parts, because the fuel cycle, the pairs and every save are written in them. A
 * part is two weeks on the wall: five days, then four nights. Part 1 is weeks 1 and 2, part 5 is weeks 9 and 10, and
 * parts 6 to 10 are the weeks after the ending. Everything a player reads uses the week on the wall. Pure.
 */
/** The story: weeks on the wall, and parts of the campaign. */
export const STORY_WEEKS = 10;
export const STORY_PARTS = 5;
/** The last week that has anything of its own written for it. After it, week 1 comes round again. */
export const LAST_WEEK = 20;

const part = (n: number) => Math.max(1, Math.floor(n) || 1);

/** The day week of a part of the campaign: 1, 3, 5 ... */
export const dayWeek = (n: number) => part(n) * 2 - 1;
/** Its night week: 2, 4, 6 ... */
export const nightWeek = (n: number) => part(n) * 2;

export const DAY_SHIFT = "Day shift";
export const NIGHT_SHIFT = "Night shift";

/** The part a shift belongs to, from the flags campaign.ts stamps on it. 0 for a save from before the weeks. */
export function partOf(flags: Record<string, boolean> | undefined): number {
  if (flags) for (let n = 10; n >= 1; n--) if (flags[`cw:${n}`]) return n;
  return 0;
}

/** "Week 4 · Night shift" */
export function weekName(n: number, nights: boolean): string {
  return `Week ${nights ? nightWeek(n) : dayWeek(n)} · ${nights ? NIGHT_SHIFT : DAY_SHIFT}`;
}

/** "Week 4 of 10 · Night shift", and once the story is over, "Week 11 · Day shift". */
export function weekOnWall(n: number, nights: boolean): string {
  const week = nights ? nightWeek(n) : dayWeek(n);
  return `Week ${week}${week <= STORY_WEEKS ? ` of ${STORY_WEEKS}` : ""} · ${nights ? NIGHT_SHIFT : DAY_SHIFT}`;
}

const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
/** "Ten": for the start of a sentence. */
export const inWords = (n: number): string => COUNT[n] ?? String(n);

/** On the shift's flags: the days are over and the nights have begun, and the last of them is done. */
export const ON_NIGHTS = "rot:nights";
export const NIGHTS_STOOD = "rot:complete";

/** In the middle of a night week. There is no way round it: the next day week starts when the last night is stood. */
export function nightsUnfinished(flags: Record<string, boolean> | undefined): boolean {
  return !!flags?.[ON_NIGHTS] && !flags[NIGHTS_STOOD];
}

/** The night week from its first night again. The days before it stay as they were. */
export function restartNights(flags: Record<string, boolean>): void {
  for (const k of Object.keys(flags)) if (k.startsWith("night:") || (k.startsWith("rot:") && k !== ON_NIGHTS)) delete flags[k];
}
