"use client";

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { monitorAlarm } from "./nightwatch/monitor";
import { ARC } from "./arcadePalette";
import { PAL } from "./palette";
import { isMuted, setMuted } from "./audio";
import { usePrefersReducedMotion } from "./reducedMotion";
import {
  APPS,
  CABINET_FOUND_FLAG,
  MINI_MODES,
  PARLOR_OS,
  PHONE_BREAKPOINT,
  SEASON_INFO,
  appForMode,
  clockText,
  pinnedVisible,
  themeSeason,
  visibleApps,
  type AppDef,
  type AppId,
  type Season,
} from "./parlorOS";
import {
  TASKBAR_H,
  TITLE_H,
  MIN_W,
  MIN_H,
  cascadeAt,
  closeWin,
  dragWin,
  frameOf,
  resizeWin,
  toggleMax,
  type Edge,
  focusKindOf,
  focusWin,
  focusedWin,
  keyRoute,
  minimizeWin,
  openWin,
  type FocusKind,
  type WinState,
} from "./deskWindows";
import { particleCount, makePool, stepPool, type Particle } from "./particles";
import { setKeyOwner } from "./keyGate";
import { LakeScene } from "./LakeScene";
import { sitePower } from "./PlantCutaway";
import { siteKind } from "./plantLoops";
import { keysOwned, pauseOwned } from "./keyOwner";
import { AppBody, type AppCtx } from "./ParlorApps";
import { hostBrowser } from "./browser/nav";
import { AppGlyph } from "./icons/glyphs";
import type { DesktopSave, GameState, Mode, ResultsSave } from "./sim";
import type { PlantDesign } from "./plant";

/** Titles for sim overlays that have no registry entry. */
const SIM_TITLE: Record<string, string> = { shuffle: "Fuel shuffle" };

/** A static window fills most of the desk and still fits above the taskbar. */
function deskWinSize(screen: { w: number; h: number }) {
  const availH = Math.max(MIN_H, screen.h - TASKBAR_H);
  return {
    w: Math.max(MIN_W, Math.min(screen.w - 24, Math.round(screen.w * 0.72))),
    h: Math.max(MIN_H, Math.min(availH - 16, Math.round(availH * 0.78))),
  };
}

export interface DesktopProps {
  /** True while the desktop is the screen: its own mode, or hosting an overlay. */
  shown: boolean;
  s: GameState;
  /** The sim mode that the desktop hosts right now, or null. */
  simMode: Mode | null;
  /** The sim overlay, rendered inside the window that hosts it. */
  simContent: ReactNode;
  onLaunchSim: (app: AppDef) => void;
  onAbortSim: () => void;
  onLeave: () => void;
  onMenu: () => void;
  onStartShift: () => void;
  onSaveShift: () => void;
  onPatch: (patch: Partial<DesktopSave>) => void;
  onDesign: (plant: PlantDesign) => void;
  onResults: (patch: Partial<ResultsSave>) => void;
  onAcademy: (index: number) => void;
  /** Opened from the plant's taskbar: bring this app forward (or open the start menu) once the desk is shown. n changes per click. */
  openRequest?: { app: AppId | "start"; n: number } | null;
  /** The plant's own tab on this taskbar, e.g. "Unit 1 · Day 2 · Tags". Clicking it goes back into the plant. */
  plantTask?: string | null;
}

function useSize(ref: RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export function Desktop(props: DesktopProps) {
  const { shown, s, simMode, simContent, onLaunchSim, onAbortSim, onLeave, onMenu, onStartShift, onSaveShift, onPatch, onDesign, onResults, onAcademy, openRequest, plantTask } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const size = useSize(rootRef);
  const [wins, setWins] = useState<WinState[]>([]);
  const [startOpen, setStartOpen] = useState(false);
  const [phoneApp, setPhoneApp] = useState<AppId | null>(null);
  const [muteTick, setMuteTick] = useState(0);
  const quietMotion = usePrefersReducedMotion();

  const d = s.desktop;
  const phone = size.w > 0 && size.w < PHONE_BREAKPOINT;
  const season: Season = themeSeason(d.followSeason, d.wallpaper, s.setup.season);
  const info = SEASON_INFO[season];
  const hasShift = s.role !== null;
  const input = {
    hasPlant: !!s.plant,
    foundCabinets: !!s.flags[CABINET_FOUND_FLAG],
    showAll: d.showAllApps && import.meta.env.DEV,
    outageOpen: !!s.flags.outageOpen || s.day >= 4,
  };
  const apps = visibleApps(input);
  // The Plant Monitor's alarm: its icon, its taskbar tab and the Start button flash red.
  const plantAlarm = !!s.plant && monitorAlarm(siteKind(s.plant), s.run, s.minutes);
  const alarmApps = new Set<string>(plantAlarm ? ["monitor"] : []);
  const pinned = pinnedVisible(d.pinned, input);
  const screen = { w: size.w, h: size.h };
  // A game or bench needs room: sim windows open near full size, and clamp to the screen when it is smaller.
  // The Academy is a page of reading beside a diagram, so it opens wide enough to show both.
  const reading = simMode === "academy";
  const simW = Math.max(MIN_W, Math.min(reading ? 1280 : 960, size.w - (reading ? 160 : 24)));
  const simH = Math.max(MIN_H, Math.min(reading ? 900 : 640, size.h - TASKBAR_H - (reading ? 72 : 24)));

  const ctx: AppCtx = { s, refresh: () => undefined, onPatch, visible: apps, onDesign, onResults, onAcademy };

  // Latest values for the window key listener, which is bound once.
  const live = useRef({ wins, startOpen, phone, phoneApp, simMode, hasShift, shown, onLeave, onAbortSim });
  live.current = { wins, startOpen, phone, phoneApp, simMode, hasShift, shown, onLeave, onAbortSim };
  // Written during render so a key that arrives before the effect still sees the focused window.
  setKeyOwner(shown ? currentFocus(live.current) : "world");

  // Leaving the desktop closes its own windows. A running sim overlay is handled by the game.
  useEffect(() => {
    if (!shown) {
      setWins([]);
      setStartOpen(false);
      setPhoneApp(null);
    }
  }, [shown]);

  // The overlay the desktop hosts gets a window of its own. Only one sim window at a time.
  useEffect(() => {
    if (phone) return;
    setWins((prev) => {
      let next = prev.filter((w) => !w.sim || w.simMode === simMode);
      if (simMode && !next.some((w) => w.sim && w.simMode === simMode)) {
        const app = appForMode(simMode);
        const title = app?.title ?? SIM_TITLE[simMode] ?? PARLOR_OS;
        const at = cascadeAt(next, screen, simW, simH);
        next = openWin(
          next,
          {
            id: `sim:${simMode}`,
            appId: app?.id ?? simMode,
            title,
            x: at.x,
            y: at.y,
            w: simW,
            h: simH,
            z: 0,
            minimized: false,
            sim: true,
            simMode,
            game: MINI_MODES.includes(simMode),
          },
          screen,
        );
      }
      return next;
    });
    // screen is read from the element; it changes with the size, which is in the deps below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simMode, phone, size.w, size.h]);

  // Keys. Capture phase, so a game listening on the window never hears a key the desktop has routed away.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = live.current;
      if (!v.shown) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (keysOwned() || pauseOwned()) return;
      const focus = currentFocus(v);
      const route = keyRoute(focus, e.code);
      if (route === "block") {
        e.stopImmediatePropagation();
        return;
      }
      if (route === "desktop" && e.code === "Escape") {
        e.stopImmediatePropagation();
        e.preventDefault();
        escape(v);
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, []);

  function escape(v: typeof live.current) {
    if (v.startOpen) {
      setStartOpen(false);
      return;
    }
    if (v.phone) {
      if (v.phoneApp) setPhoneApp(null);
      else if (!v.simMode && v.hasShift) v.onLeave();
      return;
    }
    const f = focusedWin(v.wins);
    if (f) {
      if (f.sim) v.onAbortSim();
      else setWins((w) => closeWin(w, f.id));
      return;
    }
    // Nothing focused. A minimized game stays where it is. Leave only when a shift exists.
    if (!v.wins.some((w) => w.sim) && v.hasShift) v.onLeave();
  }

  function currentFocus(v: typeof live.current): FocusKind {
    if (v.phone) {
      if (v.simMode) return MINI_MODES.includes(v.simMode) ? "mini" : "sim-app";
      if (v.phoneApp) return "static";
      return "none";
    }
    return focusKindOf(focusedWin(v.wins));
  }

  const focusWindow = (id: string) => setWins((w) => focusWin(w, id));
  const drag = (id: string, dx: number, dy: number) => setWins((w) => w.map((x) => (x.id === id ? dragWin(x, dx, dy, screen) : x)));
  const close = (w: WinState) => {
    if (w.sim) onAbortSim();
    else setWins((list) => closeWin(list, w.id));
  };
  const minimize = (id: string) => setWins((w) => minimizeWin(w, id));
  const resize = (id: string, edge: Edge, dx: number, dy: number) => setWins((w) => w.map((x) => (x.id === id ? resizeWin(x, edge, dx, dy, screen) : x)));
  const maximize = (id: string) => setWins((w) => toggleMax(focusWin(w, id), id));

  const openStatic = (app: AppDef) => {
    setStartOpen(false);
    if (phone) {
      setPhoneApp(app.id);
      return;
    }
    setWins((prev) => {
      // The plant's own screens carry a picture and its numbers side by side, so they open as wide as the Academy.
      const small = deskWinSize(screen);
      const fit = PLANT_SCREENS.has(app.id) ? { w: Math.max(small.w, Math.min(1240, screen.w - 160)), h: Math.max(small.h, Math.min(900, screen.h - TASKBAR_H - 72)) } : small;
      const at = cascadeAt(prev, screen, fit.w, fit.h);
      return openWin(
        prev,
        {
          id: `app:${app.id}`,
          appId: app.id,
          title: app.title,
          x: at.x,
          y: at.y,
          w: fit.w,
          h: fit.h,
          z: 0,
          minimized: false,
          sim: false,
          game: false,
        },
        screen,
      );
    });
  };

  const openApp = (app: AppDef) => {
    setStartOpen(false);
    if (app.kind === "sim" || app.kind === "mini") {
      // One game runs at a time. A second launch brings the running window forward and changes nothing.
      if (simMode) {
        if (!phone) focusWindow(`sim:${simMode}`);
        return;
      }
      onLaunchSim(app);
      return;
    }
    openStatic(app);
  };

  // A click on the plant's taskbar opened the desk for one app. Wait for the desk's size, then open it once.
  const handledRequest = useRef(0);
  useEffect(() => {
    if (!shown || !openRequest || size.w <= 0 || handledRequest.current === openRequest.n) return;
    handledRequest.current = openRequest.n;
    if (openRequest.app === "start") {
      if (!phone) setStartOpen(true);
      return;
    }
    if (apps.some((a) => a.id === openRequest.app)) openApp(APPS[openRequest.app]);
    // openApp and apps are rebuilt each render; the request number is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, openRequest?.n, size.w]);

  // A link pressed anywhere on the desk opens the Browser as a window here. On a phone a running app fills the screen, so
  // the link opens as a sheet over it instead.
  const openRef = useRef(openStatic);
  openRef.current = openStatic;
  const sheetOnly = phone && !!simMode;
  useEffect(() => {
    if (!shown || sheetOnly) return;
    return hostBrowser(() => {
      openRef.current(APPS.browser);
      return true;
    });
  }, [shown, sheetOnly]);

  const focused = focusedWin(wins);
  const simOpenOnPhone = phone && !!simMode;

  return (
    <AlarmApps.Provider value={alarmApps}>
    <div
      ref={rootRef}
      data-testid="desktop"
      data-season={season}
      aria-hidden={!shown}
      hidden={!shown}
      className="cc-fade-in absolute inset-0 z-40 overflow-hidden"
      style={
        {
          background: info.wall,
          fontFamily: "var(--font-body)",
          color: PAL.ink,
          ["--accent" as string]: d.accent,
          ["--ui-scale" as string]: String(d.textScale),
        } as CSSProperties
      }
    >
      <style>{`@keyframes deskalarm { 0%,49% { background: ${PAL.bad}; } 50%,100% { background: ${PAL.ink}; } }`}</style>
      <LakeScene season={season} testId="wallpaper" site={siteKind(props.s.plant)} power={sitePower(props.s.run)} />
      <ParticleLayer kind={info.particle} active={shown && !d.reducedMotion && !quietMotion} />

      {phone ? (
        <PhoneHome
          apps={apps}
          phoneApp={phoneApp}
          simOpen={simOpenOnPhone}
          simContent={simContent}
          simMode={simMode}
          ctx={ctx}
          hasShift={hasShift}
          season={info.label}
          clock={clockText(s.minutes, d.clock24)}
          onOpen={openApp}
          onBackToGrid={() => setPhoneApp(null)}
          onLeave={onLeave}
          onMenu={onMenu}
          onStartShift={onStartShift}
          onAbortSim={onAbortSim}
        />
      ) : (
        <>
          <div className="absolute left-0 top-0 flex flex-col gap-3 p-3" style={{ bottom: TASKBAR_H }}>
            {pinned.map((app) => (
              <DeskIcon key={app.id} app={app} onOpen={() => openApp(app)} />
            ))}
          </div>

          {wins.map((w) => (
            <WindowFrame
              key={w.id}
              win={w}
              focused={focused?.id === w.id}
              onFocus={() => focusWindow(w.id)}
              onDrag={(dx, dy) => drag(w.id, dx, dy)}
              onClose={() => close(w)}
              onMinimize={() => minimize(w.id)}
              onMaximize={() => maximize(w.id)}
              onResize={(edge, dx, dy) => resize(w.id, edge, dx, dy)}
              screen={screen}
              hidden={w.minimized}
              accent={d.accent}
            >
              {w.sim ? (
                simContent
              ) : (
                <AppBody app={APPS[w.appId as AppId]} ctx={ctx} />
              )}
            </WindowFrame>
          ))}

          {startOpen ? (
            <StartMenu
              apps={apps}
              hasShift={hasShift}
              onOpen={openApp}
              onStartShift={() => {
                setStartOpen(false);
                onStartShift();
              }}
              onSave={() => {
                setStartOpen(false);
                onSaveShift();
              }}
              onLeave={() => {
                setStartOpen(false);
                onLeave();
              }}
              onMenu={() => {
                setStartOpen(false);
                onMenu();
              }}
            />
          ) : null}
        </>
      )}

      {!phone ? (
        <Taskbar
          season={info.label}
          taskbar={info.taskbar}
          clock={clockText(s.minutes, d.clock24)}
          wins={wins}
          focusedId={focused?.id ?? null}
          startOpen={startOpen}
          onStart={() => setStartOpen((v) => !v)}
          onWin={(w) => {
            if (w.minimized) focusWindow(w.id);
            else if (focused?.id === w.id) minimize(w.id);
            else focusWindow(w.id);
          }}
          muted={isMuted()}
          onSound={() => {
            setMuted(!isMuted());
            setMuteTick((n) => n + 1);
          }}
          muteTick={muteTick}
          alarmApps={alarmApps}
          plantTask={hasShift && !simMode ? plantTask ?? null : null}
          onPlant={onLeave}
          onStartShift={!hasShift && !simMode ? () => {
            setStartOpen(false);
            onStartShift();
          } : undefined}
        />
      ) : null}
    </div>
    </AlarmApps.Provider>
  );
}

/* ---------------------------------------------------------------- pieces */

/** One canvas, one pool, pixel squares. Paused when not shown. Empty under reduced motion. */
function ParticleLayer({ kind, active }: { kind: "rain" | "heat" | "leaves" | "snow"; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = useRef({ w: 0, h: 0 });
  useEffect(() => {
    const c = ref.current;
    if (!c || !active) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let pool: Particle[] = [];
    let raf = 0;
    let last = performance.now();
    const fit = () => {
      const r = c.getBoundingClientRect();
      const w = Math.max(1, Math.floor(r.width));
      const h = Math.max(1, Math.floor(r.height));
      if (w !== size.current.w || h !== size.current.h) {
        size.current = { w, h };
        c.width = w;
        c.height = h;
        pool = makePool(kind, w, h, false);
      }
    };
    fit();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      fit();
      stepPool(pool, kind, size.current.w, size.current.h, dt);
      ctx.clearRect(0, 0, size.current.w, size.current.h);
      for (const p of pool) {
        ctx.fillStyle = p.color;
        if (p.len > 1) ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.len);
        else ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, active]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: "pixelated", opacity: active ? 0.85 : 0 }}
      data-particles={active ? particleCount(size.current.w || 1, size.current.h || 1, false) : 0}
    />
  );
}

/** Apps with a live alarm. Their icon flashes red wherever it is drawn (desk, Start menu, phone grid). */
const AlarmApps = createContext<Set<string>>(new Set());

function AppIcon({ app }: { app: AppDef }) {
  const alarm = useContext(AlarmApps).has(app.id);
  return (
    <span
      className="flex items-center justify-center"
      data-alarm={alarm ? "1" : "0"}
      style={{
        width: 32,
        height: 32,
        background: PAL.ink,
        border: `2px solid ${alarm ? PAL.bad : PAL.outline}`,
        color: PAL.cream,
        animation: alarm ? "deskalarm 0.8s infinite" : undefined,
      }}
    >
      <AppGlyph id={app.id} />
    </span>
  );
}

function DeskIcon({ app, onOpen }: { app: AppDef; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={app.title}
      data-testid={`icon-${app.id}`}
      className="flex flex-col items-center gap-1"
      style={{
        color: PAL.cream,
        fontFamily: "var(--font-body)",
        fontSize: "var(--text-small)",
        lineHeight: "1.3",
        textShadow: `1px 1px 0 ${PAL.ink}`,
        background: "transparent",
        width: 108,
      }}
    >
      <AppIcon app={app} />
      <span style={{ display: "block", width: "100%", textAlign: "center", lineHeight: "1.3" }}>{app.title}</span>
    </button>
  );
}

function WindowFrame({
  win,
  focused,
  onFocus,
  onDrag,
  onClose,
  onMinimize,
  onMaximize,
  onResize,
  screen,
  hidden,
  accent,
  children,
}: {
  win: WinState;
  focused: boolean;
  onFocus: () => void;
  onDrag: (dx: number, dy: number) => void;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onResize: (edge: Edge, dx: number, dy: number) => void;
  screen: { w: number; h: number };
  hidden: boolean;
  accent: string;
  children: ReactNode;
}) {
  const drag = useRef<{ x: number; y: number } | null>(null);
  const at = frameOf(win, screen);
  return (
    <section
      role="dialog"
      aria-label={win.title}
      data-testid={`window-${win.appId}`}
      onPointerDown={onFocus}
      className="absolute"
      style={{
        left: at.x,
        top: at.y,
        width: at.w,
        height: at.h,
        zIndex: 10 + win.z,
        display: hidden ? "none" : "flex",
        flexDirection: "column",
        background: PAL.cream,
        border: `2px solid ${PAL.outline}`,
        borderTop: `4px solid ${accent}`,
        outline: focused ? `2px solid ${accent}` : "none",
        outlineOffset: 2,
        boxShadow: `4px 4px 0 ${PAL.ink}`,
        minWidth: MIN_W,
        minHeight: MIN_H,
      }}
    >
      <header
        onPointerDown={(e) => {
          onFocus();
          // A press on the minimize or close button is a click, not a drag. Capturing it here would stop the click.
          if ((e.target as HTMLElement).closest("button")) return;
          if (win.max) return;
          drag.current = { x: e.clientX, y: e.clientY };
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        }}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button")) onMaximize();
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          const dy = e.clientY - drag.current.y;
          drag.current = { x: e.clientX, y: e.clientY };
          if (dx || dy) onDrag(dx, dy);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        className="flex select-none items-center justify-between gap-2 px-2"
        style={{ height: TITLE_H, background: PAL.woodDark, color: PAL.cream, fontFamily: "var(--font-title)", fontSize: "var(--text-title-sm)", lineHeight: "30px", touchAction: "none", cursor: win.max ? "default" : "move" }}
      >
        <span className="truncate">{win.title}</span>
        <span className="flex gap-1">
          <button type="button" aria-label={`Minimize ${win.title}`} onClick={onMinimize} style={chromeBtn}>
            _
          </button>
          <button type="button" aria-label={win.max ? `Restore ${win.title}` : `Maximize ${win.title}`} aria-pressed={!!win.max} data-testid={`max-${win.appId}`} onClick={onMaximize} style={chromeBtn}>
            <span aria-hidden style={{ display: "block", margin: "0 auto", width: win.max ? 8 : 12, height: win.max ? 8 : 10, border: `1px solid ${PAL.ink}`, borderTopWidth: 3 }} />
          </button>
          <button type="button" aria-label={`Close ${win.title}`} data-testid={`close-${win.appId}`} onClick={onClose} style={chromeBtn}>
            ×
          </button>
        </span>
      </header>
      <div className={"relative min-h-0 flex-1 overflow-auto" + (win.sim ? " desk-sim-body" : "")} style={{ background: win.sim || PLANT_SCREENS.has(win.appId) ? ARC.ground : PAL.cream }}>
        {children}
      </div>
      {win.max ? null : GRIPS.map(([edge, place, cursor]) => <Grip key={edge} edge={edge} place={place} cursor={cursor} label={win.title} onResize={onResize} testId={`grip-${edge}-${win.appId}`} />)}
    </section>
  );
}

/** Apps that are the plant's screens rather than paper: dark behind, and wide. */
const PLANT_SCREENS = new Set<string>(["design", "cam", "coremap", "results", "radiation", "monitor"]);

/** The window's edges: pull one to resize. They sit half outside the frame so they never cover what is inside. */
const GRIPS: [Edge, CSSProperties, string][] = [
  ["e", { right: -8, top: TITLE_H, bottom: 12, width: 12 }, "ew-resize"],
  ["w", { left: -8, top: TITLE_H, bottom: 12, width: 12 }, "ew-resize"],
  ["s", { left: 12, right: 12, bottom: -8, height: 12 }, "ns-resize"],
  ["sw", { left: -8, bottom: -8, width: 20, height: 20 }, "nesw-resize"],
  ["se", { right: -8, bottom: -8, width: 24, height: 24 }, "nwse-resize"],
];

function Grip({ edge, place, cursor, label, onResize, testId }: { edge: Edge; place: CSSProperties; cursor: string; label: string; onResize: (edge: Edge, dx: number, dy: number) => void; testId: string }) {
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      data-testid={testId}
      title={edge === "se" ? `Pull to resize ${label}` : undefined}
      onPointerDown={(e) => {
        last.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!last.current) return;
        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;
        last.current = { x: e.clientX, y: e.clientY };
        if (dx || dy) onResize(edge, dx, dy);
      }}
      onPointerUp={() => (last.current = null)}
      onPointerCancel={() => (last.current = null)}
      style={{ position: "absolute", zIndex: 4, touchAction: "none", cursor, ...place }}
    >
      {edge === "se" ? <span aria-hidden style={{ position: "absolute", right: 8, bottom: 8, width: 12, height: 12, background: `linear-gradient(135deg, transparent 50%, ${PAL.copper} 50%)` }} /> : null}
    </div>
  );
}

const chromeBtn: CSSProperties = {
  width: 22,
  height: 22,
  background: PAL.cream,
  color: PAL.ink,
  border: `1px solid ${PAL.ink}`,
  fontFamily: "var(--font-tag)",
  fontSize: "var(--text-tag)",
  lineHeight: "20px",
  cursor: "pointer",
  padding: 0,
};

function Taskbar({
  season,
  taskbar,
  clock,
  wins,
  focusedId,
  startOpen,
  onStart,
  onWin,
  muted,
  onSound,
  muteTick,
  alarmApps,
  plantTask,
  onPlant,
  onStartShift,
}: {
  season: string;
  taskbar: string;
  clock: string;
  wins: WinState[];
  focusedId: string | null;
  startOpen: boolean;
  onStart: () => void;
  onWin: (w: WinState) => void;
  muted: boolean;
  onSound: () => void;
  muteTick: number;
  /** Apps whose tab flashes red (an alarm on the Plant Monitor). */
  alarmApps?: Set<string>;
  /** The shift, minimized: its tab sits first, and clicking it goes back into the plant. */
  plantTask?: string | null;
  onPlant?: () => void;
  /** Before the shift starts, the way into it sits on the taskbar too, not only inside the Start menu. A new
   *  player landing on the desktop otherwise has no visible next step. */
  onStartShift?: () => void;
}) {
  void muteTick;
  return (
    <nav
      aria-label="Taskbar"
      className="absolute inset-x-0 bottom-0 flex items-center gap-2 px-2"
      style={{ height: TASKBAR_H, background: taskbar, color: PAL.cream, borderTop: `2px solid ${PAL.outline}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.4" }}
    >
      <button
        type="button"
        onClick={onStart}
        aria-label={alarmApps?.size ? "Start, alarm" : "Start"}
        aria-expanded={startOpen}
        data-testid="start-button"
        data-alarm={alarmApps?.size ? "1" : "0"}
        style={{ animation: alarmApps?.size ? "deskalarm 0.8s infinite" : undefined, height: 26, padding: "0 10px", background: PAL.copper, color: PAL.ink, border: `2px solid ${PAL.outline}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.2", cursor: "pointer" }}
      >
        {alarmApps?.size ? "▲ " : ""}Start
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
        {onStartShift ? (
          <button
            type="button"
            onClick={onStartShift}
            data-testid="task-start-shift"
            style={{ height: 26, padding: "0 10px", background: PAL.goldL, color: PAL.ink, border: `2px solid ${PAL.outline}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.2", cursor: "pointer" }}
          >
            Start shift ▸
          </button>
        ) : null}
        {plantTask ? (
          <button
            type="button"
            onClick={onPlant}
            className="truncate"
            title="Back into the plant. Its clock starts again."
            data-testid="task-plant"
            style={{ maxWidth: 340, height: 26, padding: "0 8px", background: "transparent", color: PAL.goldL, border: `1px dashed ${PAL.goldL}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.2", cursor: "pointer" }}
          >
            {plantTask}
          </button>
        ) : null}
        {wins.map((w) => (
          <button
            key={w.id}
            type="button"
            aria-pressed={focusedId === w.id && !w.minimized}
            onClick={() => onWin(w)}
            className="truncate"
            title={w.title}
            data-testid={`task-${w.appId}`}
            data-alarm={alarmApps?.has(w.appId) ? "1" : "0"}
            style={{
              animation: alarmApps?.has(w.appId) ? "deskalarm 0.8s infinite" : undefined,
              maxWidth: 240,
              minWidth: 0,
              height: 26,
              padding: "0 8px",
              background: focusedId === w.id && !w.minimized ? PAL.surface : "transparent",
              color: PAL.cream,
              border: `1px solid ${w.minimized ? PAL.ash : PAL.cream}`,
              fontFamily: "var(--font-body)",
              fontSize: "var(--text-small)",
              lineHeight: "1.2",
              cursor: "pointer",
            }}
          >
            {w.title}
          </button>
        ))}
      </div>
      <span data-testid="desk-season" style={{ fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.4" }}>{season}</span>
      <button
        type="button"
        onClick={onSound}
        data-testid="desk-sound"
        aria-label={muted ? "Sound off" : "Sound on"}
        style={{ height: 26, padding: "0 6px", background: "transparent", color: PAL.cream, border: `1px solid ${PAL.cream}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.2", cursor: "pointer" }}
      >
        {muted ? "SOUND OFF" : "SOUND ON"}
      </button>
      <span data-testid="desk-clock" style={{ minWidth: 72, textAlign: "right", fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.4" }}>
        {clock}
      </span>
    </nav>
  );
}

function StartMenu({
  apps,
  hasShift,
  onOpen,
  onStartShift,
  onSave,
  onLeave,
  onMenu,
}: {
  apps: AppDef[];
  hasShift: boolean;
  onOpen: (app: AppDef) => void;
  onStartShift: () => void;
  onSave: () => void;
  onLeave: () => void;
  onMenu: () => void;
}) {
  return (
    <div
      role="menu"
      aria-label="Start menu"
      data-testid="start-menu"
      className="absolute left-2 flex flex-col gap-2 p-3"
      style={{ bottom: TASKBAR_H + 6, width: "min(360px, calc(100% - 16px))", background: PAL.cream, border: `2px solid ${PAL.outline}`, boxShadow: `4px 4px 0 ${PAL.ink}`, zIndex: 60 }}
    >
      <div className="grid grid-cols-4 gap-2">
        {apps.map((app) => (
          <button
            key={app.id}
            type="button"
            role="menuitem"
            aria-label={app.title}
            onClick={() => onOpen(app)}
            className="flex flex-col items-center gap-1"
            style={{ background: "transparent", color: PAL.ink, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", minHeight: 44, cursor: "pointer" }}
          >
            <AppIcon app={app} />
            <span className="text-center leading-tight">{app.title}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t pt-2" style={{ borderColor: PAL.creamD }}>
        <button type="button" role="menuitem" data-testid="start-shift" onClick={onStartShift} className="btn-primary">
          Start shift
        </button>
        {hasShift ? (
          <>
            <button type="button" role="menuitem" onClick={onSave} className="btn-ghost" style={{ color: PAL.ink, borderColor: PAL.ink }}>
              Save shift
            </button>
            <button type="button" role="menuitem" onClick={onLeave} className="btn-ghost" style={{ color: PAL.ink, borderColor: PAL.ink }}>
              Back to shift
            </button>
          </>
        ) : (
          <button type="button" role="menuitem" onClick={onMenu} className="btn-ghost" style={{ color: PAL.ink, borderColor: PAL.ink }}>
            Main menu
          </button>
        )}
      </div>
    </div>
  );
}

/** The phone layout: the home grid replaces the desktop. An app is full screen, with a back control. */
function PhoneHome({
  apps,
  phoneApp,
  simOpen,
  simContent,
  simMode,
  ctx,
  hasShift,
  season,
  clock,
  onOpen,
  onBackToGrid,
  onLeave,
  onMenu,
  onStartShift,
  onAbortSim,
}: {
  apps: AppDef[];
  phoneApp: AppId | null;
  simOpen: boolean;
  simContent: ReactNode;
  simMode: Mode | null;
  ctx: AppCtx;
  hasShift: boolean;
  season: string;
  clock: string;
  onOpen: (app: AppDef) => void;
  onBackToGrid: () => void;
  onLeave: () => void;
  onMenu: () => void;
  onStartShift: () => void;
  onAbortSim: () => void;
}) {
  if (simOpen) {
    const app = appForMode(simMode ?? "");
    return (
      <FullScreen title={app?.title ?? SIM_TITLE[simMode ?? ""] ?? PARLOR_OS} onBack={onAbortSim}>
        {simContent}
      </FullScreen>
    );
  }
  if (phoneApp) {
    const app = APPS[phoneApp];
    return (
      <FullScreen title={app.title} onBack={onBackToGrid}>
        <AppBody app={app} ctx={ctx} />
      </FullScreen>
    );
  }
  return (
    <div className="absolute inset-0 flex flex-col" data-testid="phone-home">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
      <p style={{ fontFamily: "var(--font-title)", fontSize: "var(--text-title-sm)", color: PAL.cream, margin: 0 }}>{PARLOR_OS}</p>
      <div className="grid grid-cols-4 gap-3">
        {apps.map((app) => (
          <button
            key={app.id}
            type="button"
            aria-label={app.title}
            onClick={() => onOpen(app)}
            data-testid={`home-${app.id}`}
            className="flex flex-col items-center gap-1"
            style={{ background: "transparent", color: PAL.cream, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", minHeight: 44, textShadow: `1px 1px 0 ${PAL.ink}` }}
          >
            <AppIcon app={app} />
            <span className="text-center leading-tight">{app.title}</span>
          </button>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <button type="button" className="btn-primary" data-testid="start-shift" onClick={onStartShift}>
          Start shift
        </button>
        {hasShift ? (
          <button type="button" className="btn-ghost" onClick={onLeave}>
            Back to shift
          </button>
        ) : (
          <button type="button" className="btn-ghost" onClick={onMenu}>
            Main menu
          </button>
        )}
      </div>
      </div>
      <nav
        aria-label="Taskbar"
        className="flex items-center justify-between px-3"
        style={{ height: TASKBAR_H, background: PAL.woodDark, color: PAL.cream, borderTop: `2px solid ${PAL.outline}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", lineHeight: "1.4" }}
      >
        <span data-testid="desk-season">{season}</span>
        <span data-testid="desk-clock">{clock}</span>
      </nav>
    </div>
  );
}

function FullScreen({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: PAL.cream }} data-testid="fullscreen-app">
      <header className="flex items-center gap-2 px-2" style={{ height: 50, background: PAL.woodDark, color: PAL.cream, fontFamily: "var(--font-title)", fontSize: "var(--text-title-sm)" }}>
        <button type="button" onClick={onBack} aria-label="Back" data-testid="phone-back" style={{ ...chromeBtn, width: 72, height: 44, fontFamily: "var(--font-body)", fontSize: "var(--text-body)", lineHeight: "1.2" }}>
          Back
        </button>
        <span className="truncate">{title}</span>
      </header>
      <div className="relative min-h-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
