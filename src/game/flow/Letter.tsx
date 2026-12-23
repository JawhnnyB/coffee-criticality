"use client";

/**
 * The first screen of a new game: one letter. Which plant you signed with, what you look like, and in you go
 * (docs/GAME-FLOW.md, "The first ten minutes"). Season follows the real date. The full design waits for Friday, so the
 * plant starts on its standard numbers.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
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

const body: CSSProperties = { fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.5, color: "#16110d", margin: 0 };
const small: CSSProperties = { ...body, fontSize: 13, color: "#6a4a32" };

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
  return <canvas ref={ref} width={CARD_W} height={CARD_H} aria-hidden data-testid={`letter-pic-${kind}`} style={{ position: "absolute", left: "50%", top: 0, marginLeft: -CARD_W, width: CARD_W * 2, height: CARD_H * 2, maxWidth: "none", imageRendering: "pixelated" }} />;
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

export function LetterScreen({ week, boss, onBack, onBegin }: { week: number; boss: string; onBack: () => void; onBegin: (you: You) => void }) {
  const [you, setYou] = useState<You>(() => readYou() ?? { type: "pwr", role: "transferred", look: DEFAULT_PLAYER_LOOK });
  const set = (patch: Partial<You>) => setYou((y) => ({ ...y, ...patch }));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto" style={{ background: "#1c1410" }} data-testid="letter">
      <div className="mx-auto max-w-[860px] p-3 sm:p-6">
        <div className="paper cc-paper-in p-4 sm:p-6">
          <p style={small}>Lake Master teaching plant</p>
          <h1 style={{ fontFamily: "var(--font-title)", fontSize: 26, lineHeight: 1.2, margin: "4px 0 10px", fontWeight: 400, color: "#16110d" }}>Welcome to Unit 1</h1>
          <p style={{ ...body, maxWidth: 620 }}>
            {week > 1 ? "You know the way." : "You start Monday at 06:40."} The café opens before anything else does. Ask for Mabel. {boss} will find you after that.
          </p>

          <p style={{ ...body, margin: "18px 0 6px" }} id="letter-plant">Which plant did you sign with?</p>
          <div role="radiogroup" aria-labelledby="letter-plant" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPES.map((t) => {
              const on = you.type === t.id;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={on} data-testid={`letter-${t.id}`} onClick={() => set({ type: t.id })} className="flow-btn" style={{ textAlign: "left", padding: 6, background: on ? "#f0d28a" : "#e8d5b8", border: `2px solid ${on ? "#16110d" : "#b5a48c"}`, cursor: "pointer", display: "flex", flexDirection: "column" }}>
                  <span aria-hidden style={{ display: "block", position: "relative", width: "100%", height: CARD_H * 2, overflow: "hidden", border: "1px solid #3b2318", marginBottom: 6, background: "#4a86a8" }}>
                    <PlantCard kind={t.id} />
                  </span>
                  <span style={{ ...body, display: "block" }}>{t.name}</span>
                  <span style={{ ...small, display: "block" }}>{t.line}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:gap-6">
            <div className="flex gap-4">
              <div style={{ background: "#d8b888", border: "2px solid #3b2318", padding: "4px 8px", alignSelf: "flex-start" }}><Walker look={you.look} /></div>
              <div>
                <Swatches label="Hoodie" list={HOODS} on={you.look.hoodie} pick={(hoodie) => set({ look: { ...you.look, hoodie } })} />
                <Swatches label="Hair" list={HAIRS} on={you.look.hair} pick={(hair) => set({ look: { ...you.look, hair } })} />
                <button type="button" className="paper-btn flow-btn" aria-pressed={you.look.glasses} data-testid="letter-glasses" onClick={() => set({ look: { ...you.look, glasses: !you.look.glasses } })} style={{ fontFamily: "var(--font-body)", fontSize: 14, textAlign: "center" }}>
                  Glasses: {you.look.glasses ? "on" : "off"}
                </button>
              </div>
            </div>
            <div className="min-w-0 flex-1" role="radiogroup" aria-label="You are">
              <p style={small}>You are</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <button key={r.id} type="button" role="radio" aria-checked={you.role === r.id} data-testid={`letter-role-${r.id}`} onClick={() => set({ role: r.id })} className="flow-btn" style={{ ...body, fontSize: 14, minHeight: 44, textAlign: "left", padding: "6px 10px", background: you.role === r.id ? "#f0d28a" : "#e8d5b8", border: `2px solid ${you.role === r.id ? "#16110d" : "#b5a48c"}`, cursor: "pointer" }}>
                    {r.title}
                  </button>
                ))}
              </div>
              <p style={{ ...small, marginTop: 8 }}>Mabel will notice.</p>
            </div>
          </div>

          <div className="sticky bottom-0 mt-4 grid gap-2 py-3" style={{ background: "#f3e6d0", gridTemplateColumns: "1fr 96px" }}>
            <button type="button" className="paper-btn-primary flow-btn" data-testid="letter-begin" onClick={() => onBegin(you)} style={{ fontFamily: "var(--font-body)", fontSize: 16 }}>Walk in</button>
            <button type="button" className="paper-btn flow-btn" data-testid="letter-back" onClick={onBack} style={{ fontFamily: "var(--font-body)", fontSize: 15, textAlign: "center" }}>Back</button>
          </div>
          <p style={small}>A teaching model. Not a license.</p>
        </div>
      </div>
    </div>
  );
}
