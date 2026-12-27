"use client";

/**
 * The flow's screens (docs/GAME-FLOW.md): the look, the note, the valve, the evening and what the floor writes back.
 * World rules apply (docs/STYLE-RULES.md): paper and warm pixels, no plant-screen colours. Every control is a button,
 * so the keyboard, a pad and a thumb all work. GameApp decides when each one shows; nothing here changes the shift.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimeFace } from "../AnimeFace";
import { Chatter } from "../ChatterLine";
import { isRevealing, requestSkip } from "../chatter";
import { playBlip, playCatch, playHuntHit, playHuntMiss } from "../audio";
import { prefersReducedMotion } from "../reducedMotion";
import { NPCS, type Line, type NpcId } from "../content";
import { ChoiceList } from "../ChoiceList";
import { PlayerFace } from "../PlayerFace";
import { GoOn, HeartRow, TalkBox } from "../TalkBox";
import type { PlayerLook } from "../artSpec";
import { fetchPainting } from "../motion/LivePainting";
import { EVE_PLACES, evePlace } from "./eveningPlaces";
import { Backing, painted } from "./Painted";
import { CAFE_BOX, paintCafe, paintRing, paintValves, paintWheel, VALVE_BOX, VH, VW, WHEEL, type Box } from "./art";
import {
  BEATS,
  beatName,
  cafeRight,
  evenings,
  seatOf,
  steamAt,
  turnRate,
  TURN,
  type Beat,
  type CafeWrong,
  type Call,
  type Evening,
  type FloorScore,
  type Row,
} from "./model";
import type { DayKit } from "./plan";
import { DAY_NAME, EVE, GONE, laterEvening, TOMORROW as LATER_TOMORROW } from "./days";
import {
  CAFE_NO,
  cafeParts,
  CALLS,
  EVE_NAME,
  EVE_NAME_FIRST,
  EVE_SHUT,
  EVENING,
  eveningScene,
  type EveLine,
  JOB,
  K_FIRST,
  K_LINE,
  K_SHORT,
  LOOK,
  NOTE,
  PLAY_LABEL,
  STAY_LABEL,
  TOMORROW,
  VALVE_NO,
  VALVE_PARTS,
  VALVE_YES,
  type CallOption,
  type Part,
} from "./monday";

export const INK = "#16110d";
export const BROWN = "#6a4a32";
export const EDGE = "#3b2318";
export const PAPER = "#f3e6d0";
export const body: CSSProperties = { fontFamily: "var(--font-body)", fontSize: 16, lineHeight: 1.5, color: INK, margin: 0 };
export const small: CSSProperties = { ...body, fontSize: 15, color: BROWN };
export const title: CSSProperties = { fontFamily: "var(--font-title)", fontSize: 24, lineHeight: 1.2, color: INK, margin: 0, fontWeight: 400 };

/** At Colt's plant, Holt's lines are Colt's (coltVoice.ts). GameApp hands over the same voice the dialogue uses. */
let V = (t: string): string => t;
export function setFlowVoice(fn: (t: string) => string): void {
  V = fn;
}
export const voice = (t: string): string => V(t);

/** Dims the world and holds one panel. E does what Enter does, on whatever button has the focus. */
export function Shade({ children, testId, dark = false, lake = false, clear = false, low = false, aside = false, label }: { children: ReactNode; testId: string; dark?: boolean; /** The evening: the lake stays in view behind it. */ lake?: boolean; /** Nothing is dimmed: there is a painting behind it. */ clear?: boolean; /** The panel sits at the bottom. */ low?: boolean; /** On a wide screen it stands to the left, so you can see what's behind it. */ aside?: boolean; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const focus = () => {
      const el = ref.current;
      if (!el || (el.contains(document.activeElement) && (document.activeElement !== el || !el.querySelector("[data-first]")))) return;
      // A puzzle has no first answer, so there the panel itself takes the focus: a ring round one valve would point at it.
      (el.querySelector<HTMLElement>("[data-first]") ?? el).focus({ preventScroll: true });
    };
    focus();
    const id = window.setInterval(focus, 250);
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && ref.current?.contains(el) && el.tagName === "BUTTON" && !el.dataset.hold) {
        e.preventDefault();
        el.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      data-nav-scope=""
      role="dialog"
      aria-label={label}
      data-testid={testId}
      className="cc-fade-in absolute inset-0 z-40 overflow-y-auto"
      style={{ background: clear ? "transparent" : dark ? "#16110d" : lake ? "rgba(22,17,13,0.25)" : "rgba(22,17,13,0.86)", outline: "none" }}
    >
      <div className={`flex min-h-full flex-col items-center p-3 sm:p-6 ${low ? "justify-end" : "justify-center"} ${aside ? "portrait:justify-end lg:items-start lg:pl-[4%]" : ""}`}>{children}</div>
    </div>
  );
}

export function Btn({ children, onClick, primary, first, testId, disabled, style }: { children: ReactNode; onClick: () => void; primary?: boolean; first?: boolean; testId?: string; disabled?: boolean; style?: CSSProperties }) {
  return (
    <button
      type="button"
      className={(primary ? "paper-btn-primary" : "paper-btn") + " flow-btn"}
      data-testid={testId}
      data-first={first ? "" : undefined}
      disabled={disabled}
      onClick={onClick}
      style={{ fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.4, ...style }}
    >
      {children}
    </button>
  );
}

/** A 320 x 180 picture at the largest whole-number size that leaves room for the words under it. */
export function Picture({ paint, still, children, reserve = 230 }: { paint: (g: CanvasRenderingContext2D, t: number) => void; still: boolean; children?: (zoom: number) => ReactNode; reserve?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const fn = useRef(paint);
  fn.current = paint;
  useLayoutEffect(() => {
    const read = () => setZoom(Math.max(1, Math.min(4, Math.floor(Math.min((window.innerWidth - 24) / VW, (window.innerHeight - reserve) / VH)))));
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [reserve]);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      fn.current(g, (now - t0) / 1000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [still]);
  return (
    <div style={{ position: "relative", width: VW * zoom, height: VH * zoom, border: `2px solid ${EDGE}`, boxSizing: "content-box", flexShrink: 0 }}>
      <canvas ref={ref} width={VW} height={VH} style={{ width: VW * zoom, height: VH * zoom, imageRendering: "pixelated", display: "block" }} />
      {children?.(zoom)}
    </div>
  );
}

export const spot = (b: Box, zoom: number): CSSProperties => ({
  position: "absolute",
  left: b.x * zoom,
  top: b.y * zoom,
  width: b.w * zoom,
  height: b.h * zoom,
  background: "transparent",
  border: 0,
  padding: 0,
  cursor: "pointer",
});

export function Head({ place, name }: { place: string; name: string }) {
  return (
    <div className="mb-2 flex w-full max-w-[640px] flex-wrap items-baseline justify-between gap-x-4">
      <h2 style={{ ...title, color: PAPER }}>{name}</h2>
      <p style={{ ...small, color: "#e0c9a4" }}>{place}</p>
    </div>
  );
}

/** One line of answer under a look. A miss is said plainly, and you look again. */
export function Say({ text, tone }: { text: string; tone?: "no" | "yes" }) {
  return (
    <p data-testid="look-say" aria-live="polite" style={{ ...body, minHeight: 46, color: tone === "no" ? "#9c3c2c" : tone === "yes" ? "#3d5c44" : INK }}>
      {text}
    </p>
  );
}

export function PictureLook({
  name,
  place,
  ask,
  parts,
  boxes,
  paint,
  right,
  no,
  yes,
  onMiss,
  onDone,
  testId,
}: {
  name: string;
  place: string;
  ask: string;
  parts: Part[];
  boxes: Record<string, Box>;
  paint: (g: CanvasRenderingContext2D, t: number, found: boolean) => void;
  right: (id: string) => boolean;
  no: string;
  yes?: string;
  onMiss: () => void;
  onDone: () => void;
  testId: string;
}) {
  const still = prefersReducedMotion();
  const [on, setOn] = useState<string | null>(null);
  const [miss, setMiss] = useState(false);
  const [found, setFound] = useState(false);
  const part = parts.find((p) => p.id === on) ?? null;
  const pick = (id: string) => {
    if (found) return;
    setOn(id);
    setMiss(false);
    playBlip("click");
  };
  const say = () => {
    if (!part) return;
    if (right(part.id)) {
      setFound(true);
      playHuntHit();
      if (!yes) window.setTimeout(onDone, still ? 50 : 700);
      return;
    }
    setMiss(true);
    playHuntMiss();
    onMiss();
  };
  return (
    <Shade testId={testId} label={name}>
      <Head name={name} place={place} />
      <Picture still={still} paint={(g, t) => {
        paint(g, t, found);
        if (on) paintRing(g, boxes[on], t, still);
      }}>
        {(zoom) => parts.map((p) => (
          <button key={p.id} type="button" aria-label={p.name} aria-pressed={on === p.id} data-testid={`look-${p.id}`} onClick={() => pick(p.id)} className="flow-spot" style={spot(boxes[p.id], zoom)} />
        ))}
      </Picture>
      <div className="paper mt-3 w-full max-w-[640px] p-3 sm:p-4">
        <Say text={found && yes ? yes : miss ? no : part ? part.say : ask} tone={found ? "yes" : miss ? "no" : undefined} />
        {found && yes ? (
          <Btn primary first onClick={onDone} testId="look-next">Write it down</Btn>
        ) : (
          <Btn primary disabled={!part || found || miss} onClick={say} testId="look-confirm">That's the one</Btn>
        )}
      </div>
    </Shade>
  );
}

export function CafeLook({ wrong, onDone, onMiss }: { wrong: CafeWrong; onDone: () => void; onMiss: () => void }) {
  const still = prefersReducedMotion();
  return (
    <PictureLook
      testId="flow-look-cafe"
      name={LOOK.cafe.title}
      place={LOOK.cafe.place}
      ask={LOOK.cafe.ask}
      parts={cafeParts(wrong)}
      boxes={CAFE_BOX}
      paint={(g, t, found) => paintCafe(g, { wrong, t, still, mark: found })}
      right={(id) => cafeRight(wrong, id)}
      no={CAFE_NO}
      onMiss={onMiss}
      onDone={onDone}
    />
  );
}

export function ValveLook({ onDone, onMiss }: { onDone: () => void; onMiss: () => void }) {
  const still = prefersReducedMotion();
  return (
    <PictureLook
      testId="flow-look-valves"
      name={LOOK.valves.title}
      place={LOOK.valves.place}
      ask={LOOK.valves.ask}
      parts={VALVE_PARTS}
      boxes={VALVE_BOX}
      paint={(g, t) => paintValves(g, { t, still })}
      right={(id) => id === "14-B"}
      no={VALVE_NO}
      yes={VALVE_YES}
      onMiss={onMiss}
      onDone={onDone}
    />
  );
}

const lamp = (on: boolean): CSSProperties => ({ width: 12, height: 12, flexShrink: 0, border: `1px solid ${EDGE}`, background: on ? "#8cb094" : "#3a2a22" });

/** One list of valves: the board's lamps, or the night crew's handwriting. */
function Sheet({ kind, rows, on, onPick, dim }: { kind: "board" | "log"; rows: Row[]; on?: string | null; onPick?: (id: string) => void; dim?: boolean }) {
  const board = kind === "board";
  const ink = board ? "#e2dacd" : INK;
  return (
    <div
      data-testid={`sheet-${kind}${dim ? "-copy" : ""}`}
      style={{ background: board ? "#2a221b" : "#f8f0de", border: `2px solid ${EDGE}`, outline: board ? "2px solid #6a4a32" : undefined, padding: "8px 6px", flex: "1 1 0", minWidth: 0 }}
    >
      <p style={{ ...small, color: board ? "#e8c450" : "#8a4820", marginBottom: 6 }}>{board ? "Board A" : "Night log"}{dim ? " · your copy" : ""}</p>
      <p style={{ ...small, marginBottom: 6, color: board ? "#c8bcac" : BROWN }}>{board ? LOOK.now : LOOK.order}</p>
      {rows.map((r) => {
        const inner = (
          <>
            {board ? <span aria-hidden style={lamp(r.state === "OPEN")} /> : null}
            <span style={{ flex: 1, textAlign: "left" }}>{r.valve}</span>
            <span>{r.state}</span>
          </>
        );
        const row: CSSProperties = { ...body, color: ink, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 38, padding: "2px 6px", background: on === r.id ? (board ? "#5a3a1c" : "#f0d28a") : "transparent", border: 0, borderBottom: `1px solid ${board ? "#4a3a2c" : "#dcc8aa"}` };
        return onPick ? (
          <button key={r.id} type="button" className="flow-spot" data-testid={`row-${r.id}`} aria-pressed={on === r.id} onClick={() => onPick(r.id)} style={{ ...row, cursor: "pointer" }}>{inner}</button>
        ) : (
          <div key={r.id} style={row}>{inner}</div>
        );
      })}
      <p style={{ ...small, marginTop: 8, textAlign: "right", color: board ? "#c8bcac" : BROWN }}>{board ? LOOK.lamp : LOOK.signed}</p>
    </div>
  );
}

/** Board A or the night log. The first one is copied down; the second is read against that copy. */
export function SheetLook({ kind, board, log, other, wrong, onDone, onMiss, onBack }: { kind: "board" | "log"; board: Row[]; log: Row[]; other: boolean; wrong: string; onDone: (matched: boolean) => void; onMiss: (all: boolean) => void; onBack: () => void }) {
  const [on, setOn] = useState<string | null>(null);
  const [say, setSay] = useState<{ text: string; tone?: "no" | "yes" } | null>(null);
  const [found, setFound] = useState(false);
  const words = LOOK[kind];
  const mine = kind === "board" ? board : log;
  const theirs = kind === "board" ? log : board;
  const row = mine.find((r) => r.id === on);
  return (
    <Shade testId={`flow-look-${kind}`} label={words.title}>
      <Head name={words.title} place={words.place} />
      <div className="flex w-full max-w-[640px] flex-row items-start gap-2 sm:gap-3">
        <Sheet kind={kind} rows={mine} on={on} onPick={other && !found ? (id) => { setOn(id); setSay(null); playBlip("click"); } : undefined} />
        {other ? <Sheet kind={kind === "board" ? "log" : "board"} rows={theirs} dim on={found ? wrong : null} /> : null}
      </div>
      <div className="paper mt-3 w-full max-w-[640px] p-3 sm:p-4">
        {other ? (
          <>
            <Say text={found ? LOOK.got : say?.text ?? (row ? `${row.valve}, ${row.state.toLowerCase()}.` : words.ask)} tone={found ? "yes" : say?.tone} />
            {found ? (
              <Btn primary first testId="look-next" onClick={() => onDone(true)}>Write it down</Btn>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Btn primary testId="look-confirm" disabled={!row || say?.tone === "no"} onClick={() => {
                  if (on === wrong) {
                    setFound(true);
                    playHuntHit();
                    return;
                  }
                  setSay({ text: LOOK.same, tone: "no" });
                  playHuntMiss();
                  onMiss(false);
                }}>This line doesn't match</Btn>
                <Btn testId="look-clean" style={{ textAlign: "center" }} onClick={() => {
                  setOn(null);
                  setSay({ text: LOOK.allSame, tone: "no" });
                  playHuntMiss();
                  onMiss(true);
                }}>They all match</Btn>
              </div>
            )}
          </>
        ) : (
          <>
            <p style={{ ...body, marginBottom: 10 }}>{words.first}</p>
            <Btn primary first testId="look-copy" onClick={() => onDone(false)}>Copy it down</Btn>
          </>
        )}
        {found ? null : <Btn testId="look-back" style={{ marginTop: 8, textAlign: "center" }} onClick={onBack}>Step back</Btn>}
      </div>
    </Shade>
  );
}

/** One way it could go, with what you get and what it costs, in letters big enough to weigh. */
export function CallBtn({ id, name, gain, cost, first, on, onClick }: { id: string; name: string; gain: string; cost: string; first: boolean; on: boolean; onClick: () => void }) {
  const line = (sign: string, text: string, color: string) => (
    <span style={{ ...body, fontSize: 16, lineHeight: 1.4, display: "grid", gridTemplateColumns: "18px 1fr", color }}><span aria-hidden>{sign}</span><span>{V(text)}</span></span>
  );
  return (
    <button type="button" className="paper-btn flow-btn" data-testid={`call-${id}`} data-first={first ? "" : undefined} aria-pressed={on} onClick={onClick} style={{ fontFamily: "var(--font-body)", padding: "14px 16px", outline: on ? `2px solid ${EDGE}` : undefined }}>
      <span style={{ ...body, display: "block", fontSize: 19, lineHeight: 1.3, marginBottom: 4 }}>{V(name)}</span>
      {line("+", gain, "#2f4a36")}
      {line("-", cost, "#8a2f22")}
    </button>
  );
}

/** What you saw, in Holt's words, and who hears it. */
export function NoteCard({ time, chosen, onChoose, onClose }: { time: string; chosen: CallOption["id"] | null; onChoose: (id: CallOption["id"]) => void; onClose: () => void }) {
  return (
    <Shade testId="flow-note" label="Your note">
      <div className="paper cc-paper-in w-full max-w-[760px] p-4 sm:p-7">
        <p style={{ ...small, fontSize: 15 }}>{NOTE.head}</p>
        <div style={{ margin: "8px 0 14px", padding: "12px 14px", background: "#f8f0de", border: `1px solid ${BROWN}` }}>
          <p style={{ ...body, fontSize: 18 }} data-testid="note-text">{time} · {NOTE.place}</p>
          <p style={{ ...body, fontSize: 18 }}>{NOTE.saw}</p>
          <p style={{ ...body, fontSize: 16, color: BROWN, marginTop: 4 }}>{NOTE.who}</p>
        </div>
        <p style={{ ...body, fontSize: 17, marginBottom: 12 }}>{NOTE.ask}</p>
        <div className="flex flex-col gap-3">
          {CALLS.map((c, i) => (
            <CallBtn key={c.id} id={c.id} name={c.title} gain={c.gain} cost={c.cost} first={i === 0} on={chosen === c.id} onClick={() => onChoose(c.id)} />
          ))}
        </div>
        <p style={{ ...small, fontSize: 15, marginTop: 12 }}>{NOTE.after}</p>
        {chosen ? <Btn testId="note-close" style={{ marginTop: 8, textAlign: "center" }} onClick={onClose}>Put it back in your pocket</Btn> : null}
      </div>
    </Shade>
  );
}

/** Monday's job: put your hand on the right valve, turn it, watch the needle, stop. */
export function ValveJob({ call, onDone }: { call: "told" | "wrote"; onDone: (tight: boolean) => void }) {
  const still = prefersReducedMotion();
  const [phase, setPhase] = useState<"hand" | "turn" | "done">("hand");
  const [line, setLine] = useState<string>(JOB.open[call]);
  const [on, setOn] = useState<string | null>(null);
  const [tight, setTight] = useState(false);
  const angle = useRef(0);
  const speed = useRef(0);
  const holding = useRef(false);
  const rest = useRef(0);
  const drag = useRef<{ id: number; q: number } | null>(null);
  const last = useRef(0);
  const wheel = useRef<HTMLDivElement>(null);
  const over = useRef(false);

  useEffect(() => {
    if (phase !== "turn") return;
    const down = (e: KeyboardEvent) => {
      if (["Space", "Enter", "KeyE", "ArrowRight", "KeyD"].includes(e.code)) {
        e.preventDefault();
        holding.current = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (["Space", "Enter", "KeyE", "ArrowRight", "KeyD"].includes(e.code)) {
        e.preventDefault();
        holding.current = false;
      }
    };
    const off = () => {
      holding.current = false;
      drag.current = null;
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", off);
    window.addEventListener("pointerup", off);
    window.addEventListener("pointercancel", off);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", off);
      window.removeEventListener("pointerup", off);
      window.removeEventListener("pointercancel", off);
    };
  }, [phase]);

  const finish = (t: boolean) => {
    if (over.current) return;
    over.current = true;
    setTight(t);
    setPhase("done");
    setLine(t ? JOB.tight : JOB.shut);
    if (t) playBlip("warn");
    else playCatch();
  };

  const step = (t: number) => {
    const dt = Math.min(0.05, Math.max(0, t - last.current));
    last.current = t;
    if (phase !== "turn") return;
    const want = holding.current ? turnRate(angle.current) : 0;
    // The wheel has some weight: it takes a moment to start, and it coasts a little when you let go.
    speed.current += (want - speed.current) * Math.min(1, dt * (want ? 7 : 9));
    if (!drag.current) angle.current += speed.current * dt;
    const seat = seatOf(angle.current);
    if (angle.current > TURN.tight + 25) finish(true);
    else if (seat !== "open" && !holding.current && !drag.current && speed.current < 12) {
      rest.current += dt;
      if (rest.current > 0.35) finish(seat === "tight");
    } else rest.current = 0;
  };

  const at = (e: { clientX: number; clientY: number }) => {
    const box = wheel.current?.getBoundingClientRect();
    if (!box) return 0;
    return (Math.atan2(e.clientY - (box.top + box.height / 2), e.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
  };

  if (phase === "hand") {
    return (
      <Shade testId="flow-job" label="Shut 14-B">
        <Head name="Shut 14-B" place="Control, with Elena" />
        <Picture still={still} paint={(g, t) => {
          paintValves(g, { t, still });
          if (on) paintRing(g, VALVE_BOX[on], t, still);
        }}>
          {(zoom) => VALVE_PARTS.map((p) => (
            <button key={p.id} type="button" aria-label={p.name} data-testid={`hand-${p.id}`} className="flow-spot" style={spot(VALVE_BOX[p.id], zoom)} onClick={() => {
              setOn(p.id);
              if (p.id === "14-B") {
                playHuntHit();
                setLine(JOB.turn);
                window.setTimeout(() => {
                  last.current = 0;
                  setPhase("turn");
                }, still ? 50 : 450);
              } else {
                playHuntMiss();
                setLine(JOB.wrongTag);
              }
            }} />
          ))}
        </Picture>
        <Spoken line={line} />
      </Shade>
    );
  }
  return (
    <Shade testId="flow-job" label="Shut 14-B">
      <Head name="Shut 14-B" place="Control, with Elena" />
      <Picture still={still} paint={(g, t) => {
        step(t);
        const a = angle.current;
        paintWheel(g, { t, still, angle: a, steam: steamAt(a) / 40, past: Math.max(0, (a - TURN.shut) / (TURN.tight - TURN.shut)), done: phase === "done" });
      }}>
        {(zoom) => (
          <div
            ref={wheel}
            data-testid="wheel"
            data-hold=""
            style={{ position: "absolute", left: (WHEEL.cx - WHEEL.r - 10) * zoom, top: (WHEEL.cy - WHEEL.r - 10) * zoom, width: (WHEEL.r + 10) * 2 * zoom, height: (WHEEL.r + 10) * 2 * zoom, touchAction: "none", cursor: phase === "turn" ? "grab" : "default" }}
            onPointerDown={(e) => {
              if (phase !== "turn") return;
              drag.current = { id: e.pointerId, q: at(e) };
              speed.current = 0;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              const q = at(e);
              let by = q - d.q;
              if (by > 180) by -= 360;
              if (by < -180) by += 360;
              d.q = q;
              // Clockwise only: it is a valve you are shutting. Stiffer near the seat.
              if (by > 0) angle.current += Math.min(by, 40) * (turnRate(angle.current) / TURN.fast);
            }}
          />
        )}
      </Picture>
      <Spoken line={line} room={longest(JOB.open[call], { ...JOB, open: "" })} />
      <div className="mt-2 w-full max-w-[640px]">
        {phase === "done" ? (
          <Btn primary first testId="job-done" onClick={() => onDone(tight)}>Step back</Btn>
        ) : (
          <button
            type="button"
            className="paper-btn-primary flow-btn"
            data-testid="job-turn"
            data-hold=""
            data-first=""
            style={{ fontFamily: "var(--font-body)", fontSize: 16, minHeight: 56, touchAction: "none", userSelect: "none" }}
            onPointerDown={(e) => {
              e.preventDefault();
              holding.current = true;
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            Hold to turn. Let go to stop.
          </button>
        )}
      </div>
    </Shade>
  );
}

const WHO: Record<string, NpcId> = { Elena: "elena", Mabel: "mabel", Holt: "holt", Tommy: "tommy", Marcus: "marcus", Jordan: "jordan", Priya: "priya" };
/** The longest thing anybody says in a job, so its box can be that tall from the start. */
export function longest(...from: unknown[]): string {
  const all = (v: unknown): string[] => (typeof v === "string" ? (/^\w+: /.test(v) ? [v] : []) : v && typeof v === "object" ? Object.values(v).flatMap(all) : []);
  return from.flatMap(all).reduce((a, b) => (V(b).length > V(a).length ? b : a), "");
}
/**
 * "Elena: Hand on fourteen-B." with her face beside it. `room` is the longest line the box will have to hold: without
 * it the card grows when somebody says more, and the button you are holding moves out from under your thumb.
 */
export function Spoken({ line, room }: { line: string; room?: string }) {
  const m = /^(\w+): (.+)$/.exec(V(line));
  const who = m ? WHO[m[1]] : undefined;
  return (
    <div className="paper mt-3 flex w-full max-w-[640px] items-start gap-3 p-3" data-testid="job-line">
      {who ? <div className="shrink-0"><AnimeFace id={who} size={48} /></div> : null}
      <div style={{ minHeight: 48 }}>
        {m ? <p style={{ ...small, color: "#8a4820" }}>{m[1]}</p> : null}
        <div style={{ display: "grid" }}>
          <div style={{ gridArea: "1 / 1" }}><Chatter key={line} text={m ? m[2] : line} voice={m ? m[1] : "narrator"} className="flow-line" /></div>
          <p aria-hidden="true" className="flow-line" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{V(room || line).replace(/^\w+: /, "")}</p>
        </div>
      </div>
    </div>
  );
}

/** A jump in the day: the time, one line, go on. */
const EVE_WHO: Record<Exclude<Evening, "home">, string> = { mabel: "Mabel", elena: "Elena", holt: "Holt", tommy: "Tommy", marcus: "Marcus", jordan: "Jordan", priya: "Priya" };
/** `first`: Monday of the first week, when nobody knows you yet. On Tuesday Elena is only as far as her van. */
const eveName = (id: Evening, day = 0) => (day === 1 && id === "mabel" ? EVE_NAME_FIRST : day === 2 && id === "elena" ? "Walk out with Elena" : EVE[id]?.name ?? EVE_NAME[id] ?? "");

/** Down the stairs from the café, any evening: every cabinet, the prize case, and no clock. */
export function ParlorDoor({ jar = 0, testId = "eve-parlor", onParlor }: { jar?: number; testId?: string; onParlor: () => void }) {
  return (
    <button type="button" className="paper-btn flow-btn w-full" data-testid={testId} onClick={onParlor} style={{ display: "flex", alignItems: "center", gap: 14, textAlign: "left", padding: "10px 12px", fontFamily: "var(--font-body)", background: "#2a1f33", color: "#f3e6d0", borderColor: "#16110d" }}>
      <span aria-hidden className="flex shrink-0 gap-1" style={{ width: 48, justifyContent: "center" }}>
        {["#4f8a5b", "#c4783a", "#3f6fb0"].map((c) => <span key={c} style={{ width: 13, height: 24, background: c, borderTop: "6px solid #f3e6d0", borderBottom: "5px solid #16110d" }} />)}
      </span>
      <span>
        <span style={{ ...body, fontSize: 17, display: "block", color: "#f3e6d0" }}>Mabel's arcade is open</span>
        <span style={{ ...small, display: "block", color: "#cdb8d6" }}>Eleven cabinets. It doesn't use up your evening.{jar ? ` ${jar} token${jar === 1 ? "" : "s"} in your jar.` : ""}</span>
      </span>
    </button>
  );
}

/** Where the evening goes. One person; the others stay closed. The parlor is there before and after. */
export function EveningCard({ call, day = 1, kit = null, noGames = false, rested = false, later, jar, onParlor, onPick }: { /** How the rest of the shift went. */ later?: string; /** Tokens in your jar. */ jar?: number; /** Not while the parlor's roped off. */ onParlor?: () => void; call: Call; day?: number; /** After week 1. */ kit?: DayKit | null; /** You slept all weekend (weekend/socials.ts). */ rested?: boolean; /** The parlor is roped off. */ noGames?: boolean; onPick: (id: Evening) => void }) {
  const list = evenings(call, day, kit, rested);
  const firstDay = day === 1 && !kit, on = kit ? 0 : day;
  // You told somebody, so you stayed late with them. The others aren't listed as shut doors: a row of grey buttons read
  // as having no time for anything, the games included (the owner's note, 26 Dec).
  const late = call === "told" && list.filter((o) => o.open).length === 1;
  const words = kit ? kit.gone : day === 1 ? { spent: EVENING.spent, gone: EVENING.gone } : GONE[day as 2];
  return (
    <div className="cc-dusk-in absolute inset-0 z-40 overflow-hidden bg-[#16110d]">
      <Backing place={EVE_PLACES["eve-lot"]} at={72} />
      <Shade clear aside testId="flow-evening" label={EVENING.title}>
        <div className="paper cc-paper-in w-full max-w-[560px] p-4 sm:p-6">
          {later ? (
            <div className="mb-3 pb-3" style={{ borderBottom: "1px solid #cbb693" }}>
              <p style={{ fontFamily: "var(--font-title)", fontSize: 24, lineHeight: 1.1, color: "#8a4820", margin: 0 }}>15:30</p>
              <p style={{ ...body, marginTop: 4 }} data-testid="eve-later">{V(later)}</p>
            </div>
          ) : null}
          <h2 style={title}>{EVENING.title}</h2>
          {onParlor ? (
            <>
              <p style={{ ...body, fontSize: 17, margin: "4px 0 10px" }}>{EVENING.ask}</p>
              <ParlorDoor jar={jar} onParlor={onParlor} />
            </>
          ) : null}
          <p style={{ ...body, fontSize: 17, margin: onParlor ? "14px 0 8px" : "4px 0 10px" }} data-testid="eve-then">
            {late ? V(firstDay ? `${words.spent}. ${EVE_SHUT.home}.` : `${words.spent}. ${EVENING.only}`) : onParlor ? EVENING.then : EVENING.where}
          </p>
          <div className="flex flex-col gap-2">
            {list.filter((o) => o.open || !late).map((o, i, shown) => {
              const why = o.open ? "" : words.gone;
              return (
                <button key={o.id} type="button" className="paper-btn flow-btn" data-testid={`eve-${o.id}`} data-first={o.open && shown.findIndex((x) => x.open) === i ? "" : undefined} disabled={!o.open} onClick={() => onPick(o.id)} style={{ fontFamily: "var(--font-body)", fontSize: 17, display: "flex", alignItems: "center", gap: 14 }}>
                  {o.id === "home" ? <span aria-hidden style={{ width: 48, height: 48, flexShrink: 0 }} /> : <AnimeFace id={o.id} size={48} />}
                  <span>
                    <span style={{ ...body, fontSize: 17, display: "block" }}>{V(noGames && o.id === "mabel" && !firstDay ? "Help Mabel close up" : noGames ? eveName(o.id, on).replace("in the parlor", "in the café").replace("Bowling with Jordan", "Sit with Jordan") : eveName(o.id, on))}</span>
                    {why ? <span style={{ ...small, fontSize: 15, display: "block" }}>{why}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Shade>
    </div>
  );
}

/** A few lines with someone, in the place it happens, then their game or goodnight. They ask you things, and you answer. */
export function EveningScene({ who, call, day = 1, said, look, hearts, shut = false, onPlay, onEnd }: { who: Evening; call: Call; day?: number; /** After week 1 (plan.ts eveLines). */ said?: EveLine[]; /** Your hoodie and hair, for when you sit down in the picture. */ look?: PlayerLook; hearts?: number; /** The parlor is roped off. */ shut?: boolean; onPlay?: () => void; onEnd: () => void }) {
  const lines: EveLine[] = said ?? (day === 1 ? eveningScene(who, call) : laterEvening(day as 2, who, call as "told"));
  const [i, setI] = useState(0);
  // What you said to this line. Their answer takes its place.
  const [reply, setReply] = useState<string | null>(null);
  const l = lines[Math.min(i, lines.length - 1)];
  const asks = l.ask && reply === null ? l.ask : null;
  const lastLine = i >= lines.length - 1 && !asks;
  const play = EVE[who]?.play ?? PLAY_LABEL[who];
  // Where you are, unless a line says it has changed: Elena goes, and there's an empty stool.
  const at = lines.slice(0, i + 1).reduce<string | undefined>((now, x) => x.at ?? now, undefined);
  const place = at ? EVE_PLACES[at] : evePlace(who, lines[0].text, shut);
  useEffect(() => {
    fetchPainting(place.src);
    for (const x of lines) if (x.at) fetchPainting(EVE_PLACES[x.at].src);
    // The lines don't change while you're here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.src]);
  // You arrive while the first line is read. By the second, you've sat down.
  const { back, top } = painted(place, i > 0 ? look : undefined);
  const face = l.who ?? who;
  const next = () => {
    if (isRevealing()) return requestSkip();
    setReply(null);
    setI(i + 1);
  };
  return (
    <div className="cc-dusk-in absolute inset-0 z-40 overflow-hidden bg-[#16110d]" data-testid="evening-out" data-place={place.id}>
      {back}
      <Shade clear low testId="flow-evening-scene" label={V(eveName(who, said ? 0 : day))}>
        {top}
        <TalkBox
          testId="eve-talk"
          face={face === "home" ? null : face}
          name={l.who ? V(EVE_WHO[l.who as "mabel"]) : ""}
          role={l.who ? NPCS[l.who].role : undefined}
          hearts={l.who === who && hearts !== undefined ? <HeartRow n={hearts} /> : undefined}
          text={V(reply ?? l.text)}
          voice={l.who ?? "narrator"}
          mood={reply ? "soft" : l.mood}
          live={!!l.who}
          reserve={lines.flatMap((x) => [x.text, ...(x.ask ?? []).map((a) => a[1])]).map(V)}
          onTap={lastLine || asks ? undefined : next}
        >
          {asks ? (
            <ChoiceList choices={asks.map(([label], k) => ({ id: `${who}-${i}-${k}`, label: V(label), k }))} onChoice={(c) => setReply(asks[c.k][1])} you={look ? <PlayerFace look={look} /> : undefined} />
          ) : (
            <div className="eve-go mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
              {lastLine ? (
                <>
                  <Btn first={!onPlay} primary={!onPlay} testId="eve-end" style={{ textAlign: "center", fontSize: 16 }} onClick={onEnd}>{EVE[who]?.stay ?? STAY_LABEL[who]}</Btn>
                  {onPlay && play ? <Btn primary first testId="eve-play" style={{ textAlign: "center", fontSize: 16 }} onClick={onPlay}>{play}</Btn> : null}
                </>
              ) : (
                <GoOn first testId="eve-next" onClick={next} />
              )}
            </div>
          )}
        </TalkBox>
      </Shade>
    </div>
  );
}

function Pips({ name, n, note }: { name: string; n: number; note: string }) {
  const of = 6;
  const lit = Math.max(0, Math.min(of, n));
  return (
    <div className="flex items-center gap-3" role="img" aria-label={`${name}: ${n}`}>
      <span style={{ ...body, width: 112 }}>{name}</span>
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: of }, (_, i) => (
          <span key={i} style={{ width: 16, height: 16, border: `1px solid ${EDGE}`, background: i < lit ? (name === "Coffee" ? "#c4783a" : "#3d5c44") : "#e8d5b8" }} />
        ))}
      </span>
      <span style={small}>{note}</span>
    </div>
  );
}

/** The day in three lines: the plant, the person, the floor. Then a chalk mark, if you earned one. */
export function DuskCard({ plant, person, score, before, marks, call, day = 1, tomorrow, meet = false, later, jar, onParlor, onNext }: { /** Tokens in your jar. */ jar?: number; /** Friday has no evening, so how the day went on is said here. */ later?: string; onParlor?: () => void; /** The first evening of all: the floor's k is new to you, so it's explained. */ meet?: boolean; day?: number; tomorrow?: string; plant: string; person: string; score: FloorScore; before: number; marks: number; call: Call; onNext: () => void }) {
  const mood = score.k > before ? "Up" : score.k < before ? "Down" : "No change";
  return (
    <div className="cc-dusk-in absolute inset-0 z-40 overflow-hidden bg-[#16110d]">
    <Backing place={EVE_PLACES["eve-lot"]} at={72} />
    <Shade clear aside testId="flow-dusk" label="The floor writes back">
      <div className="paper cc-paper-in w-full max-w-[600px] p-4 sm:p-6">
        <p style={small}>{DAY_NAME[day]} · Day {day}</p>
        <h2 style={{ ...title, margin: "4px 0 12px" }}>The floor writes back</h2>
        {later ? <p style={{ ...body, marginBottom: 8 }} data-testid="eve-later">{V(later)}</p> : null}
        <p style={{ ...body, marginBottom: 8 }} data-testid="dusk-plant">{V(plant)}</p>
        <p style={{ ...body, marginBottom: 14 }} data-testid="dusk-person">{V(person)}</p>
        <div style={{ background: "#33473f", border: `3px solid ${BROWN}`, padding: "10px 14px", marginBottom: 14 }}>
          <p style={{ ...small, color: "#e2dacd" }}>Your chalk on Mabel's wall</p>
          <p aria-label={`${marks} chalk ${marks === 1 ? "mark" : "marks"}`} style={{ fontFamily: "var(--font-title)", fontSize: 30, letterSpacing: 6, color: "#ffd98a", margin: 0, lineHeight: 1.1 }} data-testid="dusk-marks">
            {Array.from({ length: marks }, (_, i) => <span key={i} className={i === marks - 1 && call !== "left" ? "flow-chalk" : undefined} style={{ display: "inline-block" }}>/</span>)}
          </p>
        </div>
        <div className="flex flex-col gap-2" style={{ marginBottom: 10 }}>
          <Pips name="Coffee" n={score.coffee} note="trust" />
          <Pips name="Criticality" n={score.criticality} note="saying it out loud" />
        </div>
        {meet ? <p style={{ ...body, marginBottom: 8 }} data-testid="dusk-k-why">{K_FIRST}</p> : null}
        <p style={body} data-testid="dusk-k">
          The floor's k: <strong style={{ fontSize: 20 }}>{score.k.toFixed(2)}</strong> <span style={{ ...body, color: BROWN }}>{mood === "No change" ? mood : `${mood} from ${before.toFixed(2)}`}.</span>
        </p>
        <p style={{ ...body, fontSize: 14, color: BROWN, margin: "4px 0 14px" }}>The lower of the two rows sets it. {meet ? K_SHORT : K_LINE}</p>
        <p style={{ ...body, marginBottom: 12 }}>{V(tomorrow ?? (day === 1 ? TOMORROW : LATER_TOMORROW[day]))}</p>
        <Btn primary first testId="eod-next" onClick={onNext}>{day === 5 ? "Walk out to the lake" : "Clock out"}</Btn>
        {onParlor ? <div className="mt-2"><ParlorDoor testId="dusk-parlor" jar={jar} onParlor={onParlor} /></div> : null}
      </div>
    </Shade>
    </div>
  );
}

/** What replaces the task list: the time, where you are, one line, and how far through the shift you are. */
export function Notebook({ time, room, beat, line, k, seen, day = 1, first = true, onNote }: { day?: number; /** Week 1. */ first?: boolean; time: string; room: string; beat: Beat; line: string; k: number; seen?: string; onNote?: () => void }) {
  const at = BEATS.findIndex((b) => b.id === beat);
  return (
    <div data-testid="notebook">
      <div className="flex items-baseline justify-between gap-2">
        <span className="cc-label">{time}</span>
        <span className="cc-label-sm">{room}</span>
      </div>
      <div className="mt-2 flex items-center gap-1" role="img" aria-label={`${beatName(beat, day, first)}, part ${at + 1} of ${BEATS.length}`}>
        {BEATS.map((b, i) => (
          <span key={b.id} style={{ height: 6, flex: 1, border: `1px solid ${EDGE}`, background: i < at ? "#6b8f71" : i === at ? "#e8a860" : "#e8d5b8" }} />
        ))}
      </div>
      <p style={{ ...small, marginTop: 4 }}>{beatName(beat, day, first)}{seen ? ` · ${seen}` : ""}</p>
      <p style={{ ...body, fontSize: 14, marginTop: 4 }} data-testid="notebook-line">{V(line)}</p>
      {onNote ? (
        <button type="button" className="paper-btn pointer-events-auto flow-btn" data-testid="open-note" onClick={(e) => { onNote(); (e.target as HTMLElement).blur(); }} style={{ fontFamily: "var(--font-body)", fontSize: 14, minHeight: 36, padding: "4px 8px", marginTop: 6, textAlign: "center" }}>
          Your note (N)
        </button>
      ) : null}
      {/* Monday's last card says what this is, so it isn't here before then. */}
      {first && day === 1 ? null : <p style={{ ...small, marginTop: 6, borderTop: "1px solid rgba(59,35,24,0.3)", paddingTop: 4 }}>The floor's k {k.toFixed(2)}</p>}
    </div>
  );
}
