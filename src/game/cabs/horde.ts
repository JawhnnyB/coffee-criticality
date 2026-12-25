/** HORDE.CAB, for the cabinet. The rules are in hordePlay.ts, the plant in hordeWorld.ts, the pictures in hordeDraw.ts. */
import { ROOM_ATLAS } from "../roomAtlas";
import { SRC } from "./art";
import { H, W, draw, lookAt } from "./hordeDraw";
import { GUNS, nameOf } from "./hordeGuns";
import { type Horde, NIGHT, gunOf, heat, hourOf, make, step } from "./hordePlay";
import { ARENAS } from "./hordeWorld";
import { type Cab, clamp } from "./kit";

export { ARENAS } from "./hordeWorld";
export const horde: Cab<Horde> = {
  id: "horde", title: "Horde", w: W, h: H, pad: true, use: true, sight: true,
  how: [["Walk", "WASD, or the pad"], ["Fire", "point and hold. R loads"], ["Grenade", "G. The knife's V"]],
  thumbs: [["Walk", "the round pad"], ["Fire", "it does that by itself, and the knife"], ["Grenade", "its button"]],
  modes: [
    { id: "basic", label: "One night", line: "One room, ten till six. A better gun every hour." },
    { id: "endless", label: "Endless", line: "The whole plant, and the power's out. Unlock doors, buy guns, last as long as you can.", clear: 60 },
  ],
  art: [SRC("horde"), SRC("zeds"), SRC("crawl"), SRC("dogs"), SRC("ways"), "/art/gen/sprites/player_move.png", ...ARENAS.map((a) => (a.room ? ROOM_ATLAS[a.room]?.src : undefined)).filter((q): q is string => !!q)],
  fresh({ level, rnd, from }) {
    const s = make({ level, rnd, mode: from === "endless" ? "endless" : "basic" });
    s.cam = lookAt(s);
    return s;
  },
  step(s, i, dt) {
    step(s, i, dt, { cx: Math.round(s.cam[0]), cy: Math.round(s.cam[1]) });
    const to = lookAt(s), k = s.mode === "basic" ? 1 : 1 - Math.exp(-7 * dt);
    s.cam = [s.cam[0] + (to[0] - s.cam[0]) * k, s.cam[1] + (to[1] - s.cam[1]) * k];
    if (s.mode === "endless") s.cam = [clamp(s.cam[0], s.x - W + 40, s.x - 40), clamp(s.cam[1], s.y - H + 24, s.y - 60)];
  },
  heat,
  hud: (s) => {
    const h = gunOf(s), gun = `${nameOf(h)}${s.reload > 0 ? ", loading" : h.id === "pistol" ? "" : `, ${h.ammo + h.spare} rounds`}`;
    return s.mode === "basic" ? [`${hourOf(s)}, hour ${Math.min(NIGHT, s.round - s.first + 1)} of ${NIGHT}`, gun, `${s.kills} down`] : [`Round ${s.round}`, `${s.points.toLocaleString("en-US")} points`, gun, `${s.kills} down`];
  },
  extra: (s) => [
    ...(s.prompt && !s.prompt.why ? [{ id: "use", label: `${s.prompt.text.replace("board it up", "board up")}${s.prompt.cost ? ` ${s.prompt.cost}` : ""}`, key: "KeyE", use: true }] : []),
    ...(s.bombs > 0 ? [{ id: "bomb", label: `Grenade ${s.bombs}`, key: "KeyG" }] : []),
    ...(s.guns.length > 1 ? [{ id: "gun", label: `${GUNS[s.guns[(s.at + 1) % s.guns.length].id].name}`, key: "KeyQ" }] : []),
  ],
  draw,
};
