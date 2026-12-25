"use client";

import { artId, sceneArt } from "./bossArt";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PHONE_VIEW_W, integerScale } from "./artScale";
import { type HairId, type HoodieId, type PlayerLook } from "./artSpec";
import { Chatter } from "./ChatterLine";
import { AnimeFace, FACE_SIZE, hasAnimeFace } from "./AnimeFace";
import { isRevealing, subscribeMouth } from "./chatter";
import type { IntroBeat, RoleId } from "./content";
import { NPCS, ROLES } from "./content";
import { hostOwnsKey } from "./keyGate";
import {
  BEAT_SCENE,
  BEAT_WHO,
  NW,
  NH,
  focusOy,
  paintBadge,
  paintBeat,
  paintBrief,
  paintWipe,
  watchImages,
  ROLES as BADGES,
} from "./introPaint";
import { liftText3, type Run } from "./pxFont";
import { tintA6 } from "./pixel";

const HOODS: HoodieId[] = ["copper", "leaf", "steel", "gold"];
const HAIRS: HairId[] = ["brown", "ink", "silver", "copper"];

function useBox(ref: { current: HTMLElement | null }) {
  const [box, setBox] = useState({ w: 384, h: 216 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

function Stage({
  testId,
  children,
}: {
  testId: string;
  children: (s: { zoom: number; dw: number; dh: number }) => ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const box = useBox(host);
  const scale = integerScale(box.w, box.h, NW, NH);
  return (
    <div ref={host} className="absolute inset-0 z-20" data-testid={testId} style={{ background: "#1c1410" }}>
      <div
        style={{
          position: "absolute",
          left: scale.ox,
          // A phone's picture is small and its words go under it, so it sits a little above the middle, with room for them.
          top: scale.zoom < LIFT_ZOOM ? Math.min(scale.oy, Math.max(40, Math.min(170, scale.oy - 95))) : scale.oy,
          width: scale.dw,
          height: scale.dh,
        }}
      >
        {children(scale)}
      </div>
    </div>
  );
}

function hit(
  zoom: number,
  x: number,
  y: number,
  w: number,
  h: number,
): CSSProperties {
  return {
    position: "absolute",
    left: x * zoom,
    top: y * zoom,
    width: w * zoom,
    height: h * zoom,
    margin: 0,
    padding: 0,
    border: 0,
    background: "transparent",
    display: "block",
    fontSize: 0,
    lineHeight: 0,
    cursor: "pointer",
  };
}

/** The picture's small lettering as real text, letter for letter in the same place. A phone's picture is too small for
 *  that (zoom 1), so there the words go under it instead and the painted ones stay. */
const LIFT_ZOOM = 2;
function Lettering({ runs, zoom }: { runs: Run[]; zoom: number }) {
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {runs.map((r) => (
        <span key={`${r.x},${r.y}`} style={{ position: "absolute", left: r.x * zoom, top: (r.y - 1) * zoom, height: 7 * zoom, lineHeight: `${7 * zoom}px`, fontFamily: "var(--font-body)", fontSize: 6.25 * zoom, whiteSpace: "pre", color: r.color }}>
          {r.s}
        </span>
      ))}
    </div>
  );
}
/** Draws a screen, and says which of its words are left to be set as text. */
const paintWith = (zoom: number, paint: () => void): Run[] => {
  if (zoom >= LIFT_ZOOM) return liftText3(paint);
  paint();
  return [];
};
/** The zoom a Stage will use right now, for painters that run in an effect. */
const stageZoom = (canvas: HTMLCanvasElement) => canvas.clientWidth / NW;
/** Under the picture on a phone, where there is room. */
const underPicture = (zoom: number): CSSProperties => ({ position: "absolute", top: NH * zoom + 10, left: 8, width: NW * zoom - 16, color: "#f3e6d0", fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.4 });

export function PixelBadge({
  look,
  onLook,
  onRole,
  onBack,
}: {
  look: PlayerLook;
  onLook: (next: PlayerLook) => void;
  onRole: (id: RoleId) => void;
  onBack: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState(0);
  const [tick, setTick] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);

  useEffect(() => {
    return watchImages(
      [
        "/art/ui/portraits/portrait-player-smile.png",
        "/art/ui/portraits/portrait-player-smile-noglasses.png",
        "/art/gen/sprites/player_walk4.png",
      ],
      () => setTick((n) => n + 1),
    );
  }, [look.glasses]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const walk = new Image();
    walk.src = "/art/gen/sprites/player_walk4.png";
    const paint = () => {
      if (!walk.complete || walk.naturalWidth < 32) return;
      ctx.imageSmoothingEnabled = false;
      setRuns(paintWith(stageZoom(c), () => paintBadge(ctx, { look, cursor, sprites: tintA6(walk, look) })));
    };
    paint();
    walk.addEventListener("load", paint);
    return () => walk.removeEventListener("load", paint);
  }, [look, cursor, tick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hostOwnsKey("menu", e.code)) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Escape") onBack();
      else if (e.code === "ArrowRight") setCursor((i) => Math.min(3, i + 1));
      else if (e.code === "ArrowLeft") setCursor((i) => Math.max(0, i - 1));
      else if (e.code === "ArrowDown") setCursor((i) => Math.min(3, i + 2));
      else if (e.code === "ArrowUp") setCursor((i) => Math.max(0, i - 2));
      else if (e.code === "Enter" || e.code === "Space") onRole(ROLES[cursor].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cursor, onBack, onRole]);

  return (
    <Stage testId="pixel-badge">
      {(scale) => (
        <>
          <canvas
            ref={canvasRef}
            width={NW}
            height={NH}
            style={{ width: scale.dw, height: scale.dh, imageRendering: "pixelated", display: "block" }}
          />
          <Lettering runs={runs} zoom={scale.zoom} />
          {scale.zoom < LIFT_ZOOM && (
            <div style={underPicture(scale.zoom)} data-testid="badge-list">
              {BADGES.map((r, i) => (
                <button key={r.title} type="button" onClick={() => onRole(ROLES[i].id)} style={{ display: "block", width: "100%", minHeight: 44, marginBottom: 6, padding: "6px 8px", textAlign: "left", background: "#2a1c14", border: "1px solid #c4783a", color: "#f3e6d0", font: "inherit" }}>
                  <span style={{ display: "block", color: "#e0a850" }}>{r.title}</span>
                  {r.line}
                </button>
              ))}
            </div>
          )}
          {HOODS.map((id, i) => (
            <button
              key={id}
              type="button"
              aria-label={"Hoodie " + id}
              style={hit(scale.zoom, 84 + i * 16, 71, 13, 13)}
              onClick={() => onLook({ ...look, hoodie: id })}
            />
          ))}
          {HAIRS.map((id, i) => (
            <button
              key={id}
              type="button"
              aria-label={"Hair " + id}
              style={hit(scale.zoom, 84 + i * 16, 101, 13, 13)}
              onClick={() => onLook({ ...look, hair: id })}
            />
          ))}
          <button
            type="button"
            aria-label="Glasses"
            style={hit(scale.zoom, 84, 122, 70, 12)}
            onClick={() => onLook({ ...look, glasses: !look.glasses })}
          />
          {ROLES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              data-testid={"role-" + r.id}
              aria-label={r.title}
              style={hit(scale.zoom, 176 + (i % 2) * 100, 54 + ((i / 2) | 0) * 60, 96, 56)}
              onClick={() => onRole(r.id)}
            />
          ))}
          <button type="button" aria-label="Back" style={hit(scale.zoom, 16, 184, 54, 14)} onClick={onBack} />
        </>
      )}
    </Stage>
  );
}

/** Their mouth is open on the sounds you'd see it open for (chatter.ts), not for the whole of the line. */
function useTalking() {
  const [open, setOpen] = useState(false);
  useEffect(() => subscribeMouth((m) => setOpen(m === "wide" || m === "round")), []);
  return open;
}

/** Where a spoken line goes: on the panel, or on a phone on its own paper under the picture (phoneY). */
function lineBox(zoom: number, y: number, phoneY: number): CSSProperties {
  const phone = 10 * zoom < 12;
  const fs = phone ? 14 : 8 * zoom;
  const lh = phone ? 20 : 11 * zoom;
  return {
    position: "absolute",
    left: phone ? 8 : 78 * zoom,
    top: (phone ? phoneY : y) * zoom,
    width: phone ? NW * zoom - 16 : 282 * zoom,
    margin: 0,
    pointerEvents: "none",
    ["--intro-fs" as string]: `${fs}px`,
    ["--intro-lh" as string]: `${lh}px`,
    background: phone ? "#f3e6d0" : undefined,
    padding: phone ? "6px 8px" : undefined,
  };
}

export function PixelBeat({
  index,
  exchange,
  beat,
  look,
  onContinue,
  who: whoIn,
  scene: sceneIn,
  name,
  pip,
}: {
  index: number;
  exchange: number;
  beat: IntroBeat;
  look: PlayerLook;
  onContinue: () => void;
  /** A room introduction (content.ts ROOM_INTROS) names its own portrait and scene; the cold open uses the tables. */
  who?: string;
  scene?: string;
  /** The speaker's name as this plant says it (Colt's plant renames Holt). */
  name?: string;
  /** Lit pips in the top bar. None by default: the cold open and the room beats are not a numbered sequence. */
  pip?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const talking = useTalking();
  const [oy, setOy] = useState(() => focusOy(beat.exchanges[exchange]?.focus ?? "0% 0%"));
  const oyRef = useRef(oy);
  const [wipe, setWipe] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);
  const [tick, setTick] = useState(0);
  const ex = beat.exchanges[Math.min(exchange, beat.exchanges.length - 1)];
  const target = focusOy(ex?.focus ?? "0% 0%");
  const you = !!(beat.you || ex?.you);
  const who: string = whoIn ?? BEAT_WHO[index] ?? "player";
  const scene: string = sceneIn ?? BEAT_SCENE[index] ?? "core";
  // The player's own lines carry the player's portrait, so they carry the player's name too. (They used to be
  // labelled with the scene's NPC: "DR. PRIYA SHARMA: Then show me." over the player's face.) The door beat is
  // second-person narration ("Your coat is still on you."), so it has no name in front.
  const speaker = you || who === "player" ? "YOU" : (name ?? NPCS[who as keyof typeof NPCS]?.name ?? who).toUpperCase();
  const line = ex?.line ?? "";

  useEffect(() => {
    const srcs = [
      `/art/intro/scene-${sceneArt(scene)}.png`,
      `/art/ui/portraits/portrait-${artId(who)}-smile.png`,
      `/art/ui/portraits/portrait-${artId(who)}-talk.png`,
      "/art/ui/portraits/portrait-player-smile.png",
      "/art/ui/portraits/portrait-player-talk.png",
      "/art/ui/portraits/portrait-player-smile-noglasses.png",
      "/art/ui/portraits/portrait-player-talk-noglasses.png",
    ];
    return watchImages(srcs, () => setTick((n) => n + 1));
  }, [scene, who, look.glasses]);

  const beatSeen = useRef<number | null>(null);
  useEffect(() => {
    const forced = window.__ccOy;
    if (typeof forced === "number") {
      oyRef.current = forced;
      setOy(forced);
      beatSeen.current = index;
      return;
    }
    const beatChanged = beatSeen.current != null && beatSeen.current !== index;
    beatSeen.current = index;
    if (beatChanged || oyRef.current === target) {
      if (beatChanged) {
        oyRef.current = target;
        setOy(target);
      }
      return;
    }
    let raf = 0;
    const step = () => {
      if (typeof window.__ccOy === "number") return;
      const cur = oyRef.current;
      if (cur === target) return;
      const next = cur < target ? Math.min(target, cur + 2) : Math.max(target, cur - 2);
      oyRef.current = next;
      setOy(next);
      if (next !== target) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [index, target]);

  useEffect(() => {
    const on = () => {
      const n = window.__ccOy;
      if (typeof n === "number") {
        oyRef.current = n;
        setOy(n);
      }
    };
    window.addEventListener("cc-oy", on);
    return () => window.removeEventListener("cc-oy", on);
  }, []);

  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    let step = 0;
    let raf = 0;
    const tickWipe = () => {
      step += 1;
      setWipe(step);
      if (step < 4) raf = requestAnimationFrame(tickWipe);
      else raf = requestAnimationFrame(() => setWipe(0));
    };
    raf = requestAnimationFrame(tickWipe);
    return () => cancelAnimationFrame(raf);
  }, [index]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const run = paintWith(stageZoom(c), () => paintBeat(ctx, {
      scene,
      oy: typeof window.__ccOy === "number" ? window.__ccOy : oy,
      who,
      you,
      look,
      mouth: talking ? "talk" : "smile",
      kicker: beat.kicker,
      title: beat.title,
      pip,
      // Phones tap to continue, so the SPACE hint is dropped there; it would sit under the longer speech lines.
      hint: window.innerWidth >= PHONE_VIEW_W,
    }));
    setRuns(run);
    paintWipe(ctx, wipe);
  }, [scene, oy, who, you, look, talking, beat.kicker, beat.title, index, wipe, tick, pip]);

  return (
    <Stage testId="pixel-beat">
      {(scale) => (
        <>
          <canvas
            ref={canvasRef}
            width={NW}
            height={NH}
            style={{ width: scale.dw, height: scale.dh, imageRendering: "pixelated", display: "block" }}
          />
          {wipe === 0 && <Lettering runs={runs} zoom={scale.zoom} />}
          {/* Starts five rows under the title so a three-row line (name first) ends inside the panel (bottom 208). On a
              phone the line sits on its own paper under the picture, clear of the title. */}
          <div className="intro-line" style={lineBox(scale.zoom, 169, NH + 4)}>
            {/* The speaker's name leads the speech line: same element, same size (12 px minimum), same colour and background. */}
            <Chatter key={index + ":" + exchange + ":" + line} lead={who === "player" ? "" : `${speaker}: `} text={line} voice={you ? "player" : who} className="intro-line" />
          </div>
          <button type="button" aria-label="Continue" data-testid="intro-continue" style={hit(scale.zoom, 0, 0, NW, scale.zoom < LIFT_ZOOM ? NH + 120 : NH)} onClick={onContinue} />
        </>
      )}
    </Stage>
  );
}

export function PixelBrief({
  day,
  kicker,
  title,
  holt,
  items,
  yesterday,
  onWalk,
}: {
  day: number;
  kicker: string;
  title: string;
  holt: string;
  items: string[];
  yesterday: string | null;
  onWalk: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const talking = useTalking();
  const [tick, setTick] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);
  useEffect(() => {
    return watchImages(
      [`/art/intro/scene-${sceneArt("control")}.png`, `/art/ui/portraits/portrait-${artId("holt")}-smile.png`, `/art/ui/portraits/portrait-${artId("holt")}-talk.png`],
      () => setTick((n) => n + 1),
    );
  }, []);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    setRuns(paintWith(stageZoom(c), () => paintBrief(ctx, { day, kicker, title, items, yesterday, mouth: talking ? "talk" : "smile" })));
  }, [day, kicker, title, items, yesterday, talking, tick]);

  return (
    <Stage testId="pixel-brief">
      {(scale) => (
        <>
          <canvas
            ref={canvasRef}
            width={NW}
            height={NH}
            style={{ width: scale.dw, height: scale.dh, imageRendering: "pixelated", display: "block" }}
          />
          <Lettering runs={runs} zoom={scale.zoom} />
          {/* Two rows fit between the title and the list. On a phone the 12 px floor needs three, so the line sits on
              its own paper under the picture. */}
          {scale.zoom >= LIFT_ZOOM && (
            <div className="intro-line" style={lineBox(scale.zoom, 131, 0)}>
              <Chatter key={day + holt} text={holt} voice="holt" className="intro-line" />
            </div>
          )}
          {scale.zoom < LIFT_ZOOM && (
            <div style={underPicture(scale.zoom)} data-testid="brief-list">
              <div className="intro-line" style={{ ...lineBox(scale.zoom, 0, 0), position: "static", width: "auto" }}>
                <Chatter key={day + holt} text={holt} voice="holt" className="intro-line" />
              </div>
              <ul style={{ margin: "10px 0 0", padding: 0, listStyle: "none" }}>
                {[...(yesterday ? [yesterday] : []), ...items].map((t) => (
                  <li key={t} style={{ marginBottom: 6 }}>
                    □ {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" data-testid="brief-walk" aria-label="Walk in" style={hit(scale.zoom, 270, 186, 90, 22)} onClick={onWalk} />
        </>
      )}
    </Stage>
  );
}

export function CastFace({ id, zoom = 4, live = false }: { id: string; zoom?: number; live?: boolean }) {
  // The crew have mood faces now (AnimeFace.tsx); still at this size, the even face. You keep the A-series face.
  if (hasAnimeFace(id)) return <AnimeFace id={id} size={zoom >= 2 ? 48 * zoom : FACE_SIZE} />;
  return <CastFaceA id={id} zoom={zoom} live={live} />;
}

function CastFaceA({ id, zoom = 4, live = false }: { id: string; zoom?: number; live?: boolean }) {
  const talking = useTalking();
  const mouth = live && talking ? "talk" : "smile";
  const src = `/art/ui/portraits/portrait-${artId(id)}-${mouth}.png`;
  const px = 48 * zoom;
  return (
    <img
      src={src}
      alt=""
      width={48}
      height={48}
      className="shrink-0 self-start"
      style={{ width: px, height: px, imageRendering: "pixelated" }}
    />
  );
}
