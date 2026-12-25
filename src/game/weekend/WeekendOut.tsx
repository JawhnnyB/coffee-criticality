/**
 * The weekend, before the week begins (socials.ts): somebody asks you somewhere, and you go or you sleep. One painting
 * behind it, one box of words at the bottom, one button. It never decides anything itself: the answer goes back to
 * GameApp or NightWatch, which own the shift.
 */
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Line } from "../content";
import { AnimeFace } from "../AnimeFace";
import { setScene } from "../audio";
import { Chatter } from "../ChatterLine";
import { isRevealing, requestSkip } from "../chatter";
import { body, Btn, Shade, small, title } from "../flow/FlowScreens";
import type { NpcId } from "../content";
import { coldOver, type Issues } from "./issues";
import { placeOf } from "./places";
import { fetchPainting, LivePainting } from "../motion/LivePainting";
import type { Backdrop } from "../socialPlaces";
import { cardOf, everyone, forPlant, placesIn, sceneOf, type Social } from "./socials";

type Plant = "holt" | "colt";
type Mood = NonNullable<Line["mood"]>;

export function WeekendOut({
  social,
  plant,
  nights,
  issues,
  flags,
  been,
  onGo,
  onRest,
  onDone,
}: {
  social: Social;
  plant: Plant;
  /** The week that starts now is a night week. */
  nights: boolean;
  issues: Issues;
  flags: Record<string, boolean>;
  /** Earlier weekends you went to. */
  been: readonly number[];
  onGo: () => void;
  onRest: () => void;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<"ask" | "out" | "home">("ask");
  const [picks, setPicks] = useState<number[]>([]);
  const [i, setI] = useState(0);
  // Settled when the card opens. Going puts these right, and the scene still has to show you saying it.
  const [cold] = useState(() => everyone(social).flatMap((n): [NpcId, NonNullable<Issues[NpcId]>][] => {
    const it = coldOver(issues, flags, n);
    return it ? [[n, it]] : [];
  }));
  const [had] = useState(been);
  const card = useMemo(() => cardOf(social, plant, issues, flags, nights), []); // eslint-disable-line react-hooks/exhaustive-deps
  const place = placeOf(forPlant(social.scene, plant));
  const shown = sceneOf(social, plant, picks, had, cold);
  const at = shown[Math.min(i, shown.length - 1)];
  const next = shown[i + 1];
  const caption = `${card.when} · ${card.where}`;
  // The place as it is by this line. Some of them change as the story goes (outings/kit.ts, `now`).
  const view = placeOf(shown.slice(0, i + 1).reduce((was, s) => (s.kind === "beat" && s.place) || was, "")) ?? place;
  useEffect(() => { setScene("weekend"); return () => setScene(null); }, []);
  useEffect(() => { if (phase === "out") for (const id of placesIn(social, plant)) { const p = placeOf(id); if (p) fetchPainting(p.src); } }, [phase, social, plant]);

  if (phase === "ask") {
    return (
      <Shade testId="weekend-ask" label="The weekend" dark>
        <div className="paper cc-paper-in w-full max-w-[560px] p-4 sm:p-6">
          {place ? (
            <div className="relative mb-3 w-full overflow-hidden" style={{ aspectRatio: "16 / 7", maxHeight: "24vh", border: "1px solid #3b2318" }}>
              <LivePainting src={place.src} alt={place.alt} className="absolute inset-0 h-full w-full object-cover" />
            </div>
          ) : null}
          <p style={small}>The weekend</p>
          <h2 style={{ ...title, margin: "2px 0 4px" }} data-testid="weekend-title">{card.title}</h2>
          <p style={small}>{caption}</p>
          <div className="flex items-start gap-3" style={{ margin: "14px 0 16px" }}>
            {card.who ? <div className="shrink-0"><AnimeFace id={card.who} size={96} /></div> : null}
            <p style={{ ...body, fontSize: 16 }} data-testid="weekend-line">{card.who ? `“${card.line}”` : card.line}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Choice first testId="weekend-go" name={card.go} note={card.goNote} onClick={() => { onGo(); setPhase("out"); }} />
            <Choice testId="weekend-stay" name={card.stay} note={card.stayNote} onClick={() => { onRest(); setPhase("home"); }} />
          </div>
        </div>
      </Shade>
    );
  }

  if (phase === "home") {
    return (
      <Shade testId="weekend-home" label="The weekend" dark>
        <div className="paper cc-paper-in w-full max-w-[560px] p-4 sm:p-6">
          <p style={small}>The weekend · You stayed home</p>
          <p style={{ ...body, fontSize: 17, margin: "10px 0 10px" }}>{social.rest}</p>
          <p style={{ ...small, marginBottom: 14 }} data-testid="weekend-rested">{card.stayNote}</p>
          <Btn first primary testId="weekend-done" onClick={onDone}>{nights ? "Go in for nights" : "Monday morning"}</Btn>
        </div>
      </Shade>
    );
  }

  const beat = at.kind === "beat" ? at : null;
  const last = at.kind === "beat" && !next;
  return (
    <div className="absolute inset-0 z-40 overflow-hidden bg-[#16110d]" data-testid="weekend-out" data-at={i}>
      {view ? <Change place={view} draw={(p) => <Scene src={p.src} alt={p.alt} />} /> : null}
      <Shade testId="weekend-scene" label={caption} clear low>
        {/* On a phone held upright the painting is whole, in the room above the words. */}
        {view ? (
          <div className="relative -mx-3 my-auto hidden w-[calc(100%+1.5rem)] max-w-none portrait:block" style={{ aspectRatio: "16 / 9" }}>
            <Change place={view} draw={(p) => <LivePainting src={p.src} alt="" className="cc-backdrop-in absolute inset-0 h-full w-full" />} />
          </div>
        ) : null}
        <p className="mb-1 w-full max-w-[720px] landscape:absolute landscape:left-4 landscape:top-4 landscape:w-auto landscape:border-2 landscape:border-[#3b2318] landscape:bg-[#16110d] landscape:px-2 landscape:py-1" style={{ ...small, color: "#f3e6d0" }} data-testid="weekend-where">{caption}</p>
        <div className="paper flex w-full max-w-[720px] items-start gap-3 p-3 sm:gap-4 sm:p-4">
          {beat?.who ? (
            <>
              <div className="hidden shrink-0 sm:block"><AnimeFace id={beat.who} mood={beat.mood as Mood} live size={96} /></div>
              <div className="shrink-0 sm:hidden"><AnimeFace id={beat.who} mood={beat.mood as Mood} live size={48} /></div>
            </>
          ) : null}
          <div className="min-w-0 flex-1">
            <p style={{ ...small, color: "#8a4820", minHeight: 20 }} data-testid="weekend-who">{beat ? beat.as : "You"}</p>
            {/* As tall as the longest line gets, so the button stays where your thumb is. */}
            <div className={beat ? "weekend-words" : "weekend-words weekend-say"}>
              {beat ? (
                <div data-testid="weekend-text"><Chatter key={`${i}-${picks.length}`} text={beat.text} voice={beat.who ?? "narrator"} className="flow-line" /></div>
              ) : at.kind === "say" ? (
                <div className="flex flex-col gap-2 pt-1">
                  {at.labels.map((label, k) => (
                    <Btn key={label} first={k === 0} testId={`weekend-say-${k}`} onClick={() => { setPicks([...picks, k]); }}>{label}</Btn>
                  ))}
                </div>
              ) : null}
            </div>
            {beat ? (
              <div className="mt-2 flex justify-end">
                <div style={{ width: 180 }}>
                  <Btn first primary testId={last ? "weekend-done" : "weekend-next"} style={{ textAlign: "center" }} onClick={() => (isRevealing() ? requestSkip() : last ? onDone() : setI(i + 1))}>
                    {last ? "Head home" : "Go on"}
                  </Btn>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Shade>
    </div>
  );
}

/** One picture, and when it changes, the new one coming up over the old one. */
function Change({ place, draw }: { place: Backdrop; draw: (p: Backdrop) => ReactNode }) {
  const [over, setOver] = useState(place), [under, setUnder] = useState<Backdrop | null>(null);
  if (over.id !== place.id) { setUnder(over); setOver(place); }
  useEffect(() => {
    if (!under) return;
    const t = setTimeout(() => setUnder(null), 750);
    return () => clearTimeout(t);
  }, [under]);
  return <>{[under, over].map((p) => (p ? <Fragment key={p.id}>{draw(p)}</Fragment> : null))}</>;
}

/** Behind the words: the whole view on a wide screen, and out of focus on a phone held upright. */
function Scene({ src, alt }: { src: string; alt: string }) {
  return (
    <LivePainting src={src} alt={alt} className="cc-backdrop-in pointer-events-none absolute inset-0 h-full w-full object-cover portrait:scale-125 portrait:blur-xl portrait:brightness-50" moving="portrait:hidden" />
  );
}

function Choice({ name, note, first, testId, onClick }: { name: string; note: string; first?: boolean; testId: string; onClick: () => void }) {
  return (
    <button type="button" className="paper-btn flow-btn" data-testid={testId} data-first={first ? "" : undefined} onClick={onClick} style={{ fontFamily: "var(--font-body)", padding: "10px 12px" }}>
      <span style={{ ...body, display: "block", fontSize: 16 }}>{name}</span>
      <span style={{ ...small, display: "block" }}>{note}</span>
    </button>
  );
}
