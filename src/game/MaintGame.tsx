"use client";

import { cabContext, cabFont } from "./cabCanvas";
import { useEffect, useRef, useState } from "react";
import { Bezel } from "./Arcade";
import { playHuntHit, playHuntMiss } from "./audio";
import { shakeOn } from "./frameRate";
import { actHeld } from "./binds";
import { shiftHeld } from "./hold";
import { hostOwnsKey } from "./keyGate";
import { ARC, arcFade } from "./arcadePalette";

const W = 320;
const H = 180;
const CLOCK = 32;

type Tag = { x: number; y: number; w: number; h: number; lie: boolean; label: string };

/** The red IN SERVICE tag lands in a random slot each time, so the hunt is never a memorised click. */
function layout(lie: number): Tag[] {
  const base = ["LOCK", "TAG", "TRY", "ISO", "LOTO", "LOTO", "TAG", "ISO"];
  const labels = [...base.slice(0, lie), "SVC", ...base.slice(lie)];
  const tags: Tag[] = [];
  for (let i = 0; i < 9; i++) {
    const c = i % 3;
    const r = Math.floor(i / 3);
    tags.push({
      x: 18 + c * 100 + (r % 2) * 10,
      y: 28 + r * 46,
      w: 86,
      h: 40,
      lie: i === lie,
      label: labels[i],
    });
  }
  return tags;
}

/** Timed visual hunt. IN SERVICE does not hang on a dead pump. Not a checklist. */
export function MaintGame({
  onDone,
  onAbort,
}: {
  onDone: (score: number) => void;
  onAbort: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [lieAt] = useState(() => Math.floor(Math.random() * 9));
  const [phase, setPhase] = useState<"brief" | "play" | "end">("brief");
  const [end, setEnd] = useState<{ ok: boolean; time: number } | null>(null);

  useEffect(() => {
    if (phase !== "play") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = cabContext(canvas);
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const tags = layout(lieAt);
    let clock = CLOCK;
    let flash = 0;
    let hitFlash = 0;
    let shake = 0;
    let last = performance.now();
    let raf = 0;
    let over = false;
    let aimX = W / 2;
    let aimY = H / 2;
    const held = new Set<string>();

    const hit = (mx: number, my: number) => {
      if (over) return;
      const r = canvas.getBoundingClientRect();
      const x = ((mx - r.left) / r.width) * W;
      const y = ((my - r.top) / r.height) * H;
      let found: Tag | undefined;
      let best = 1e9;
      for (const t of tags) {
        if (x < t.x || x > t.x + t.w || y < t.y || y > t.y + t.h) continue;
        const d = (x - (t.x + t.w / 2)) ** 2 + (y - (t.y + t.h / 2)) ** 2;
        if (d < best) {
          best = d;
          found = t;
        }
      }
      if (!found) {
        flash = 0.22;
        shake = 0.16;
        clock -= 2;
        playHuntMiss();
        return;
      }
      if (found.lie) {
        over = true;
        playHuntHit();
        setEnd({ ok: true, time: Math.max(0, clock) });
        setPhase("end");
        return;
      }
      flash = 0.3;
      shake = 0.24;
      clock -= 4;
      playHuntMiss();
    };

    const click = (e: MouseEvent) => hit(e.clientX, e.clientY);
    const touch = (e: TouchEvent) => {
      const t = e.touches[0] || e.changedTouches[0];
      if (t) hit(t.clientX, t.clientY);
    };
    const key = (e: KeyboardEvent) => {
      if (!hostOwnsKey("mini", e.code)) return;
      held.add(e.code);
      if (e.code === "Escape") onAbort();
      if (e.code === "Enter" || e.code === "Space") {
        const r = canvas.getBoundingClientRect();
        hit(r.left + (aimX / W) * r.width, r.top + (aimY / H) * r.height);
      }
    };
    const keyUp = (e: KeyboardEvent) => held.delete(e.code);
    canvas.addEventListener("mousedown", click);
    canvas.addEventListener("touchend", touch, { passive: true });
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", keyUp);

    const loop = (now: number) => {
      if (shiftHeld()) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (over) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock -= dt;
      if (actHeld((c) => held.has(c), "left", "ArrowLeft")) aimX = Math.max(4, aimX - 90 * dt);
      if (actHeld((c) => held.has(c), "right", "ArrowRight")) aimX = Math.min(W - 4, aimX + 90 * dt);
      if (actHeld((c) => held.has(c), "up", "ArrowUp")) aimY = Math.max(4, aimY - 90 * dt);
      if (actHeld((c) => held.has(c), "down", "ArrowDown")) aimY = Math.min(H - 4, aimY + 90 * dt);
      flash = Math.max(0, flash - dt);
      hitFlash = Math.max(0, hitFlash - dt);
      shake = Math.max(0, shake - dt);
      if (clock <= 0) {
        over = true;
        setEnd({ ok: false, time: 0 });
        setPhase("end");
        return;
      }

      ctx.save();
      if (shake > 0 && shakeOn()) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
      ctx.fillStyle = ARC.ground;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ARC.grid;
      ctx.fillRect(70, 22, 180, 130);
      ctx.fillStyle = ARC.graphite;
      ctx.fillRect(120, 36, 80, 90);
      ctx.fillStyle = ARC.blue;
      ctx.fillRect(132, 48, 56, 40);
      ctx.fillStyle = ARC.steelDim;
      ctx.font = cabFont(8);
      ctx.fillText("PUMP 2A  ·  dead on purpose", 86, 34);

      for (const t of tags) {
        ctx.fillStyle = t.lie ? ARC.red : ARC.green;
        ctx.beginPath();
        ctx.moveTo(t.x + 8, t.y + 6);
        ctx.lineTo(t.x + t.w - 8, t.y + 6);
        ctx.lineTo(t.x + t.w - 8, t.y + t.h - 10);
        ctx.lineTo(t.x + t.w / 2, t.y + t.h - 2);
        ctx.lineTo(t.x + 8, t.y + t.h - 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = ARC.ground;
        ctx.font = cabFont(8);
        ctx.fillText(t.lie ? "SVC" : t.label, t.x + 22, t.y + 24);
      }

      if (flash > 0) {
        ctx.fillStyle = arcFade(ARC.red, flash * 0.4);
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = ARC.graphiteDeep;
      ctx.fillRect(0, 0, W, 16);
      ctx.fillStyle = clock < 8 ? ARC.red : ARC.light;
      ctx.font = cabFont(8);
      ctx.fillText(`LOTOTO  hunt  ${clock.toFixed(1)}s  ·  catch the red tag`, 6, 11);
      ctx.fillStyle = ARC.steelDim;
      ctx.fillText("IN SERVICE does not hang here.", 6, H - 6);
      ctx.strokeStyle = ARC.light;
      ctx.strokeRect(aimX - 4, aimY - 4, 8, 8);
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("mousedown", click);
      canvas.removeEventListener("touchend", touch);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", keyUp);
    };
  }, [phase, onAbort, lieAt]);

  if (phase === "brief") {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">LOTOTO  ·  PUMP 2A  ·  teaching only</p>
        <h2 className="font-display mt-2 text-2xl text-good">Hunt the red tag.</h2>
        <p className="mt-3 font-mono text-xs leading-relaxed text-good/80">
          Clock is running. One IN SERVICE tag on a pump that is supposed to be dead. Catch it in the picture. Not a checklist.
        </p>
        <button type="button" className="btn-primary mt-5" onClick={() => setPhase("play")}>
          Start hunt
        </button>
        <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
          Leave board
        </button>
      </Bezel>
    );
  }

  if (phase === "end" && end) {
    return (
      <Bezel>
        <p className="font-mono text-xs tracking-widest text-good">LOTOTO  ·  PUMP 2A</p>
        <h2 className="font-display mt-2 text-2xl text-good">{end.ok ? "The pump stays quiet" : "The red tag walked"}</h2>
        <p className="mt-3 font-mono text-sm leading-relaxed text-good/80">
          {end.ok
            ? "Tommy: That's a lockout, done right. Thank you. It's a teaching model, but the habit is real."
            : "Look again. IN SERVICE does not hang here."}
        </p>
        <button type="button" className="btn-primary mt-5" onClick={() => onDone(end.ok ? 1 : 0)}>
          Back to the wing
        </button>
      </Bezel>
    );
  }

  return (
    <Bezel>
      <p className="font-mono text-xs tracking-widest text-good">LOTOTO  ·  hunt the lie</p>
      <canvas
        ref={canvasRef}
        data-testid="maint-canvas"
        width={W}
        height={H}
        className="mt-2 w-full cursor-crosshair border touch-none"
        style={{ imageRendering: "pixelated", borderColor: ARC.outline }}
      />
      <p className="mt-2 font-mono text-[10px] text-good/70">Click the red tag. Misses eat the clock.</p>
      <button type="button" className="btn-ghost mt-2" onClick={onAbort}>
        Leave board
      </button>
    </Bezel>
  );
}
