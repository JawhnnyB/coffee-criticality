/** What a place sounds like when nobody is doing anything. Fourteen seconds each, going round without a seam. */
import { mixInto, stereo, type Stereo } from "./dsp";
import { lead } from "./instruments";
import { Pad } from "./pad";
import { master } from "./score";

const LONG = 14;
const OVER = 2;
interface Room {
  level: number;
  /** The part that never stops. */
  bed: (p: Pad) => unknown;
  /** Things that happen in it. */
  things?: (p: Pad) => unknown;
}
const air = (p: Pad, lo: number, hi: number, g: number, flutter = 3) => {
  p.air({ len: p.seconds, lo, hi, g, swell: 0.0001, flutter, pan: -0.6 });
  p.air({ len: p.seconds, lo, hi, g, swell: 0.0001, flutter, pan: 0.6 });
};
const hum = (p: Pad, f: number, g: number) => {
  for (const [k, a] of [[1, 1], [2, 0.7], [3, 0.24], [4, 0.2], [6, 0.08]]) p.tone({ len: p.seconds, f: f * k, g: g * a, hold: true, rise: 0.01, pan: (k % 3) * 0.3 - 0.3 });
};

const ROOMS = {
  cafe: {
    level: -38,
    bed: (p) => { air(p, 90, 900, 0.2); hum(p, 120, 0.008); },
    things: (p) => {
      // Two or three people over by the window, too far off to follow.
      for (const [who, pan] of [[118, -0.6], [205, 0.5], [142, 0.1]]) {
        let at = 0.4 + p.r() * 2;
        while (at < LONG - 1.6) {
          const words = 2 + Math.floor(p.r() * 5);
          for (let i = 0; i < words && at < LONG - 0.6; i++) { const len = 0.1 + p.r() * 0.12; p.mouth({ at, len, pitch: [p.near(who, 0.12), p.near(who * 0.92, 0.1)], says: [(["a", "o", "uh", "e"] as const)[Math.floor(p.r() * 4)], "uh"], g: 0.1, pan, rise: 0.02, end: 0.05 }); at += len + 0.02; }
          at += 0.8 + p.r() * 2.6;
        }
      }
      p.eq("low", 1300).hall(1, 0.7, 0.5);
    },
  },
  plant: {
    level: -38,
    bed: (p) => { air(p, 60, 620, 0.34); air(p, 900, 3200, 0.018); hum(p, 60, 0.012); },
    things: (p) => { for (let i = 0; i < 5; i++) p.ring({ at: 1 + p.r() * 11, modes: [[1700, 0.3, 0.02], [3100, 0.2, 0.012]], g: 0.05, click: 0.5, pan: p.r() * 1.6 - 0.8 }); p.hall(1.6, 0.6, 0.45, 1.4); },
  },
  reactor: {
    level: -33,
    bed: (p) => { hum(p, 60, 0.05); air(p, 50, 420, 0.5); air(p, 1300, 5200, 0.04, 4); p.tone({ len: p.seconds, f: 1186, g: 0.0035, hold: true, shake: 0.0012, shakes: 0.5, pan: 0.4 }); p.tone({ len: p.seconds, f: 889, g: 0.003, hold: true, shake: 0.0016, shakes: 0.36, pan: -0.4 }); },
  },
  lot: {
    level: -37,
    bed: (p) => { for (let i = 0; i < 9; i++) p.air({ at: i * 1.7, len: 3.6, lo: 220, hi: p.near(1300, 0.4), g: 0.1 + p.r() * 0.16, swell: 1.2, pan: p.r() * 1.4 - 0.7 }); air(p, 50, 300, 0.24); },
  },
  parlor: {
    level: -38,
    bed: (p) => { air(p, 80, 800, 0.16); hum(p, 120, 0.014); },
    // The other cabinets, playing to themselves across the room.
    things: (p) => { for (const [at, pan, root] of [[1.2, -0.7, 74], [5.1, 0.7, 79], [9.4, -0.2, 71]]) for (let i = 0; i < 9; i++) p.play(lead, root + [0, 4, 7, 12, 7, 4, 9, 5, 0][i], at + i * 0.13, 0.08, 0.4, pan); p.eq("low", 1100).hall(1.2, 0.8, 0.5); },
  },
  ruin: {
    level: -34,
    bed: (p) => { for (let i = 0; i < 8; i++) p.air({ at: i * 1.9, len: 4, lo: 130, hi: p.near(700, 0.4), g: 0.2 + p.r() * 0.24, swell: 1.5, q: 1.6, pan: p.r() * 1.6 - 0.8 }); air(p, 40, 220, 0.4); hum(p, 60, 0.006); },
    things: (p) => {
      p.mouth({ at: 2.6, len: 1.5, pitch: [72, 96, 66], says: ["o", "a", "u"], rough: 0.8, breath: 0.4, g: 0.16, rise: 0.4, end: 0.6, pan: -0.8 });
      p.mouth({ at: 8.7, len: 1.2, pitch: [90, 104, 80], says: ["u", "uh", "o"], rough: 0.8, breath: 0.4, g: 0.13, rise: 0.3, end: 0.5, pan: 0.8 });
      for (const at of [1.1, 5.4, 7, 11.8]) p.bubble(at, p.near(1100, 0.2), 0.04, 0.07, p.r() * 1.6 - 0.8);
      p.ring({ at: 5.9, modes: [[186, 0.5, 0.4], [411, 0.35, 0.3], [733, 0.3, 0.22]], g: 0.1, pan: 0.5 });
      p.eq("low", 1700).hall(3, 1.1, 0.5, 1.7, 0.05);
    },
  },
} satisfies Record<string, Room>;
export type RoomTone = keyof typeof ROOMS;
export const ROOM_IDS = Object.keys(ROOMS) as RoomTone[];

export function makeRoom(id: string, rate: number): Stereo {
  const r: Room = ROOMS[id as RoomTone];
  const n = Math.round(LONG * rate);
  const over = Math.round(OVER * rate);
  const bed = new Pad(rate, LONG + OVER, 11 + id.length * 17);
  r.bed(bed);
  const out = stereo(n);
  // The last two seconds melt into the first two, at equal power, so the join can't be heard.
  for (let i = 0; i < n + over; i++) {
    const k = i < over ? Math.sin((Math.PI / 2) * (i / over)) : i >= n ? Math.cos((Math.PI / 2) * ((i - n) / over)) : 1;
    out.l[i % n] += bed.x.l[i] * k;
    out.r[i % n] += bed.x.r[i] * k;
  }
  if (r.things) {
    const t = new Pad(rate, LONG + 3, 5 + id.length * 31);
    r.things(t);
    const long = t.x.l.length;
    for (let at = 0; at < long; at += n) mixInto(out, { l: t.x.l.subarray(at, Math.min(long, at + n)), r: t.x.r.subarray(at, Math.min(long, at + n)) }, 1);
  }
  return master(out, rate, r.level);
}
