"use client";

/**
 * The title screen: one painting, the game's name, one line, and a way in. Nobody has to choose anything before they've
 * met anybody: which plant only comes up once you've been to one.
 */
import { useEffect, useState, type ReactNode } from "react";
import { isMuted, setMuted, unlockAudio } from "./audio";
import { TITLE } from "./content";
import { frameChoice, setFrameChoice, bootSettings, type FrameChoice } from "./frameRate";
import { SettingsFields } from "./SettingsFields";
import { UI } from "./uiStrings";
import { GAME_VERSION } from "./version";
import { KnownIssues } from "./KnownIssues";
import { hostOwnsKey } from "./keyGate";
import { LivePainting } from "./motion/LivePainting";
import { Paintings } from "./Paintings";

const DAWN = "/art/scenes/title-dawn.png";
const DAWN_ALT = "A lake at sunrise, seen from a wooden dock. A copper coffee mug steams on the rail, with five chalk marks on it. Across the water, two cooling towers are steaming too.";
/** On a phone the painting is cropped to the mug and the first tower. */
function Dawn() {
  return <LivePainting src={DAWN} alt={DAWN_ALT} className="pointer-events-none absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "68% 50%" }} />;
}

export function PixelMenu({
  saved,
  saveNote,
  onBegin,
  onContinue,
  onHow,
  onCredits,
  onDesk,
  plantPick,
}: {
  saved: boolean;
  saveNote: string;
  onBegin: () => void;
  onContinue: () => void;
  onHow: () => void;
  onCredits: () => void;
  /** The computer, once it is unlocked (deskLock.ts). */
  onDesk?: () => void;
  /** Holt's plant or Colt's (campaign.ts). Left out until you've been to one. */
  plantPick?: ReactNode;
}) {
  // The web version sends this page before it has seen what's saved in the browser, so whatever depends on that waits
  // until the page is up. Drawing it straight away put the error screen in front of everybody coming back.
  const [up, setUp] = useState(false);
  const [mute, setMute] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [paintings, setPaintings] = useState(false);
  const [issues, setIssues] = useState(false);
  const [fps, setFps] = useState<FrameChoice>("auto");
  const [sel, setSel] = useState(0);
  // With a shift saved, going on with it comes first.
  const rows = saved ? (["continue", "begin", "settings"] as const) : (["begin", "settings"] as const);

  useEffect(() => {
    bootSettings();
    setMute(isMuted());
    setUp(true);
  }, []);
  // The first touch of any kind starts the music, wherever it lands.
  useEffect(() => {
    const on = () => unlockAudio();
    window.addEventListener("pointerdown", on, { once: true });
    window.addEventListener("keydown", on, { once: true });
    return () => {
      window.removeEventListener("pointerdown", on);
      window.removeEventListener("keydown", on);
    };
  }, []);

  const activate = (id: (typeof rows)[number]) => {
    unlockAudio();
    if (id === "begin") onBegin();
    else if (id === "continue") onContinue();
    else {
      setFps(frameChoice());
      setSheet(true);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (!hostOwnsKey("menu", e.code)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (issues) {
        if (e.code === "Escape") setIssues(false);
        return;
      }
      if (sheet || paintings) {
        if (e.code === "Escape") {
          setSheet(false);
          setPaintings(false);
        }
        return;
      }
      if (e.code === "ArrowDown") setSel((s) => Math.min(rows.length - 1, s + 1));
      else if (e.code === "ArrowUp") setSel((s) => Math.max(0, s - 1));
      else if (e.code === "Enter" || e.code === "Space") activate(rows[Math.min(sel, rows.length - 1)]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleMute = () => {
    unlockAudio();
    const next = !mute;
    setMuted(next);
    setMute(next);
  };

  const begin = (
    <button key="begin" type="button" data-testid="new-shift" className={saved ? "btn-ghost" : "btn-primary cc-begin"} onClick={() => activate("begin")}>
      {UI.menuBegin}
    </button>
  );
  const [name, rest] = TITLE.split(" & ");
  return (
    <div className="absolute inset-0 z-30 bg-[#16110d]" style={{ overflow: "clip" }} data-testid="pixel-menu" role="menu" aria-label="Main menu">
      <Dawn />
      <div className="absolute inset-0 z-10 flex flex-col justify-between gap-4 overflow-y-auto p-5 sm:p-8 lg:px-12 lg:py-10">
        <header>
          <h1 className="cc-logo" data-testid="game-title">
            <span className="block">{name}</span>
            <span className="block">& {rest}</span>
          </h1>
          <p className="cc-logo-line" data-testid="game-line">{UI.hook}</p>
        </header>
        {up ? <div className={`flex w-full flex-col gap-2 p-2 ${plantPick ? "sm:w-[440px]" : "sm:w-[320px]"}`} style={{ background: "#16110d" }} data-testid="menu-ways">
          {saved ? (
            <button type="button" data-testid="continue-shift" className="btn-primary cc-begin" onClick={() => activate("continue")}>
              {UI.menuContinue}
            </button>
          ) : begin}
          {saved && saveNote ? <p data-testid="save-note" className="cc-menu-note">{saveNote}</p> : null}
          {plantPick}
          {saved ? begin : null}
          {onDesk ? (
            <button type="button" data-testid="menu-desk" className="btn-ghost" onClick={onDesk}>
              {UI.deskOpen}
            </button>
          ) : null}
          <div className="grid grid-cols-3 gap-2">
            <button type="button" data-testid="menu-settings" className="btn-ghost cc-menu-small" onClick={() => activate("settings")}>
              {UI.menuSettings}
            </button>
            <button type="button" data-testid="open-paintings" className="btn-ghost cc-menu-small" onClick={() => setPaintings(true)}>
              Paintings
            </button>
            <button type="button" data-testid="mute" className="btn-ghost cc-menu-small" onClick={toggleMute}>
              {mute ? UI.soundOff : UI.soundOn}
            </button>
          </div>
          <p className="cc-menu-note flex justify-between gap-2">
            <span>{UI.teaching}</span>
            <span data-testid="game-version">{GAME_VERSION}</span>
          </p>
        </div> : null}
      </div>
      {paintings ? <Paintings onClose={() => setPaintings(false)} /> : null}
      {sheet ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center" style={{ background: "rgba(22,17,13,0.72)" }}>
          <div className="cc-sheet" style={{ maxHeight: "92vh", overflowY: "auto" }}>
            <h2 className="cc-title">SETTINGS</h2>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 16, margin: "10px 0 0", color: "#f3e6d0" }}>{UI.frameRate}</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["auto", "Auto"],
                  ["60", "60"],
                  ["30", "30"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={fps === id ? "btn-primary" : "btn-ghost"}
                  data-testid={`fps-${id}`}
                  aria-pressed={fps === id}
                  onClick={() => {
                    setFrameChoice(id);
                    setFps(id);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <SettingsFields />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="cc-btn" style={{ flex: 1, width: "auto" }} onClick={onHow}>
                HOW TO PLAY
              </button>
              <button type="button" className="cc-btn" style={{ flex: 1, width: "auto" }} data-testid="known-issues" onClick={() => setIssues(true)}>
                {UI.knownIssues}
              </button>
            </div>
            <button type="button" className="cc-btn" onClick={onCredits}>
              CREDITS
            </button>
            <button type="button" className="cc-btn" onClick={() => setSheet(false)}>
              BACK
            </button>
          </div>
        </div>
      ) : null}
      {issues ? <KnownIssues onClose={() => setIssues(false)} /> : null}
    </div>
  );
}

export function PixelRead({ title, children, onBack }: { title: string; children: ReactNode; onBack: () => void }) {
  return (
    <div className="absolute inset-0 z-30 bg-[#16110d]" style={{ overflow: "clip" }}>
      <Dawn />
      <div className="absolute inset-0 flex items-center justify-center p-4" style={{ background: "rgba(22,17,13,0.55)" }}>
        <div className="cc-sheet max-h-full overflow-y-auto">
          <h2 className="cc-title">{title}</h2>
          <div className="cc-prose">{children}</div>
          <button type="button" className="cc-btn" onClick={onBack}>
            BACK
          </button>
        </div>
      </div>
    </div>
  );
}
