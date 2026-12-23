/**
 * The computer comes last. The owner, 22 December 2026: "Let's make the computer screen be either a first to open or
 * last to unlock kind of feature. I really think the game becomes a tool with that system, and I think that's the best
 * system to build into, after the rest of the game is experienced."
 *
 * So Parlor OS (the desktop, every app on it, and the taskbar under the plant) stays shut until the ten weeks are
 * finished. Until then it is Mabel's closed laptop on the cafe counter. Kept in the machine profile, so it survives a
 * new week and a new plant. Settings has a switch that opens it early, for anyone who came for the reactor.
 */
import { profileGet, profileSet } from "./profile";

interface Desk {
  /** Earned: week 10 ended. */
  open?: boolean;
  /** Opened early from Settings. */
  early?: boolean;
}

function read(): Desk {
  try {
    const o = profileGet("desk") as Desk | undefined;
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
}

const seen = new Set<() => void>();
/** Runs when the computer opens or shuts, so a screen already showing can change. */
export function watchDesk(fn: () => void): () => void {
  seen.add(fn);
  return () => {
    seen.delete(fn);
  };
}
const tell = () => {
  for (const fn of seen) fn();
};

export function deskOpen(): boolean {
  const d = read();
  return !!(d.open || d.early);
}
export function deskEarned(): boolean {
  return !!read().open;
}
export function deskEarly(): boolean {
  return !!read().early;
}
/** Week 10 is done. Returns true the first time. */
export function earnDesk(): boolean {
  const d = read();
  if (d.open) return false;
  profileSet("desk", { ...d, open: true });
  tell();
  return true;
}
export function setDeskEarly(on: boolean): void {
  profileSet("desk", { ...read(), early: on });
  tell();
}
