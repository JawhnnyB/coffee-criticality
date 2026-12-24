"use client";

import { LADDERS, TUNE, type CabLevel } from "./cabLevels";
import { cabContext, cabFont } from "./cabCanvas";
import { useEffect, useRef, useState } from "react";
import { STARTUP_BANKS, STARTUP_RHO_ALL_IN, STEPS_OUT, differentialWorth, integralWorthInserted, kOfRho, multiplication, rhoForBanks, sequenceOk, stablePeriod, startupRate } from "./academy/physics";
import { Bezel } from "./Arcade";
import { hostOwnsKey, readHeld } from "./keyGate";
import { actHeld } from "./binds";
import { shiftHeld } from "./hold";
import { ARC, arcFade } from "./arcadePalette";

const W = 320;
const H = 180;

function useKeys(onEsc: () => void) {
  const keys = useRef(new Set<string>());
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      keys.current.add(e.code);
      if (e.code === "Escape") onEsc();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [onEsc]);
  return keys;
}

type Wall = { x: number; y: number; w: number; h: number };
type Hole = {
  name: string;
  par: number;
  cup: { x: number; y: number };
  tee: { x: number; y: number };
  walls: Wall[];
  water?: { x: number; y: number; w: number; h: number };
};

const HOLES: Hole[] = [
  {
    name: "Cafe green",
    par: 2,
    tee: { x: 36, y: 90 },
    cup: { x: 270, y: 90 },
    walls: [
      { x: 8, y: 24, w: 304, h: 8 },
      { x: 8, y: 148, w: 304, h: 8 },
      { x: 8, y: 24, w: 8, h: 132 },
      { x: 304, y: 24, w: 8, h: 132 },
    ],
  },
  {
    name: "Kettle dogleg",
    par: 3,
    tee: { x: 32, y: 140 },
    cup: { x: 270, y: 44 },
    walls: [
      { x: 8, y: 16, w: 304, h: 8 },
      { x: 8, y: 156, w: 304, h: 8 },
      { x: 8, y: 16, w: 8, h: 148 },
      { x: 304, y: 16, w: 8, h: 148 },
      { x: 110, y: 16, w: 16, h: 90 },
      { x: 190, y: 70, w: 16, h: 94 },
    ],
  },
  {
    name: "Van bank",
    par: 3,
    tee: { x: 28, y: 40 },
    cup: { x: 28, y: 140 },
    walls: [
      { x: 8, y: 16, w: 304, h: 8 },
      { x: 8, y: 156, w: 304, h: 8 },
      { x: 8, y: 16, w: 8, h: 148 },
      { x: 304, y: 16, w: 8, h: 148 },
      { x: 70, y: 16, w: 180, h: 70 },
    ],
  },
  {
    name: "Lake lip",
    par: 4,
    tee: { x: 30, y: 90 },
    cup: { x: 280, y: 90 },
    walls: [
      { x: 8, y: 16, w: 304, h: 8 },
      { x: 8, y: 156, w: 304, h: 8 },
      { x: 8, y: 16, w: 8, h: 148 },
      { x: 304, y: 16, w: 8, h: 148 },
    ],
    water: { x: 118, y: 40, w: 84, h: 100 },
  },
  {
    name: "Island core",
    par: 4,
    tee: { x: 36, y: 150 },
    cup: { x: 160, y: 78 },
    walls: [
      { x: 8, y: 16, w: 304, h: 8 },
      { x: 8, y: 156, w: 304, h: 8 },
      { x: 8, y: 16, w: 8, h: 148 },
      { x: 304, y: 16, w: 8, h: 148 },
      { x: 70, y: 50, w: 70, h: 10 },
      { x: 180, y: 110, w: 70, h: 10 },
    ],
    water: { x: 96, y: 108, w: 128, h: 36 },
  },
];

function inRect(x: number, y: number, r: Wall) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function GolfGame({ onDone, onAbort, level = 1 }: { onDone: (score: number) => void; onAbort: () => void; level?: CabLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [card, setCard] = useState<number[] | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    if (card) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let holeI = 0;
    let strokes = 0;
    const cardStrokes: number[] = [];
    let x = HOLES[0].tee.x;
    let y = HOLES[0].tee.y;
    let vx = 0;
    let vy = 0;
    let aim = 0;
    let power = 0;
    let charging = false;
    let sunkT = 0;
    let last = performance.now();
    let raf = 0;
    let mx = W / 2;
    let my = H / 2;

    const held = new Set<string>();
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      held.add(e.code);
      if (e.code === "Escape") onAbort();
      if (e.code === "Space") charging = true;
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.code);
      if (!hostOwnsKey("mini", e.code)) {
        charging = false;
        return;
      }
      if (e.code === "Space" && charging) fire();
    };
    const move = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * W;
      my = ((e.clientY - r.top) / r.height) * H;
    };
    const md = (e: MouseEvent) => {
      e.preventDefault();
      charging = true;
    };
    const mu = () => {
      if (charging) fire();
    };
    const fire = () => {
      charging = false;
      const hole = HOLES[holeI];
      const moving = Math.hypot(vx, vy) > 6;
      if (moving || sunkT > 0) return;
      const p = 0.25 + power * 0.75;
      vx = Math.cos(aim) * (42 + p * 210);
      vy = Math.sin(aim) * (42 + p * 210);
      strokes += 1;
      power = 0;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mousedown", md);
    window.addEventListener("mouseup", mu);

    const loop = (now: number) => {
      if (shiftHeld()) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (doneRef.current) return;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const hole = HOLES[holeI];
      if (actHeld((c) => held.has(c), "left", "ArrowLeft")) aim -= 1.6 * dt;
      if (actHeld((c) => held.has(c), "right", "ArrowRight")) aim += 1.6 * dt;
      else if (!actHeld((c) => held.has(c), "left", "ArrowLeft") && !actHeld((c) => held.has(c), "right", "ArrowRight")) {
        aim = Math.atan2(my - y, mx - x);
      }
      if (charging) power = Math.min(1, power + dt * 0.9);

      const speed = Math.hypot(vx, vy);
      if (speed > 0.8) {
        x += vx * dt;
        y += vy * dt;
        const damp = Math.exp(-TUNE.golfDamp[level - 1] * dt);
        vx *= damp;
        vy *= damp;
        for (const w of hole.walls) {
          if (!inRect(x, y, w)) continue;
          if (x - vx * dt <= w.x || x - vx * dt >= w.x + w.w) vx *= -0.72;
          else vy *= -0.72;
          x += vx * dt * 2;
          y += vy * dt * 2;
        }
        if (hole.water && inRect(x, y, hole.water) && speed < 50) {
          x = hole.tee.x;
          y = hole.tee.y;
          vx = 0;
          vy = 0;
          strokes += 1;
        }
      } else {
        vx = 0;
        vy = 0;
      }

      const dCup = Math.hypot(x - hole.cup.x, y - hole.cup.y);
      if (dCup < 7 && Math.hypot(vx, vy) < 36 && sunkT <= 0) {
        sunkT = 0.7;
        vx = 0;
        vy = 0;
        x = hole.cup.x;
        y = hole.cup.y;
      }
      if (sunkT > 0) {
        sunkT -= dt;
        if (sunkT <= 0) {
          cardStrokes.push(strokes);
          holeI += 1;
          strokes = 0;
          if (holeI >= HOLES.length) {
            doneRef.current = true;
            setCard([...cardStrokes]);
            return;
          }
          x = HOLES[holeI].tee.x;
          y = HOLES[holeI].tee.y;
          vx = 0;
          vy = 0;
        }
      }

      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ARC.green;
      ctx.fillRect(12, 28, 296, 124);
      if (hole.water) {
        ctx.fillStyle = ARC.blue;
        ctx.fillRect(hole.water.x, hole.water.y, hole.water.w, hole.water.h);
      }
      ctx.fillStyle = ARC.graphiteDeep;
      for (const w of hole.walls) ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = ARC.ground;
      ctx.beginPath();
      ctx.arc(hole.cup.x, hole.cup.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ARC.steel;
      ctx.fillRect(hole.cup.x + 4, hole.cup.y - 18, 2, 18);
      ctx.fillStyle = ARC.red;
      ctx.fillRect(hole.cup.x + 6, hole.cup.y - 18, 8, 6);

      if (Math.hypot(vx, vy) < 6 && sunkT <= 0) {
        ctx.strokeStyle = arcFade(ARC.light, 0.7);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(aim) * (20 + power * 50), y + Math.sin(aim) * (20 + power * 50));
        ctx.stroke();
      }
      ctx.fillStyle = ARC.steel;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ARC.light;
      ctx.font = cabFont(8);
      const tot = cardStrokes.reduce((a, b) => a + b, 0) + strokes;
      const par = HOLES.reduce((a, h) => a + h.par, 0);
      ctx.fillText(`${holeI + 1}/5  ${hole.name}  par ${hole.par}  this ${strokes}  card ${tot}/${par}`, 8, 14);
      ctx.fillStyle = ARC.steelDim;
      ctx.fillText("Aim mouse · hold click/space for power", 8, H - 8);
      if (charging) {
        ctx.fillStyle = ARC.blue;
        ctx.fillRect(200, H - 12, power * 100, 4);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      canvas.removeEventListener("mousemove", move);
      canvas.removeEventListener("mousedown", md);
      window.removeEventListener("mouseup", mu);
    };
  }, [card, onAbort]);

  if (card) {
    const tot = card.reduce((a, b) => a + b, 0);
    const par = HOLES.reduce((a, h) => a + h.par, 0);
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">GOLF.CAB  ·  Mabel's lot</p>
        <h2 className="font-display mt-2 text-2xl text-good">
          {tot} strokes · par {par}
        </h2>
        <ul className="mt-3 font-mono text-xs text-good/80">
          {HOLES.map((h, i) => (
            <li key={h.name}>
              {i + 1}. {h.name}  {card[i]} / {h.par}
            </li>
          ))}
        </ul>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(Math.max(0, 10 - Math.max(0, tot - par)))}>
          Leave green
        </button>
      </Bezel>
    );
  }

  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">GOLF.CAB  ·  five holes  ·  parlor hours</p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full cursor-crosshair border touch-none"
        style={{ imageRendering: "pixelated", borderColor: ARC.outline }}
      />
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave green
      </button>
    </Bezel>
  );
}

/** Magnetic jack: one step per cycle. Overlap the banks or worth spikes. */
/**
 * ROD.BANK: four Westinghouse-style control banks, counted in steps withdrawn (0 all in, 228 all out), drawn coming
 * down from the top. Reactivity is each bank's integral (S-curve) worth from academy/physics.ts; the period comes
 * from the six-group inhour equation, and the startup rate from SUR = 26.06/τ.
 *   Level 1, startup: pull A→D in overlap and go critical on a startup rate between 0.2 and 1 DPM.
 *   Levels 2–3, at power: hold the core critical with bank D while boron and xenon drift the reactivity.
 * Over 1 DPM the rate trip comes in.
 */
export function RodsGame({ onDone, onAbort, level = 1 }: { onDone: (score: number) => void; onAbort: () => void; level?: CabLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [end, setEnd] = useState<{ ok: boolean; title: string; line: string; hold: number } | null>(null);
  const endRef = useRef(false);
  const keys = useKeys(onAbort);
  /** On-screen buttons: bank index and direction held down (+1 out, −1 in). */
  const press = useRef<{ bank: number; dir: number } | null>(null);
  const [hud, setHud] = useState("");
  const startup = level === 1;

  useEffect(() => {
    if (end) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    // [A, B, C, D] steps withdrawn
    const steps = startup ? [0, 0, 0, 0] : [228, 228, 228, 180];
    const base = startup ? 0 : integralWorthInserted(180, STARTUP_BANKS[3]) - (STARTUP_RHO_ALL_IN + STARTUP_BANKS.reduce((x, w) => x + w, 0));
    const drift = (t: number) => (level === 3 ? 70 * Math.sin(t * 0.32) + 30 * Math.sin(t * 1.1) : 45 * Math.sin(t * 0.22));
    const band = level === 3 ? 15 : 25;
    let cool = 0;
    let hold = 0;
    let t = 0;
    let n = 1; // relative neutron level (counts at all-in = 1)
    let blocked = 0;
    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      if (shiftHeld() && !press.current) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (endRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      cool = Math.max(0, cool - dt);
      blocked = Math.max(0, blocked - dt);

      const out = readHeld("mini", keys.current, "ShiftLeft") || readHeld("mini", keys.current, "ShiftRight");
      let bank = -1;
      let dir = 0;
      ["Digit1", "Digit2", "Digit3", "Digit4"].forEach((k, i) => {
        if (readHeld("mini", keys.current, k)) {
          bank = i;
          dir = out ? 1 : -1;
        }
      });
      if (press.current) {
        bank = press.current.bank;
        dir = press.current.dir;
      }
      if (bank >= 0 && cool <= 0) {
        const next = [...steps];
        next[bank] = Math.max(0, Math.min(STEPS_OUT, next[bank] + dir * 4));
        if (sequenceOk(next)) steps.splice(0, 4, ...next);
        else blocked = 1.2;
        cool = 0.12;
      }

      const rhoRods = rhoForBanks(steps);
      const rho = startup ? rhoRods : rhoRods + base + drift(t);
      const tau = stablePeriod(rho / 1e5);
      const sur = rho === 0 ? 0 : startupRate(tau);
      if (startup) {
        if (rho < 0) {
          const target = multiplication(kOfRho(rho / 1e5)) / multiplication(kOfRho(STARTUP_RHO_ALL_IN / 1e5));
          n += (target - n) * Math.min(1, dt / 1.5);
        } else n *= Math.exp((dt * 4) / tau);
      }
      const good = startup ? sur >= 0.2 && sur <= 1 : Math.abs(rho) <= band;
      if (good) hold += dt;
      else hold = Math.max(0, hold - dt * 0.3);

      if (sur > 1) {
        endRef.current = true;
        setEnd({ ok: false, hold, title: "Startup rate trip", line: `The startup rate passed 1 DPM (period ${tau.toFixed(0)} s), so the rod stop and rate trip came in. That was too much reactivity too fast: stop, think, then pull in smaller steps and let the counts settle.` });
        return;
      }
      if (hold >= (startup ? 10 : 12)) {
        endRef.current = true;
        setEnd({
          ok: true,
          hold,
          title: startup ? "Critical" : "Held critical",
          line: startup
            ? "Critical, on a steady positive period under 1 DPM. You pulled in sequence, A to D with overlap, and let the counts tell you where critical was."
            : "You held the core critical with bank D while boron and xenon drifted. Rods for minutes, boron for months.",
        });
        return;
      }

      // draw
      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.font = cabFont(8);
      const names = ["A", "B", "C", "D"];
      for (let i = 0; i < 4; i++) {
        const x = 16 + i * 52;
        ctx.fillStyle = ARC.graphiteDeep;
        ctx.fillRect(x, 22, 40, 132);
        ctx.fillStyle = arcFade(ARC.purple, 0.45);
        ctx.fillRect(x + 4, 36, 32, 114); // fuel height
        const inFrac = (STEPS_OUT - steps[i]) / STEPS_OUT;
        const len = Math.round(114 * inFrac);
        const hot = differentialWorth(steps[i], STARTUP_BANKS[i]) / ((2 * STARTUP_BANKS[i]) / STEPS_OUT);
        ctx.fillStyle = ARC.steel;
        ctx.fillRect(x + 16, 26, 8, 10 + len); // drive line + rod from the top
        ctx.fillStyle = hot > 0.7 ? ARC.red : ARC.blue;
        ctx.fillRect(x + 14, 34 + len, 12, 3); // rod tip, brighter where a step is worth most
        ctx.fillStyle = ARC.light;
        ctx.fillText(names[i], x + 17, 18);
        ctx.fillText(String(Math.round(steps[i])).padStart(3, " "), x + 10, 166);
      }
      const rx = 228;
      ctx.fillStyle = ARC.light;
      ctx.fillText(`ρ ${rho >= 0 ? "+" : ""}${Math.round(rho)} pcm`, rx, 34);
      ctx.fillText(`τ ${Math.abs(tau) > 999 ? "∞" : Math.round(tau) + " s"}`, rx, 48);
      ctx.fillStyle = sur > 0.8 ? ARC.red : ARC.light;
      ctx.fillText(`SUR ${sur.toFixed(2)} DPM`, rx, 62);
      ctx.fillStyle = ARC.light;
      if (startup) ctx.fillText(`counts ×${n < 1000 ? n.toFixed(1) : n.toExponential(1)}`, rx, 76);
      else ctx.fillText(`band ±${band} pcm`, rx, 76);
      ctx.fillText(`hold ${hold.toFixed(1)}/${startup ? 10 : 12}`, rx, 90);
      // SUR meter: 0..1 DPM, green window
      ctx.fillStyle = ARC.graphiteDeep;
      ctx.fillRect(rx, 100, 84, 8);
      if (startup) {
        ctx.fillStyle = ARC.green;
        ctx.fillRect(rx + 17, 100, 67, 8);
      }
      ctx.fillStyle = sur > 0.8 ? ARC.red : ARC.steel;
      ctx.fillRect(rx + Math.round(84 * Math.max(0, Math.min(1, startup ? sur : 0.5 + rho / (4 * band)))), 98, 2, 12);
      ctx.fillStyle = blocked > 0 ? ARC.red : good ? ARC.green : ARC.light;
      ctx.fillText(blocked > 0 ? "out of sequence" : good ? "steady" : startup ? "pull, wait, count" : "chase the drift", rx, 124);
      ctx.fillStyle = ARC.steelDim;
      ctx.fillText("0 = all in · 228 = all out", 16, H - 4);
      setHud(`rho ${Math.round(rho)} sur ${sur.toFixed(2)} steps ${steps.map((v) => Math.round(v)).join(" ")} hold ${hold.toFixed(1)}`);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [end, keys, onAbort, startup, level]);

  if (end) {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">ROD.BANK</p>
        <h2 className="font-display mt-2 text-2xl text-good" data-testid="rods-end">
          {end.title}
        </h2>
        <p className="mt-3 font-mono text-sm leading-relaxed text-good/80">{end.line}</p>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(end.ok ? 7 : Math.round(end.hold))}>
          Leave board
        </button>
      </Bezel>
    );
  }

  const hold = (bank: number, dir: number) => ({
    onPointerDown: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      press.current = { bank, dir };
    },
    onPointerUp: () => (press.current = null),
    onPointerLeave: () => (press.current = null),
    onPointerCancel: () => (press.current = null),
  });
  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">ROD.BANK · {startup ? "startup" : "at power"} · steps withdrawn</p>
      <canvas ref={canvasRef} width={W} height={H} className="mt-2 w-full border touch-none" style={{ imageRendering: "pixelated", borderColor: ARC.outline }} />
      <div className="mt-2 grid grid-cols-4 gap-1">
        {["A", "B", "C", "D"].map((b, i) => (
          <div key={b} className="grid gap-1">
            <button type="button" className="btn-ghost px-1 py-1 text-xs" data-testid={`rods-out-${b}`} {...hold(i, 1)}>
              {b} out ▲
            </button>
            <button type="button" className="btn-ghost px-1 py-1 text-xs" data-testid={`rods-in-${b}`} {...hold(i, -1)}>
              {b} in ▼
            </button>
          </div>
        ))}
      </div>
      <p data-testid="rods-hud" className="mt-2 font-mono text-[10px] text-good/70">
        {startup
          ? "Withdraw A, then B, C, D, each starting when the one before is 100 steps from the top (Shift + 1–4, or hold ▲). Keep the startup rate between 0.2 and 1 DPM."
          : "At power. Boron and xenon drift the reactivity; hold it inside the band with bank D (1–4 inserts, Shift withdraws)."}
      </p>
      <p data-testid="rods-state" className="sr-only">
        {hud}
      </p>
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave board
      </button>
    </Bezel>
  );
}

/** Pebble stats for the compare card: how many passes a pebble made, and how many reached the core. */
type PebbleStats = { score: number; finished: number; passes: number; core: number };

export function PebbleGame({ onDone, onAbort, level = 1 }: { onDone: (score: number) => void; onAbort: () => void; level?: CabLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [end, setEnd] = useState<PebbleStats | null>(null);
  const endRef = useRef(false);

  useEffect(() => {
    if (end !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    type Peg = { x: number; y: number };
    const pegs: Peg[] = [];
    for (let row = 0; row < 7; row++) {
      const n = 6 + (row % 2);
      for (let i = 0; i < n; i++) {
        pegs.push({ x: 40 + i * 40 + (row % 2 ? 20 : 0), y: 36 + row * 16 });
      }
    }
    const bins = [0, 2, 4, 8, 4, 2, 0];
    type Ball = { x: number; y: number; vx: number; vy: number; live: boolean; passes: number };
    let balls: Ball[] = [];
    let left = 7;
    let score = 0;
    // Multi-pass: a pebble that lands in a fuel bin goes back up the loop. Each visit is a pass.
    // It finishes in the core, leaks in an edge bin, or runs out of passes (three visits).
    const MAX_PASSES = 3;
    let finished = 0;
    let totalPasses = 0;
    let coreHits = 0;
    let last = performance.now();
    let raf = 0;
    let dropX = W / 2;
    let gateX = 90;
    let gateV = 56 * TUNE.pebbleGateSpeed[level - 1];
    const GATE_W = TUNE.pebbleGate[level - 1];

    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      if (e.code === "Escape") onAbort();
      if (e.code === "Space" || e.code === "KeyE") drop();
      if (e.code === "ArrowLeft" || actHeld((c) => c === e.code, "left", "ArrowLeft")) dropX -= 16;
      if (e.code === "ArrowRight" || actHeld((c) => c === e.code, "right", "ArrowRight")) dropX += 16;
    };
    const move = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      dropX = ((e.clientX - r.left) / r.width) * W;
    };
    const md = () => drop();
    const drop = () => {
      if (left <= 0) return;
      if (balls.some((b) => b.live && b.y < 40)) return;
      left -= 1;
      balls.push({ x: Math.max(24, Math.min(W - 24, dropX)), y: 18, vx: (Math.random() - 0.5) * 20, vy: 10, live: true, passes: 0 });
    };
    window.addEventListener("keydown", down);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mousedown", md);

    const loop = (now: number) => {
      if (shiftHeld()) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (endRef.current) return;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      gateX += gateV * dt;
      if (gateX < 28 || gateX > W - 28 - GATE_W) {
        gateV *= -1;
        gateX = Math.max(28, Math.min(W - 28 - GATE_W, gateX));
      }
      for (const b of balls) {
        if (!b.live) continue;
        b.vy += 220 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < 16 || b.x > W - 16) b.vx *= -0.8;
        if (b.y > 16 && b.y < 28 && b.vy > 0 && (b.x < gateX || b.x > gateX + GATE_W)) {
          b.vx += b.x < gateX ? -50 : 50;
          b.vy = Math.abs(b.vy) * 0.4 + 20;
          b.y = 30;
        }
        for (const p of pegs) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 64 && d2 > 0) {
            const d = Math.sqrt(d2);
            b.x = p.x + (dx / d) * 8;
            b.y = p.y + (dy / d) * 8;
            const nx = dx / d;
            const ny = dy / d;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 1.6 * dot * nx) * 0.72 + (Math.random() - 0.5) * 18;
            b.vy = (b.vy - 1.6 * dot * ny) * 0.72;
          }
        }
        if (b.y > 158) {
          const i = Math.max(0, Math.min(6, Math.floor(b.x / (W / 7))));
          const isEdge = i === 0 || i === 6;
          const isCore = i === 3;
          const isFuel = !isEdge && !isCore;
          if (isFuel && b.passes + 1 < MAX_PASSES) {
            // Back up the loop for another pass through the core.
            b.passes += 1;
            totalPasses += 1;
            b.y = 18;
            b.x = Math.max(24, Math.min(W - 24, b.x));
            b.vx = (Math.random() - 0.5) * 30;
            b.vy = 10;
          } else {
            b.live = false;
            b.passes += 1;
            totalPasses += 1;
            finished += 1;
            if (isCore) coreHits += 1;
            score += bins[i];
          }
        }
      }
      if (left <= 0 && balls.every((b) => !b.live)) {
        endRef.current = true;
        setEnd({ score, finished, passes: totalPasses, core: coreHits });
        return;
      }

      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ARC.grid;
      ctx.fillRect(12, 12, W - 24, 156);
      ctx.fillStyle = ARC.steel;
      for (const p of pegs) ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      ctx.fillStyle = ARC.graphite;
      ctx.fillRect(12, 20, Math.max(0, gateX - 12), 8);
      ctx.fillRect(gateX + GATE_W, 20, Math.max(0, W - 12 - (gateX + GATE_W)), 8);
      ctx.fillStyle = ARC.green;
      ctx.fillRect(gateX, 20, GATE_W, 8);
      const labels = ["out", "C", "fuel", "CORE", "fuel", "C", "out"];
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i === 3 ? ARC.green : i === 0 || i === 6 ? ARC.graphiteDeep : ARC.purple;
        ctx.fillRect(i * (W / 7) + 2, 160, W / 7 - 4, 16);
        ctx.fillStyle = i === 0 || i === 6 ? ARC.light : ARC.ground;
        ctx.font = cabFont(8);
        ctx.fillText(labels[i], i * (W / 7) + 6, 172);
      }
      for (const b of balls) {
        if (!b.live && b.y > 170) continue;
        ctx.fillStyle = ARC.steel;
        ctx.fillRect(b.x - 3, b.y - 3, 6, 6);
      }
      ctx.fillStyle = ARC.light;
      ctx.fillRect(dropX - 4, 8, 8, 6);
      ctx.font = cabFont(8);
      ctx.fillText(`TRISO  left ${left}  score ${score}  passes ${totalPasses}  hopper gate  click to drop`, 8, 10);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      canvas.removeEventListener("mousemove", move);
      canvas.removeEventListener("mousedown", md);
    };
  }, [end, onAbort]);

  if (end !== null) {
    const avg = end.finished > 0 ? end.passes / end.finished : 0;
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">PEBBLE.CAB  ·  TRISO  ·  COMPARE  ·  teaching only</p>
        <h2 className="font-display mt-2 text-2xl text-good">{end.score} in the catcher</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs text-good/90">
          <div className="border border-border p-2">
            <div className="teach-kicker">PWR pin</div>
            <p className="mt-1">One pass through the core. Then the pin is spent and the bundle goes to the pool.</p>
          </div>
          <div className="border border-border p-2">
            <div className="teach-kicker">This pebble bed</div>
            <p className="mt-1">
              {avg.toFixed(1)} passes per pebble on average. {end.core} of {end.finished} finished in the core.
            </p>
          </div>
        </div>
        <p className="mt-3 font-mono text-sm text-good/80">
          A pebble is not a plant. Helium is the courier. The bed returns pebbles until they have seen the core enough. Leakage is the bins on the edge.
        </p>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(Math.min(8, Math.floor(end.score / 4)))}>
          Leave hopper
        </button>
      </Bezel>
    );
  }

  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">PEBBLE.CAB  ·  drop 7  ·  core is the middle bin</p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="cab-play mt-2 cursor-pointer touch-none"
        style={{ imageRendering: "pixelated" }}
      />
      <p className="mt-2 font-mono text-[10px] text-good/70">Moving hopper gate. Time the drop. Core is the middle bin.</p>
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave hopper
      </button>
    </Bezel>
  );
}

export function BowlGame({ onDone, onAbort, level = 1 }: { onDone: (score: number) => void; onAbort: () => void; level?: CabLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [end, setEnd] = useState<number | null>(null);
  const endRef = useRef(false);

  useEffect(() => {
    if (end !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    type Pin = { x: number; y: number; up: boolean; vx: number; vy: number };
    const layout = (): Pin[] => {
      const p: Pin[] = [];
      // The head pin faces the bowler, as on a real deck. (It used to stand at the back, so the four-pin row
      // faced the ball and a straight roll slid between its two middle pins: no strike was possible.)
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c <= r; c++) {
          p.push({ x: 160 + (c - r / 2) * 18, y: 84 - r * 16, up: true, vx: 0, vy: 0 });
        }
      }
      return p;
    };
    let pins = layout();
    let bx = 160;
    let by = 160;
    let bvx = 0;
    let bvy = 0;
    let rolling = false;
    let aim = 0;
    let power = 0.5;
    let charging = false;
    let balls = 0;
    let frame = 0;
    let score = 0;
    let last = performance.now();
    let raf = 0;
    // Teaching proxy, not the physics: each roll is a generation. k = pins this roll knocked down
    // divided by pins the previous roll knocked down. Above 1 the falls are multiplying.
    let downAtFire = 0;
    let prevFalls = 0;
    let kLive: number | null = null;

    const fire = () => {
      if (rolling) return;
      charging = false;
      rolling = true;
      balls += 1;
      downAtFire = pins.filter((p) => !p.up).length;
      bvx = Math.sin(aim) * (80 + power * 160);
      bvy = -Math.cos(aim) * (80 + power * 180);
    };
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      if (e.code === "Escape") onAbort();
      if (e.code === "Space") charging = true;
      if (e.code === "ArrowLeft" || actHeld((c) => c === e.code, "left", "ArrowLeft")) aim -= 0.08;
      if (e.code === "ArrowRight" || actHeld((c) => c === e.code, "right", "ArrowRight")) aim += 0.08;
    };
    const up = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) {
        charging = false;
        return;
      }
      if (e.code === "Space" && charging) fire();
    };
    const md = () => {
      charging = true;
    };
    const mu = () => {
      if (charging) fire();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    canvas.addEventListener("mousedown", md);
    window.addEventListener("mouseup", mu);

    const resetFrame = (knocked: number) => {
      score += knocked;
      frame += 1;
      balls = 0;
      power = 0.5; // every ball starts from the same charge, the first ball of a frame too
      pins = layout();
      bx = 160;
      by = 160;
      bvx = 0;
      bvy = 0;
      rolling = false;
      if (frame >= 3) {
        endRef.current = true;
        setEnd(score);
      }
    };

    const loop = (now: number) => {
      if (shiftHeld()) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (endRef.current) return;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (charging) power = Math.min(1, power + dt * 0.8);
      if (!rolling) {
        if (keysAim()) {
          /* aim from keys already applied */
        }
      } else {
        bx += bvx * dt;
        by += bvy * dt;
        bvy += 8 * dt;
        bvx *= Math.exp(-0.4 * dt);
        // An oiled lane drifts the ball right; the player aims against it.
        bvx += TUNE.bowlDrift[level - 1] * dt;
        if (bx < 70 || bx > 250) bvx *= -0.7;
        for (const p of pins) {
          if (!p.up) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            continue;
          }
          const d2 = (p.x - bx) ** 2 + (p.y - by) ** 2;
          // Contact at 9.3 px. Pins in a row stand 18 apart, so at the old 8.9 px a ball exactly between two pins
          // touched neither, and a head-on roll took two pins. Now a ball between pins clips both, as on a real lane.
          if (d2 < 86) {
            p.up = false;
            p.vx = (p.x - bx) * 8;
            p.vy = (p.y - by) * 8;
            bvx *= 0.7;
            bvy *= 0.7;
          }
        }
        for (let i = 0; i < pins.length; i++) {
          if (pins[i].up) continue;
          for (let j = 0; j < pins.length; j++) {
            if (i === j || !pins[j].up) continue;
            const d2 = (pins[i].x - pins[j].x) ** 2 + (pins[i].y - pins[j].y) ** 2;
            if (d2 < 70) {
              pins[j].up = false;
              pins[j].vx = pins[i].vx * 0.6;
              pins[j].vy = pins[i].vy * 0.6;
            }
          }
        }
        if (by < 12 || (Math.hypot(bvx, bvy) < 8 && by < 120)) {
          const knocked = pins.filter((p) => !p.up).length;
          const falls = Math.max(0, knocked - downAtFire);
          kLive = prevFalls > 0 ? falls / prevFalls : null;
          prevFalls = falls;
          if (knocked === 10 || balls >= 2) resetFrame(knocked);
          else {
            rolling = false;
            bx = 160;
            by = 160;
            bvx = 0;
            bvy = 0;
            power = 0.5;
          }
        }
      }

      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ARC.grid;
      ctx.fillRect(70, 30, 180, 138);
      ctx.fillStyle = ARC.graphite;
      ctx.fillRect(70, 30, 8, 138);
      ctx.fillRect(242, 30, 8, 138);
      for (const p of pins) {
        ctx.fillStyle = p.up ? ARC.steel : ARC.graphiteMid;
        ctx.fillRect(p.x - 3, p.y - 6, 6, 10);
        ctx.fillStyle = p.up ? ARC.light : ARC.outline;
        ctx.fillRect(p.x - 3, p.y - 6, 6, 2);
      }
      ctx.fillStyle = ARC.purple;
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
      if (!rolling) {
        ctx.strokeStyle = ARC.light;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.sin(aim) * 40, by - Math.cos(aim) * 40);
        ctx.stroke();
        ctx.fillStyle = ARC.blue;
        ctx.fillRect(12, H - 14, power * 80, 4);
      }
      ctx.fillStyle = ARC.light;
      ctx.font = cabFont(8);
      ctx.fillText(`frame ${frame + 1}/3  ball ${balls + (rolling ? 0 : 1)}  score ${score}  A/D aim  hold fire`, 8, 12);
      const kText = kLive === null ? "k —" : `k ${kLive.toFixed(2)}`;
      const kWord = kLive === null ? "first generation" : kLive > 1.05 ? "the falls multiply" : kLive < 0.95 ? "the falls die out" : "holding steady";
      ctx.fillStyle = kLive !== null && kLive > 1.05 ? ARC.green : kLive !== null && kLive < 0.95 ? ARC.red : ARC.light;
      ctx.fillText(`${kText}  ${kWord}  (teaching proxy)`, 8, 24);

      raf = requestAnimationFrame(loop);
    };
    function keysAim() {
      return false;
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      canvas.removeEventListener("mousedown", md);
      window.removeEventListener("mouseup", mu);
    };
  }, [end, onAbort]);

  if (end !== null) {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">BOWL.CAB  ·  Jordan's frames</p>
        <h2 className="font-display mt-2 text-2xl text-good">{end} pins</h2>
        {level < 3 ? (
          <p className="mt-2 font-mono text-xs text-good/90" data-testid="bowl-next">
            {end >= LADDERS.bowl.clear[level - 1] * 4
              ? `Level ${level + 1} cleared at ${LADDERS.bowl.clear[level - 1] * 4} pins.`
              : `Level ${level + 1} opens at ${LADDERS.bowl.clear[level - 1] * 4} pins.`}
          </p>
        ) : null}
        <p className="mt-3 font-mono text-sm text-good/80">The parlor does what a speech cannot. Three frames. Go back to the floor.</p>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(Math.min(8, Math.floor(end / 4)))}>
          Leave lane
        </button>
      </Bezel>
    );
  }

  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">BOWL.CAB  ·  three frames  ·  not the plant floor</p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full cursor-pointer border touch-none"
        style={{ imageRendering: "pixelated", borderColor: ARC.outline }}
      />
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave lane
      </button>
    </Bezel>
  );
}
