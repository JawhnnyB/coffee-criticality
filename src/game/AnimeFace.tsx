/**
 * Talk faces with feeling (28 Nov 2026). Each crew member has a sheet (tools/artkit/anime_faces.py): one 64x64 row per
 * mood (content.ts Mood), three frames per row: mouth shut, mouth open, blink. In the talk box the face:
 *   - changes row with each line's mood, with a small pop (and a bounce when warm, a shake when sharp, a tilt when wry),
 *   - says the line as it types out: wide, half, round or shut, by the letters (chatter.ts mouthFor), on two sheets,
 *     and blinks now and then, in the middle of a word too,
 *   - shows an anime mark for the moods that have one: sparkles (warm), a heart (soft), a vein (sharp), a sweat drop
 *     (tired).
 * Reduced motion keeps the right face for the mood and drops the movement.
 */
import { useEffect, useState } from "react";
import type { Mood } from "./content";
import { artId } from "./bossArt";
import { subscribeMouth, type Mouth } from "./chatter";
import { prefersReducedMotion } from "./reducedMotion";
import { faceStyle, watchFaceStyle, type FaceStyle } from "./frameRate";

export const FACE_SIZE = 48;
/**
 * The two sets share a layout (3 frames x 6 moods). "anime" is the saved name of the default set. Since 22 December 2026
 * it shows faces drawn like the walking sprites (tools/artkit/crew_faces.py), 48px a frame. The DS trainer-card set is
 * 80px a frame and transparent.
 */
const STYLE: Record<FaceStyle, { dir: string; px: number }> = { anime: { dir: "faces-crew", px: 48 }, ds: { dir: "faces-gen4", px: 80 } };

export function useFaceStyle(): FaceStyle {
  const [v, setV] = useState<FaceStyle>(() => faceStyle());
  useEffect(() => watchFaceStyle(setV), []);
  return v;
}
export const MOOD_ROW: Record<Mood, number> = { even: 0, warm: 1, soft: 2, wry: 3, sharp: 4, tired: 5 };
const EMOTE: Partial<Record<Mood, string>> = { warm: "sparkle", soft: "heart", sharp: "vein", tired: "sweat" };
const HAS_SHEET = new Set(["mabel", "holt", "colt", "elena", "tommy", "marcus", "priya", "jordan"]);

export function hasAnimeFace(id: string): boolean {
  return HAS_SHEET.has(artId(id));
}

function useMouth(on: boolean): Mouth {
  const [m, setM] = useState<Mouth>("shut");
  useEffect(() => (on ? subscribeMouth(setM) : undefined), [on]);
  return on ? m : "shut";
}

export function AnimeFace({ id, mood = "even", live = false, size: asked = 192 }: { id: string; mood?: Mood; live?: boolean; size?: number }) {
  const who = artId(id);
  const style = useFaceStyle();
  const { dir, px } = STYLE[style];
  // Whole pixels: the talk box's 192 is 4x a frame; a DS frame shows at 2x (160). Small uses show 1x.
  const size = style === "ds" ? (asked >= 128 ? px * 2 : px) : asked;
  const calm = prefersReducedMotion();
  const mouth = useMouth(live && !calm);
  const [blink, setBlink] = useState(false);
  // Only the crew's own set has the second sheet. The trainer cards have one open mouth, for all of it.
  const says = style !== "ds";
  useEffect(() => {
    if (live && says) new Image().src = `/art/ui/${dir}/${who}-say.png`;
  }, [live, says, dir, who]);

  // A blink every few seconds.
  useEffect(() => {
    if (!live || calm) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlink(true);
        t = setTimeout(() => {
          setBlink(false);
          next();
        }, 130);
      }, 2200 + Math.random() * 2800);
    };
    next();
    return () => clearTimeout(t);
  }, [live, calm]);

  const row = MOOD_ROW[mood] ?? 0;
  const open = mouth !== "shut", second = says && open && (blink || mouth !== "wide");
  const col = second ? (blink ? 2 : mouth === "half" ? 0 : 1) : open ? 1 : blink ? 2 : 0;
  const emote = live ? EMOTE[mood] : undefined;
  return (
    <div
      className={"relative shrink-0 self-start" + (live && !calm ? ` cc-face cc-face-${mood}` : "")}
      style={{ width: size, height: size }}
      data-testid="anime-face"
      data-face={who}
      data-mood={mood}
      data-frame={open ? "talk" : blink ? "blink" : "idle"}
      data-mouth={mouth}
      data-style={style}
    >
      <div
        key={live ? mood : "still"}
        className={live && !calm ? "cc-face-pop h-full w-full" : "h-full w-full"}
        role="img"
        aria-label={`${who}, ${mood}`}
        style={{
          backgroundColor: style === "ds" ? "#f4f6fb" : undefined,
          boxShadow: style === "ds" ? "inset 0 0 0 2px #7890b0" : undefined,
          backgroundImage: `url(/art/ui/${dir}/${who}${second ? "-say" : ""}.png)`,
          backgroundSize: `${size * 3}px ${size * 6}px`,
          backgroundPosition: `-${col * size}px -${row * size}px`,
          imageRendering: "pixelated",
        }}
      />
      {emote ? (
        <img
          key={`${mood}-${emote}`}
          src={`/art/ui/faces/emote-${emote}.png`}
          alt=""
          width={16}
          height={16}
          className={calm ? "absolute" : `absolute cc-emote cc-emote-${emote}`}
          data-testid="face-emote"
          data-emote={emote}
          style={{ width: size / 4, height: size / 4, right: -size / 16, top: -size / 16, imageRendering: "pixelated" }}
        />
      ) : null}
    </div>
  );
}
