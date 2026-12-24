/**
 * One browser for the whole game. A link anywhere calls openLink(); whichever screen is up shows it: the desktop as a
 * window, anything else as a sheet over the game. Nothing here leaves the game.
 */
import { useSyncExternalStore } from "react";
import { HOME, toAddress } from "./pages";

type Nav = { stack: string[]; i: number; overlay: boolean };
let nav: Nav = { stack: [HOME], i: 0, overlay: false };
const subs = new Set<() => void>();
const set = (n: Partial<Nav>) => {
  nav = { ...nav, ...n };
  subs.forEach((f) => f());
};

/** The desktop offers its own window while it is on screen. It answers false when it can't show one just now. */
let host: (() => boolean) | null = null;
export function hostBrowser(open: () => boolean): () => void {
  host = open;
  return () => {
    if (host === open) host = null;
  };
}

export function go(typed: string) {
  const to = toAddress(typed);
  if (nav.stack[nav.i] === to) return;
  const stack = [...nav.stack.slice(0, nav.i + 1), to].slice(-50);
  set({ stack, i: stack.length - 1 });
}
export const back = () => nav.i > 0 && set({ i: nav.i - 1 });
export const forward = () => nav.i < nav.stack.length - 1 && set({ i: nav.i + 1 });

export function openLink(address: string) {
  go(address);
  if (!host?.()) set({ overlay: true });
}
export const closeOverlay = () => set({ overlay: false });

const read = () => nav;
export const useNav = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    read,
    read,
  );
