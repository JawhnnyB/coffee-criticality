"use client";

/**
 * One cabinet, whichever game is in it: how to play, the game, and the ticket it prints when you're done. The game
 * itself is a plain object (kit.ts); this gives it a clock, a picture to draw on, something to press, and a voice.
 */
import { type PointerEvent as Touched, useCallback, useEffect, useRef, useState } from "react";
import { AnimeFace } from "../AnimeFace";
import { Bezel } from "../Arcade";
import type { PlayerLook } from "../artSpec";
import { unlockAudio } from "../audio";
import { actHeld, binds } from "../binds";
import { cabContext } from "../cabCanvas";
import { type CabLevel, LADDERS } from "../cabLevels";
import type { Mood } from "../content";
import { shakeOn } from "../frameRate";
import { shiftHeld } from "../hold";
import { hostOwnsKey } from "../keyGate";
import type { PlantType } from "../plant";
import { prefersReducedMotion } from "../reducedMotion";
import { CAB_GAMES } from "./games";
import { HOSTS, lineFor } from "./hosts";
import { type Base, type Cab, type Extra, type In, idle, pic, rnd } from "./kit";
import { playCues } from "./sounds";

export interface Paid {
  tokens: number;
  jar: number;
  /** What this run opened, in a few words. */
  opened: string | null;
}
const STEP = 1 / 60;
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function CabinetGame({ id, level, day, look, back, plant, from, onPay, onLeave, onPrizes }: {
  id: string;
  level: CabLevel;
  day: number;
  look: PlayerLook;
  back: string;
  plant?: PlantType;
  from?: string;
  onPay: (score: number, left: number) => Paid;
  onLeave: () => void;
  onPrizes: () => void;
}) {
  const def = CAB_GAMES[id] as Cab<Base>;
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<Base | null>(null);
  const input = useRef<In>(idle());
  const phaseRef = useRef<"ready" | "play" | "done">("ready");
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const [hud, setHud] = useState<string[]>([]);
  const [extra, setExtra] = useState<Extra[]>([]);
  const [said, setSaid] = useState<{ text: string; mood: Mood; n: number } | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const [coarse, setCoarse] = useState(false);
  const run = useRef(0);
  /** The level this run was dealt at. Clearing it opens the next one before the ticket's printed. */
  const [dealt, setDealt] = useState<CabLevel>(level);
  const props = useRef({ level, day, look, plant, from, onPay, onLeave });
  props.current = { level, day, look, plant, from, onPay, onLeave };
  const talk = useRef({ n: 0, at: -9, on: true });
  const host = HOSTS[id];

  const deal = useCallback(() => {
    run.current += 1;
    const seed = (Math.random() * 1e9) | 0;
    state.current = def.fresh({ level: props.current.level, day: props.current.day, rnd: rnd(seed), plant: props.current.plant, from: props.current.from });
    setHud(def.hud(state.current));
  }, [def]);
  const say = useCallback((cue: string, now: number) => {
    const t = talk.current, l = lineFor(id, cue, t.n);
    if (!l || (now - t.at < 2.2 && cue !== "hello")) return;
    t.n += 1;
    t.at = now;
    setSaid({ text: l[0], mood: l[1], n: t.n });
  }, [id]);
  const go = useCallback(() => {
    unlockAudio();
    deal();
    setDealt(props.current.level);
    setPaid(null);
    phaseRef.current = "play";
    setPhase("play");
    playCues(["start"]);
    say("hello", performance.now() / 1000);
    input.current.hit = false;
    input.current.held = false;
  }, [deal, say]);

  useEffect(() => {
    deal();
    say("hello", -99);
    for (const a of def.art) pic(a);
    const m = window.matchMedia?.("(pointer: coarse)");
    setCoarse(!!m?.matches || "ontouchstart" in window);
    // For a bot in a browser: look at the game and nothing else. The game never reads it.
    if (import.meta.env.DEV) (window as unknown as { __cab?: unknown }).__cab = () => ({ id, phase: phaseRef.current, s: state.current });
  }, [deal, def, id, say]);

  // The clock.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const g = cabContext(c);
    if (!g) return;
    let raf = 0, last = performance.now(), owed = 0, shown = 0;
    const calm = prefersReducedMotion(), shake = shakeOn();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const s = state.current;
      if (!s) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (phaseRef.current === "play" && !shiftHeld()) {
        owed += dt;
        const i = input.current;
        while (owed >= STEP) {
          owed -= STEP;
          def.step(s, i, STEP);
          i.hit = false;
          i.let = false;
          i.key = null;
          if (s.over) break;
        }
        if (s.cues.length) { playCues(s.cues); s.cues.length = 0; }
        if (s.says.length) { for (const q of s.says) say(q, now / 1000); s.says.length = 0; }
        if (now - shown > 90) {
          shown = now;
          const h = def.hud(s);
          setHud((was) => (same(was, h) ? was : h));
          const e = def.extra?.(s) ?? [];
          setExtra((was) => (same(was.map((q) => q.id + q.label), e.map((q) => q.id + q.label)) ? was : e));
        }
        if (s.over && phaseRef.current === "play") {
          phaseRef.current = "done";
          const got = props.current.onPay(s.over.score, (s as Base & { left?: number }).left ?? 0);
          setPaid(got);
          setHud(def.hud(s));
          setPhase("done");
          const clears = LADDERS[id]?.clear[Math.min(props.current.level, 2) - 1] ?? def.clear ?? 1;
          playCues([s.over.score >= clears ? "win" : "lose"]);
          for (let k = 0; k < got.tokens; k++) setTimeout(() => playCues(["token"]), 620 + k * 260);
        }
      } else owed = 0;
      if (!shake) s.shake = 0;
      g.imageSmoothingEnabled = false;
      def.draw(g, s, { now: now / 1000, calm, look: props.current.look });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [def, id, say]);

  // The keyboard.
  useEffect(() => {
    const keys = new Set<string>();
    const button = (code: string) => code === "Space" || code === "Enter" || code === binds().interact || code === binds().confirm;
    const walk = () => {
      const h = (c: string) => keys.has(c), i = input.current;
      i.ax = (actHeld(h, "right", "ArrowRight") ? 1 : 0) - (actHeld(h, "left", "ArrowLeft") ? 1 : 0);
      i.ay = (actHeld(h, "down", "ArrowDown") ? 1 : 0) - (actHeld(h, "up", "ArrowUp") ? 1 : 0);
    };
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      if (e.code === "Escape") { props.current.onLeave(); return; }
      const el = e.target as HTMLElement | null;
      if (phaseRef.current !== "play") {
        // Enter and Space press whichever button has the focus; if none has, they start the game.
        if (button(e.code) && !e.repeat && el?.tagName !== "BUTTON" && phaseRef.current === "ready") { e.preventDefault(); go(); }
        return;
      }
      if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      keys.add(e.code);
      const i = input.current;
      i.key = e.code;
      if (button(e.code)) { i.hit = true; i.held = true; i.pointer = false; }
      walk();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (button(e.code) && input.current.held && !input.current.pointer) { input.current.held = false; input.current.let = true; }
      walk();
    };
    const drop = () => { keys.clear(); input.current.held = false; walk(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", drop); };
  }, [go]);

  // The mouse, or a finger.
  const at = (e: Touched<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), i = input.current;
    i.mx = ((e.clientX - r.left) / r.width) * def.w;
    i.my = ((e.clientY - r.top) / r.height) * def.h;
    i.pointer = true;
    i.on = true;
  };
  const onDown = (e: Touched<HTMLElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that has already gone */ } at(e); input.current.held = true; input.current.hit = true; };
  const onUp = (e: Touched<HTMLElement>) => { at(e); if (input.current.held) input.current.let = true; input.current.held = false; if (e.pointerType !== "mouse") input.current.on = false; };
  const onPad = (e: Touched<HTMLElement>) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect(), i = input.current, x = (e.clientX - r.left - r.width / 2) / (r.width * 0.38), y = (e.clientY - r.top - r.height / 2) / (r.height * 0.38), l = Math.max(1, Math.hypot(x, y));
    i.ax = x / l;
    i.ay = y / l;
    i.pointer = true;
    i.on = false;
    e.currentTarget.style.setProperty("--px", `${i.ax * 26}px`);
    e.currentTarget.style.setProperty("--py", `${i.ay * 26}px`);
  };
  const offPad = (e: Touched<HTMLElement>) => { input.current.ax = 0; input.current.ay = 0; e.currentTarget.style.setProperty("--px", "0px"); e.currentTarget.style.setProperty("--py", "0px"); };
  const press = (key: string) => { input.current.key = key; };

  const over = phase === "done" ? state.current?.over : null, need = LADDERS[id]?.clear[Math.min(phase === "ready" ? level : dealt, 2) - 1] ?? def.clear ?? 1;
  // Under the picture for a thumb, beside the talking for a mouse: a row that came and went pushed the top off.
  const buttons = extra.map((x) => (
    <button key={x.id} type="button" className="cab-btn" data-testid={`cab-${x.id}`} onPointerDown={(e) => { e.preventDefault(); press(x.key); }}>
      {x.label}
    </button>
  ));
  return (
    <Bezel tag={def.tag ?? "After the shift"}>
      <div className="cab-hud" data-testid="cab-hud" aria-live="off">
        {hud.map((h, i) => <span key={i}>{h}</span>)}
      </div>
      <canvas
        ref={canvas}
        width={def.w}
        height={def.h}
        data-testid="cab-canvas"
        aria-label={`${def.title}. ${def.how.map((h) => h.join(": ")).join(". ")}`}
        className="cab-play touch-none"
        style={{ imageRendering: "pixelated", cursor: "crosshair" }}
        onPointerDown={onDown}
        onPointerMove={at}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => { if (!input.current.held) input.current.on = false; }}
      />
      {phase === "play" && coarse && (extra.length || def.pad) ? (
        <div className="cab-under">
          {def.pad ? <div className="cab-pad" data-testid="cab-pad" onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone */ } onPad(e); }} onPointerMove={(e) => { if (e.buttons) onPad(e); }} onPointerUp={offPad} onPointerCancel={offPad}><i /></div> : null}
          {buttons}
        </div>
      ) : null}
      <div className="cab-foot">
        {host && said ? (
          <div className="cab-host" data-testid="cab-host">
            <span key={said.n} className="cab-face"><AnimeFace id={host.who} mood={said.mood} size={48} /></span>
            <p>{said.text}</p>
          </div>
        ) : <span />}
        {phase === "play" && !coarse ? buttons : null}
        <button type="button" className="cab-btn cab-quiet" data-testid="cab-leave" onClick={onLeave}>{back}</button>
      </div>
      {phase === "ready" ? (
        <div className="cab-over">
          <div className="cab-ticket" data-testid="cab-ready">
            <h2>{def.title}</h2>
            <dl>{def.how.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
            <p className="cab-aim">{!LADDERS[id] ? `${need} or more pays a second token.` : level < 3 ? `Level ${level}. ${need} or more opens level ${level + 1}.` : "Level 3. There isn't a level 4."}</p>
            <div className="cab-row">
              <button type="button" className="cab-go" data-testid="cab-start" autoFocus onClick={go}>Start</button>
              <button type="button" className="cab-btn" data-testid="cab-not-now" onClick={onLeave}>{back}</button>
            </div>
          </div>
        </div>
      ) : null}
      {over && paid ? (
        <div className="cab-over">
          <div className="cab-ticket cab-out" data-testid="cab-done" data-score={over.score}>
            <h2>{over.head}</h2>
            <p>{over.line}</p>
            <div className="cab-bar" role="img" aria-label={`${over.score} of ${need}`}><i style={{ width: `${Math.min(100, (over.score / need) * 100)}%` }} /><b>{over.score} of {need}</b></div>
            {paid.opened ? <p className="cab-aim">{paid.opened}</p> : null}
            <p className="cab-coins" data-testid="cab-paid" data-tokens={paid.tokens}>
              {Array.from({ length: paid.tokens }, (_, i) => <i key={i} style={{ animationDelay: `${0.6 + i * 0.26}s` }} />)}
              <span>{paid.tokens ? `${paid.tokens} token${paid.tokens === 1 ? "" : "s"}. ${paid.jar} in your jar.` : over.score > 0 ? `That's all this one pays today. ${paid.jar} in your jar.` : `No tokens for that one. ${paid.jar} in your jar.`}</span>
            </p>
            <div className="cab-row">
              <button type="button" className="cab-go" data-testid="cab-again" autoFocus onClick={go}>Play again</button>
              <button type="button" className="cab-btn" data-testid="cab-prizes" onClick={onPrizes}>The prizes</button>
              <button type="button" className="cab-btn" data-testid="cab-out" onClick={onLeave}>{back}</button>
            </div>
          </div>
        </div>
      ) : null}
    </Bezel>
  );
}
