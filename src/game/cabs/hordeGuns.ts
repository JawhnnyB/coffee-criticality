/** The guns, and what they do. */
export type GunId = "pistol" | "bolt" | "carbine" | "pump" | "mp40" | "m16" | "lmg" | "db" | "ak" | "steam";
export interface Gun {
  name: string; dmg: number; pellets: number; every: number; spread: number; mag: number;
  /** What you carry besides what's in it. */
  spare: number; reload: number; slow: number; kick: number; sound: string; len: number;
  /** How many it goes through. */
  through: number;
  /** Shots to a squeeze, for the one that fires in threes. */
  burst?: number;
  reach?: number;
}
export const GUNS: Record<GunId, Gun> = {
  pistol: { name: "Pistol", dmg: 1.1, pellets: 1, every: 0.21, spread: 0.035, mag: 9, spare: 80, reload: 0.9, slow: 1, kick: 1, sound: "pistol", len: 14, through: 1 },
  bolt: { name: "Bolt rifle", dmg: 5.5, pellets: 1, every: 0.92, spread: 0.008, mag: 5, spare: 50, reload: 1.9, slow: 0.95, kick: 3, sound: "bolt", len: 32, through: 3, reach: 1 },
  carbine: { name: "M1 carbine", dmg: 2.1, pellets: 1, every: 0.19, spread: 0.025, mag: 15, spare: 120, reload: 1.35, slow: 0.97, kick: 1.3, sound: "carbine", len: 28, through: 1 },
  pump: { name: "Pump shotgun", dmg: 0.95, pellets: 7, every: 0.78, spread: 0.22, mag: 6, spare: 54, reload: 1.7, slow: 0.95, kick: 3, sound: "shotgun", len: 26, through: 1, reach: 0.36 },
  mp40: { name: "MP-40", dmg: 1.35, pellets: 1, every: 0.105, spread: 0.075, mag: 32, spare: 192, reload: 1.35, slow: 1, kick: 1, sound: "smg", len: 24, through: 1 },
  m16: { name: "M-16", dmg: 2.3, pellets: 1, every: 0.07, spread: 0.022, mag: 30, spare: 180, reload: 1.4, slow: 0.96, kick: 1.2, sound: "rifle", len: 30, through: 1, burst: 3 },
  lmg: { name: "LMG", dmg: 2.2, pellets: 1, every: 0.085, spread: 0.08, mag: 100, spare: 400, reload: 3.4, slow: 0.82, kick: 1.6, sound: "lmg", len: 34, through: 2 },
  db: { name: "Double", dmg: 1.4, pellets: 9, every: 0.3, spread: 0.3, mag: 2, spare: 48, reload: 1.15, slow: 0.97, kick: 4, sound: "shotgun", len: 24, through: 1, reach: 0.3 },
  ak: { name: "AK", dmg: 2.1, pellets: 1, every: 0.115, spread: 0.07, mag: 30, spare: 180, reload: 1.5, slow: 0.93, kick: 1.5, sound: "rifle", len: 28, through: 1 },
  steam: { name: "Steam lance", dmg: 7, pellets: 1, every: 0.5, spread: 0, mag: 8, spare: 40, reload: 2.1, slow: 0.92, kick: 2, sound: "steam", len: 26, through: 99 },
};
/** The basic game hands you one a round, in this order. */
export const ORDER: GunId[] = ["pistol", "bolt", "carbine", "pump", "mp40", "m16", "lmg"];
/** What the raffle can give you. The last three aren't on any wall. */
export const RAFFLE: GunId[] = ["bolt", "carbine", "pump", "mp40", "m16", "lmg", "db", "ak", "steam"];
/**
 * A gun that's been on the bench, and is loaded with uranium: three times the damage, through one more of them, and the
 * rounds glow Cherenkov blue. You'd need to be under water to see that for real. This is an arcade game.
 */
export const BENCH = { dmg: 3, mag: 1.5, spare: 1.5, every: 0.92, through: 1 };
export interface Held { id: GunId; ammo: number; spare: number; bench: boolean }
export const magOf = (h: { id: GunId; bench: boolean }) => Math.round(GUNS[h.id].mag * (h.bench ? BENCH.mag : 1));
export const spareOf = (h: { id: GunId; bench: boolean }) => Math.round(GUNS[h.id].spare * (h.bench ? BENCH.spare : 1));
export const take = (id: GunId, bench = false): Held => ({ id, bench, ammo: magOf({ id, bench }), spare: spareOf({ id, bench }) });
/** Its name in the middle of a sentence. The ones that are initials stay as they are. */
export const midName = (id: GunId) => GUNS[id].name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
export const nameOf = (h: { id: GunId; bench: boolean }) => (h.bench ? `Uranium ${midName(h.id)}` : GUNS[h.id].name);
