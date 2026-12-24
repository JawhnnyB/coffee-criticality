/**
 * Every day week after the first, in order. package.json says that no file here has side effects, so a week that only
 * put itself on a shelf would be left out of the build: they are a list, and plan.ts reads it.
 */
import type { WeekText } from "../plan";
import { WEEK_3 } from "./w03";
import { WEEK_5 } from "./w05";
import { WEEK_7 } from "./w07";
import { WEEK_9 } from "./w09";
import { WEEK_11 } from "./w11";
import { WEEK_13 } from "./w13";
import { WEEK_15 } from "./w15";
import { WEEK_17 } from "./w17";
import { WEEK_19 } from "./w19";

export const LATER_WEEKS: readonly WeekText[] = [WEEK_3, WEEK_5, WEEK_7, WEEK_9, WEEK_11, WEEK_13, WEEK_15, WEEK_17, WEEK_19];
