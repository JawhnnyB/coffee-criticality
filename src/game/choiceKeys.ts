/**
 * Talk choices from the keyboard. The walking game is played on WASD, E and Space, so a choice must not need
 * the mouse: 1, 2 or 3 picks at once, and Enter, Space or E picks the choice with focus (the first, until the
 * player moves). W/S and the arrows already move focus between buttons in the talk box (screenNav.ts).
 * Pure, so the node tests can load it.
 */
export function choiceKey(code: string, count: number, focused: number): number | null {
  if (count <= 0) return null;
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
  if (digit) {
    const i = Number(digit[1]) - 1;
    return i < count ? i : null;
  }
  if (code === "Enter" || code === "NumpadEnter" || code === "Space" || code === "KeyE") {
    return focused >= 0 && focused < count ? focused : 0;
  }
  return null;
}
