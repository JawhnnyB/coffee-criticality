/**
 * The day week follows onto nights. Reads existing state only. No new rules:
 * extra or moved events the night already knows how to draw.
 */
import type { Residue } from "../content";
import { clock, siteWatch, type EventDef, type Night } from "./model";

export interface CarryInput {
  residue: Residue;
  maintDone: boolean;
  shuffleDone: boolean;
  ended: string | null;
  weekLog?: { text: string }[];
}

export interface NightSeed {
  extras: { def: EventDef; start: number }[];
  /** Force an existing event id to this start minute. */
  pin: { id: string; start: number }[];
  /** Shift a matching event earlier, in minutes. */
  earlier: { match: (e: EventDef) => boolean; minutes: number }[];
  radios: { at: number; text: string }[];
  voice: Night["voice"];
  curt: boolean;
  /** Added to the pots when the night is dealt. Never takes the last one. */
  brewDelta: number;
  /** Shorten the first matching event. Hid only. */
  cut: null | "radiation";
}

const valve = (scale: number): EventDef => ({
  id: "valve-14",
  title: "Valve 14 packing weeping",
  camera: "aux",
  accept: ["leak"],
  effect: { gAux: 3 },
  develop: 18,
  escalate: Math.round(50 / 1.3 * scale),
  consequence: "finding",
  visual: "flangeWeep",
  log: "Valve 14 packing weeping on the aux header. Packing nuts tightened on the night shift.",
});

const missingTag: EventDef = {
  id: "tag-missing",
  title: "Clearance tag missing on feed pump B",
  camera: "turbine",
  accept: ["access"],
  effect: {},
  develop: 1,
  escalate: 50,
  consequence: "finding",
  visual: "missingTag",
  log: "Clearance tag missing on feed pump B. Tag hung, pump left tagged out.",
};

const tagSticker: EventDef = {
  id: "tag-sticker",
  title: "IN SERVICE sticker still on pump B",
  camera: "turbine",
  accept: ["access"],
  effect: {},
  develop: 1,
  escalate: 28,
  consequence: "finding",
  visual: "stickerOn",
  log: "IN SERVICE sticker still on feed pump B. Peeled off, and the tag checked.",
};

function isRadiation(e: EventDef): boolean {
  return e.accept.includes("radiation") || Object.keys(e.effect).some((id) => id.startsWith("g"));
}

/** What this night inherits. Deterministic for the same save. */
export function carryover(s: CarryInput, night: number): NightSeed {
  const seed: NightSeed = { extras: [], pin: [], earlier: [], radios: [], voice: "plain", curt: false, brewDelta: 0, cut: null };
  if (s.ended === "a") seed.voice = "warm";
  else if (s.ended === "c") seed.voice = "terse";
  if (s.residue.log === "hid") {
    seed.curt = true;
    seed.brewDelta = -1;
  }
  if (night === 1 && s.residue.log === "caught") {
    const line = s.weekLog?.slice().reverse().find((e) => e.text)?.text ?? "the day log";
    const short = line.length > 80 ? `${line.slice(0, 77)}...` : line;
    seed.radios.push({ at: 12, text: `00:12 Elena: From your day log. ${short}` });
    seed.radios.push({ at: 28, text: "00:28 Elena: I kept the line you wrote. Thank you for writing it straight." });
  }
  if (night === 1 && s.residue.valve === "hid") {
    seed.extras.push({ def: valve(1), start: 100 });
    seed.radios.push({ at: 100, text: "01:40 Jordan: That weep's back on the floor by Valve 14. Can you get a camera on it?" });
  }
  if (night === 1 && s.residue.valve === "caught") {
    seed.radios.push({ at: 20, text: "00:20 Jordan: Valve 14 repack is holding. Tommy did a nice job." });
    seed.radios.push({ at: 130, text: "02:10 Jordan: Repack's still dry. That was your catch, right? Nice." });
  }
  if (night === 2 && s.residue.tag === "hid") {
    seed.extras.push({ def: missingTag, start: 95 });
    seed.extras.push({ def: tagSticker, start: 110 });
  }
  if (night === 2 && s.residue.tag === "caught") seed.radios.push({ at: 40, text: "00:40 Jordan: Your tag's still on pump B. Nobody's touched it. Good." });
  if (night === 2 && !s.maintDone) seed.pin.push({ id: "feed-pump", start: 150 });
  if (night === 3 && s.residue.dose === "hid") {
    seed.earlier.push({ match: isRadiation, minutes: 45 });
    seed.cut = "radiation";
    seed.radios.push({ at: 30, text: "00:30 Jordan: Dosimeter's been chirping near the aux stairs. Is that sticker right? Kind of worried." });
  }
  if (night === 3 && s.residue.dose === "caught") seed.radios.push({ at: 36, text: "00:36 Jordan: Dosimeter agrees with the board. Glad somebody said something about that sticker." });
  if (night === 4 && s.shuffleDone) seed.radios.push({ at: 5, text: "00:05 Plant Monitor: First nights on the new core." });
  return seed;
}

/** A short week has one night, so everything you left behind turns up on it. */
export function carryAll(s: CarryInput): NightSeed {
  const all = [1, 2, 3, 4].map((n) => carryover(s, n));
  return {
    extras: all.flatMap((x) => x.extras),
    pin: all.flatMap((x) => x.pin),
    earlier: all.flatMap((x) => x.earlier),
    radios: all.flatMap((x) => x.radios).sort((a, b) => a.at - b.at),
    voice: all[0].voice,
    curt: all.some((x) => x.curt),
    brewDelta: Math.min(...all.map((x) => x.brewDelta)),
    cut: all.find((x) => x.cut)?.cut ?? null,
  };
}

/** Friday's repair (flow/days.ts REPAIR), paid for by three write-ups. It lasts all of that week's nights. */
export function applyRepairs(n: Night, flags: Record<string, boolean>): void {
  if (flags["repair:coffee"]) n.brewsLeft += 1;
  if (flags["repair:camera"]) n.steady = true;
  if (flags["repair:rover"]) {
    // Two eyes more: she calls in the first two things that are wrong, by camera, a while after they start.
    for (const e of n.events.slice(0, 2)) {
      const at = Math.round(e.start + 10);
      const camera = n.watch.cameras.find((c) => c.id === e.def.camera)?.name ?? e.def.camera;
      n.carriedRadio.push({ at, text: `${clock(at)} Rover two: ${camera}. Something here looks wrong to me.` });
    }
    n.carriedRadio.sort((a, b) => a.at - b.at);
  }
}

/** Apply a seed to a night that was just dealt. Same save, same night. */
export function applyCarry(n: Night, seed: NightSeed): void {
  n.voice = seed.voice;
  n.curt = seed.curt;
  n.carriedRadio.push(...seed.radios);
  for (const pin of seed.pin) {
    let hit = n.events.find((e) => e.def.id === pin.id);
    if (!hit) {
      const def = n.watch.events.find((e) => e.id === pin.id) ?? siteWatch(n.site).events.find((e) => e.id === pin.id);
      if (def) {
        hit = { def: { ...def }, start: pin.start, caughtAt: null, early: false, doneAt: null, fromDays: true };
        n.events.push(hit);
      }
    }
    if (hit) {
      hit.start = pin.start;
      hit.fromDays = true;
    }
  }
  for (const shift of seed.earlier) {
    const hit = n.events.find((e) => shift.match(e.def));
    if (hit) {
      hit.start = Math.max(15, hit.start - shift.minutes);
      hit.fromDays = true;
    }
  }
  for (const extra of seed.extras) {
    n.events.push({ def: extra.def, start: extra.start, caughtAt: null, early: false, doneAt: null, fromDays: true });
  }
  if (seed.cut === "radiation") {
    const hit = n.events.find((e) => e.def.accept.includes("radiation") || Object.keys(e.def.effect).some((id) => id.startsWith("g")));
    if (hit) hit.def = { ...hit.def, escalate: Math.max(hit.def.develop + 1, Math.round(hit.def.escalate * 0.75)) };
  }
  if (seed.brewDelta) n.brewsLeft = Math.max(1, n.brewsLeft + seed.brewDelta);
  n.events.sort((a, b) => a.start - b.start);
}
