type Fn = (...args: never[]) => unknown;

/**
 * Callbacks whose identity never changes. Each cabinet sets up its game loop in an effect that lists its
 * callbacks (onAbort, onDone) as dependencies. GameApp used to pass fresh arrows on every render, so any
 * re-render (the pause card, a toast, a clock tick) tore the loop down and started the game over: pausing
 * BOWL.CAB put the pins back up. A handler from here keeps one identity per key and always calls the
 * newest function given for that key, so the cabinet's effect runs once and still sees current state.
 *
 * GameApp keeps one set for its whole life: `const [stableHandler] = useState(makeStableHandlers);`.
 * No React import here, so the node tests can load it.
 */
export function makeStableHandlers() {
  const latest = new Map<string, Fn>();
  const stable = new Map<string, Fn>();
  return function stableHandler<F extends Fn>(key: string, fn: F): F {
    latest.set(key, fn);
    let s = stable.get(key);
    if (!s) {
      s = ((...args: never[]) => (latest.get(key) as Fn)(...args)) as Fn;
      stable.set(key, s);
    }
    return s as F;
  };
}
