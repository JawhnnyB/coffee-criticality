/**
 * Which music plays where, and how it changes. A song keeps its place: walk out of the cafe and back in, and it
 * picks up where you left it. At work it stops for a while after a couple of times round, and the building is what
 * you hear. Nobody can listen to the same minute and a half all day.
 */
import { onSound, prepare, sound } from "./bank";
import type { RoomTone } from "./rooms";
import type { SongId } from "./songs";

export type Scene = "title" | "cafe" | "plant" | "lot" | "arcade" | "horde" | "night" | "weekend" | "evening";
const SONG: Record<Scene, SongId[]> = {
  title: ["title"],
  cafe: ["cafe"],
  plant: ["plant"],
  lot: ["lot"],
  arcade: ["arcade"],
  // Two takes of the same bars, one calm and one not. Heat leans from the first to the second.
  horde: ["hordeCalm", "hordeLoud"],
  night: ["night"],
  weekend: ["weekend"],
  evening: ["evening"],
};
/** Times round, then seconds of quiet. */
const REST: Partial<Record<Scene, [number, number]>> = { cafe: [2, 25], plant: [2, 45], lot: [2, 40], night: [2, 50], weekend: [3, 20] };
/** What you're likely to hear next, so it's ready. */
const NEXT: Partial<Record<Scene, Scene>> = { title: "cafe", cafe: "plant", plant: "cafe", lot: "plant", arcade: "horde", evening: "cafe" };

interface Deck {
  scene: Scene;
  gain: GainNode;
  heat: GainNode[];
  src: AudioBufferSourceNode[];
  began: number;
  from: number;
  len: number;
}

export function sceneFor(room: string, mode: string, night = false): Scene {
  if (["splash", "setup", "menu", "how", "credits", "role", "build", "intro"].includes(mode)) return "title";
  if (mode === "eod" || mode === "ending") return "evening";
  if (mode === "brief") return "lot";
  if (mode === "horde") return "horde";
  if (["fish", "plot", "floor", "golf"].includes(mode)) return "weekend";
  if (["arcade", "cabs", "bowl", "rods", "pebble", "phys", "load", "shuffle", "maint", "delay"].includes(mode)) return "arcade";
  if (room === "cafe" || room === "breakroom") return "cafe";
  if (room === "parlor") return "arcade";
  if (night) return "night";
  if (room === "gate") return "lot";
  return "plant";
}
/** The sound of the place itself. Menus haven't got one. */
export function toneFor(room: string, mode: string): RoomTone | null {
  if (mode === "horde") return "ruin";
  if (!["play", "dialogue", "incident", "pause", "arcade", "cabs", "golf", "rods", "pebble", "bowl", "phys", "load", "fish", "plot", "floor", "delay", "shuffle", "maint"].includes(mode)) return null;
  if (room === "cafe" || room === "breakroom") return "cafe";
  if (room === "parlor") return "parlor";
  if (room === "gate") return "lot";
  if (room === "reactor" || room === "maintenance") return "reactor";
  return "plant";
}

export class Jukebox {
  private on: Deck | null = null;
  private want: Scene | null = null;
  private since = 0;
  private place = new Map<Scene, number>();
  private quiet = new Map<Scene, number>();
  private tone: { id: RoomTone; gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private heat = 0;
  constructor(private c: AudioContext, private music: AudioNode, private air: AudioNode) {
    onSound((kind) => {
      if (kind === "songs") this.play(this.want, false);
    });
  }
  get playing(): Scene | null {
    return this.on?.scene ?? null;
  }
  get room(): RoomTone | null {
    return this.tone?.id ?? null;
  }
  /** `patient`: a door you only put your head round doesn't change the music. */
  play(scene: Scene | null, patient: boolean): void {
    const now = this.c.currentTime;
    if (scene !== this.want) {
      this.want = scene;
      this.since = now;
    }
    if (this.on && this.on.scene === scene) {
      const rest = REST[this.on.scene];
      if (rest && now - this.on.began > this.on.len * rest[0]) {
        this.quiet.set(this.on.scene, now + rest[1]);
        this.place.delete(this.on.scene);
        this.stop(2.5, false);
      }
      return;
    }
    if (patient && this.on && now - this.since < 1.4) return;
    if (this.on) this.stop(patient ? 0.9 : 0.5, true);
    if (!scene || now < (this.quiet.get(scene) ?? 0)) return;
    const takes = SONG[scene].map((id) => sound("songs", id));
    if (takes.some((t) => !t)) return;
    this.start(scene, takes.map((t) => (t as AudioBuffer[])[0]));
    const next = NEXT[scene];
    if (next) prepare("songs", SONG[next]);
  }
  private start(scene: Scene, bufs: AudioBuffer[]): void {
    const now = this.c.currentTime + 0.03;
    const gain = this.c.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, now, 0.35);
    gain.connect(this.music);
    const from = this.place.get(scene) ?? 0;
    const heat: GainNode[] = [];
    const src = bufs.map((b, i) => {
      const s = this.c.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const g = this.c.createGain();
      g.gain.value = this.share(i, bufs.length);
      s.connect(g).connect(gain);
      s.start(now, from % b.duration);
      heat.push(g);
      return s;
    });
    this.on = { scene, gain, heat, src, began: now, from, len: bufs[0].duration };
  }
  private share(i: number, n: number): number {
    if (n < 2) return 1;
    return i ? Math.sqrt(this.heat) : 1 - 0.45 * this.heat;
  }
  private stop(fade: number, keep: boolean): void {
    const d = this.on;
    if (!d) return;
    this.on = null;
    const now = this.c.currentTime;
    if (keep) this.place.set(d.scene, (d.from + Math.max(0, now - d.began)) % d.len);
    d.gain.gain.cancelScheduledValues(now);
    d.gain.gain.setTargetAtTime(0, now, fade / 3);
    for (const s of d.src) s.stop(now + fade * 2);
    d.src[0].onended = () => d.gain.disconnect();
  }
  /** 0 calm, 1 they're at the windows. */
  setHeat(x: number): void {
    const h = Math.max(0, Math.min(1, x));
    if (Math.abs(h - this.heat) < 0.02) return;
    this.heat = h;
    this.on?.heat.forEach((g, i, all) => g.gain.setTargetAtTime(this.share(i, all.length), this.c.currentTime, h > 0.5 ? 0.6 : 1.4));
  }
  setRoom(id: RoomTone | null): void {
    if (this.tone?.id === id || (!this.tone && !id)) return;
    const b = id ? sound("rooms", id) : null;
    if (id && !b) return;
    const now = this.c.currentTime;
    if (this.tone) {
      const t = this.tone;
      t.gain.gain.setTargetAtTime(0, now, 0.25);
      t.src.stop(now + 1.5);
      t.src.onended = () => t.gain.disconnect();
      this.tone = null;
    }
    if (!id || !b) return;
    const gain = this.c.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, now, 0.4);
    gain.connect(this.air);
    const src = this.c.createBufferSource();
    src.buffer = b[0];
    src.loop = true;
    src.connect(gain);
    src.start(now, Math.random() * b[0].duration);
    this.tone = { id, gain, src };
  }
}
