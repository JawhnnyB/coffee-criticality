"use client";

import { useEffect, useState } from "react";
import { refreshMix, unlockAudio } from "./audio";
import { ACTS, binds, keyLabel, resetBinds, setBind, type Act } from "./binds";
import { UI } from "./uiStrings";
import { deskEarly, deskEarned, setDeskEarly } from "./deskLock";
import { applyWindow, isDesktop, readWindow, type WindowMode } from "./windowMode";
import {
  mixLevels,
  nightPace,
  reducedMotionOn,
  setMixLevel,
  setNightPace,
  setReducedMotion,
  setShakeOn,
  setFaceStyle,
  faceStyle,
  setTextSize,
  shakeOn,
  textSize,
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

/** Volume, text size, motion, and screen shake. Saved in cc.settings, not the week. */
export function SettingsFields() {
  const [mix, setMix] = useState<Mix>(() => mixLevels());
  const [text, setText] = useState<TextSize>(() => textSize());
  const [pace, setPace] = useState<NightPace>(() => nightPace());
  const [motion, setMotion] = useState(() => reducedMotionOn());
  const [shake, setShake] = useState(() => shakeOn());
  const [faces, setFaces] = useState(() => faceStyle());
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
    <div data-testid="settings-fields" className="flex flex-col gap-2">
      {ROWS.map((row) => (
        <label key={row.key} className="flex flex-col gap-1 text-[11px] text-fg">
          {row.label}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={mix[row.key]}
            data-testid={row.test}
            aria-label={row.label}
            onChange={(e) => slide(row.key, e.target.value)}
          />
        </label>
      ))}
      <p className="font-mono text-[10px] tracking-widest text-subtle">{UI.textSize}</p>
      <div className="grid grid-cols-3 gap-2">
        {SIZES.map((row) => (
          <button
            key={row.id}
            type="button"
            className={text === row.id ? "btn-primary" : "btn-ghost"}
            data-testid={`text-${row.id}`}
            aria-pressed={text === row.id}
            onClick={() => {
              setTextSize(row.id);
              setText(row.id);
            }}
          >
            {row.label}
          </button>
        ))}
      </div>
      <p className="font-mono text-[10px] tracking-widest text-subtle">{UI.nightPace}</p>
      <div className="grid grid-cols-3 gap-2">
        {PACES.map((row) => (
          <button
            key={row.id}
            type="button"
            className={pace === row.id ? "btn-primary" : "btn-ghost"}
            data-testid={`pace-${row.id}`}
            aria-pressed={pace === row.id}
            onClick={() => {
              setNightPace(row.id);
              setPace(row.id);
            }}
          >
            {row.label}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-subtle">{UI.paceNote}</p>
      <button
        type="button"
        className="btn-ghost"
        data-testid="reduced-motion-global"
        aria-pressed={motion}
        onClick={() => {
          const next = !motion;
          setReducedMotion(next);
          setMotion(next);
        }}
      >
        {motion ? UI.motionOn : UI.motionOff}
      </button>
      <button
        type="button"
        className="btn-ghost"
        data-testid="shake-toggle"
        aria-pressed={shake}
        onClick={() => {
          const next = !shake;
          setShakeOn(next);
          setShake(next);
        }}
      >
        {shake ? UI.shakeOn : UI.shakeOff}
      </button>
      <button
        type="button"
        className="btn-ghost"
        data-testid="face-style-toggle"
        data-faces={faces}
        onClick={() => {
          const next = faces === "ds" ? "anime" : "ds";
          setFaceStyle(next);
          setFaces(next);
        }}
      >
        {faces === "ds" ? UI.facesDs : UI.facesAnime}
      </button>
      {desk ? (
        <>
          <p className="font-mono text-[10px] tracking-widest text-subtle">{UI.window}</p>
          <div className="grid grid-cols-3 gap-2">
            {WINDOWS.map((row) => (
              <button
                key={row.id}
                type="button"
                className={win === row.id ? "btn-primary" : "btn-ghost"}
                data-testid={`window-${row.id}`}
                aria-pressed={win === row.id}
                onClick={() => {
                  const prev = readWindow();
                  void applyWindow({ ...prev, mode: row.id }).then((next) => {
                    setWin(next.mode);
                    setDesk(isDesktop());
                  });
                }}
              >
                {row.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <p className="font-mono text-[10px] tracking-widest text-subtle">{UI.keys}</p>
      {ACTS.map((row) => (
        <button
          key={row.id}
          type="button"
          className="btn-ghost"
          data-testid={`bind-${row.id}`}
          onClick={() => setListen(row.id)}
        >
          {listen === row.id ? `${row.label}: press a key` : `${row.label}: ${keyLabel(bound[row.id])}`}
        </button>
      ))}
      <button
        type="button"
        className="btn-ghost"
        data-testid="bind-reset"
        onClick={() => {
          resetBinds();
          setBound(binds());
          setListen(null);
        }}
      >
        {UI.resetKeys}
      </button>
      <p className="text-[11px] text-subtle">{UI.keysNote}</p>
      {deskEarned() ? null : (
        <>
          <button
            type="button"
            className={early ? "btn-primary" : "btn-ghost"}
            data-testid="desk-early"
            aria-pressed={early}
            onClick={() => {
              setDeskEarly(!early);
              setEarly(!early);
            }}
          >
            {early ? UI.deskEarlyOn : UI.deskEarlyOff}
          </button>
          <p className="text-[13px] text-subtle">{UI.deskNote}</p>
        </>
      )}
    </div>
  );
}
