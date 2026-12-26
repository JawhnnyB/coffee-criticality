/**
 * The one box everybody talks in (26 December 2026). There were three: a framed picture on black for the morning's
 * talks, a tall card with a big face for a talk on the floor, and a wide low one in the evenings. The owner: "there is a
 * lot of discontinuity with their conversations and the format". Now a morning, a talk on the floor and an evening all
 * look and answer the same way: face on the left, name, words, and one button in the same corner.
 */
import type { CSSProperties, ReactNode } from "react";
import { AnimeFace, hasAnimeFace } from "./AnimeFace";
import type { Mood } from "./content";
import type { PlayerLook } from "./artSpec";
import { Chatter } from "./ChatterLine";
import { PlayerFace } from "./PlayerFace";

const NAME: Record<Mood, string> = { even: "#8a4820", warm: "#8a4820", soft: "#3d5c44", wry: "#6a4a32", sharp: "#9c3c2c", tired: "#6a4a32" };
const small: CSSProperties = { fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.45, color: "#6a4a32", margin: 0 };

export function TalkBox({ testId, face, you, sheet, name, role, hearts, head, place, about, text, voice, mood = "even", live = true, reserve, onTap, children }: {
  testId: string;
  /** Whose face it is. Nobody's, if there's a sheet or if it's you. */
  face?: string | null;
  /** You're the one talking: your own face. */
  you?: PlayerLook | null;
  /** The thing you're looking at, in place of a face. */
  sheet?: ReactNode;
  name: string;
  role?: string;
  hearts?: ReactNode;
  /** What this morning's talk is called. */
  head?: string;
  /** Where a painting behind the talk is, on a phone, where there's no room for it on the painting. */
  place?: string;
  /** Who they are, the first time. */
  about?: string;
  text: string;
  voice: string;
  mood?: Mood;
  /** The face moves only for the person who is speaking. */
  live?: boolean;
  /** Everything else that will be said in this box, so it is as tall as the longest and the button stays under your thumb. */
  reserve?: string[];
  onTap?: () => void;
  children?: ReactNode;
}) {
  const id = you || sheet ? null : face && hasAnimeFace(face) ? face : null;
  return (
    <div
      className="paper talk-box pointer-events-auto relative mx-auto flex w-full max-w-[800px] items-start gap-3 p-3 sm:gap-5 sm:p-4"
      data-testid={testId}
      data-line-mood={mood}
      onClick={(e) => {
        if (onTap && !(e.target as HTMLElement).closest("button")) onTap();
      }}
    >
      {sheet}
      {you ? <div className="shrink-0"><PlayerFace look={you} size={96} /></div> : null}
      {id ? (
        <>
          <div className="hidden shrink-0 sm:block"><AnimeFace key={id} id={id} mood={mood} live={live} size={96} /></div>
          <div className="shrink-0 sm:hidden"><AnimeFace key={id} id={id} mood={mood} live={live} size={48} /></div>
        </>
      ) : null}
      <div className="min-w-0 flex-1">
        {head ? <p data-testid="talk-head" style={{ fontFamily: "var(--font-title)", fontSize: 20, lineHeight: 1.25, color: "#16110d", margin: "0 0 4px" }}>{head}</p> : null}
        {place ? <p className="landscape:hidden" style={small}>{place}</p> : null}
        <div className="flex items-center justify-between gap-3" style={{ minHeight: 22 }}>
          <p style={{ ...small, color: NAME[mood] }}>
            <span data-testid="talk-name">{name}</span>
            {role ? <span style={{ color: "#6a4a32" }}>{name ? " · " : ""}{role}</span> : null}
          </p>
          {hearts}
        </div>
        {about ? <p style={{ ...small, marginBottom: 4 }}>{about}</p> : null}
        <div className="eve-words grid">
          <div style={{ gridArea: "1 / 1" }}><Chatter key={`${name}-${text}`} text={text} voice={voice} className="flow-line" /></div>
          {(reserve ?? []).map((t, i) => <p key={i} aria-hidden="true" className="flow-line" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{t}</p>)}
        </div>
        {children}
      </div>
    </div>
  );
}

/** The button in the corner. On the floor the keys go to the game, so there it never takes the focus from them. */
export function GoOn({ onClick, testId, label = "Go on", keys = false, first = false }: { onClick: () => void; testId: string; label?: string; /** Space and Enter already do this. */ keys?: boolean; first?: boolean }) {
  return (
    <button
      type="button"
      className="paper-btn-primary flow-btn"
      data-testid={testId}
      data-first={first ? "" : undefined}
      tabIndex={keys ? -1 : undefined}
      onMouseDown={keys ? (e) => e.preventDefault() : undefined}
      onClick={onClick}
      style={{ fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.4, textAlign: "center" }}
    >
      {label}
    </button>
  );
}

/** How much they trust you, out of five. */
export function HeartRow({ n }: { n: number }) {
  return (
    <div className="flex shrink-0 gap-0.5" aria-label={`${n} of 5 hearts`}>
      {Array.from({ length: 5 }, (_, i) => (
        <img
          key={i}
          src={i < n ? "/art/gen/ui/heart_on.png?v=leftover" : "/art/gen/ui/heart_off.png?v=leftover"}
          alt=""
          className="h-3 w-3"
          style={{ imageRendering: "pixelated" }}
        />
      ))}
    </div>
  );
}
