/**
 * Talk faces with feeling (28 Nov 2026). Each crew member has a sheet (tools/artkit/anime_faces.py): one 64x64 row per
 * mood (content.ts Mood), three frames per row: mouth shut, mouth open, blink. In the talk box the face:
 *   - changes row with each line's mood, with a small pop (and a bounce when warm, a shake when sharp, a tilt when wry),
 *   - flaps its mouth while the line types out, and blinks now and then,
 *   - shows an anime mark for the moods that have one: sparkles (warm), a heart (soft), a vein (sharp), a sweat drop
 *     (tired).
 * Reduced motion keeps the right face for the mood and drops the movement.
 */
import { useEffect, useState } from "react";
import type { Mood } from "./content";
import { artId } from "./bossArt";
import { isRevealing, subscribeReveal } from "./chatter";
import { prefersReducedMotion } from "./reducedMotion";

export const FACE_SIZE = 64;
export const MOOD_ROW: Record<Mood, number> = { even: 0, warm: 1, soft: 2, wry: 3, sharp: 4, tired: 5 };
const EMOTE: Partial<Record<Mood, string>> = { warm: "sparkle", soft: "heart", sharp: "vein", tired: "sweat" };
const HAS_SHEET = new Set(["mabel", "holt", "colt", "elena", "tommy", "marcus", "priya", "jordan"]);

export function hasAnimeFace(id: string): boolean {
  return HAS_SHEET.has(artId(id));
}

function useTalking(on: boolean): boolean {
  const [talking, setTalking] = useState(on && isRevealing());
  useEffect(() => (on ? subscribeReveal(setTalking) : undefined), [on]);
  return on && talking;
}

export function AnimeFace({ id, mood = "even", live = false, size = 192 }: { id: string; mood?: Mood; live?: boolean; size?: number }) {
  const who = artId(id);
  const calm = prefersReducedMotion();
  const talking = useTalking(live && !calm);
  const [open, setOpen] = useState(false);
  const [blink, setBlink] = useState(false);

  // The mouth flaps while the line types out.
  useEffect(() => {
    if (!talking) {
      setOpen(false);
      return;
    }
    const t = setInterval(() => setOpen((o) => !o), 120);
    return () => clearInterval(t);
  }, [talking]);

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
  const col = blink && !talking ? 2 : open ? 1 : 0;
  const emote = live ? EMOTE[mood] : undefined;
  return (
    <div
      className={"relative shrink-0 self-start" + (live && !calm ? ` cc-face cc-face-${mood}` : "")}
      style={{ width: size, height: size }}
      data-testid="anime-face"
      data-face={who}
      data-mood={mood}
      data-frame={["idle", "talk", "blink"][col]}
    >
      <div
        key={live ? mood : "still"}
        className={live && !calm ? "cc-face-pop h-full w-full" : "h-full w-full"}
        role="img"
        aria-label={`${who}, ${mood}`}
        style={{
          backgroundImage: `url(/art/ui/faces/${who}.png)`,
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
