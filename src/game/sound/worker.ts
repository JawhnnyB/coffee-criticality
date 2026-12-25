/// <reference lib="webworker" />
/** Makes the sounds on another thread, so the game never waits for them. One request, one answer. */
import { type Kind, RATE, render } from "./render";

const me = self as unknown as DedicatedWorkerGlobalScope;
me.onmessage = (e: MessageEvent<{ kind: Kind; id: string }>) => {
  const { kind, id } = e.data;
  try {
    const takes = render(kind, id);
    me.postMessage({ kind, id, rate: RATE[kind], takes }, takes.flatMap((t) => [t.l.buffer, t.r.buffer] as Transferable[]));
  } catch (err) {
    me.postMessage({ kind, id, rate: 0, takes: [], error: String(err) });
  }
};
