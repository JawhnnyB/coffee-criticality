"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LOG_MAX, LOG_MIN, SPEEDS, clock, decadeLabel, speedLabel, yLog, type Speed } from "./plantModel/board";

/** The pieces every live board shares: annunciators, the strip chart, readouts, panels, held levers, the clock. */

export const KEEP = 240; // samples on the chart: one every 0.25 s of your time, so the window is a minute of yours

export type Lamp = { id: string; label: string; on: boolean; kind: "trip" | "alarm" | "status" };

export function Annunciators({ items, colorSafe }: { items: readonly Lamp[]; colorSafe: boolean }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-1 sm:grid-cols-7" data-testid="lp-annunciators">
      {items.map((a) => {
        const lit =
          a.kind === "trip"
            ? "border-bad bg-bad text-fg"
            : a.kind === "alarm"
              ? colorSafe
                ? "border-fg bg-fg text-bg"
                : "border-warn bg-warn text-bg"
              : "border-good bg-good/40 text-fg";
        return (
          <div
            key={a.id}
            data-testid={`lp-ann-${a.id}`}
            data-on={a.on ? "yes" : "no"}
            className={"flex min-h-8 items-center justify-center border px-1 py-1 text-center text-[9px] leading-tight " + (a.on ? lit : "border-good/20 text-good/35")}
          >
            {a.on && a.kind !== "status" ? "■ " : ""}
            {a.label}
          </div>
        );
      })}
    </div>
  );
}

export type ChartSample = { t: number; logN: number } & Record<string, number>;
export type ChartPanel =
  | { kind: "log" }
  | { kind: "lines"; unit: string; minSpan: number; series: { key: string; color: string; dash?: number[] }[]; marks?: { v: number; label: string }[] };

/** Strip chart: power on a log scale on top, then any number of line panels below it. */
export function StripChart({ samples, panels, legend, tall = false }: { samples: readonly ChartSample[]; panels: readonly ChartPanel[]; legend: ReactNode; tall?: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const left = 38;
    g.font = "9px ui-monospace, monospace";
    // the log panel gets about half the height; line panels share the rest
    const logShare = panels.length > 2 ? 0.42 : 0.55;
    let y0 = 6;
    const x = (i: number) => left + ((w - left) * i) / (KEEP - 1);
    const off = KEEP - samples.length;
    const draw = (color: string, y: (s: ChartSample) => number, dash: number[] = []) => {
      if (samples.length < 2) return;
      g.strokeStyle = color;
      g.lineWidth = 1.6;
      g.setLineDash(dash);
      g.beginPath();
      samples.forEach((s, i) => (i ? g.lineTo(x(i + off), y(s)) : g.moveTo(x(i + off), y(s))));
      g.stroke();
      g.setLineDash([]);
    };
    const rest = panels.length - 1;
    for (const p of panels) {
      const ph = p.kind === "log" ? h * logShare - 14 : (h * (1 - logShare) - 6 - 12 * rest) / Math.max(1, rest);
      g.fillStyle = "rgba(107,143,113,0.7)";
      g.strokeStyle = "rgba(107,143,113,0.18)";
      g.lineWidth = 1;
      if (p.kind === "log") {
        for (let d = LOG_MIN; d <= 0; d += 2) {
          const y = yLog(d, y0, ph);
          g.beginPath();
          g.moveTo(left, y);
          g.lineTo(w, y);
          g.stroke();
          g.fillText(decadeLabel(d), 2, y + 3);
        }
        draw("#c4783a", (s) => yLog(s.logN, y0, ph));
        void LOG_MAX;
      } else {
        let lo = Infinity;
        let hi = -Infinity;
        for (const s of samples) for (const se of p.series) {
          lo = Math.min(lo, s[se.key]);
          hi = Math.max(hi, s[se.key]);
        }
        if (!Number.isFinite(lo)) {
          lo = 0;
          hi = p.minSpan;
        }
        const mid = (lo + hi) / 2;
        const half = Math.max(p.minSpan / 2, (hi - lo) / 2 + p.minSpan * 0.1);
        lo = mid - half;
        hi = mid + half;
        const top = y0;
        const yv = (v: number) => top + ph * (1 - (v - lo) / (hi - lo));
        for (const v of [lo, mid, hi]) {
          g.beginPath();
          g.moveTo(left, yv(v));
          g.lineTo(w, yv(v));
          g.stroke();
          g.fillText(`${v.toFixed(0)}${p.unit}`, 2, yv(v) + 3);
        }
        for (const m of p.marks ?? []) {
          if (m.v < lo || m.v > hi) continue;
          g.strokeStyle = "rgba(196,120,58,0.45)";
          g.setLineDash([2, 3]);
          g.beginPath();
          g.moveTo(left, yv(m.v));
          g.lineTo(w, yv(m.v));
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = "rgba(196,120,58,0.8)";
          g.fillText(m.label, w - 4 - g.measureText(m.label).width, yv(m.v) - 2);
          g.fillStyle = "rgba(107,143,113,0.7)";
          g.strokeStyle = "rgba(107,143,113,0.18)";
        }
        for (const se of p.series) draw(se.color, (s) => yv(s[se.key]), se.dash);
      }
      y0 += ph + 12;
    }
  }, [samples, samples.length, samples.at(-1)?.t, panels]);
  return (
    <figure className="mt-3 border border-good/30 bg-black/20 p-1">
      <canvas ref={ref} data-testid="lp-chart" className={"block w-full " + (tall ? "h-52" : "h-40")} aria-label="Strip chart: power on a log scale on top, plant variables below" role="img" />
      <figcaption className="px-1 pb-0.5 text-[10px] text-good/60">{legend} · last minute of your time</figcaption>
    </figure>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3">
      <p className="text-[10px] tracking-widest text-good/70">{title.toUpperCase()}</p>
      <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">{children}</div>
    </div>
  );
}

export function Read({ k, v, sub, id, warn }: { k: string; v: string; sub?: string; id: string; warn?: boolean }) {
  return (
    <div className="rounded-md border border-border bg-surface px-2 py-1.5" data-testid={id}>
      <div className="text-[10px] text-subtle">{k}</div>
      <div className={"tabular text-sm " + (warn ? "text-warn" : "text-fg")}>{v}</div>
      {sub ? <div className="tabular text-[10px] text-subtle">{sub}</div> : null}
    </div>
  );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border border-good/30 px-3 py-2">
      <p className="text-xs tracking-widest">{title.toUpperCase()}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/**
 * A press-and-hold lever: moves while held (pointer, or Space/Enter), stops on release. Each lever releases only what
 * it pressed itself, so focus leaving one button of a pair can't cancel the other one's press.
 */
export function Hold({ label, testId, active, disabled, onHold }: { label: string; testId: string; active: boolean; disabled?: boolean; onHold: (on: boolean) => void }) {
  const mine = useRef(false);
  const down = () => {
    mine.current = true;
    onHold(true);
  };
  const up = () => {
    if (!mine.current) return;
    mine.current = false;
    onHold(false);
  };
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      disabled={disabled}
      className="btn-ghost flex-1 touch-none select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        down();
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          down();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") up();
      }}
      onBlur={up}
    >
      {label}
    </button>
  );
}

/** The sim clock and the speed buttons. */
export function ClockBar({ t, speed, setSpeed }: { t: number; speed: Speed; setSpeed: (v: Speed) => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="tabular text-sm text-fg" data-testid="lp-clock">
        {clock(t)}
      </span>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Clock speed">
        {SPEEDS.map((v) => (
          <button
            key={v}
            type="button"
            data-testid={`lp-speed-${v}`}
            aria-pressed={speed === v}
            className={"rounded border px-2 py-1 " + (speed === v ? "border-good bg-good/15 text-fg" : "border-good/30 text-good/80")}
            onClick={() => setSpeed(v)}
          >
            {speedLabel(v)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Runs a plant in real time: steps it each frame at the chosen speed, samples the chart, redraws ten times a second. */
export function usePlantLoop<S>(opts: { plantRef: { current: S }; speedRef: { current: number }; step: (s: S, dtSim: number) => void; sample: (s: S) => ChartSample; samplesRef: { current: ChartSample[] }; onFrame: (s: S) => void; redraw: () => void }) {
  const o = useRef(opts);
  o.current = opts;
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let draw = 0;
    let sampleAcc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { plantRef, speedRef, step, sample, samplesRef, onFrame, redraw } = o.current;
      const s = plantRef.current;
      if (speedRef.current > 0) {
        step(s, dt * speedRef.current);
        sampleAcc += dt;
        if (sampleAcc >= 0.25) {
          sampleAcc = 0;
          samplesRef.current.push(sample(s));
          if (samplesRef.current.length > KEEP) samplesRef.current.shift();
        }
      }
      onFrame(s);
      draw += dt;
      if (draw >= 0.1) {
        draw = 0;
        redraw();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
}
