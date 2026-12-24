/**
 * Holt's line, and what Colt says in the same moment. The flow's days keep the two side by side, where they are
 * written, and coltVoice.ts reads them from here. No imports, so anything may use it.
 */
export type Two = [holt: string, colt: string];
export const COLT_FLOW: Record<string, string> = {};

/** Files the pair, in the three ways the flow shows it, and hands back Holt's. */
export function two([holt, colt]: Two): string {
  COLT_FLOW[holt] = colt;
  COLT_FLOW[`“${holt}”`] = `“${colt}”`;
  COLT_FLOW[`Holt: ${holt}`] = `Colt: ${colt}`;
  return holt;
}
/** The same, for a line with his name in front of it: the hands-on jobs write who is talking at the start. */
export const says = (holt: string, colt: string): string => `Holt: ${two([holt, colt])}`;
