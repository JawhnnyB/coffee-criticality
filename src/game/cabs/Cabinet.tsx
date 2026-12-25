"use client";

/**
 * One cabinet, whichever game is in it: how to play, being shown how if you want that, the game, and the ticket it
 * prints when you're done. The game
 * itself is a plain object (kit.ts); this gives it a clock, a picture to draw on, something to press, and a voice.
 */
import { type PointerEvent as Touched, useCallback, useEffect, useRef, useState } from "react";
import { AnimeFace } from "../AnimeFace";
import { bestOf, markShown, noteBest, wasShown } from "../arcadeBook";
import { Bezel } from "../Arcade";
import type { PlayerLook } from "../artSpec";
import { setHeat, unlockAudio } from "../audio";
import { actHeld, binds } from "../binds";
import { cabContext } from "../cabCanvas";
import { type CabLevel, LADDERS } from "../cabLevels";
import type { Mood } from "../content";
import { shakeOn } from "../frameRate";
import { shiftHeld } from "../hold";
import { hostOwnsKey } from "../keyGate";
import type { PlantType } from "../plant";
import { prefersReducedMotion } from "../reducedMotion";
import { CAB_GAMES, PRACTICE } from "./games";
import { HOSTS, lineFor } from "./hosts";
import { type Base, type Cab, type Extra, type In, idle, pic, point, redSight, rnd } from "./kit";
import { playCues } from "./sounds";

export interface Paid {
  tokens: number;
  jar: number;
  /** What this run opened, in a few words. */
  opened: string | null;
}
type Phase = "ready" | "learn" | "play" | "done";
const STEP = 1 / 60;
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function CabinetGame({ id, level, day, look, back, plant, from, onPay, onLeave, onPrizes, onStart }: {
  id: string;
  level: CabLevel;
  day: number;
  look: PlayerLook;
  back: string;
  plant?: PlantType;
  from?: string;
  onPay: (score: number, left: number, mode?: string) => Paid;
  onLeave: () => void;
  onPrizes: () => void;
  /** For Delay, which has a screen of its own to start. This one only teaches it. */
  onStart?: () => void;
}) {
  const def = (CAB_GAMES[id] ?? PRACTICE[id]) as Cab<Base>;
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<Base | null>(null);
  const input = useRef<In>(idle());
  const phaseRef = useRef<Phase>("ready");
  const [phase, setPhase] = useState<Phase>("ready");
  const [hud, setHud] = useState<string[]>([]);
  const [extra, setExtra] = useState<Extra[]>([]);
  const [said, setSaid] = useState<{ text: string; mood: Mood; n: number } | null>(null);
  const [paid, setPaid] = useState<Paid | null>(null);
  const [coarse, setCoarse] = useState(false);
  const thumb = useRef(false);
  thumb.current = coarse;
  const run = useRef(0);
  /** The level this run was dealt at. Clearing it opens the next one before the ticket's printed. */
  const [dealt, setDealt] = useState<CabLevel>(level);
  const [mode, setMode] = useState<string | undefined>(def.modes?.[0].id);
  /** Which step of being shown you're on, how long you've been on it, and how long since you did it. */
  const les = useRef({ i: 0, on: false, t: 0, good: 0 });
  const [coach, setCoach] = useState<{ i: number; good: boolean }>({ i: 0, good: false });
  const [shown, setShown] = useState(() => wasShown(id));
  const [record, setRecord] = useState<{ was: number | null; best: boolean; n: number; what: string } | null>(null);
  const props = useRef({ level, day, look, plant, from, mode, onPay, onLeave, onStart });
  props.current = { level, day, look, plant, from, mode, onPay, onLeave, onStart };
  const talk = useRef({ n: 0, at: -9, on: true });
  const host = HOSTS[id];

  const deal = useCallback(() => {
    run.current += 1;
    const seed = (Math.random() * 1e9) | 0;
    state.current = def.fresh({ level: props.current.level, day: props.current.day, rnd: rnd(seed), plant: props.current.plant, from: props.current.from ?? props.current.mode });
    setHud(def.hud(state.current));
  }, [def]);
  const say = useCallback((cue: string, now: number) => {
    const t = talk.current, l = lineFor(id, cue, t.n);
    if (!l || (now - t.at < 2.2 && cue !== "hello")) return;
    t.n += 1;
    t.at = now;
    setSaid({ text: l[0], mood: l[1], n: t.n });
  }, [id]);
  /** The next thing to learn, or the first of them, or none left. */
  const learn = useCallback((n: number) => {
    const L = def.lesson;
    if (!L) return;
    if (n === 0) { unlockAudio(); state.current = (L.fresh ?? def.fresh)({ level: 1, day: 1, rnd: rnd(7), plant: props.current.plant }); playCues(["start"]); phaseRef.current = "learn"; setPhase("learn"); }
    les.current = { i: n, on: false, t: 0, good: 0 };
    input.current.hit = false; input.current.held = false; input.current.key = null;
    if (n < L.steps.length) { setCoach({ i: n, good: false }); return; }
    markShown(id); setShown(true); playCues(["win"]); phaseRef.current = "ready"; setPhase("ready"); setExtra([]); deal();
  }, [deal, def, id]);
  const go = useCallback((which?: string) => {
    // You've said you don't need showing, so it stops asking. It's still there if you change your mind.
    if (def.lesson) { markShown(id); setShown(true); }
    if (props.current.onStart) { props.current.onStart(); return; }
    unlockAudio();
    if (which) { props.current.mode = which; setMode(which); }
    deal();
    setDealt(props.current.level);
    setPaid(null);
    setRecord(null);
    setExtra(def.extra?.(state.current as Base) ?? []);
    phaseRef.current = "play";
    setPhase("play");
    playCues(["start"]);
    say("hello", performance.now() / 1000);
    input.current.hit = false;
    input.current.held = false;
  }, [deal, def, id, say]);

  useEffect(() => {
    deal();
    say("hello", -99);
    for (const a of def.art) pic(a);
    const m = window.matchMedia?.("(pointer: coarse)");
    setCoarse(!!m?.matches || "ontouchstart" in window);
    // For a bot in a browser: look at the game and nothing else. The game never reads it.
    if (import.meta.env.DEV) (window as unknown as { __cab?: unknown }).__cab = () => ({ id, phase: phaseRef.current, step: les.current.i, s: state.current });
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
      const L = phaseRef.current === "learn" ? def.lesson?.steps[les.current.i] : undefined;
      if (L && !shiftHeld()) {
        const q = les.current, i = input.current;
        if (!q.on) { q.on = true; q.t = 0; L.set?.(s); }
        q.t += dt;
        if (q.good > 0) { q.good -= dt; if (q.good <= 0) { learn(q.i + 1); raf = raf || 0; } }
        else if (L.read) { if ((i.hit || i.key === "Space" || i.key === "Enter") && q.t > 0.35) learn(q.i + 1); i.hit = false; i.let = false; i.key = null; }
        else {
          owed += dt;
          while (owed >= STEP && q.good <= 0) {
            owed -= STEP;
            def.step(s, i, STEP);
            L.keep?.(s, STEP);
            if (L.done?.(s, i)) { q.good = 0.6; s.cues.push("good"); setCoach({ i: q.i, good: true }); }
            i.hit = false; i.let = false; i.key = null;
            if (s.over) break;
          }
          // Nothing's at stake in here. If it went wrong, it's as it was.
          if (s.over && def.lesson) { state.current = (def.lesson.fresh ?? def.fresh)({ level: 1, day: 1, rnd: rnd((now * 7) | 0), plant: props.current.plant }); q.on = false; q.good = 0; }
        }
        if (s.cues.length) { playCues(s.cues); s.cues.length = 0; }
        if (def.heat) setHeat(def.heat(s) * 0.6);
        s.says.length = 0;
        if (now - shown > 90) { shown = now; const h = def.hud(s), e = def.extra?.(s) ?? []; setHud((was) => (same(was, h) ? was : h)); setExtra((was) => (same(was.map((q0) => q0.id + q0.label), e.map((q0) => q0.id + q0.label)) ? was : e)); }
      } else if (phaseRef.current === "play" && !shiftHeld()) {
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
        if (def.heat) setHeat(def.heat(s));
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
          const got = props.current.onPay(s.over.score, (s as Base & { left?: number }).left ?? 0, props.current.mode);
          const b = s.over.best ?? { id: props.current.mode && props.current.mode !== def.modes?.[0].id ? `${id}:${props.current.mode}` : id, n: s.over.score, what: "" };
          setRecord({ ...noteBest(b.id, b.n), n: b.n, what: b.what });
          setPaid(got);
          setHud(def.hud(s));
          setPhase("done");
          const clears = def.modes?.find((m) => m.id === props.current.mode)?.clear ?? LADDERS[id]?.clear[Math.min(props.current.level, 2) - 1] ?? def.clear ?? 1;
          playCues([s.over.score >= clears ? "win" : "lose"]);
          for (let k = 0; k < got.tokens; k++) setTimeout(() => playCues(["token"]), 620 + k * 260);
        }
      } else owed = 0;
      if (!shake) s.shake = 0;
      g.imageSmoothingEnabled = false;
      const now2 = state.current ?? s;
      def.draw(g, now2, { now: now / 1000, calm, look: props.current.look, touch: thumb.current });
      if (phaseRef.current === "learn" && les.current.on && les.current.good <= 0) { const at = def.lesson?.steps[les.current.i]?.at?.(now2, les.current.t); if (at) point(g, at, calm ? 0 : now / 1000, def.w, def.h); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [def, id, learn, say]);

  // The keyboard.
  useEffect(() => {
    const keys = new Set<string>();
    const button = (code: string) => code === "Space" || code === "Enter" || (!def.use && code === binds().interact) || (code === binds().confirm && !(def.use && code === binds().interact));
    const walk = () => {
      const h = (c: string) => keys.has(c), i = input.current;
      i.ax = (actHeld(h, "right", "ArrowRight") ? 1 : 0) - (actHeld(h, "left", "ArrowLeft") ? 1 : 0);
      i.ay = (actHeld(h, "down", "ArrowDown") ? 1 : 0) - (actHeld(h, "up", "ArrowUp") ? 1 : 0);
    };
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      if (e.code === "Escape") { props.current.onLeave(); return; }
      const el = e.target as HTMLElement | null;
      if (phaseRef.current !== "play" && phaseRef.current !== "learn") {
        // Enter and Space press whichever button has the focus; if none has, they start the game.
        if (button(e.code) && !e.repeat && el?.tagName !== "BUTTON" && phaseRef.current === "ready") { e.preventDefault(); if (def.lesson && !wasShown(id)) learn(0); else go(); }
        return;
      }
      if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      keys.add(e.code);
      const i = input.current;
      i.key = e.code;
      if (def.use && e.code === binds().interact) i.use = true;
      if (button(e.code) && el?.tagName !== "BUTTON") { i.hit = true; i.held = true; i.pointer = false; }
      walk();
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (def.use && e.code === binds().interact) input.current.use = false;
      if (button(e.code) && input.current.held && !input.current.pointer) { input.current.held = false; input.current.let = true; }
      walk();
    };
    const drop = () => { keys.clear(); input.current.held = false; input.current.use = false; walk(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", drop); };
  }, [def, go, id, learn]);

  // The mouse, or a finger.
  const at = (e: Touched<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), i = input.current;
    i.mx = ((e.clientX - r.left) / r.width) * def.w;
    i.my = ((e.clientY - r.top) / r.height) * def.h;
    i.pointer = true;
    i.on = true;
  };
  const onDown = (e: Touched<HTMLElement>) => { e.preventDefault(); if (def.use && e.button === 2) { at(e); input.current.key = "KeyG"; return; } try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that has already gone */ } at(e); input.current.held = true; input.current.hit = true; };
  // With one button down already, a second one arrives as a move. You can throw one without letting go of the trigger.
  const onMove = (e: Touched<HTMLElement>) => {
    at(e);
    if (!def.use || e.pointerType !== "mouse") return;
    const i = input.current;
    if (e.button === 2 && e.buttons & 2) i.key = "KeyG";
    else if (e.button === 0 && e.buttons & 1 && !i.held) { i.held = true; i.hit = true; }
    else if (e.button === 0 && !(e.buttons & 1) && i.held) { i.held = false; i.let = true; }
  };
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
  const press = (x: Extra, down: boolean) => { if (x.use) input.current.use = down; else if (down) input.current.key = x.key; };

  const over = phase === "done" ? state.current?.over : null, first = def.modes?.[0].id, side = mode !== undefined && mode !== first, need = (side ? def.modes?.find((m) => m.id === mode)?.clear : undefined) ?? LADDERS[id]?.clear[Math.min(phase === "ready" ? level : dealt, 2) - 1] ?? def.clear ?? 1, L = phase === "learn" ? def.lesson?.steps[coach.i] : undefined, playing = phase === "play" || phase === "learn", mine = bestOf(id);
  // Under the picture for a thumb, beside the talking for a mouse: a row that came and went pushed the top off.
  const buttons = extra.filter((x) => coarse || !x.use).map((x) => (
    <button key={x.id} type="button" className="cab-btn" data-testid={`cab-${x.id}`} data-use={x.use || undefined} onPointerDown={(e) => { e.preventDefault(); press(x, true); }} onPointerUp={() => press(x, false)} onPointerCancel={() => press(x, false)} onPointerLeave={() => press(x, false)}>
      {x.label}
    </button>
  ));
  return (
    <Bezel tag={def.tag ?? "After the shift"} badge={phase === "learn" ? "Practice" : side && phase !== "ready" ? def.modes?.find((m) => m.id === mode)?.label : undefined}>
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
        style={{ imageRendering: "pixelated", cursor: def.sight && playing ? redSight() : "crosshair" }}
        onContextMenu={(e) => { if (def.use) e.preventDefault(); }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => { if (!input.current.held) input.current.on = false; }}
      />
      {playing && coarse && (extra.length || def.pad) ? (
        <div className="cab-under">
          {def.pad ? <div className="cab-pad" data-testid="cab-pad" onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone */ } onPad(e); }} onPointerMove={(e) => { if (e.buttons) onPad(e); }} onPointerUp={offPad} onPointerCancel={offPad}><i /></div> : null}
          <div className="cab-thumbs">{L?.read ? null : buttons}</div>
        </div>
      ) : null}
      <div className="cab-foot">
        {L ? (
          <div className="cab-coach" data-testid="cab-coach" data-step={coach.i} data-good={coach.good || undefined}>
            <span className="cab-face"><AnimeFace id={host?.who ?? "marcus"} mood={coach.good ? "warm" : "even"} size={48} /></span>
            <p><small>{coach.i + 1} of {def.lesson?.steps.length}</small>{coach.good ? "That's it." : coarse && L.touch ? L.touch : L.say}</p>
            {L.read && !coach.good ? <button type="button" className="cab-go" data-testid="cab-coach-next" onClick={() => learn(coach.i + 1)}>Go on</button> : null}
          </div>
        ) : host && said ? (
          <div className="cab-host" data-testid="cab-host">
            <span key={said.n} className="cab-face"><AnimeFace id={host.who} mood={said.mood} size={48} /></span>
            <p>{said.text}</p>
          </div>
        ) : <span />}
        {playing && !coarse && !L?.read ? buttons : null}
        <button type="button" className="cab-btn cab-quiet" data-testid="cab-leave" onClick={L ? () => { phaseRef.current = "ready"; setPhase("ready"); setExtra([]); deal(); } : onLeave}>{L ? "Skip" : back}</button>
      </div>
      {phase === "ready" ? (
        <div className="cab-over">
          <div className="cab-ticket" data-testid="cab-ready">
            <h2>{def.title}</h2>
            <dl>{((coarse && def.thumbs) || def.how).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
            {onStart ? null : <p className="cab-aim">{!LADDERS[id] ? `${need} or more pays a second token.` : level < 3 ? `Level ${level}. ${need} or more opens level ${level + 1}.` : "Level 3. There isn't a level 4."}{mine ? ` Your best is ${mine}.` : ""}</p>}
            {def.lesson && !shown ? <button type="button" className="cab-go cab-learn" data-testid="cab-learn" autoFocus onClick={() => learn(0)}>Show me how</button> : null}
            {def.modes ? (
              <div className="cab-modes">
                {def.modes.map((m, k) => (
                  <button key={m.id} type="button" className="cab-mode" data-testid={k ? `cab-mode-${m.id}` : "cab-start"} autoFocus={shown && k === 0} onClick={() => go(m.id)}>
                    <b>{m.label}</b>{m.line}{k && bestOf(`${id}:${m.id}`) ? <i>Best: round {bestOf(`${id}:${m.id}`)}</i> : null}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="cab-row">
              {def.modes ? null : <button type="button" className={def.lesson && !shown ? "cab-btn" : "cab-go"} data-testid="cab-start" autoFocus={!def.lesson || shown} onClick={() => go()}>{def.lesson && !shown ? "Just play" : "Start"}</button>}
              {def.lesson && shown ? <button type="button" className="cab-btn" data-testid="cab-learn" onClick={() => learn(0)}>Show me how</button> : null}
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
            {record?.best && record.was !== null ? <p className="cab-best" data-testid="cab-best">New best{record.what ? `, ${record.what} ${record.n}` : ""}. It was {record.was}.</p> : record && !record.best && record.was !== null ? <p className="cab-aim">Your best is {record.what ? `${record.what} ` : ""}{record.was}.{record.was - record.n > 0 && record.was - record.n <= 3 ? ` ${record.was - record.n === 1 ? "One" : record.was - record.n === 2 ? "Two" : "Three"} short of it.` : ""}</p> : null}
            {paid.opened ? <p className="cab-aim">{paid.opened}</p> : null}
            <p className="cab-coins" data-testid="cab-paid" data-tokens={paid.tokens}>
              {Array.from({ length: paid.tokens }, (_, i) => <i key={i} style={{ animationDelay: `${0.6 + i * 0.26}s` }} />)}
              <span>{paid.tokens ? `${paid.tokens} token${paid.tokens === 1 ? "" : "s"}. ${paid.jar} in your jar.` : over.score > 0 ? `That's all this one pays today. ${paid.jar} in your jar.` : `No tokens for that one. ${paid.jar} in your jar.`}</span>
            </p>
            <div className="cab-row">
              <button type="button" className="cab-go" data-testid="cab-again" autoFocus onClick={() => go(mode)}>Play again</button>
              <button type="button" className="cab-btn" data-testid="cab-prizes" onClick={onPrizes}>The prizes</button>
              <button type="button" className="cab-btn" data-testid="cab-out" onClick={onLeave}>{back}</button>
            </div>
          </div>
        </div>
      ) : null}
    </Bezel>
  );
}
