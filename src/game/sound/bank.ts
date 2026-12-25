/**
 * Where the finished sounds are kept. The game asks for one by name: it gets it, or it gets null and the sound is
 * made in the background for next time. Effects are kept for good. Songs are big, so only the last few are.
 */
import type { Stereo } from "./dsp";
import type { Kind } from "./render";

const KEEP = 4;
type Reply = { kind: Kind; id: string; rate: number; takes: Stereo[] };
const done = new Map<string, AudioBuffer[]>();
const asked = new Set<string>();
const songs: string[] = [];
const listeners = new Set<(kind: Kind, id: string) => void>();

/** Two makers, so a song that takes a few seconds never holds up a footstep. */
class Maker {
  private queue: { kind: Kind; id: string }[] = [];
  private busy = false;
  private worker: Worker | null | undefined;
  add(job: { kind: Kind; id: string }, now: boolean) {
    if (now) this.queue.unshift(job);
    else this.queue.push(job);
    this.next();
  }
  hurry(kind: Kind, id: string) {
    const i = this.queue.findIndex((j) => j.kind === kind && j.id === id);
    if (i > 0) this.queue.unshift(...this.queue.splice(i, 1));
  }
  private next() {
    if (this.busy) return;
    const job = this.queue.shift();
    if (!job) return;
    this.busy = true;
    const w = this.start();
    if (w) {
      w.postMessage(job);
      return;
    }
    // No worker on this browser. Make it here, between frames.
    setTimeout(async () => {
      const m = await import("./render");
      this.took({ ...job, rate: m.RATE[job.kind], takes: m.render(job.kind, job.id) });
    }, 30);
  }
  private start(): Worker | null {
    if (this.worker !== undefined) return this.worker;
    try {
      const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<Reply>) => this.took(e.data);
      w.onerror = () => {
        // It never started. Whatever it was holding is asked for again without it.
        this.worker = null;
        this.busy = false;
        const lost = [...asked].filter((k) => !done.has(k) && !this.queue.some((j) => `${j.kind}/${j.id}` === k));
        for (const k of lost) this.queue.unshift({ kind: k.split("/")[0] as Kind, id: k.slice(k.indexOf("/") + 1) });
        this.next();
      };
      this.worker = w;
    } catch {
      this.worker = null;
    }
    return this.worker;
  }
  private took(r: Reply) {
    this.busy = false;
    const key = `${r.kind}/${r.id}`;
    if (r.takes.length) {
      done.set(
        key,
        r.takes.map((t) => {
          const b = new AudioBuffer({ length: Math.max(1, t.l.length), numberOfChannels: 2, sampleRate: r.rate });
          b.getChannelData(0).set(t.l);
          b.getChannelData(1).set(t.r);
          return b;
        }),
      );
      if (r.kind === "songs") {
        songs.push(r.id);
        while (songs.length > KEEP) {
          const old = songs.shift() as string;
          done.delete(`songs/${old}`);
          asked.delete(`songs/${old}`);
        }
      }
      for (const f of listeners) f(r.kind, r.id);
    }
    this.next();
  }
}
const quick = new Maker();
const slow = new Maker();
const makerOf = (kind: Kind) => (kind === "fx" ? quick : slow);

/** The sound, or null while it's being made. */
export function sound(kind: Kind, id: string): AudioBuffer[] | null {
  const key = `${kind}/${id}`;
  const have = done.get(key);
  if (have) {
    const i = kind === "songs" ? songs.indexOf(id) : -1;
    if (i >= 0) songs.push(...songs.splice(i, 1));
    return have;
  }
  if (!asked.has(key)) {
    asked.add(key);
    makerOf(kind).add({ kind, id }, true);
  }
  return null;
}
/** Makes these when there's nothing better to do. */
export function prepare(kind: Kind, ids: readonly string[]): void {
  for (const id of ids) {
    const key = `${kind}/${id}`;
    if (asked.has(key)) continue;
    asked.add(key);
    makerOf(kind).add({ kind, id }, false);
  }
}
export const hurry = (kind: Kind, id: string) => makerOf(kind).hurry(kind, id);
export const onSound = (f: (kind: Kind, id: string) => void) => void listeners.add(f);
export const bankSize = () => done.size;
