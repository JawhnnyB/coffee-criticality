"use client";

import { cabContext, cabFont } from "./cabCanvas";
import { useEffect, useRef, useState } from "react";
import { Bezel } from "./Arcade";
import { playBlip, playCatch, playHuntMiss } from "./audio";
import { hostOwnsKey } from "./keyGate";
import { shiftHeld } from "./hold";
import { ARC, arcFade } from "./arcadePalette";
import {
  CH,
  CW,
  H,
  OX,
  OY,
  W,
  type Action,
  type Cell,
  type End,
  type Line,
  type Snap,
  TURNS,
  IDLE,
  N,
  clone,
  fresh,
  forecast,
  lineName,
  makePulses,
  onLine,
  powerOf,
  resolve,
  HOT,
} from "./loadRules";

/** LOAD.CAB — the load is the opponent. Perfect-info, one action, then it moves.
 *  PWR rods from above (a row or a column). Xenon follows power. A leak is a small coolant leak to catch early.
 *  Teaching model — not a license. Not a quiz. */

export function LoadGame({ onDone, onAbort }: { onDone: (score: number) => void; onAbort: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"brief" | "play" | "end">("brief");
  const [end, setEnd] = useState<End | null>(null);
  const [hud, setHud] = useState("turn 1 / 5");
  const endRef = useRef(false);
  const undoRef = useRef(1);
  const failRef = useRef<string | null>(null);

  useEffect(() => {
    if (phase !== "play") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const PULSE = makePulses();
    let cells = fresh();
    let turn = 0;
    let telegraph = PULSE[0];
    let snap: Snap | null = null;
    undoRef.current = 1;
    let hover: { kind: "row" | "col" | "cell"; a: number; b?: number } | null = null;
    let flash = 0;
    let lastAct: Action | null = null;
    let caughtN = 0;
    let last = performance.now();
    let raf = 0;
    let resolving = 0;

    const paint = () => {
      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ARC.light;
      ctx.font = cabFont(8);
      ctx.fillText(`turn ${turn + 1}/${TURNS}  catch ${caughtN}  Σp ${powerOf(cells)}`, 8, 12);
      ctx.fillStyle = ARC.steel;
      const who = telegraph.axis === "row" ? `ROW ${telegraph.i + 1}` : `COL ${String.fromCharCode(65 + telegraph.i)}`;
      ctx.fillText(`pulse → ${who}`, 200, 12);

      const names = ["A", "B", "C", "D"];
      for (let c = 0; c < N; c++) {
        const x = OX + c * CW;
        const hotCol = hover?.kind === "col" && hover.a === c;
        const telCol = telegraph.axis === "col" && telegraph.i === c;
        ctx.fillStyle = telCol ? ARC.light : hotCol ? ARC.blue : ARC.graphite;
        ctx.fillRect(x, OY - 16, CW - 4, 12);
        ctx.fillStyle = telCol || hotCol ? ARC.ground : ARC.light;
        ctx.fillText(names[c], x + 20, OY - 7);
      }
      for (let r = 0; r < N; r++) {
        const y = OY + r * CH;
        const hotRow = hover?.kind === "row" && hover.a === r;
        const telRow = telegraph.axis === "row" && telegraph.i === r;
        ctx.fillStyle = telRow ? ARC.light : hotRow ? ARC.blue : ARC.graphite;
        ctx.fillRect(OX - 22, y, 18, CH - 4);
        ctx.fillStyle = telRow || hotRow ? ARC.ground : ARC.light;
        ctx.fillText(String(r + 1), OX - 15, y + 18);
      }

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const cell = cells[r * N + c];
          const x = OX + c * CW;
          const y = OY + r * CH;
          const tel = onLine(r, c, telegraph);
          const hov = hover?.kind === "cell" && hover.a === r && hover.b === c;
          const pal = cell.p >= 3 ? ARC.red : cell.p === 2 ? ARC.purple : cell.p === 1 ? ARC.blue : ARC.grid;
          ctx.fillStyle = pal;
          ctx.fillRect(x, y, CW - 4, CH - 4);
          if (tel) {
            ctx.strokeStyle = ARC.light;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, CW - 5, CH - 5);
          }
          if (hov) {
            ctx.strokeStyle = ARC.green;
            ctx.strokeRect(x + 1.5, y + 1.5, CW - 7, CH - 7);
          }
          if (cell.xe > 0) {
            ctx.fillStyle = ARC.green;
            ctx.fillRect(x + 4, y + 4, 6, 6);
            if (cell.xe > 1) ctx.fillRect(x + 12, y + 4, 6, 6);
          }
          if (cell.leak > 0) {
            ctx.fillStyle = ARC.red;
            ctx.fillRect(x + CW - 16, y + 4, 8, 8);
            ctx.fillStyle = ARC.ground;
            ctx.fillText("L", x + CW - 14, y + 11);
          }
          if (lastAct?.kind === "rod" && flash > 0 && onLine(r, c, lastAct.line)) {
            ctx.fillStyle = arcFade(ARC.green, Math.min(0.4, flash));
            ctx.fillRect(x, y, CW - 4, CH - 4);
          }
          if (lastAct?.kind === "catch" && flash > 0 && lastAct.r === r && lastAct.c === c) {
            ctx.fillStyle = arcFade(ARC.steel, Math.min(0.45, flash));
            ctx.fillRect(x, y, CW - 4, CH - 4);
          }
          ctx.fillStyle = cell.p === 0 ? ARC.light : ARC.ground;
          ctx.fillText(String(cell.p), x + 20, y + 20);
        }
      }

      if (flash > 0) {
        ctx.fillStyle = arcFade(ARC.steel, Math.min(0.35, flash));
        ctx.fillRect(OX, OY, N * CW, N * CH);
      }
      const f = forecast(cells, PULSE, turn);
      ctx.fillStyle = f.fail ? ARC.red : ARC.green;
      ctx.fillText(`idle 2 turns: ${f.fail ? "FAILS" : "holds"} · xenon ${f.xe}`, 8, H - 20);
      ctx.fillStyle = ARC.steelDim;
      if (failRef.current) {
        ctx.fillStyle = ARC.light;
        ctx.fillText(`Z undo (${undoRef.current} left) · Enter accept the fail`, 8, H - 8);
      } else {
        ctx.fillText(`1–4 row · A–D col · click L catch · Z undo (${undoRef.current} left)`, 8, H - 8);
      }
    };

    const hit = (mx: number, my: number): Action | null => {
      for (let c = 0; c < N; c++) {
        const x = OX + c * CW;
        if (mx >= x && mx < x + CW - 4 && my >= OY - 16 && my < OY - 4) return { kind: "rod", line: { axis: "col", i: c } };
      }
      for (let r = 0; r < N; r++) {
        const y = OY + r * CH;
        if (mx >= OX - 22 && mx < OX - 4 && my >= y && my < y + CH - 4) return { kind: "rod", line: { axis: "row", i: r } };
      }
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x = OX + c * CW;
          const y = OY + r * CH;
          if (mx >= x && mx <= x + CW - 4 && my >= y && my <= y + CH - 4) {
            if (cells[r * N + c].leak > 0) return { kind: "catch", r, c };
            return { kind: "rod", line: { axis: "row", i: r } };
          }
        }
      }
      return null;
    };

    const hoverAt = (mx: number, my: number) => {
      for (let c = 0; c < N; c++) {
        const x = OX + c * CW;
        if (mx >= x && mx < x + CW - 4 && my >= OY - 16 && my < OY - 4) {
          hover = { kind: "col", a: c };
          return;
        }
      }
      for (let r = 0; r < N; r++) {
        const y = OY + r * CH;
        if (mx >= OX - 22 && mx < OX - 4 && my >= y && my < y + CH - 4) {
          hover = { kind: "row", a: r };
          return;
        }
      }
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x = OX + c * CW;
          const y = OY + r * CH;
          if (mx >= x && mx <= x + CW - 4 && my >= y && my <= y + CH - 4) {
            hover = { kind: "cell", a: r, b: c };
            return;
          }
        }
      }
      hover = null;
    };

    const playAct = (act: Action) => {
      if (endRef.current || resolving > 0) return;
      if (act.kind === "catch" && cells[act.r * N + act.c].leak <= 0) {
        playHuntMiss();
        return;
      }
      snap = { cells: clone(cells), turn, caughtN, lastAct };
      lastAct = act;
      const out = resolve(cells, telegraph, act, turn);
      cells = out.cells;
      if (out.caught) {
        caughtN += 1;
        playCatch();
      } else playBlip("ok");
      flash = 0.45;
      resolving = 0.35;
      if (out.fail) {
        // Hold the fail on screen: one undo can take it back, Enter accepts it.
        endRef.current = true;
        failRef.current = out.fail;
        return;
      }
      turn += 1;
      if (turn >= TURNS) {
        endRef.current = true;
        const score = caughtN >= 2 ? 9 : 7;
        setEnd({
          ok: true,
          score,
          line: "Five pulses. Xenon followed power. The leak did not walk.",
        });
        return;
      }
      telegraph = PULSE[turn];
      setHud(`turn ${turn + 1} / ${TURNS} · catch ${caughtN}`);
    };

    const undo = () => {
      if (undoRef.current <= 0 || !snap) return;
      cells = snap.cells;
      turn = snap.turn;
      caughtN = snap.caughtN;
      lastAct = snap.lastAct;
      telegraph = PULSE[turn];
      undoRef.current -= 1;
      snap = null;
      resolving = 0;
      flash = 0;
      if (failRef.current) {
        failRef.current = null;
        endRef.current = false;
      }
      setHud(`turn ${turn + 1} / ${TURNS} · catch ${caughtN} · undone`);
    };
    const accept = () => {
      const line = failRef.current;
      if (!line) return;
      failRef.current = null;
      endRef.current = true;
      setEnd({ ok: false, score: Math.max(1, turn), line });
    };
    const down = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      if (e.code === "Escape") onAbort();
      if (e.code === "KeyZ" || e.code === "Backspace") {
        e.preventDefault();
        undo();
        return;
      }
      if (e.code === "Enter") accept();
      const row = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
      const col = ["KeyA", "KeyB", "KeyC", "KeyD"].indexOf(e.code);
      if (row >= 0) playAct({ kind: "rod", line: { axis: "row", i: row } });
      if (col >= 0) playAct({ kind: "rod", line: { axis: "col", i: col } });
    };
    const move = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      hoverAt(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
    };
    const click = (e: MouseEvent) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const act = hit(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
      if (act) playAct(act);
    };
    const touch = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!t) return;
      const r = canvas.getBoundingClientRect();
      const act = hit(((t.clientX - r.left) / r.width) * W, ((t.clientY - r.top) / r.height) * H);
      if (act) playAct(act);
    };

    window.addEventListener("keydown", down);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mousedown", click);
    canvas.addEventListener("touchstart", touch, { passive: true });

    const loop = (now: number) => {
      if (shiftHeld()) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (endRef.current && resolving <= 0 && !failRef.current) {
        paint();
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      flash = Math.max(0, flash - dt * 1.6);
      resolving = Math.max(0, resolving - dt);
      paint();
      raf = requestAnimationFrame(loop);
    };
    paint();
    setHud(`turn 1 / 5 · pulse on ${lineName(PULSE[0])}`);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      canvas.removeEventListener("mousemove", move);
      canvas.removeEventListener("mousedown", click);
      canvas.removeEventListener("touchstart", touch);
    };
  }, [phase, onAbort]);

  if (phase === "brief") {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">LOAD.CAB  ·  the load is the opponent</p>
        <h2 className="font-display mt-2 text-2xl text-good">You see the next pulse</h2>
        <p className="mt-3 font-mono text-xs leading-relaxed text-good/80">
          Five turns. Gold outline is the load — it moves after you. Place <span className="text-good">one rod line</span> (a
          row or a column, PWR from above) or <span className="text-good">one catch</span> on a coolant leak. Xenon builds where
          the power was and bites the turn after. A leak left alone spreads; if it walks off the board, you search. Catch
          is cheaper.
        </p>
        <p className="mt-2 font-mono text-xs leading-relaxed text-good/80">
          A puzzle about following load, not a xenon calculator. For the real curve, iodine pit and all, see the
          Academy&apos;s xenon and samarium topic.
        </p>
        <button type="button" className="btn-primary mt-4" onClick={() => setPhase("play")} data-testid="load-start">
          Face the load
        </button>
        <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
          Leave cabinet
        </button>
      </Bezel>
    );
  }

  if (end) {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">{end.ok ? "NIGHT.HELD" : "LOAD.WON"}</p>
        <h2 className="font-display mt-2 text-2xl text-good">{end.ok ? "The load moved. You placed." : "The load walked"}</h2>
        <p className="mt-3 font-mono text-sm leading-relaxed text-good/80">{end.line}</p>
        <p className="mt-2 font-mono text-xs text-good/70">Teaching core · 4×4 · rods from above · not a procedure</p>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(end.score)} data-testid="load-leave">
          Leave cabinet
        </button>
      </Bezel>
    );
  }

  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">LOAD.CAB  ·  perfect information  ·  not a license</p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="mt-2 w-full cursor-pointer border touch-none"
        style={{ imageRendering: "pixelated", borderColor: ARC.outline }}
        data-testid="load-canvas"
      />
      <p data-testid="load-hud" className="mt-2 font-mono text-[10px] text-good/70">
        {hud}. Gold = next pulse. Leaf square = xenon. Red L = leak. 1–4 rod a row, A–D a column.
      </p>
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave cabinet
      </button>
    </Bezel>
  );
}
