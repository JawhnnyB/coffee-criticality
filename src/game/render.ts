import { applyWorldPostFx, postFxOn, type Light } from "./postfx";
import { ROOMS, residueKey, type ResidueHow, type RoomId } from "./content";
import { boardFace } from "./boardMark";
import { paintNewFloor } from "./aftermath/rope";
import { laptopOpen, marksHere, paintLocks, paintMark, ropesHere } from "./flow/world";
import { LOOKS, PAL, drawChibi, drawEmote, drawSpeaking, headRoom, pix, steam } from "./pixel";
import { maintenanceSteamOn } from "./steamRule";
import { partOf } from "./calendar";
import { A6_ROOMS } from "./roomArt";
import { ROOM_LIGHT, drawCafeBack, drawCafeDust, drawCafeLights, drawCafeRecord, drawCafeSteam } from "./cafeLife";
import { drawBreakLife, drawControlLife, drawCorridorLife, drawEngineeringLife, drawLakeGlass, drawLotLake, drawLotLife, drawTowerSteam, drawMaintenanceLife, drawParlorLife, drawReactorLife } from "./roomLife";
import { daylightAt, mixHex, skyMinutes, skyOverridden, sunAt } from "./daylight";
import { isRevealing, mouthNow } from "./chatter";
import { nodding, standing, stepAt, strideOf, sunShadow, walking } from "./gait";
import { SEASON_PA } from "./region";
import { prefersReducedMotion } from "./reducedMotion";
import { ROOM_ATLAS, type AtlasStamp } from "./roomAtlas";
import { HALL_PIPES, drawHallReactor, drawLaggedPipe, drawLotRoof, drawMimic, type HallState } from "./hallPlant";
import { PLANTS, cherenkov, siteKind, sitePower } from "./plantLoops";
import { readFace } from "./siteFace";
import { worldZoom } from "./artScale";
import { SEASON_INFO, seasonOrDefault } from "./parlorOS";
import { npcsHere, type GameState } from "./sim";
import { shakeOn } from "./frameRate";

const artCache = new Map<string, HTMLImageElement>();
let camX = 0;
let camY = 0;
let lastRoom: RoomId | null = null;
let buf: HTMLCanvasElement | null = null;
let playerBox = { x: 0, y: 0, w: 0, h: 0 };

/** Where the player was drawn last frame, in the world canvas's CSS pixels. The HUD fades when it covers them. */
export function playerOnScreen() {
  return playerBox;
}

function warm(src: string) {
  let im = artCache.get(src);
  if (!im) {
    im = new Image();
    im.crossOrigin = "anonymous";
    im.src = src;
    artCache.set(src, im);
  }
  return im;
}

function img(src: string) {
  const im = warm(src);
  return im.complete && im.naturalWidth > 0 ? im : null;
}

const WALKERS = ["player", "mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];

/** Start atlas and walk-sheet loads. Call when a door fade begins so the next room is ready. */
export function preloadRoomArt(roomId?: string) {
  const ids = roomId && ROOM_ATLAS[roomId] ? [roomId] : Object.keys(ROOM_ATLAS);
  for (const id of ids) {
    warm(ROOM_ATLAS[id].src);
    const lit = ROOM_LIGHT[id];
    if (lit) for (const src of [lit.shade, lit.lamps, lit.window]) warm(src);
  }
  for (const who of [...WALKERS, "colt"]) { warm(`/art/gen/sprites/${who}_walk4.png`); warm(`/art/gen/sprites/${who}_move.png`); }
}

function getBuf(w: number, h: number) {
  if (!buf) buf = document.createElement("canvas");
  if (buf.width !== w || buf.height !== h) {
    buf.width = w;
    buf.height = h;
  }
  return buf;
}

function lampPool(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  ctx.fillStyle = "rgba(255,226,160,0.22)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blitStamp(ctx: CanvasRenderingContext2D, atlas: CanvasImageSource, st: AtlasStamp) {
  ctx.drawImage(atlas, st.sx, st.sy, st.sw, st.sh, st.x, st.y, st.sw, st.sh);
}

/** How much of the room's light is its own, not the sky's. */
const LIGHTS_ON: Record<string, number> = { corridor: 0.72, control: 0.6, engineering: 0.62, breakroom: 0.62 };
const HALL_WATER = "#8fd0ff";
/** The halls: how dark they are, and what lights them besides the lamps (x, y, how wide, how deep, colour, how much). */
const HALL_LIGHT: Record<string, { tone: string; pools: [number, number, number, number, string, number][] }> = {
  reactor: { tone: "#a2aab4", pools: [[184, 108, 124, 88, HALL_WATER, 0.5], [184, 36, 150, 40, "#fff0d4", 0.26], [320, 190, 84, 54, "#fff0d4", 0.26], [60, 190, 90, 58, "#fff0d4", 0.24], [190, 200, 120, 50, "#fff0d4", 0.18]] },
  maintenance: { tone: "#aeaaa0", pools: [[120, 60, 130, 56, "#ffeccc", 0.26], [150, 176, 130, 70, "#ffeccc", 0.28], [292, 130, 90, 74, "#ffeccc", 0.2]] },
};
/** How far up the room has gone, on a phone, to clear the talk box. In screen pixels. */
let lift = 0;
let lotLit: HTMLCanvasElement | null = null;
/** The windows of the buildings round the lot, with the light on inside. The panes are found on the art, once. */
function lotWindows(atlas: CanvasImageSource, stamps: AtlasStamp[], w: number, h: number): HTMLCanvasElement | null {
  if (lotLit) return lotLit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const p = c.getContext("2d", { willReadFrequently: true });
  if (!p) return null;
  for (const st of stamps) if (st.kind === "roof") blitStamp(p, atlas, st);
  const im = p.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const pane = (d[i] === 168 && d[i + 1] === 208 && d[i + 2] === 200) || (d[i] === 216 && d[i + 1] === 236 && d[i + 2] === 223);
    d[i] = 255; d[i + 1] = 196; d[i + 2] = 104; d[i + 3] = pane ? 255 : 0;
  }
  p.putImageData(im, 0, 0);
  lotLit = c;
  return c;
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  s: GameState,
  viewW: number,
  viewH: number,
  now: number,
  _dt = 1 / 60,
) {
  pix(ctx);
  const room = ROOMS[s.room];
  const zoom = worldZoom(viewW, viewH, room.w, room.h);
  const bw = Math.max(1, Math.min(room.w, Math.ceil(viewW / zoom)));
  const bh = Math.max(1, Math.min(room.h, Math.ceil(viewH / zoom)));
  const off = getBuf(bw, bh);
  const g = off.getContext("2d");
  if (!g) return;
  pix(g);

  const allowShake = shakeOn() && s.shake > 0;
  const shakeX = allowShake ? Math.round(Math.sin(now * 48) * 2 * s.shake) : 0;
  const shakeY = allowShake ? Math.round(Math.cos(now * 41) * 2 * s.shake) : 0;
  // Who you're talking to, if they're in the room. The talk box takes the bottom of the screen, so the two of you go in
  // the top of it, even if that means seeing past the end of the floor.
  const other = s.mode === "dialogue" && s.talkNpc ? npcsHere(s).find((n) => n.id === s.talkNpc) : undefined;
  let targetX = s.x;
  let targetY = s.y - 6;
  if (room.w > bw) targetX = Math.max(bw / 2, Math.min(room.w - bw / 2, s.x));
  else targetX = room.w / 2;
  if (room.h > bh) targetY = Math.max(bh / 2, Math.min(room.h - bh / 2, s.y - 6));
  else targetY = room.h / 2;
  // Outdoors you look a little ahead of you, up the lake shore, where the towers are.
  if (s.room === "gate" && !other) targetY = Math.max(bh / 2, targetY - Math.round(bh * 0.11));
  // On a phone held upright the whole room fits, so the room itself goes up (below, `lift`).
  const upright = viewH > viewW;
  if (other) {
    if (room.w > bw) targetX = Math.max(bw / 2, Math.min(room.w - bw / 2, (s.x + other.x) / 2));
    // Just enough for your feet to clear the box. It went a good deal further, and in a room near its bottom wall that
    // left a third of the screen black.
    if (!upright) targetY = Math.max(targetY, Math.max(s.y, other.y) + 8 - Math.round(bh * 0.08));
  }
  targetX += shakeX;
  targetY += shakeY;

  if (lastRoom !== s.room) {
    camX = targetX;
    camY = targetY;
    lastRoom = s.room;
  } else {
    // The same glide at any frame rate. At 60 frames a second this is the old 0.28 a frame.
    const ease = 1 - Math.pow(0.72, Math.max(0, Math.min(0.1, _dt)) * 60);
    camX += (targetX - camX) * ease;
    camY += (targetY - camY) * ease;
  }

  g.fillStyle = PAL.ink;
  g.fillRect(0, 0, bw, bh);
  g.save();
  g.translate(Math.round(bw / 2 - camX), Math.round(bh / 2 - camY));

  const a6Room = A6_ROOMS.has(room.id);
  const spec = a6Room ? ROOM_ATLAS[room.id] : undefined;
  const atlas = spec ? img(spec.src) : null;
  const usingA6 = !!(spec && atlas);
  if (usingA6 && atlas && spec) {
    g.drawImage(atlas, 0, 0, room.w, room.h, 0, 0, room.w, room.h);
    for (const st of spec.stamps) {
      if (st.kind !== "rug") continue;
      blitStamp(g, atlas, st);
    }
    if (s.room === "corridor") drawHallRunner(g, room.w, room.h);
    if (s.room === "engineering") paintNewFloor(g, room.w, room.muralH);
    // Rooms with painted light (cafeLife.ts ROOM_LIGHT) carry their own lamp pools.
    for (const p of room.props) {
      if (p.kind !== "lamp" || ROOM_LIGHT[room.id]) continue;
      lampPool(g, p.rect.x + p.rect.w / 2, p.rect.y + p.rect.h);
    }
    if (s.room === "cafe") drawCafeBack(g, now, skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]), prefersReducedMotion());
  }

  fillEdge(g, room);

  // The card reader's on the wall and the light from the hall is on the floor, so they're under everybody. Painted
  // last, they went across your head in every doorway (the owner's note, 26 Dec).
  paintLocks(g, s.room, now, prefersReducedMotion());

  // Everything else goes back to front by where it meets the floor. Nothing is painted after this that isn't light,
  // the E key or a speech bubble: whatever is painted after you is painted on you.
  const drawables: { y: number; draw: () => void }[] = [];
  for (const p of room.props) if (p.kind === "laptop") drawables.push({ y: footUnder(room, p.rect), draw: () => (laptopOpen() ? drawLaptop : drawLaptopShut)(g, p.rect.x, p.rect.y) });
  for (const m of marksHere()) drawables.push({ y: m.foot + 0.5, draw: () => paintMark(g, m, now, prefersReducedMotion()) });

  if (usingA6 && atlas && spec) {
    // The reactor hall draws its vessel and its two main pipes for the site's reactor type.
    const hall = s.room === "reactor";
    // In the lot, the reactor building is the one for the reactor you have.
    const dome = `dome-${siteKind(s.plant)}`;
    const HALL_REDRAWN = new Set(["core", "pipe_run", "pipe_corner", "pipe_v"]);
    for (const st of spec.stamps) {
      if (st.kind === "rug") continue;
      if (hall && HALL_REDRAWN.has(st.kind)) continue;
      if (st.kind.startsWith("dome-") && st.kind !== dome) continue;
      drawables.push({
        y: st.foot,
        draw: () => blitStamp(g, atlas, st),
      });
    }
    if (hall) {
      const kind = siteKind(s.plant);
      const power = sitePower(s.run);
      const ran = s.run.history.length > 0 || s.run.powerPct > 0;
      const level = s.run.scram ? 0.08 : power;
      const face = readFace();
      const st: HallState = {
        kind,
        glow: cherenkov(PLANTS[kind], level > 0.02) ? level : 0,
        flow: (ran ? Math.max(0, s.run.flowPct / 100) : 1) * face.flowMul,
        hot: level > 0.02,
        tubeMark: face.tubeMark,
      };
      const t = now;
      const pipes = HALL_PIPES[kind];
      // Out of the vessel to the right and down the wall; back in from the left, past valve 14.
      drawables.push({ y: 112, draw: () => drawLaggedPipe(g, 224, 99, 62, 10, pipes.out, 1, st.flow, t) });
      drawables.push({ y: 176, draw: () => drawLaggedPipe(g, 275, 104, 10, 72, pipes.out, 1, st.flow, t) });
      drawables.push({ y: 128, draw: () => drawLaggedPipe(g, 96, 115, 50, 10, pipes.back, 1, st.flow, t) });
      drawables.push({ y: 144, draw: () => drawHallReactor(g, { x: 144, y: 64, w: 81, h: 83 }, st, t) });
    }
    if (s.room === "gate") {
      const kind = siteKind(s.plant);
      const running = !s.run.scram && sitePower(s.run) > 0.02;
      // Molten salt has no dome: it has air coolers along the roof, and they turn.
      if (kind === "msr") drawables.push({ y: 192.5, draw: () => drawLotRoof(g, { x: 1252, y: 98, w: 184, h: 32 }, running, now) });
      drawables.push({ y: 161, draw: () => drawTowerSteam(g, now, prefersReducedMotion(), running || !s.run.history.length) });
    }
    if (s.room === "control") {
      const kind = siteKind(s.plant);
      const level = s.run.scram ? 0.08 : sitePower(s.run);
      const ran = s.run.history.length > 0 || s.run.powerPct > 0;
      const face = readFace();
      const st: HallState = {
        kind,
        glow: cherenkov(PLANTS[kind], level > 0.02) ? level : 0,
        flow: (ran ? Math.max(0, s.run.flowPct / 100) : 1) * face.flowMul,
        hot: level > 0.02,
        tubeMark: face.tubeMark,
      };
      // Wall panel left of the hall window. Not on the glass, and not on the paper sign.
      drawables.push({ y: 30, draw: () => drawMimic(g, { x: 64, y: 6, w: 40, h: 22 }, PLANTS[kind], st, now) });
    }
    if (s.room === "control") {
      const board = room.props.find((p) => p.kind === "board");
      drawBoardA(g, board?.rect ?? { x: 64, y: 16, w: 80, h: 32 }, s.day, dayMark(s), now);
      drawables.push({
        y: 65,
        draw: () => drawPaperLog(g, s.day, dayMark(s)),
      });
      drawables.push({ y: 102, draw: () => drawLogStand(g) });
      drawables.push({
        y: 129,
        draw: () => drawControlLife(g, now, prefersReducedMotion(), !boardFace(s.day, dayMark(s)).leaf),
      });
    }
    if (s.room === "cafe") {
      drawables.push({ y: 144.4, draw: () => drawCafeSteam(g, now, prefersReducedMotion()) });
      drawables.push({ y: 240.4, draw: () => drawCafeRecord(g, now, prefersReducedMotion()) });
    }
    if (s.room === "corridor") {
      drawables.push({ y: 50, draw: () => drawCorridorLife(g, now, skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]), prefersReducedMotion()) });
    }
    if (s.room === "engineering") {
      const still = prefersReducedMotion();
      const minutes = skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]);
      drawables.push({ y: 20, draw: () => drawLakeGlass(g, { x: 56, y: 12, w: 68, h: 18 }, minutes, now, still) });
      drawables.push({ y: 144.5, draw: () => drawEngineeringLife(g, now, still) });
    }
    if (s.room === "breakroom") {
      const still = prefersReducedMotion();
      const minutes = skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]);
      drawables.push({ y: 20, draw: () => drawLakeGlass(g, { x: 100, y: 12, w: 60, h: 16 }, minutes, now, still) });
      drawables.push({ y: 128.5, draw: () => drawBreakLife(g, now, still) });
    }
    if (s.room === "parlor") {
      const still = prefersReducedMotion();
      drawables.push({ y: 113, draw: () => drawParlorLife(g, now, still, "top") });
      drawables.push({ y: 193, draw: () => drawParlorLife(g, now, still, "bottom") });
    }
    if (s.room === "maintenance") {
      drawables.push({ y: 60.1, draw: () => drawMaintenanceLife(g, now, prefersReducedMotion()) });
    }
    if (s.room === "reactor") {
      drawables.push({ y: 65, draw: () => drawReactorLife(g, now, prefersReducedMotion()) });
    }
    if (s.room === "gate") {
      drawables.push({ y: 66, draw: () => drawLotLake(g, now, prefersReducedMotion()) });
      drawables.push({ y: 331, draw: () => drawLotLife(g, now, prefersReducedMotion()) });
    }
  }

  // Out in the lot the sun is on everybody.
  const calm = prefersReducedMotion(), sun = s.room === "gate" ? sunShadow(sunAt(skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]))) : null;
  const cast = (x: number, y: number) => {
    if (!sun) return;
    g.fillStyle = `rgba(42,22,16,${sun.dark})`;
    g.beginPath();
    for (let i = 0; i <= 8; i++) { const cx = Math.round(x + (sun.dx * i) / 8), cy = Math.round(y - 1 + (sun.dy * i) / 8), r = 5.5 - i * 0.15; g.moveTo(cx + r, cy); g.ellipse(cx, cy, r, 2, 0, 0, Math.PI * 2); }
    g.fill();
  };
  for (const n of npcsHere(s)) {
    drawables.push({
      y: n.y,
      draw: () => {
        const talking = other?.id === n.id && isRevealing() && !calm, facing = n.facing, step = strideOf(n.id, s.room, n.x, n.y, now);
        cast(n.x, n.y);
        // Talking moves your head: down a pixel on the open sounds.
        drawChibi(g, n.x, n.y, LOOKS[n.id], facing, n.phase, n.moving, false, n.id, undefined, false, step === null ? (talking && mouthNow() !== "shut" && mouthNow() !== "half" ? nodding(facing) : standing(n.id, facing, now, calm)) : walking(facing, step));
        if (other?.id === n.id) drawSpeaking(g, n.x, n.y, now, n.id, talking);
        // Not when it would hang on your face, because you're standing right behind them.
        else if (n.emote && !other && !(s.y < n.y && s.y > n.y - 64 && Math.abs(s.x - n.x) < 16)) drawEmote(g, n.x, n.y, n.emote, now, n.id);
      },
    });
  }
  drawables.push({
    y: s.y,
    draw: () => {
      cast(s.x, s.y);
      // You look at whoever's talking to you.
      const dx = other ? other.x - s.x : 0, dy = other ? other.y - s.y : 0, face = !other || s.sitting ? s.facing : Math.abs(dx) > Math.abs(dy) * 0.6 ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
      drawChibi(g, s.x, s.y, LOOKS.player, face, s.walkPhase, s.moving && !s.sitting, true, "player", s.playerLook, s.sitting, s.moving ? walking(face, stepAt(s.walkPhase)) : standing("player", face, now, calm));
    },
  });

  if (s.room === "maintenance" && maintenanceSteamOn(s.day, s.residue.valve, partOf(s.flags))) {
    const valve = room.props.find((p) => p.kind === "valve")?.rect ?? { x: 120, y: 120, w: 0, h: 0 };
    drawables.push({ y: valve.y + valve.h + 0.5, draw: () => steam(g, valve.x + Math.round(valve.w / 2), valve.y, now, true) });
  }
  for (const r of ropesHere(s.room)) drawables.push({ y: r.strip.base, draw: () => r.draw(g, now, prefersReducedMotion()) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  if (usingA6 && s.room === "cafe") drawCafeDust(g, now, prefersReducedMotion(), skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]));
  const painted = usingA6 ? ROOM_LIGHT[room.id] : undefined;
  if (painted) {
    // Light that falls on people too, in room pixels, by the hour (daylight.ts). First a light map, multiplied over
    // the room: the hour's ambient everywhere but the window, plus the lamps' warm light and the light through the
    // window added on top, so after dark the lamp pools stay warm and bright while the rest goes blue. Then a gentle
    // glow screened over it, which is all the light there is to see by day.
    const sky = daylightAt(skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]));
    // The plant works round the clock and has its lights on, so inside it the hour only tints the room. On the walk in
    // to a night watch they're down.
    const day = skyOverridden() ? sky : { ...sky, ambient: mixHex(sky.ambient, "#ffffff", LIGHTS_ON[room.id] ?? 0) };
    const shade = img(painted.shade);
    const lamps = img(painted.lamps);
    const glow = img(painted.window);
    const tinted = glow ? tintedMask(glow, day.outside) : null;
    const gl = painted.glass;
    const lm = lightBuffer(room.w, room.h);
    if (lm) {
      lm.globalCompositeOperation = "source-over";
      lm.globalAlpha = 1;
      lm.fillStyle = day.ambient;
      lm.fillRect(0, 0, room.w, room.h);
      lm.fillStyle = "#ffffff";
      lm.fillRect(gl.x, gl.y, gl.w, gl.h);
      lm.fillStyle = day.ambient;
      for (const r of painted.inside) lm.fillRect(r.x, r.y, r.w, r.h);
      lm.globalCompositeOperation = "lighter";
      if (lamps) {
        // The lamp mask is drawn soft for the glow; as light on the room it counts three times over.
        lm.globalAlpha = Math.min(1, day.lamps);
        for (let k = 0; k < 3; k++) lm.drawImage(lamps, 0, 0);
      }
      if (tinted) {
        lm.globalAlpha = day.outsideStrength;
        lm.drawImage(tinted, 0, 0);
      }
    }
    g.save();
    g.globalCompositeOperation = "multiply";
    if (shade) g.drawImage(shade, 0, 0);
    if (lm) g.drawImage(lm.canvas, 0, 0);
    g.globalCompositeOperation = "screen";
    if (lamps) {
      g.globalAlpha = 0.25 + 0.35 * day.lamps;
      g.drawImage(lamps, 0, 0);
    }
    if (tinted) {
      g.globalAlpha = day.outsideStrength * 0.8;
      g.drawImage(tinted, 0, 0);
    }
    g.restore();
    if (s.room === "cafe") drawCafeLights(g, now, skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]), prefersReducedMotion());
  } else if (!skyOverridden() && HALL_LIGHT[s.room]) {
    // The two big halls have no painted light. They're high and half dark, with a pool under each lamp, and in the
    // reactor hall the water lights the floor round it.
    const hall = HALL_LIGHT[s.room], sky = daylightAt(skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)])), lm = lightBuffer(room.w, room.h);
    if (lm) {
      lm.globalCompositeOperation = "source-over";
      lm.globalAlpha = 1;
      lm.fillStyle = mixHex(mixHex(sky.ambient, "#ffffff", 0.7), hall.tone, 0.75);
      lm.fillRect(0, 0, room.w, room.h);
      lm.globalCompositeOperation = "lighter";
      const pool = (x: number, y: number, rx: number, ry: number, c: string, k: number) => { for (let i = 0; i < 9; i++) { const q = 1 - i * 0.105; lm.globalAlpha = k / 9; lm.fillStyle = c; lm.beginPath(); lm.ellipse(x, y, rx * q, ry * q, 0, 0, Math.PI * 2); lm.fill(); } };
      for (const p of room.props) if (p.kind === "lamp") pool(p.rect.x + p.rect.w / 2, p.rect.y + p.rect.h + 6, 78, 50, "#ffe2b0", 0.5);
      for (const [x, y, rx, ry, c, k] of hall.pools) pool(x, y, rx, ry, c, k * (c === HALL_WATER ? (s.run.scram ? 0.25 : 1) * (calm ? 1 : 0.94 + 0.06 * Math.sin(now * 1.7)) : 1));
      g.save();
      g.globalCompositeOperation = "multiply";
      g.drawImage(lm.canvas, 0, 0);
      g.restore();
    }
  } else if (skyOverridden() || s.room === "gate") {
    // Rooms without painted light, at night (the walk in to a night watch): the hour's ambient over everything,
    // then warm pools round their lamps, in stepped rings. Out in the lot it's always the hour it is: gray blue
    // before the sun is up, gold when it's low, and the lamps and windows on when it's dark enough to want them.
    const day = daylightAt(skyMinutes(s.minutes, SEASON_PA[seasonOrDefault(s.setup.season)]));
    g.save();
    g.globalCompositeOperation = "multiply";
    g.fillStyle = day.ambient;
    g.fillRect(0, 0, room.w, room.h);
    g.globalCompositeOperation = "lighter";
    const dark = s.room === "gate" ? Math.max(0, Math.min(1, (day.lamps - 0.5) / 0.4)) : day.lamps;
    if (s.room === "gate" && spec && atlas && dark > 0) {
      const lit = lotWindows(atlas, spec.stamps, room.w, room.h), vx = Math.max(0, Math.round(camX - bw / 2)), vy = Math.max(0, Math.round(camY - bh / 2));
      const vw = Math.min(room.w - vx, bw + 1), vh = Math.min(room.h - vy, bh + 1);
      g.globalAlpha = dark * 0.85;
      if (lit) g.drawImage(lit, vx, vy, vw, vh, vx, vy, vw, vh);
    }
    for (const p of room.props) {
      if (!/lamp/.test(p.kind)) continue;
      const cx = p.rect.x + p.rect.w / 2;
      const cy = p.rect.y + p.rect.h;
      for (const [rx, ry, a] of [[44, 16, 0.12], [30, 11, 0.16], [17, 6, 0.22]] as const) {
        g.globalAlpha = a * dark;
        g.fillStyle = "#ffcf80";
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 0.5 * dark;
      g.fillStyle = "#fff0c0";
      g.fillRect(Math.round(cx) - 2, Math.round(p.rect.y) - 2, 4, 3);
    }
    g.restore();
  }
  drawUseKey(g, s, room, now);
  if (usingA6) {
    g.fillStyle = "#3b2318";
    g.fillRect(0, 0, 1, room.h);
    g.fillRect(room.w - 1, 0, 1, room.h);
    g.fillRect(0, room.h - 1, room.w, 1);
    if (room.id === "gate") g.fillRect(0, 0, room.w, 1);
  }

  g.restore();

  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 0, viewW, viewH);
  pix(ctx);
  const dw = bw * zoom;
  const dh = bh * zoom;
  const ox = Math.floor((viewW - dw) / 2);
  const feet = other ? (Math.max(s.y, other.y) + Math.round(bh / 2 - camY)) * zoom : 0;
  const want = other && upright ? Math.min(0, viewH * 0.29 - feet - Math.floor((viewH - dh) / 2)) : 0;
  lift = calm ? want : lift + (want - lift) * (1 - Math.pow(0.8, Math.max(0, Math.min(0.1, _dt)) * 60));
  const oy = Math.floor((viewH - dh) / 2 + lift);
  ctx.drawImage(off, 0, 0, bw, bh, ox, oy, dw, dh);
  {
    const tx = Math.round(bw / 2 - camX);
    const ty = Math.round(bh / 2 - camY);
    playerBox = { x: ox + (s.x - 11 + tx) * zoom, y: oy + (s.y - 44 + ty) * zoom, w: 22 * zoom, h: 46 * zoom };
  }

  if (postFxOn()) {
    const tx = Math.round(bw / 2 - camX);
    const ty = Math.round(bh / 2 - camY);
    const toScreenX = (wx: number) => ox + (wx + tx) * zoom;
    const toScreenY = (wy: number) => oy + (wy + ty) * zoom;
    const lights: Light[] = [];
    for (const p of room.props) {
      if (p.kind !== "lamp") continue;
      lights.push({
        x: toScreenX(p.rect.x + p.rect.w / 2),
        y: toScreenY(p.rect.y + p.rect.h / 2),
        r: 70 * zoom,
        color: "rgba(255,206,140,0.9)",
        strength: 0.55,
      });
    }
    for (const win of room.windows ?? []) {
      lights.push({
        x: toScreenX(win.rect.x + win.rect.w / 2),
        y: toScreenY(win.rect.y + win.rect.h),
        r: 90 * zoom,
        color: "rgba(170,210,255,0.8)",
        strength: 0.25,
      });
    }
    applyWorldPostFx(ctx, { x: ox, y: oy, w: dw, h: dh }, lights);
  }

  // Rooms with painted light, and the lot, do their own time of day (daylight.ts); the rest take the period tint.
  if (s.period !== "midday" && s.room !== "gate" && !HALL_LIGHT[s.room] && !(usingA6 && ROOM_LIGHT[room.id])) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = s.period === "morning" ? "#fff2dc" : "#f0c8a0";
    ctx.fillRect(ox, oy, dw, dh);
    ctx.restore();
  }
  // Lot scenes take the season's tint on the same path as the day tint. Rooms are not repainted.
  if (room.id === "gate") {
    ctx.fillStyle = SEASON_INFO[seasonOrDefault(s.setup.season)].lotTint;
    ctx.fillRect(ox, oy, dw, dh);
  }

  if (s.fade > 0 && !s.mapHop) {
    ctx.fillStyle = `rgba(22,17,13,${Math.min(1, s.fade)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

/**
 * A small E key over whatever E would use: the person's head, or the top of the thing. The words stay in the
 * chip at the bottom of the screen; this says where, so the player does not have to look away from the room.
 */
/** Where the furniture under a thing on a table meets the floor. */
function footUnder(room: (typeof ROOMS)[RoomId], r: { x: number; y: number; w: number; h: number }) {
  let foot = r.y + r.h;
  for (const p of room.props) if (p.kind !== "laptop" && p.block !== false && r.x + r.w / 2 > p.rect.x && r.x + r.w / 2 < p.rect.x + p.rect.w && p.rect.y <= r.y + r.h && p.rect.y + p.rect.h > r.y) foot = Math.max(foot, p.rect.y + p.rect.h);
  return foot + 0.5;
}

function drawUseKey(g: CanvasRenderingContext2D, s: GameState, room: (typeof ROOMS)[RoomId], now: number) {
  if (s.mode !== "play" || s.sitting || !s.nearId || s.nearId === "stand") return;
  let x: number;
  let y: number;
  const npc = s.nearNpc ? npcsHere(s).find((n) => n.id === s.nearNpc) : undefined;
  const it = npc ? undefined : room.interacts.find((r) => r.id === s.nearId);
  if (npc) {
    x = npc.x;
    y = npc.y - 50;
  } else if (it) {
    x = it.rect.x + it.rect.w / 2;
    y = it.rect.y - 13;
  } else return;
  // It belongs over the thing. If you're standing in the way it goes over your head instead of on your face, and under
  // a wall, where there's no room over your head, beside it.
  const tall = headRoom("player") + 2;
  if (Math.abs(x - s.x) < 14 && y + 10 > s.y - tall && y < s.y) {
    x = s.x;
    y = s.y - tall - 11;
    if (y < 2) { y = Math.max(2, s.y - tall + 4); x = s.x + (s.x > room.w - 40 ? -18 : 18); }
  }
  const bob = prefersReducedMotion() ? 0 : Math.round(Math.sin(now * 5));
  const left = Math.round(Math.max(1, Math.min(room.w - 10, x - 4.5)));
  const top = Math.round(Math.max(1, Math.min(room.h - 11, y))) + bob;
  g.fillStyle = "#3b2318";
  g.fillRect(left, top, 9, 10);
  g.fillStyle = "#f3e6d0";
  g.fillRect(left + 1, top + 1, 7, 7);
  g.fillStyle = "#c9a882";
  g.fillRect(left + 1, top + 8, 7, 1);
  paintGlyphs(g, "E", left + 3, top + 2, "#3b2318", 1);
}

/** A pixel laptop, open, on the cafe counter. Palette only. Its position is the laptop prop's corner. */
function drawLaptop(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = PAL.steelD;
  g.fillRect(x + 4, y + 9, 22, 2);
  g.fillStyle = PAL.steel;
  g.fillRect(x + 5, y + 2, 20, 8);
  g.fillStyle = PAL.leafL;
  g.fillRect(x + 7, y + 4, 16, 4);
  g.fillStyle = PAL.ink;
  g.fillRect(x + 8, y + 5, 6, 1);
  g.fillRect(x + 8, y + 7, 10, 1);
}

/** The night log, open on a stand between the board and the console. */
function drawLogStand(g: CanvasRenderingContext2D) {
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  box(182, 100, 20, 3, "rgba(42,22,16,0.32)");
  box(189, 86, 6, 15, PAL.outline);
  box(190, 86, 4, 14, PAL.wood);
  box(190, 86, 1, 14, PAL.woodL);
  box(185, 99, 14, 3, PAL.outline);
  box(186, 99, 12, 2, PAL.woodMid);
  box(181, 74, 22, 14, PAL.outline);
  box(182, 75, 20, 12, PAL.wood);
  box(183, 74, 18, 11, PAL.outline);
  box(184, 75, 8, 9, PAL.cream);
  box(192, 75, 8, 9, PAL.creamD);
  for (let i = 0; i < 3; i++) {
    box(185, 77 + i * 2, 5, 1, PAL.ash);
    box(194, 77 + i * 2, 5, 1, PAL.ash);
  }
  box(197, 82, 2, 1, "#8a3a32");
}

/** Mabel's laptop with the lid down, and her kettle sticker on it. It opens last (deskLock.ts). */
function drawLaptopShut(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = PAL.outline;
  g.fillRect(x + 4, y + 5, 22, 7);
  g.fillStyle = PAL.steel;
  g.fillRect(x + 5, y + 6, 20, 4);
  g.fillStyle = PAL.steelL;
  g.fillRect(x + 5, y + 6, 20, 1);
  g.fillStyle = PAL.steelD;
  g.fillRect(x + 5, y + 10, 20, 1);
  g.fillStyle = PAL.copperL;
  g.fillRect(x + 13, y + 7, 4, 3);
  g.fillStyle = PAL.copper;
  g.fillRect(x + 17, y + 8, 1, 1);
}

function fillEdge(ctx: CanvasRenderingContext2D, room: (typeof ROOMS)[RoomId]) {
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(-8, -8, room.w + 16, 8);
  ctx.fillRect(-8, room.h, room.w + 16, 8);
  ctx.fillRect(-8, 0, 8, room.h);
  ctx.fillRect(room.w, 0, 8, room.h);
}

/** 3×5 bitmap glyphs. Canvas fillText at 5px antialiases, then the integer zoom turns it to mush. */
const GLYPH: Record<string, string[]> = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"],
  J: ["001", "001", "001", "101", "010"],
  K: ["101", "110", "100", "110", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["110", "101", "101", "101", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  Q: ["010", "101", "101", "011", "001"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "011"],
  V: ["101", "101", "101", "010", "010"],
  W: ["101", "101", "111", "111", "101"],
  X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
  Z: ["111", "001", "010", "100", "111"],
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["110", "001", "010", "100", "111"],
  "3": ["110", "001", "110", "001", "110"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "110", "001", "110"],
  "6": ["011", "100", "110", "101", "011"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "110"],
  "-": ["000", "000", "111", "000", "000"],
  ".": ["000", "000", "000", "000", "010"],
  "/": ["001", "001", "010", "100", "100"],
  ":": ["000", "010", "000", "010", "000"],
  "!": ["010", "010", "010", "000", "010"],
  "=": ["000", "111", "000", "111", "000"],
  "·": ["000", "000", "010", "000", "000"],
  " ": ["000", "000", "000", "000", "000"],
};

/** One strip of carpet: ink edge, cream border, body, and a lighter line inside each long edge. */
function runnerStrip(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, along: "x" | "y") {
  g.fillStyle = PAL.outline;
  g.fillRect(x, y, w, h);
  g.fillStyle = PAL.cream;
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = PAL.badD;
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle = PAL.bad;
  if (along === "x") {
    g.fillRect(x + 3, y + 5, w - 6, 1);
    g.fillRect(x + 3, y + h - 6, w - 6, 1);
  } else {
    g.fillRect(x + 5, y + 3, 1, h - 6);
    g.fillRect(x + w - 6, y + 3, 1, h - 6);
  }
}

/**
 * The corridor is the hub of Unit 1 and its floor was bare. A carpet runner joins the four doors.
 * It is floor decoration only: nothing blocks, and nothing in content.ts changes.
 */
function drawHallRunner(g: CanvasRenderingContext2D, roomW: number, roomH: number) {
  const band = 28;
  const midY = Math.round(roomH / 2);
  const midX = Math.round(roomW / 2);
  runnerStrip(g, midX - band / 2, 69, band, roomH - 69 - 25, "y");
  runnerStrip(g, 8, midY - band / 2, roomW - 16, band, "x");
  // Where the two strips cross: one body, and a cream diamond.
  g.fillStyle = PAL.badD;
  g.fillRect(midX - band / 2 + 3, midY - band / 2 + 3, band - 6, band - 6);
  g.fillStyle = PAL.cream;
  for (let i = 0; i < 4; i++) g.fillRect(midX - i, midY - 3 + i, i * 2 + 1, 1);
  for (let i = 0; i < 3; i++) g.fillRect(midX - 2 + i, midY + 1 + i, 5 - i * 2, 1);
}

export function glyphWidth(text: string, scale = 2) {
  const n = text.length;
  if (n <= 0) return 0;
  return n * 4 * scale - scale;
}

export function paintGlyphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 2,
) {
  const upper = text.toUpperCase();
  const adv = 4 * scale;
  ctx.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of upper) {
    const g = GLYPH[ch] ?? GLYPH[" "];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (g[row][col] === "1") ctx.fillRect(cx + col * scale, cy + row * scale, scale, scale);
      }
    }
    cx += adv;
  }
}

function pixText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color: string,
  maxW: number,
) {
  const upper = text.toUpperCase();
  const wide = upper.length * 8 - 2;
  const scale = wide <= maxW ? 2 : 1;
  const adv = scale === 2 ? 8 : 4;
  const tw = upper.length * adv - scale;
  let x = Math.round(cx - tw / 2);
  ctx.fillStyle = color;
  for (const ch of upper) {
    const g = GLYPH[ch] ?? GLYPH[" "];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (g[row][col] === "1") ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
    x += adv;
  }
}

function dayMark(s: GameState): ResidueHow {
  const key = residueKey(s.day);
  return key ? s.residue[key] : "open";
}

function drawBoardA(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  day: number,
  mark: ResidueHow,
  now: number,
) {
  const face = boardFace(day, mark);
  const pulse = face.leaf ? 0.2 : 0.45 + Math.abs(Math.sin(now * 3.2)) * 0.5;
  const x = Math.round(rect.x);
  const y = Math.round(rect.y);
  const w = Math.round(rect.w);
  const h = Math.round(rect.h);
  ctx.fillStyle = face.leaf ? PAL.leaf : `rgba(201,162,39,${0.45 + pulse * 0.5})`;
  ctx.fillRect(x + 6, y + h - 7, w - 12, 3);
  const color = face.leaf ? PAL.leaf : PAL.gold;
  const parts = face.line.toUpperCase().split(" ");
  const plateW = Math.max(...parts.map((part) => part.length * 8)) + 8;
  const plateH = parts.length * 12 + 4;
  const plateX = x + 4;
  const plateY = y - plateH - 4;
  // Two posts off the top of the board, and a frame, so it's a sign and not a black patch on the wall.
  ctx.fillStyle = PAL.outline;
  for (const px of [plateX + 6, plateX + plateW - 10]) ctx.fillRect(px, plateY + plateH, 4, 8);
  ctx.fillRect(plateX - 2, plateY - 2, plateW + 4, plateH + 4);
  ctx.fillStyle = PAL.steelL;
  ctx.fillRect(plateX - 1, plateY - 1, plateW + 2, plateH + 2);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(plateX, plateY, plateW, plateH);
  parts.forEach((part, i) => {
    pixText(ctx, part, plateX + 4 + (part.length * 8 - 2) / 2, plateY + 2 + i * 12, color, plateW - 4);
  });
}

function drawPaperLog(ctx: CanvasRenderingContext2D, day: number, mark: ResidueHow) {
  const face = boardFace(day, mark);
  // Hung on the wall, to the right of the hall window. The three lines sit two pixels
  // under the gold frame so the letters clear it, and the box is tall enough that the
  // last line clears the bottom frame too. The rect ends above the walk line.
  const x = 186;
  const y = 2;
  const w = 94;
  const h = 36;
  ctx.fillStyle = face.leaf ? PAL.leaf : PAL.gold;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  // The heading is the small size, so there's paper between it and the line under it. At the big size the two ran
  // together ("PAPER LOG" into "NIGHT LOG").
  pixText(ctx, "PAPER LOG", x + w / 2, y + 4, "#8a6242", 0);
  pixText(ctx, face.paperMid, x + w / 2, y + 11, PAL.ink, w - 6);
  pixText(ctx, face.paperFoot, x + w / 2, y + 23, face.leaf ? PAL.leaf : "#8a3a32", w - 6);
}

export function roomName(id: RoomId) {
  return ROOMS[id].name;
}

/** A white light mask recoloured, cached by colour (the colour changes in five-minute steps). */
const tintCache = new Map<string, HTMLCanvasElement>();
function tintedMask(mask: HTMLImageElement, color: string): HTMLCanvasElement | null {
  const key = `${mask.src}|${color}`;
  const hit = tintCache.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = mask.naturalWidth;
  c.height = mask.naturalHeight;
  const x = c.getContext("2d");
  if (!x) return null;
  x.drawImage(mask, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  if (tintCache.size > 24) tintCache.clear();
  tintCache.set(key, c);
  return c;
}

/** The light map's own small canvas, reused frame to frame. */
let lightCtx: CanvasRenderingContext2D | null = null;
function lightBuffer(w: number, h: number): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!lightCtx || lightCtx.canvas.width !== w || lightCtx.canvas.height !== h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    lightCtx = c.getContext("2d");
  }
  return lightCtx;
}
