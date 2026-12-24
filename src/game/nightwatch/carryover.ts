/**
 * The day week follows onto nights. Reads existing state only. A problem you left by day takes the place of one of
 * tonight's, so a night is never longer for it, only more yours.
 */
import type { Residue } from "../content";
import { threadOn } from "../flow/nights";
import { weekText } from "../flow/plan";
import type { SiteKind } from "../plantLoops";
import { cameraName, dealt, timed, type EventDef, type Night, type RadioLine, YOUR_TAG } from "./model";

export interface CarryInput {
  residue: Residue;
  maintDone: boolean;
  shuffleDone: boolean;
  ended: string | null;
  weekLog?: { text: string }[];
}

export interface NightSeed {
  /** Problems that take a place tonight. `window` overrides how long they stay open. */
  extras: { def: EventDef; start: number; window?: number }[];
  /** A problem this plant already knows, placed at this minute. */
  pin: { id: string; start: number; note?: string }[];
  /** Jordan has something else to do tonight. */
  slow?: boolean;
  /** The dose sticker nobody corrected: the first radiation barrier problem comes sooner and leaves less time. */
  dose: boolean;
  radios: RadioLine[];
  voice: Night["voice"];
  curt: boolean;
  /** Nobody made the first pot. It is ready at this minute. */
  firstPot: number;
  /** Your tag from the day, still on the pump. */
  tag: boolean;
}

export const VALVE_14: EventDef = {
  id: "valve-14",
  title: "Valve 14 leaking again",
  camera: "aux",
  accept: ["barrier"],
  effect: { gAux: 3 },
  develop: 18,
  escalate: 60,
  consequence: "finding",
  level: 1,
  visual: "f-valve14",
  look: "white crust on valve 14 and a drip into a tray",
  why: "It's the valve from the day log. What drips out of it belongs inside the pipe.",
  log: "Valve 14 leaking at the packing. Nuts tightened, floor surveyed.",
};

const sticker: EventDef = {
  id: "tag-sticker",
  title: "Wrong sticker on feed pump B",
  camera: "turbine",
  accept: ["heat"],
  effect: {},
  develop: 1,
  escalate: 60,
  consequence: "finding",
  level: 2,
  visual: "f-sticker",
  look: "a green IN SERVICE sticker on the right-hand pump",
  why: "That pump is out. If the other one trips, everyone will count on feedwater that isn't there.",
  log: "IN SERVICE sticker found on feed pump B, which is out. Peeled off, tag hung.",
};

/**
 * What this night inherits. Deterministic for the same save. Week 1's valve 14 is not here: it is the week's pair
 * (aftermath/pairs.ts), so it waits for the last night. Every later week has problems of its own (flow/nights.ts).
 */
export function carryover(s: CarryInput, night: number, week = 1, site: SiteKind = "pwr"): NightSeed {
  const seed: NightSeed = { extras: [], pin: [], dose: false, radios: [], voice: "plain", curt: false, firstPot: 0, tag: false };
  const jordan = (at: number, text: string) => seed.radios.push({ at, who: "jordan", text });
  if (s.ended === "a") seed.voice = "warm";
  else if (s.ended === "c") seed.voice = "terse";
  if (weekText(week)) {
    // A later week has problems of its own, and each has its night (flow/nights.ts).
    const t = threadOn(week, site, night, s.residue);
    const n = t?.kit.night;
    if (t?.left && n) {
      if (t.event) seed.pin.push({ id: t.event, start: 120, note: n.left });
      if (n.slow) seed.slow = true;
      if (n.pot) seed.firstPot = 60;
      jordan(48, n.radio);
    }
    if (night === 4 && s.shuffleDone && s.ended) seed.radios.push({ at: 5, who: "monitor", text: "Core map matches the one you signed." });
    return seed;
  }
  if (s.residue.log === "hid") {
    seed.curt = true;
    seed.firstPot = 60;
    seed.radios.push({ at: 2, who: "elena", text: "The pot's empty. I had other things on my mind. Give it an hour." });
  }
  if (night === 1 && s.residue.log === "caught") {
    const line = s.weekLog?.slice().reverse().find((e) => e.text)?.text ?? "the day log";
    const short = line.length > 80 ? `${line.slice(0, 77)}...` : line;
    seed.radios.push({ at: 5, who: "elena", text: `From your day log. ${short}` });
    seed.radios.push({ at: 28, who: "elena", text: "I kept the line you wrote. Thank you for writing it straight." });
  }
  if (night === 1 && s.residue.valve === "caught") {
    jordan(20, "Valve 14 repack is holding. Tommy did a nice job.");
    jordan(130, "Repack's still dry. That was your catch, right? Nice.");
  }
  if (night === 2 && s.residue.tag === "hid") seed.extras.push({ def: sticker, start: 110 });
  if (night === 2 && s.residue.tag === "caught") {
    seed.tag = true;
    jordan(40, "Your tag's still on pump B. Nobody's touched it. Good.");
  }
  if (night === 2 && !s.maintDone && s.residue.tag === "open") seed.pin.push({ id: "feed-pump", start: 150 });
  if (night === 3 && s.residue.dose === "hid") {
    seed.dose = true;
    jordan(30, "Dosimeter's been chirping near the aux stairs. Is that sticker right? Kind of worried.");
  }
  if (night === 3 && s.residue.dose === "caught") jordan(36, "Dosimeter agrees with the board. Glad somebody said something about that sticker.");
  if (night === 4 && s.shuffleDone) seed.radios.push({ at: 5, who: "monitor", text: "First nights on the new core." });
  return seed;
}

/** Give a problem a place tonight: the one on its camera moves out, or else the nearest in time. */
function place(n: Night, def: EventDef, start: number, window: number, note?: string) {
  // Nothing new goes wrong inside the ropes: the crew cleaning up is standing there.
  if (def.camera === n.after.closed) return;
  const free = n.events.filter((e) => !e.chained && !e.fromDays);
  const swap =
    n.events.find((e) => e.def.id === def.id) ??
    n.events.find((e) => e.def.camera === def.camera) ??
    free.sort((a, b) => Math.abs(a.start - start) - Math.abs(b.start - start))[0];
  if (swap) n.events.splice(n.events.indexOf(swap), 1);
  n.events.push(dealt(timed(def, window), start, { fromDays: true, ...(note ? { note } : {}) }));
  n.oddities = n.oddities.filter((o) => o.def.camera !== def.camera);
}

/** Friday's repair (flow/days.ts REPAIR), paid for by three write-ups. It lasts all of that week's nights. */
export function applyRepairs(n: Night, flags: Record<string, boolean>): void {
  // Two pots take turns, so the next one is ready sooner.
  if (flags["repair:coffee"]) n.brewEvery = Math.round(n.brewEvery * 0.65);
  // A picture you don't have to squint at.
  if (flags["repair:camera"]) n.drain *= 0.75;
  if (flags["repair:rover"]) {
    // Two eyes more: she calls in the first two things that are wrong, by camera, a while after they start.
    for (const e of [...n.events].sort((a, b) => a.start - b.start).slice(0, 2)) {
      n.carriedRadio.push({ at: Math.round(e.start + 10), who: "rover", text: `${cameraName(n, e.def.camera)}. Something here looks wrong to me.` });
    }
  }
}

/** Apply a seed to a night that was just dealt. Same save, same night. */
export function applyCarry(n: Night, seed: NightSeed, reserve: readonly string[] = []): void {
  const window = n.events[0] ? n.events[0].def.escalate - (Object.keys(n.events[0].def.effect).length ? 0 : 12) : n.plan.window;
  n.voice = seed.voice;
  n.curt = seed.curt;
  n.carriedRadio.push(...seed.radios);
  n.nextPot = Math.max(n.nextPot, seed.firstPot);
  if (seed.slow) n.after = { ...n.after, walk: n.after.walk + 9 };
  for (const pin of seed.pin) {
    const def = n.watch.events.find((e) => e.id === pin.id);
    if (def) place(n, def, pin.start, window, pin.note);
  }
  for (const x of seed.extras) place(n, x.def, x.start, x.window ?? window);
  if (seed.dose) {
    const hit = [...n.events].sort((a, b) => a.start - b.start).find((e) => e.def.accept[0] === "barrier" && !e.chained);
    if (hit) {
      hit.start = Math.max(20, hit.start - 45);
      hit.fromDays = true;
      hit.def = timed(hit.def, window * 0.8);
    } else {
      const def = n.watch.events.find((e) => e.id === (reserve.includes("boots") ? "lhra-door" : "boots"));
      if (def) place(n, def, 60, window * 0.8);
    }
  }
  if (seed.tag && !n.events.some((e) => e.def.camera === YOUR_TAG.camera)) {
    n.oddities = [...n.oddities.filter((o) => o.def.camera !== YOUR_TAG.camera), { def: YOUR_TAG, start: 30, end: 330 }];
  }
  // Valve 14's pipe is in the picture all night when it is tonight's problem, or Compare would give it away.
  if (n.events.some((e) => e.def.id === "valve-14")) {
    n.watch = { ...n.watch, cameras: n.watch.cameras.map((c) => (c.id === "aux" ? { ...c, scene: "pwr-5-corridor-valve" } : c)) };
  }
  n.events.sort((a, b) => a.start - b.start);
}
