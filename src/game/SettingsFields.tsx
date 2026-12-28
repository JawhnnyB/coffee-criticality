"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { refreshMix, unlockAudio } from "./audio";
import { ACTS, binds, keyLabel, resetBinds, setBind, type Act } from "./binds";
import { UI } from "./uiStrings";
import { deskEarly, deskEarned, setDeskEarly } from "./deskLock";
import { applyWindow, isDesktop, readWindow, type WindowMode } from "./windowMode";
import { prefersReducedMotion } from "./reducedMotion";
import {
  frameChoice,
  mixLevels,
  motionChoice,
  nightPace,
  setFrameChoice,
  setMixLevel,
  setNightPace,
  setReducedMotion,
  setShakeOn,
  setFaceStyle,
  faceStyle,
  setTextSize,
  shakeOn,
  textSize,
  type FaceStyle,
  type FrameChoice,
  type Mix,
  type NightPace,
  type TextSize,
} from "./frameRate";

const ROWS: { key: keyof Mix; label: string; test: string }[] = [
  { key: "master", label: UI.master, test: "vol-master" },
  { key: "music", label: UI.music, test: "vol-music" },
  { key: "sound", label: UI.sound, test: "vol-sound" },
  { key: "ambience", label: UI.ambience, test: "vol-ambience" },
];

const SIZES: { id: TextSize; label: string }[] = [
  { id: "small", label: UI.small },
  { id: "normal", label: UI.normal },
  { id: "large", label: UI.large },
];

const PACES: { id: NightPace; label: string }[] = [
  { id: "relaxed", label: UI.paceRelaxed },
  { id: "standard", label: UI.paceStandard },
  { id: "nuke", label: UI.paceNuke },
];

const WINDOWS: { id: WindowMode; label: string }[] = [
  { id: "windowed", label: UI.windowed },
  { id: "fullscreen", label: UI.fullscreen },
  { id: "borderless", label: UI.borderless },
];

const FPS: { id: FrameChoice; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "60", label: "60" },
  { id: "30", label: "30" },
];

const MOTION = [
  { id: "full", label: UI.motionFull },
  { id: "less", label: UI.motionLess },
] as const;

const SHAKE = [
  { id: "on", label: UI.on },
  { id: "off", label: UI.off },
] as const;

const FACES: { id: FaceStyle; label: string }[] = [
  { id: "anime", label: UI.facesAnime },
  { id: "ds", label: UI.facesDs },
];

/** One setting: what it's called, and every answer side by side, with yours filled in. */
function Pick<T extends string>({ label, rows, value, test, onPick, children }: { label: string; rows: readonly { id: T; label: string }[]; value: T; /** `test-id` for each button is this and the row's id. */ test: string; onPick: (id: T) => void; children?: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-base text-fg">{label}</p>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
        {rows.map((row) => (
          <button key={row.id} type="button" className={value === row.id ? "btn-primary" : "btn-ghost"} data-testid={`${test}${row.id}`} aria-pressed={value === row.id} onClick={() => onPick(row.id)}>
            {row.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Volume, text size, motion, and screen shake. Saved in cc.settings, not the week. Two columns when there's room. */
export function SettingsFields() {
  const [mix, setMix] = useState<Mix>(() => mixLevels());
  const [text, setText] = useState<TextSize>(() => textSize());
  const [pace, setPace] = useState<NightPace>(() => nightPace());
  const [less, setLess] = useState(() => prefersReducedMotion());
  const [asked, setAsked] = useState(() => motionChoice() !== null);
  const [shake, setShake] = useState(() => shakeOn());
  const [faces, setFaces] = useState(() => faceStyle());
  const [fps, setFps] = useState<FrameChoice>(() => frameChoice());
  const [bound, setBound] = useState(() => binds());
  const [listen, setListen] = useState<Act | null>(null);
  const [desk, setDesk] = useState(() => isDesktop());
  const [win, setWin] = useState(() => readWindow().mode);
  const [early, setEarly] = useState(() => deskEarly());

  useEffect(() => {
    if (!listen) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code !== "Escape") {
        setBind(listen, e.code);
        setBound(binds());
      }
      setListen(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listen]);

  const slide = (key: keyof Mix, raw: string) => {
    unlockAudio();
    setMixLevel(key, Number(raw));
    refreshMix();
    setMix(mixLevels());
  };

  return (
    <div data-testid="settings-fields" data-listening={listen ?? undefined} className="@container">
      <div className="grid gap-x-8 gap-y-6 @2xl:grid-cols-2">
        <section className="flex flex-col gap-4">
          <h3 className="cc-set-h">{UI.volume}</h3>
          {ROWS.map((row) => (
            <label key={row.key} className="grid items-center gap-3 text-base text-fg" style={{ gridTemplateColumns: "96px 1fr 44px" }}>
              {row.label}
              <input type="range" className="h-6 w-full" min={0} max={1} step={0.05} value={mix[row.key]} data-testid={row.test} aria-label={row.label} onChange={(e) => slide(row.key, e.target.value)} />
              <span className="text-right" aria-hidden>{Math.round(mix[row.key] * 100)}</span>
            </label>
          ))}
          <h3 className="cc-set-h mt-2">{UI.night}</h3>
          <Pick label={UI.nightPace} rows={PACES} value={pace} test="pace-" onPick={(id) => { setNightPace(id); setPace(id); }}>
            <p className="cc-set-note mt-2">{UI.paceNote}</p>
          </Pick>
          {deskEarned() ? null : (
            <div>
              <button type="button" className={`w-full ${early ? "btn-primary" : "btn-ghost"}`} data-testid="desk-early" aria-pressed={early} onClick={() => { setDeskEarly(!early); setEarly(!early); }}>
                {early ? UI.deskEarlyOn : UI.deskEarlyOff}
              </button>
              <p className="cc-set-note mt-2">{UI.deskNote}</p>
            </div>
          )}
        </section>
        <section className="flex flex-col gap-4">
          <h3 className="cc-set-h">{UI.picture}</h3>
          <Pick label={UI.textSize} rows={SIZES} value={text} test="text-" onPick={(id) => { setTextSize(id); setText(id); }} />
          <Pick label={UI.motion} rows={MOTION} value={less ? "less" : "full"} test="motion-" onPick={(id) => { setReducedMotion(id === "less"); setLess(id === "less"); setAsked(true); }}>
            {less && !asked ? <p className="cc-set-note mt-2" data-testid="motion-from-pc">{UI.motionFromPc}</p> : null}
          </Pick>
          <Pick label={UI.shake} rows={SHAKE} value={shake ? "on" : "off"} test="shake-" onPick={(id) => { setShakeOn(id === "on"); setShake(id === "on"); }} />
          <Pick label={UI.faces} rows={FACES} value={faces} test="faces-" onPick={(id) => { setFaceStyle(id); setFaces(id); }} />
          {desk ? (
            <Pick label={UI.window} rows={WINDOWS} value={win} test="window-" onPick={(id) => {
              const prev = readWindow();
              void applyWindow({ ...prev, mode: id }).then((next) => {
                setWin(next.mode);
                setDesk(isDesktop());
              });
            }} />
          ) : null}
          <Pick label={UI.frameRate} rows={FPS} value={fps} test="fps-" onPick={(id) => { setFrameChoice(id); setFps(id); }} />
        </section>
        <section className="@2xl:col-span-2">
          <h3 className="cc-set-h">{UI.keys}</h3>
          <div className="grid grid-cols-1 gap-2 @md:grid-cols-2 @2xl:grid-cols-3">
            {ACTS.map((row) => (
              <button key={row.id} type="button" className="btn-ghost flex justify-between gap-3" data-testid={`bind-${row.id}`} onClick={() => setListen(row.id)}>
                {listen === row.id ? <span>{row.label}: press a key</span> : <><span>{row.label}</span><span>{keyLabel(bound[row.id])}</span></>}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <button type="button" className="btn-ghost" data-testid="bind-reset" onClick={() => { resetBinds(); setBound(binds()); setListen(null); }}>
              {UI.resetKeys}
            </button>
            <p className="cc-set-note">{UI.keysNote}</p>
          </div>
        </section>
      </div>
    </div>
  );
}

/** The whole settings screen, from the title or from a paused shift. The way back is always in view. */
export function SettingsSheet({ onClose, children }: { onClose: () => void; /** More buttons beside Back. */ children?: ReactNode }) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  // Esc leaves this screen, not the pause behind it. While a key is being picked, Esc belongs to that.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || document.querySelector("[data-listening]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      close.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-6" style={{ background: "rgba(22,17,13,0.8)" }} role="dialog" aria-modal="true" aria-label={UI.menuSettings} data-testid="settings-sheet">
      <div className="cc-sheet flex max-h-full flex-col">
        <h2 className="cc-title">{UI.menuSettings}</h2>
        <div className="-mr-3 min-h-0 flex-1 overflow-y-auto pr-3 pt-2">
          <SettingsFields />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-w-[140px] flex-1" data-testid="settings-back" onClick={onClose}>
            {UI.back}
          </button>
          {children}
        </div>
      </div>
    </div>
  );
}
