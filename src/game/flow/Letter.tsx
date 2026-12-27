"use client";

/**
 * Your letter from the plant: what kind of reactor it runs, what you look like, who you are. On a first Monday Mabel
 * hands it to you, once you've found the thing that's wrong on her wall, so the first thing you do in this game isn't
 * a form (the owner, 25 December 2026). Season follows the real date. The full design waits for Friday, so the plant
 * starts on its standard numbers.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimeFace } from "../AnimeFace";
import { prefersReducedMotion } from "../reducedMotion";
import { CARD_H, CARD_W, paintPlantCard } from "./art";
import { DEFAULT_PLAYER_LOOK, type HairId, type HoodieId, type PlayerLook } from "../artSpec";
import { ROLES, type RoleId } from "../content";
import type { PlantType } from "../plant";
import { tintA6 } from "../pixel";
import { profileGet, profileSet } from "../profile";

export interface You {
  type: PlantType;
  look: PlayerLook;
  role: RoleId;
}

/** Who you are until you've had your letter. */
export const NEWCOMER: You = { type: "pwr", role: "transferred", look: DEFAULT_PLAYER_LOOK };
export const LETTER = {
  mabel: "Your letter's here, love. All the post comes to me. And there's a hoodie in that box. It's cold on that floor.",
  title: "Welcome to Unit 1",
  body: "Elena Voss runs the shift. She's out in the lot by her van. Holt is in the control room, and he'll want to meet you before you touch anything.",
  ask: "Which reactor did you sign up for?",
  unsure: "Not sure? Take the first one. You can sign for a different one on Friday.",
  go: "Put the hoodie on and go in",
};

const TYPES: { id: PlantType; name: string; line: string }[] = [
  { id: "pwr", name: "Pressurized water", line: "Hot water that never boils. The most common kind." },
  { id: "bwr", name: "Boiling water", line: "The water boils in the core and turns the turbine." },
  { id: "pebble", name: "Pebble bed", line: "Fuel in balls the size of a tennis ball, cooled by helium." },
  { id: "msr", name: "Molten salt", line: "The fuel is a liquid. There's nothing to load." },
];
const HOODS: { id: HoodieId; c: string }[] = [
  { id: "copper", c: "#c4783a" },
  { id: "leaf", c: "#6b8f71" },
  { id: "steel", c: "#5a7a84" },
  { id: "gold", c: "#c9a227" },
];
const HAIRS: { id: HairId; c: string }[] = [
  { id: "brown", c: "#6a4028" },
  { id: "ink", c: "#2a221b" },
  { id: "silver", c: "#b5b0a8" },
  { id: "copper", c: "#b4603a" },
];

/** What you picked last time, so a second game starts on your own badge. */
export function readYou(): You | null {
  const o = profileGet("you") as Partial<You> | undefined;
  if (!o || !TYPES.some((t) => t.id === o.type) || !ROLES.some((r) => r.id === o.role)) return null;
  return { type: o.type!, role: o.role!, look: { ...DEFAULT_PLAYER_LOOK, ...(o.look ?? {}) } };
}
export function writeYou(y: You): void {
  profileSet("you", y);
}

const body: CSSProperties = { fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.5, color: "#16110d", margin: 0 };
const small: CSSProperties = { ...body, fontSize: 14, color: "#6a4a32" };

/** Your plant by the lake, at the hour you start. */
function PlantCard({ kind }: { kind: PlantType }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    const still = prefersReducedMotion();
    let raf = 0;
    const step = (now: number) => {
      paintPlantCard(g, kind, now / 1000, still);
      if (!still) raf = requestAnimationFrame(step);
    };
    step(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [kind]);
  return <canvas ref={ref} width={CARD_W} height={CARD_H} aria-hidden data-testid={`letter-pic-${kind}`} className="block h-full w-full object-cover" style={{ imageRendering: "pixelated" }} />;
}

/** You, as you'll look on the floor. */
function Walker({ look }: { look: PlayerLook }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    const im = new Image();
    const draw = () => {
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, 32, 48);
      // A walking frame is 32 x 64 with air above the hair.
      g.drawImage(tintA6(im, look), 0, 16, 32, 48, 0, 0, 32, 48);
    };
    im.onload = draw;
    im.src = "/art/gen/sprites/player_walk4.png";
    return () => {
      im.onload = null;
    };
  }, [look]);
  return <canvas ref={ref} width={32} height={48} aria-hidden style={{ width: 96, height: 144, imageRendering: "pixelated", display: "block" }} />;
}

function Swatches<T extends string>({ label, list, on, pick }: { label: string; list: { id: T; c: string }[]; on: T; pick: (id: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} style={{ marginBottom: 8 }}>
      <p style={small}>{label}</p>
      <div className="flex gap-2">
        {list.map((h) => (
          <button key={h.id} type="button" role="radio" aria-checked={on === h.id} aria-label={`${label}: ${h.id}`} onClick={() => pick(h.id)} className="flow-btn" style={{ width: 40, height: 40, background: h.c, border: `2px solid ${on === h.id ? "#16110d" : "#b5a48c"}`, outline: on === h.id ? "2px solid #c4783a" : undefined, cursor: "pointer" }} />
        ))}
      </div>
    </div>
  );
}

export function LetterScreen({ week, boss, fromMabel = false, onBack, onBegin }: { week: number; boss: string; /** She hands it to you in the café. There's nothing to go back to. */ fromMabel?: boolean; onBack?: () => void; onBegin: (you: You) => void }) {
  const [you, setYou] = useState<You>(() => readYou() ?? NEWCOMER);
  const set = (patch: Partial<You>) => setYou((y) => ({ ...y, ...patch }));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") onBack?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);
  return (
    <div className={`absolute inset-0 overflow-y-auto ${fromMabel ? "z-40" : "z-30"}`} style={{ background: fromMabel ? "rgba(22,17,13,0.72)" : "#1c1410" }} data-testid="letter">
      <div className="mx-auto max-w-[1120px] p-3 sm:p-4">
        {fromMabel ? (
          <div className="paper cc-paper-in mb-3 flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
            <div className="shrink-0"><AnimeFace id="mabel" mood="warm" size={48} /></div>
            <p style={{ ...body, fontSize: 17 }} data-testid="letter-mabel">{LETTER.mabel}</p>
          </div>
        ) : null}
        <div className="paper cc-paper-in p-4 sm:px-6 sm:py-4">
          {fromMabel ? null : <p style={small}>Lake Master teaching plant</p>}
          <h1 style={{ fontFamily: "var(--font-title)", fontSize: 28, lineHeight: 1.2, margin: "0 0 4px", fontWeight: 400, color: "#16110d" }}>{LETTER.title}</h1>
          <p style={{ ...body, maxWidth: 1000 }}>
            {fromMabel ? LETTER.body.replace("Holt", boss) : <>{week > 1 ? "You know the way." : "You start Monday at 06:40."} The café opens before anything else does. Ask for Mabel. {boss} will find you after that.</>}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-4" style={{ margin: "10px 0 6px" }}>
            <p style={{ ...body, fontSize: 18 }} id="letter-plant">{LETTER.ask}</p>
            <p style={small}>{LETTER.unsure}</p>
          </div>
          <div role="radiogroup" aria-labelledby="letter-plant" className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            {TYPES.map((t) => {
              const on = you.type === t.id;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={on} data-testid={`letter-${t.id}`} onClick={() => set({ type: t.id })} className="flow-btn flex flex-row items-center gap-3 sm:flex-col sm:items-stretch sm:gap-0" style={{ textAlign: "left", padding: 6, background: on ? "#f0d28a" : "#e8d5b8", border: `2px solid ${on ? "#16110d" : "#b5a48c"}`, cursor: "pointer" }}>
                  <span aria-hidden className="block h-[68px] w-[104px] shrink-0 overflow-hidden sm:mb-1 sm:h-[76px] sm:w-full" style={{ border: "1px solid #3b2318", background: "#4a86a8" }}>
                    <PlantCard kind={t.id} />
                  </span>
                  <span className="min-w-0">
                    <span style={{ ...body, display: "block" }}>{t.name}</span>
                    <span style={{ ...small, display: "block" }}>{t.line}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:gap-8">
            <div className="flex gap-4">
              <div style={{ background: "#d8b888", border: "2px solid #3b2318", padding: "4px 8px", alignSelf: "flex-start" }}><Walker look={you.look} /></div>
              <div>
                <Swatches label="Hoodie" list={HOODS} on={you.look.hoodie} pick={(hoodie) => set({ look: { ...you.look, hoodie } })} />
                <Swatches label="Hair" list={HAIRS} on={you.look.hair} pick={(hair) => set({ look: { ...you.look, hair } })} />
                <button type="button" className="paper-btn flow-btn" aria-pressed={you.look.glasses} data-testid="letter-glasses" onClick={() => set({ look: { ...you.look, glasses: !you.look.glasses } })} style={{ fontFamily: "var(--font-body)", fontSize: 15, textAlign: "center" }}>
                  Glasses: {you.look.glasses ? "on" : "off"}
                </button>
              </div>
            </div>
            <div className="min-w-0 flex-1" role="radiogroup" aria-label="You are">
              <p style={small}>You are</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={you.role === r.id} data-testid={`letter-role-${r.id}`} onClick={() => set({ role: r.id })} className="flow-btn" style={{ ...body, minHeight: 44, textAlign: "left", padding: "6px 10px", background: you.role === r.id ? "#f0d28a" : "#e8d5b8", border: `2px solid ${you.role === r.id ? "#16110d" : "#b5a48c"}`, cursor: "pointer" }}>
                    {r.title}
                  </button>
                ))}
              </div>
              <p style={{ ...small, marginTop: 8 }}>Mabel will notice.</p>
            </div>
          </div>

          <div className="sticky bottom-0 mt-3 grid gap-2 py-2" style={{ background: "#f3e6d0", gridTemplateColumns: onBack ? "1fr 96px" : "1fr" }}>
            <button type="button" className="paper-btn-primary flow-btn" data-testid="letter-begin" onClick={() => onBegin(you)} style={{ fontFamily: "var(--font-body)", fontSize: 18 }}>{fromMabel ? LETTER.go : "Walk in"}</button>
            {onBack ? <button type="button" className="paper-btn flow-btn" data-testid="letter-back" onClick={onBack} style={{ fontFamily: "var(--font-body)", fontSize: 15, textAlign: "center" }}>Back</button> : null}
          </div>
          {fromMabel ? null : <p style={small}>A teaching model. Not a license.</p>}
        </div>
      </div>
    </div>
  );
}
