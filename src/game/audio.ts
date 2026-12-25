/**
 * Pillar F: the plant has a voice. This file is the mixing desk: what plays, where, how loud, and what gets out of
 * the way of what. The sounds themselves are made by the game as it loads (sound/). No recordings, and no audio files.
 *
 * Levels. Every song, room and effect is finished to a set loudness before it gets here (sound/dsp.ts), so the numbers
 * below are the whole mix: music around -24 LUFS, a footstep under it, a voice over it, and a shotgun over everything.
 */
import { mixLevels } from "./frameRate";
import type { SiteKind } from "./plantLoops";
import { hallDistance, hallTone, type HallTone } from "./siteAudio";
import { bankSize, prepare, sound } from "./sound/bank";
import { Jukebox, type Scene, sceneFor, toneFor } from "./sound/jukebox";
import { type EffectName, NAMES } from "./sound/names";

export type BedKind = "cafe" | "plant" | "menu" | "lot";
export type FootKind = "wood" | "stone" | "grass" | "asphalt" | "metal" | "curb" | "stripe" | "water";

type Period = "morning" | "midday" | "afternoon";

/** The game's own songs, before the slider. */
const MUSIC = 0.7;
/** The Music app's bus. */
const TRACKS = 0.9;
/** The live hum of the reactor, which follows its power. */
const HALL = 0.13;
/** How far the music steps back. A talk leaves it in the room. A pause nearly puts it out. */
const DUCK: Record<string, number> = { pause: 0.35, dialogue: 0.55, incident: 0.5, academy: 0.5, still: 0.5 };
/** While a Music track plays, the game's own song waits. Two songs at once is a noise. */
const MUSIC_HOLD_DUCK = 0;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let music: GainNode | null = null;
let sfx: GainNode | null = null;
let tracks: GainNode | null = null;
let ambience: GainNode | null = null;
let box: Jukebox | null = null;
let musicHold = false;
let lastMode = "play";
let lastDuck = 1;
let duckAmt = 1;
let muted = false;
try {
  muted = localStorage.getItem("cc.mute") === "1";
} catch {
  /* */
}
let lastFoot = -1;
let unlocked = false;
let gesturing = false;
/** A screen that isn't a room or a mode of its own, and has its own music: Night Watch, the weekend. */
let held: Scene | null = null;
let period: Period = "midday";

/** Which day layers a room should hear. Office, the machine, and a distant page. */
export function dayLayers(room: string, mode: string): { office: boolean; coffee: boolean; pa: boolean } {
  const live = mode === "play" || mode === "dialogue" || mode === "incident";
  return {
    office: live && (room === "control" || room === "engineering"),
    coffee: live && (room === "cafe" || room === "breakroom"),
    pa: live && room !== "gate",
  };
}

/** Seconds between distant pages. */
export const PA_GAP = 75;

/** Advance the page timer. A page fires once, then the wait starts over. Off resets it. */
export function stepPa(acc: number, dt: number, on: boolean): { acc: number; fire: boolean } {
  if (!on || dt <= 0) return { acc: on ? acc : 0, fire: false };
  const next = acc + dt;
  if (next < PA_GAP) return { acc: next, fire: false };
  return { acc: 0, fire: true };
}

function ac() {
  if (ctx) return ctx;
  const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  try {
    ctx = new C({ latencyHint: "interactive" });
  } catch {
    ctx = new C();
  }
  master = ctx.createGain();
  music = ctx.createGain();
  sfx = ctx.createGain();
  tracks = ctx.createGain();
  ambience = ctx.createGain();
  const mix = mixLevels();
  master.gain.value = masterTarget();
  music.gain.value = MUSIC * mix.music;
  sfx.gain.value = mix.sound;
  tracks.gain.value = TRACKS * mix.music;
  ambience.gain.value = mix.ambience;
  for (const b of [music, sfx, tracks, ambience]) b.connect(master);
  // A hand on the top: when five guns and a grenade land together, it leans on the peak instead of letting it crack.
  const top = ctx.createDynamicsCompressor();
  top.threshold.value = -5;
  top.knee.value = 3;
  top.ratio.value = 20;
  top.attack.value = 0.002;
  top.release.value = 0.12;
  // The browser's compressor turns everything up by about this much. Take it back off.
  const trim = ctx.createGain();
  trim.gain.value = 0.74;
  master.connect(top).connect(trim).connect(ctx.destination);
  box = new Jukebox(ctx, music, ambience);
  return ctx;
}

function bus() {
  ac();
  return { c: ctx!, music: music!, sfx: sfx!, air: ambience!, master: master! };
}

function masterTarget() {
  return muted ? 0 : mixLevels().master;
}

export function isMuted() {
  return muted;
}

/** Re-read the volume sliders. Safe before the audio context exists. */
export function refreshMix() {
  if (!ctx || !master || !music || !sfx || !tracks || !ambience) return;
  const m = mixLevels();
  master.gain.setTargetAtTime(masterTarget(), ctx.currentTime, 0.03);
  music.gain.setTargetAtTime(MUSIC * lastDuck * m.music, ctx.currentTime, 0.03);
  sfx.gain.setTargetAtTime(m.sound, ctx.currentTime, 0.03);
  tracks.gain.setTargetAtTime(TRACKS * m.music, ctx.currentTime, 0.03);
  ambience.gain.setTargetAtTime(m.ambience, ctx.currentTime, 0.03);
}

export function setMuted(v: boolean) {
  muted = v;
  const { c, master: m } = bus();
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.setTargetAtTime(masterTarget(), c.currentTime, 0.04);
  try {
    localStorage.setItem("cc.mute", v ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** Starts making the sounds, on another thread. The menu's come first, and the title song. */
let warmed = false;
function warm() {
  if (warmed || typeof window === "undefined") return;
  warmed = true;
  prepare("fx", NAMES);
  prepare("songs", ["title"]);
}
if (typeof window !== "undefined" && typeof document !== "undefined") window.setTimeout(warm, 1200);

function onGesture() {
  // A phone doesn't count a finger going down, only one coming up, so the first try can be refused. Every touch asks
  // again until it's running, and so does the first one after a call has taken the sound away.
  if (gesturing) {
    if (ctx && ctx.state !== "running") void ctx.resume();
    return;
  }
  gesturing = true;
  warm();
  const c = ac();
  if (c.state !== "running") void c.resume();
  try {
    if (localStorage.getItem("cc.mute") === "1") setMuted(true);
  } catch {
    /* ignore */
  }
}

export function unlockAudio() {
  if (!unlocked) {
    unlocked = true;
    try {
      if (localStorage.getItem("cc.mute") === "1") muted = true;
    } catch {
      /* ignore */
    }
    window.addEventListener("pointerdown", onGesture, { capture: true });
    window.addEventListener("keydown", onGesture, { capture: true });
    window.addEventListener("touchend", onGesture, { capture: true });
    // Nobody wants music from a tab they can't see. The Music app is the exception: you put that on.
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.visibilityState === "visible") {
        if (ctx.state !== "running") void ctx.resume();
      } else if (!musicHold) void ctx.suspend();
    });
  }
  // A context built on load, before any gesture, is the warning Chrome prints.
  const act = typeof navigator !== "undefined" ? navigator.userActivation : undefined;
  if (act?.isActive) onGesture();
}

// ---------------------------------------------------------------------------------------------- one sound

export interface Say {
  /** Left -1, right 1. */
  pan?: number;
  gain?: number;
  /** Speed and pitch together. */
  rate?: number;
  /** How far the pitch drifts each time, so the same shoe never lands twice. */
  wander?: number;
  /** Part of the place, not part of what you did. It goes on the ambience slider. */
  air?: boolean;
  after?: number;
}
const last = new Map<string, { at: number; take: number }>();
let live = 0;
export function playEffect(name: EffectName, o: Say = {}): void {
  if (muted || typeof window === "undefined" || (!ctx && !gesturing)) return;
  const takes = sound("fx", name);
  if (!takes) return;
  const { c, sfx: hand, air } = bus();
  if (c.state !== "running") return;
  const was = last.get(name);
  const now = c.currentTime;
  if (was && now - was.at < 0.02 && !o.after) return;
  if (live > 30) return;
  let take = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && was?.take === take) take = (take + 1) % takes.length;
  last.set(name, { at: now, take });
  const s = c.createBufferSource();
  s.buffer = takes[take];
  s.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (o.wander ?? 0));
  const g = c.createGain();
  g.gain.value = o.gain ?? 1;
  s.connect(g);
  let end: AudioNode = g;
  if (o.pan && typeof c.createStereoPanner === "function") {
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, o.pan));
    g.connect(p);
    end = p;
  }
  end.connect(o.air ? air : hand);
  live += 1;
  s.onended = () => {
    live -= 1;
    end.disconnect();
    g.disconnect();
  };
  s.start(now + (o.after ?? 0));
}

// ---------------------------------------------------------------------------------------------- the music

function duckTo(mode: string) {
  const { c, music: m } = bus();
  lastMode = mode;
  duckAmt = DUCK[mode] ?? 1;
  const next = musicHold ? Math.min(duckAmt, MUSIC_HOLD_DUCK) : duckAmt;
  if (Math.abs(next - lastDuck) < 0.01) return;
  lastDuck = next;
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.setTargetAtTime(MUSIC * next * mixLevels().music, c.currentTime, 0.18);
}

const SCENE: Record<BedKind, Scene> = { cafe: "cafe", plant: "plant", menu: "title", lot: "lot" };
/** Puts a song on now, for a screen that's about to open. */
export function playBed(kind: BedKind) {
  if (!ctx && !gesturing) return;
  ac();
  box?.play(held ?? SCENE[kind], false);
}
/** A screen with music of its own holds it until it lets go. */
export function setScene(scene: Scene | null) {
  held = scene;
  if (ctx) box?.play(scene ?? sceneFor("", lastMode), false);
}
/** How bad it's getting, 0 to 1. Only the zombie game asks. */
export function setHeat(x: number) {
  if (ctx) box?.setHeat(x);
}

/** The Music app's output bus. Tracks connect here, not to the bed. */
export function playbackBus(): { c: AudioContext; dest: GainNode } {
  ac();
  return { c: ctx!, dest: tracks! };
}

/** Room tone and the hall hum. The ambience slider is this bus. Mute is still the master. */
export function ambienceBus(): { c: AudioContext; dest: GainNode } {
  ac();
  return { c: ctx!, dest: ambience! };
}

/** On while a Music track plays. The game's own song stops for it. */
export function setMusicHold(on: boolean) {
  musicHold = on;
  duckTo(lastMode);
}

/** Music ducks on a DELAY event. */
export function duckHit() {
  const { c, music: m } = bus();
  const k = MUSIC * mixLevels().music;
  m.gain.cancelScheduledValues(c.currentTime);
  m.gain.setTargetAtTime(Math.min(0.35, lastDuck) * k, c.currentTime, 0.03);
  m.gain.setTargetAtTime(lastDuck * k, c.currentTime + 0.28, 0.14);
}

export function bedForRoom(room: string, mode: string): BedKind {
  if (
    mode === "splash" ||
    mode === "menu" ||
    mode === "how" ||
    mode === "credits" ||
    mode === "role" ||
    mode === "build" ||
    mode === "intro" ||
    mode === "brief" ||
    mode === "eod" ||
    mode === "ending"
  ) {
    return "menu";
  }
  if (room === "cafe" || room === "parlor" || room === "breakroom") return "cafe";
  if (room === "gate") return "lot";
  return "plant";
}

// ---------------------------------------------------------------------------------------------- the place

let noise: AudioBuffer | null = null;
function noiseBuf() {
  const c = ac();
  if (noise) return noise;
  const n = Math.floor(c.sampleRate * 2.4);
  noise = c.createBuffer(1, n, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
/** Noise through one band, held at a level until told otherwise. */
function rush(hertz: number, q: number, dest: AudioNode) {
  const c = ac();
  const src = c.createBufferSource();
  src.buffer = noiseBuf();
  src.loop = true;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = hertz;
  band.Q.value = q;
  const gain = c.createGain();
  gain.gain.value = 0;
  src.connect(band).connect(gain).connect(dest);
  src.start();
  return { band, gain };
}
let leak: ReturnType<typeof rush> | null = null;
/** The valve in maintenance, while it's letting by. */
function setSteam(on: boolean) {
  if (!leak && !on) return;
  leak ??= rush(3400, 0.5, bus().sfx);
  leak.gain.gain.setTargetAtTime(on ? 0.05 : 0, ctx!.currentTime, 0.2);
}

let hall: { hum: OscillatorNode; gain: GainNode; hiss: ReturnType<typeof rush> } | null = null;
let hallTick = 0;
/** The reactor's own note. It goes up with power, and it stops being a note at all after a scram. */
function applyHall(tone: HallTone, dt: number) {
  const c = ac();
  if (!hall) {
    const hum = c.createOscillator();
    // Overtones, because a small speaker can't play 60 Hz. It can play what 60 Hz brings with it.
    hum.setPeriodicWave(c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 0.7, 0.6, 0.34, 0.24, 0.1, 0.1])));
    const gain = c.createGain();
    gain.gain.value = 0;
    hum.connect(gain).connect(ambience!);
    hum.start();
    hall = { hum, gain, hiss: rush(1200, 0.7, ambience!) };
  }
  const g = tone.gain * HALL;
  hall.hum.frequency.setTargetAtTime(Math.max(30, tone.humHz || 42), c.currentTime, 0.2);
  hall.gain.gain.setTargetAtTime(g, c.currentTime, 0.15);
  if (tone.hissHz > 0) hall.hiss.band.frequency.setTargetAtTime(tone.hissHz, c.currentTime, 0.2);
  hall.hiss.gain.gain.setTargetAtTime(tone.hissHz > 0 ? g * 1.2 : 0, c.currentTime, 0.15);
  hallTick = tone.tickHz > 0 && g > 0.0005 ? hallTick + dt : 0;
  if (hallTick >= 1 / Math.max(1, tone.tickHz)) {
    hallTick = 0;
    playEffect("tick", { gain: 0.3, wander: 0.05, air: true });
  }
}

/** Things that happen now and then without you: a cup, a bird, a pipe a long way off. Seconds between, least and most. */
const NOW_AND_THEN: { name: EffectName; gap: [number, number]; gain: number; where: (l: ReturnType<typeof dayLayers>, room: string) => boolean }[] = [
  { name: "cups", gap: [4, 13], gain: 1, where: (l) => l.coffee },
  { name: "drip", gap: [2, 7], gain: 0.8, where: (l) => l.coffee },
  { name: "pour", gap: [22, 48], gain: 0.4, where: (l) => l.coffee },
  { name: "bird", gap: [3, 11], gain: 1, where: (l, room) => room === "gate" && !l.pa },
  { name: "clank", gap: [12, 34], gain: 1, where: (l, room) => l.pa && !l.coffee && room !== "parlor" },
];
const due = new Map<EffectName, number>();
let paAcc = 0;

export function syncWorld(w: {
  room: string;
  period: Period;
  mode: string;
  valveSteam: boolean;
  dt: number;
  site?: SiteKind;
  power?: number;
  scram?: boolean;
  soundOn?: boolean;
  /** A night week, or walking to your shift. The halls have their own song after dark. */
  night?: boolean;
}) {
  if (!ctx && !gesturing) return;
  const c = ac();
  if (c.state !== "running" || !box) return;
  period = w.period;
  const walking = w.mode === "play" || w.mode === "dialogue";
  box.play(held ?? sceneFor(w.room, w.mode, w.night), walking && !held);
  box.setRoom(held ? null : toneFor(w.room, w.mode));
  duckTo(w.mode);
  setSteam(w.valveSteam && !held);
  applyHall(hallTone(w.site ?? "pwr", w.power ?? 0, !!w.scram, held ? 1 : hallDistance(w.room), w.soundOn !== false && !muted), w.dt);
  const layers = dayLayers(w.room, held ? "held" : w.mode);
  const page = stepPa(paAcc, w.dt, layers.pa);
  paAcc = page.acc;
  if (page.fire) playEffect("page", { air: true, pan: 0.3 });
  for (const t of NOW_AND_THEN) {
    if (!walking || held || !t.where(layers, w.room)) {
      due.delete(t.name);
      continue;
    }
    const left = (due.get(t.name) ?? t.gap[0] + Math.random() * (t.gap[1] - t.gap[0])) - w.dt;
    if (left <= 0) {
      playEffect(t.name, { air: true, gain: t.gain * (0.6 + Math.random() * 0.4), pan: Math.random() * 1.4 - 0.7, wander: 0.04 });
      due.delete(t.name);
    } else due.set(t.name, left);
  }
}

// ---------------------------------------------------------------------------------------------- what you do

export function playBlip(kind: "ok" | "warn" | "click") {
  playEffect(kind, { wander: kind === "click" ? 0.03 : 0 });
}

/** Who a line belongs to. Each has a throat of their own (sound/effects.ts): a syllable at a time, and no words in it. */
export function voiceFor(speaker: string) {
  const s = speaker.toLowerCase();
  // "Tommy's kid" isn't Tommy.
  if (/\b(kid|boy|girl|child|son|daughter|addie)\b/.test(s)) return "kid";
  if (s.includes("colt")) return "colt";
  if (s.includes("mabel")) return "mabel";
  if (s.includes("holt")) return "holt";
  if (s.includes("elena")) return "elena";
  if (s.includes("tommy")) return "tommy";
  if (s.includes("marcus")) return "marcus";
  if (s.includes("priya")) return "priya";
  if (s.includes("jordan")) return "jordan";
  if (s.includes("you") || s.includes("player")) return "player";
  return "narrator";
}


export function playVoice(who: string, lilt = 1) {
  playEffect(`voice.${voiceFor(who)}` as EffectName, { rate: lilt, wander: 0.05 });
}

export function playFoot(floor: FootKind | boolean, phase: number) {
  const step = Math.floor(phase);
  if (step === lastFoot || step % 2 !== 1) return;
  lastFoot = step;
  const kind: FootKind = typeof floor === "boolean" ? (floor ? "wood" : "asphalt") : floor;
  playEffect(`foot.${kind}`, { wander: 0.06, gain: 0.8 + Math.random() * 0.3, pan: step % 4 === 1 ? -0.08 : 0.08 });
}

export const playDoor = () => playEffect("door", { wander: 0.03 });
export const playSit = () => playEffect("sit", { wander: 0.04 });
export const playStand = () => playEffect("stand", { wander: 0.04 });
export const playTalk = () => playEffect("talk");
export const playCatch = () => playEffect("catch");
export const playReport = () => playEffect("report");
export const playHide = () => playEffect("hide");
/** CATCH hit. */
export const playHuntHit = playCatch;
/** CATCH miss. */
export const playHuntMiss = () => playEffect("miss");

let lastPeriodTick = 0;
/** Tick rate follows period T: long T is a slow clock. */
export function playPeriodTick(T: number) {
  const interval = Math.max(0.11, Math.min(1.35, (T > 40 ? 24 : T) / 14));
  const now = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
  if (now - lastPeriodTick < interval) return;
  lastPeriodTick = now;
  playEffect("period", { rate: T > 20 ? 0.75 : T > 8 ? 1 : 1.5 });
}

export function getAudioProbe() {
  return {
    muted,
    /** What's playing, and the sound of the place under it. */
    song: box?.playing ?? null,
    room: box?.room ?? null,
    period,
    duck: duckAmt,
    /** The song's gain as it is set now. A Music track holds it down, so this is below duck while one plays. */
    bedGain: lastDuck,
    hold: musicHold,
    ctx: ctx?.state ?? "none",
    made: bankSize(),
    unlocked: gesturing,
  };
}
