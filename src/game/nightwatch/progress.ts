/**
 * The nights a week ends on (docs/GAME-FLOW.md, approved 22 December 2026): four after weeks 1, 3, 6 and 9, one after the
 * others. The number is also how hard the night is, so a single night gets harder as the weeks go by.
 */
const FULL = [0, 1, 3, 6, 9];
export function nightsOf(week: number): number[] {
  if (FULL.includes(week)) return [1, 2, 3, 4];
  return [week <= 2 ? 2 : week <= 5 ? 3 : 4];
}
/** The next night to stand, or null when the week's nights are all on the log. */
export function nextNight(flags: Record<string, boolean>, week: number): number | null {
  return nightsOf(week).find((k) => !flags[`night:${k}:done`]) ?? null;
}

/** How many nights are on the log. Kept out of the camera module so the menu does not load it. */
export function nightsDone(flags: Record<string, boolean>): number {
  let n = 0;
  while (flags[`night:${n + 1}:done`]) n++;
  return n;
}
