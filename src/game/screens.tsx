/**
 * Shared pieces for the plant's dark screens: a power map drawn from the OpenMC runs, a small line chart, bars and
 * figures. Colours are the screens table in docs/STYLE-RULES.md (ARC). In 3D, heat runs green, blue, purple, red. On a flat map gray is
 * average, blue is less and red is more.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ARC } from "./arcadePalette";
import { CORES, flat, FLAT_CSS, heat, RAMP_CSS, type CoreKind } from "./core3dModel";

const toHex = (c: number[]) => `#${c.map((q) => Math.round(q * 255).toString(16).padStart(2, "0")).join("")}`;
/** The 3D core's colours. */
export const hex = (v: number) => toHex(heat(v));
/** A flat map's colours: gray is average. */
export const flatHex = (v: number) => toHex(flat(v));

export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setW(Math.floor(el.clientWidth));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/* ------------------------------------------------------------------ power map */

export type MapCell = { x: number; y: number; v: number; col: number };

/**
 * The core from above. The big PWR and BWR runs carry a 3% left-to-right tilt that is only leftover Monte Carlo noise
 * (reference/openmc/README.md), and both cores are loaded the same on every side, so mirror-image positions are averaged.
 */
export function mapCells(kind: CoreKind, si: number): MapCell[] {
  const p = CORES[kind];
  const r = p.states[si]?.r ?? [];
  const xy = p.xy ?? [];
  if (kind !== "pwr" && kind !== "bwr") return xy.map(([x, y], col) => ({ x, y, v: r[col] ?? 0, col }));
  const at = new Map(xy.map(([x, y], i) => [`${Math.round(x * 10)},${Math.round(y * 10)}`, r[i] ?? 0]));
  return xy.map(([x, y], col) => {
    const four = [[x, y], [-x, y], [x, -y], [-x, -y]].map(([a, b]) => at.get(`${Math.round(a * 10)},${Math.round(b * 10)}`)).filter((v): v is number => v !== undefined);
    return { x, y, v: four.reduce((n, v) => n + v, 0) / four.length, col };
  });
}

const UNIT: Record<CoreKind, string> = { pwr: "Fuel assembly", bwr: "Fuel bundle", msr: "Salt around one graphite column", pebble: "Ring of pebbles" };

export function mapReading(kind: CoreKind, si: number, c: MapCell | null): string {
  if (!c) return "";
  const p = CORES[kind];
  if (kind === "pebble") return `${UNIT.pebble}, ${Math.round(c.x)} cm from the middle: ${c.v.toFixed(2)}× average power.`;
  const far = Math.round(Math.hypot(c.x, c.y));
  const tag = kind === "pwr" ? ` Fuel enriched to ${p.tag?.[c.col]}%.` : "";
  return `${UNIT[kind]}, ${far} cm from the middle: ${c.v.toFixed(2)}× average power.${tag}`;
}

/** Draws the core from above on a canvas as wide as its box. Point at a piece, or tap it, to read it. */
export function PowerMap({ kind, state = 0, onRead, testId = "power-map", max = 420 }: { kind: CoreKind; state?: number; onRead?: (line: string) => void; testId?: string; max?: number }) {
  const [box, boxW] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState<number | null>(null);
  const size = Math.min(boxW, max);
  const p = CORES[kind];
  const s = p.states[state] ?? p.states[0];
  const cells = kind === "pebble" ? [] : mapCells(kind, state);
  const half = (p.w ?? 6) / 2;
  const reach = kind === "pebble" ? 112 : Math.max(...(p.xy ?? [[1, 1]]).map(([x, y]) => Math.hypot(Math.abs(x) + half, Math.abs(y) + half))) * 1.03;
  const px = Math.max(0, size - 6) / (2 * reach); // three clear pixels all round

  useEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = ARC.ground;
    g.fillRect(0, 0, size, size);
    const mid = size / 2;
    const ring = (r: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(mid, mid, r * px, 0, 7);
      g.fill();
    };
    ring(reach, ARC.outline);
    ring(reach - 1.6 / px, kind === "pwr" || kind === "bwr" ? ARC.grid : ARC.graphiteDeep);
    if (kind === "pebble") {
      const bins = s.p ?? [];
      for (let i = bins.length - 1; i >= 0; i -= 1) ring((i + 1) * 10 * 0.9999, flatHex(bins[i]));
      g.fillStyle = s.rod > 0 ? ARC.steel : ARC.graphite;
      for (let k = 0; k < 10; k += 1) {
        g.beginPath();
        g.arc(mid + 102 * Math.cos((18 + 36 * k) * (Math.PI / 180)) * px, mid - 102 * Math.sin((18 + 36 * k) * (Math.PI / 180)) * px, 5.4 * px, 0, 7);
        g.fill();
      }
      return;
    }
    const gap = Math.min(1, half * px * 0.16);
    const spot = (x: number, y: number, h: number, fill: string) => {
      const x0 = Math.round((mid + (x - h) * px) * dpr) / dpr;
      const y0 = Math.round((mid - (y + h) * px) * dpr) / dpr;
      const x1 = Math.round((mid + (x + h) * px) * dpr) / dpr;
      const y1 = Math.round((mid - (y - h) * px) * dpr) / dpr;
      g.fillStyle = fill;
      g.fillRect(x0, y0, x1 - x0 - gap, y1 - y0 - gap);
    };
    for (const q of cells) spot(q.x, q.y, half, flatHex(q.v));
    for (const [x, y] of p.rods ?? []) {
      const fill = s.rod > 0 ? ARC.steel : ARC.ground;
      if (kind === "bwr") {
        g.fillStyle = fill;
        if (s.rod > 0) {
          g.fillRect(mid + (x - 12) * px, mid - y * px - 0.8, 24 * px, 1.6);
          g.fillRect(mid + x * px - 0.8, mid - (y + 12) * px, 1.6, 24 * px);
        }
      } else spot(x, y, half * (kind === "pwr" ? 0.36 : 0.5), fill);
    }
    if (on !== null && cells[on]) {
      const q = cells[on];
      g.strokeStyle = ARC.steel;
      g.lineWidth = 2;
      g.strokeRect(mid + (q.x - half) * px, mid - (q.y + half) * px, 2 * half * px, 2 * half * px);
    }
  });

  const read = (cx: number, cy: number) => {
    const b = canvas.current?.getBoundingClientRect();
    if (!b || !px) return;
    const x = (cx - b.left - size / 2) / px;
    const y = -(cy - b.top - size / 2) / px;
    if (kind === "pebble") {
      const r = Math.hypot(x, y);
      const i = Math.floor(r / 10);
      const v = s.p?.[i];
      onRead?.(v === undefined ? "Graphite: it sends neutrons back into the bed." : mapReading(kind, state, { x: i * 10 + 5, y: 0, v, col: i }));
      return;
    }
    const i = cells.findIndex((q) => Math.abs(q.x - x) <= half && Math.abs(q.y - y) <= half);
    setOn(i < 0 ? null : i);
    if (i >= 0) onRead?.(mapReading(kind, state, cells[i]));
  };
  const vs = kind === "pebble" ? (s.p ?? [0]) : cells.map((q) => q.v);
  return (
    <div ref={box} className="w-full min-w-0">
      <canvas
        ref={canvas}
        role="img"
        data-testid={testId}
        data-kind={kind}
        aria-label={`The core from above, colored by power. Highest ${Math.max(...vs).toFixed(2)}× average, lowest ${Math.min(...vs).toFixed(2)}×.`}
        className="mx-auto block cursor-crosshair"
        style={{ width: size, height: size }}
        onPointerMove={(e) => e.pointerType === "mouse" && read(e.clientX, e.clientY)}
        onPointerDown={(e) => read(e.clientX, e.clientY)}
        onPointerLeave={() => setOn(null)}
      />
    </div>
  );
}

/** The colour scale under a power picture: the 3D core's, or a flat map's. */
export function HeatScale({ flat: isFlat = false }: { flat?: boolean }) {
  return (
    <div className="mt-2">
      <div className="h-3" style={{ background: isFlat ? FLAT_CSS : RAMP_CSS }} />
      <p className="flex justify-between text-[13px] text-subtle">
        <span>0</span>
        <span>average power</span>
        <span>2× or more</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ line chart */

export type Pt = readonly [number, number, number?];

const nice = (span: number) => {
  const p = 10 ** Math.floor(Math.log10(span));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => span / s <= 5) ?? p * 10;
};

/** One line, every point labelled with its value, so nothing has to be read off an axis. */
export function LineChart({
  pts,
  xLabel,
  yLabel,
  line = ARC.pipe,
  mark,
  digits = 3,
  xText = (x) => String(x),
  height = 200,
  label,
  testId,
  values = true,
  floor = -Infinity,
  real = [],
}: {
  pts: readonly Pt[];
  xLabel: string;
  yLabel: string;
  line?: string;
  /** A level drawn across the chart, with a word on it. */
  mark?: { v: number; text: string };
  digits?: number;
  xText?: (x: number) => string;
  height?: number;
  label: string;
  testId?: string;
  /** A value on every point. */
  values?: boolean;
  /** The lowest the axis may go: 0 for things that can't be less. */
  floor?: number;
  /** What a real plant measured, drawn as light triangles. */
  real?: readonly { x: number; v: number; text: string }[];
}) {
  const [box, w] = useWidth<HTMLDivElement>();
  const ys = pts.map((p) => p[1]).concat(mark ? [mark.v] : [], real.map((q) => q.v));
  const lo0 = Math.min(...ys);
  const hi0 = Math.max(...ys);
  const step = nice(Math.max(hi0 - lo0, 1e-6) * 1.25);
  const lo = Math.max(floor, Math.floor((lo0 - step * 0.3) / step) * step);
  const hi = Math.ceil((hi0 + step * 0.45) / step) * step;
  const L = 48, R = 26, TOP = 26, B = 42;
  const x0 = pts[0]?.[0] ?? 0;
  const x1 = pts[pts.length - 1]?.[0] ?? 1;
  const X = (x: number) => L + 14 + ((x - x0) / (x1 - x0 || 1)) * (w - L - R - 28);
  const Y = (y: number) => TOP + (1 - (y - lo) / (hi - lo || 1)) * (height - TOP - B);
  const ticks: number[] = [];
  for (let y = lo; y <= hi + step / 2; y += step) ticks.push(y);
  const d = Math.max(0, Math.min(3, Math.ceil(-Math.log10(step) - 1e-9) + (step / 10 ** Math.floor(Math.log10(step)) === 2.5 ? 1 : 0)));
  const text = { fontFamily: "var(--font-body)", fontSize: 14 } as const;
  // The word on the level goes to whichever end the line is further from.
  const off = (p: Pt | undefined) => (p && mark ? Math.abs(Y(p[1]) - Y(mark.v)) : 0);
  const atEnd = off(pts[pts.length - 1]) >= off(pts[0]);
  const wide = (t: string) => t.length * 7.4;
  // Words already drawn: a label that would land on one is left out. The point still reads out when you point at it.
  const taken: [number, number, number, number][] = [];
  const room = (x: number, y: number, t: string, anchor: "start" | "middle" | "end") => {
    const a = anchor === "start" ? x : anchor === "end" ? x - wide(t) : x - wide(t) / 2;
    const q: [number, number, number, number] = [a - 3, y - 13, a + wide(t) + 3, y + 3];
    if (taken.some((b) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) return false;
    taken.push(q);
    return true;
  };
  if (mark) room(atEnd ? w - R + 12 : L + 4, Y(mark.v) - 5, mark.text, atEnd ? "end" : "start");
  for (const q of real) room(X(q.x) - 12, Y(q.v) + 5, q.text, "end");
  // First and last go first, so a crowded axis keeps its ends.
  const order = pts.map((_, i) => i).sort((a, b) => Number(b === 0 || b === pts.length - 1) - Number(a === 0 || a === pts.length - 1) || a - b);
  const spot = new Map(
    order.map((i) => {
      const p = pts[i];
      // The value goes above its point, or below where the line falls away from it.
      const falls = i > 0 && pts[i - 1][1] > p[1];
      const near = mark && Math.abs(Y(mark.v) - Y(p[1])) < 22;
      const under = near ? p[1] < (mark?.v ?? 0) : falls && i === pts.length - 1 && Y(p[1]) < height - B - 22;
      const bar = p[2] ? Math.abs(Y(p[1]) - Y(p[1] + p[2])) : 0;
      const at = { x: X(p[0]) + (i === 0 ? -4 : i === pts.length - 1 ? 4 : 0), y: Y(p[1]) + (under ? 18 + bar : -8 - bar), anchor: (i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle") as "start" | "middle" | "end" };
      return [i, { ...at, bar, value: values && room(at.x, at.y, p[1].toFixed(digits), at.anchor), tick: room(X(p[0]), height - B + 18, xText(p[0]), "middle") }] as const;
    }),
  );
  return (
    <div ref={box} className="w-full min-w-0">
      {w > 0 ? (
        <svg width={w} height={height} role="img" aria-label={label} data-testid={testId} className="block">
          <text x={0} y={13} fill={ARC.steelDim} style={text}>{yLabel}</text>
          {ticks.map((y) => (
            <g key={y}>
              <line x1={L} x2={w - R + 12} y1={Y(y)} y2={Y(y)} stroke={ARC.graphiteDeep} />
              <text x={L - 6} y={Y(y) + 4} textAnchor="end" fill={ARC.steelDim} style={text}>{Math.abs(y) >= 10000 ? `${y / 1000}k` : y.toFixed(d)}</text>
            </g>
          ))}
          {mark ? (
            <g>
              <line x1={L} x2={w - R + 12} y1={Y(mark.v)} y2={Y(mark.v)} stroke={ARC.light} strokeDasharray="4 4" />
              <text x={atEnd ? w - R + 12 : L + 4} y={Y(mark.v) - 5} textAnchor={atEnd ? "end" : "start"} fill={ARC.light} style={text}>{mark.text}</text>
            </g>
          ) : null}
          <polyline fill="none" stroke={line} strokeWidth={2} points={pts.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ")} />
          {pts.map((p, i) => {
            const q = spot.get(i);
            return q ? (
              <g key={p[0]}>
                {q.bar >= 2 ? <path d={`M${X(p[0])} ${Y(p[1]) - q.bar}V${Y(p[1]) + q.bar}M${X(p[0]) - 5} ${Y(p[1]) - q.bar}h10M${X(p[0]) - 5} ${Y(p[1]) + q.bar}h10`} stroke={ARC.steel} strokeWidth={1.5} /> : null}
                <rect x={X(p[0]) - 3} y={Y(p[1]) - 3} width={6} height={6} fill={ARC.steel}>
                  <title>{`${xText(p[0])}: ${p[1].toFixed(Math.max(digits, digits ? 5 : 0))}${p[2] ? ` ± ${p[2].toFixed(Math.max(digits, digits ? 5 : 0))}` : ""}`}</title>
                </rect>
                {q.value ? <text x={q.x} y={q.y} textAnchor={q.anchor} fill={ARC.steel} style={text}>{p[1].toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</text> : null}
                {q.tick ? <text x={X(p[0])} y={height - B + 18} textAnchor="middle" fill={ARC.steelDim} style={text}>{xText(p[0])}</text> : null}
              </g>
            ) : null;
          })}
          {real.map((q) => (
            <g key={q.text}>
              <path d={`M${X(q.x)} ${Y(q.v) - 7}l7 12h-14z`} fill={ARC.light} />
              <text x={X(q.x) - 12} y={Y(q.v) + 5} textAnchor="end" fill={ARC.light} style={text}>{q.text}</text>
            </g>
          ))}
          <text x={(L + w - R) / 2} y={height - 5} textAnchor="middle" fill={ARC.steelDim} style={text}>{xLabel}</text>
        </svg>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ small parts */

export function Panel({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return (
    <section className="ps-panel" data-testid={testId}>
      <h3 className="ps-h">{title}</h3>
      {children}
    </section>
  );
}

export function Bar({ value, color = ARC.pipe, height = 10 }: { value: number; color?: string; height?: number }) {
  return (
    <span aria-hidden className="block w-full" style={{ height, background: ARC.graphiteDeep }}>
      <span className="block h-full" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
    </span>
  );
}

export function Figure({ k, v, note, testId }: { k: string; v: ReactNode; note?: ReactNode; testId?: string }) {
  return (
    <div className="ps-panel" data-testid={testId}>
      <div className="text-[13px] text-subtle">{k}</div>
      <div className="mt-1 text-[20px] leading-tight text-fg ps-num">{v}</div>
      {note ? <div className="mt-1 text-[13px] text-muted">{note}</div> : null}
    </div>
  );
}

export function Tabs<T extends string>({ value, options, onPick, label, testId }: { value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void; label: string; testId: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1">
      {options.map(([id, text]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} data-testid={`${testId}-${id}`} className="ps-tab" onClick={() => onPick(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}
