/** What Mabel's arcade remembers about you on this machine: your best at each one, and which ones you've been shown. */
import { profileGet, profileSet } from "./profile";

export interface Book { best: Record<string, number>; shown: string[] }
export function readBook(): Book {
  const b = profileGet("arcade") as Partial<Book> | null | undefined;
  return { best: b?.best && typeof b.best === "object" ? { ...b.best } : {}, shown: Array.isArray(b?.shown) ? b.shown.filter((q): q is string => typeof q === "string") : [] };
}
/** Put a result in. Says what it was before, if there was a before, and whether this beats it. */
export function noteBest(id: string, value: number): { was: number | null; best: boolean } {
  const b = readBook(), was = typeof b.best[id] === "number" ? b.best[id] : null, best = value > 0 && (was === null || value > was);
  if (best) { b.best[id] = value; profileSet("arcade", b); }
  return { was, best };
}
export const bestOf = (id: string): number | null => readBook().best[id] ?? null;
export const wasShown = (id: string) => readBook().shown.includes(id);
export function markShown(id: string): void { const b = readBook(); if (b.shown.includes(id)) return; b.shown.push(id); profileSet("arcade", b); }
