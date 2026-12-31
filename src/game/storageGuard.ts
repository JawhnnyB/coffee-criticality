/**
 * Some browsers refuse storage outright (all cookies blocked, or a page inside a page): even naming localStorage throws, and
 * the game came up blank. This puts a stand-in there that lasts as long as the tab, so it plays, and the title says that
 * nothing will be kept. GameApp imports it before anything else, because other files read storage as they load.
 */
export function guardStorage(w: { localStorage: Storage }): boolean {
  try {
    if (w.localStorage) return true;
  } catch {
    // Refused. The stand-in goes in below.
  }
  const kept = new Map<string, string>();
  const standIn: Storage = {
    get length() {
      return kept.size;
    },
    key: (i) => [...kept.keys()][i] ?? null,
    getItem: (k) => kept.get(String(k)) ?? null,
    setItem: (k, v) => void kept.set(String(k), String(v)),
    removeItem: (k) => void kept.delete(String(k)),
    clear: () => kept.clear(),
  };
  try {
    Object.defineProperty(w, "localStorage", { configurable: true, value: standIn });
  } catch {
    // Nothing more to try. The browser has the last word.
  }
  return false;
}

/** False when this browser won't keep a save. */
export const CAN_SAVE = typeof window === "undefined" || guardStorage(window);
