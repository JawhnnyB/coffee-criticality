/**
 * The calendar. Day weeks and night weeks take turns.
 *
 * The owner, 23 December 2026: "The game should run week 1 be day shift, week 2 is night shift only. Then week 3 is day
 * shift only."
 *
 * The campaign (campaign.ts) still counts ten parts, because the fuel cycle, the pairs and every save are written in
 * them. Each part is two weeks on the wall: five days, then four nights. So part 1 is weeks 1 and 2, and part 10 is
 * weeks 19 and 20. Everything a player reads uses the week on the wall. Pure.
 */
export const LAST_WEEK = 20;

const part = (n: number) => Math.max(1, Math.floor(n) || 1);

/** The day week of a part of the campaign: 1, 3, 5 ... 19. */
export const dayWeek = (n: number) => part(n) * 2 - 1;
/** Its night week: 2, 4, 6 ... 20. */
export const nightWeek = (n: number) => part(n) * 2;

export const DAY_SHIFT = "Day shift";
export const NIGHT_SHIFT = "Night shift";

/** "Week 4 · Night shift" */
export function weekName(n: number, nights: boolean): string {
  return `Week ${nights ? nightWeek(n) : dayWeek(n)} · ${nights ? NIGHT_SHIFT : DAY_SHIFT}`;
}

/** "Week 4 of 20 · Night shift" */
export function weekOnWall(n: number, nights: boolean): string {
  return `Week ${nights ? nightWeek(n) : dayWeek(n)} of ${LAST_WEEK} · ${nights ? NIGHT_SHIFT : DAY_SHIFT}`;
}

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
