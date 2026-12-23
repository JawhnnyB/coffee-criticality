/**
 * Night 1 teaches one thing at a time, on top of Jordan's radio nudge. After that the desk is yours and it says nothing.
 */
export interface NightCoachInput {
  night: number;
  minute: number;
  tablet: boolean;
  /** An oddity is on the camera being watched, and no real problem is. */
  oddityHere: boolean;
  /** A real problem is on the camera being watched. */
  liveHere: boolean;
  /** A camera-only problem is open, and Jordan has named its camera. */
  named: boolean;
  /** An alarm is in from a problem nobody has called. */
  flashing: boolean;
  falseReports: number;
}

export function nightCoachLine(s: NightCoachInput): string | null {
  if (s.night !== 1) return null;
  if (s.tablet && s.liveHere) return "Compare it with normal. Then call what is at risk.";
  if (s.tablet && s.oddityHere && s.falseReports === 0) return "Odd, but it puts nothing at risk. Leave it.";
  if (s.flashing) return s.tablet ? "On night 1, the camera button flashes too. Open it." : "A red window is an alarm. Find it on the cameras.";
  if (s.named) return s.tablet ? "Jordan named a camera. Check it." : "Pick up the tablet and check the camera Jordan named.";
  if (!s.tablet && s.minute < 25) return "Pick up the tablet to see the cameras.";
  if (s.tablet && s.minute < 45) return "Learn what normal looks like. Then put it down and save your coffee.";
  return null;
}
