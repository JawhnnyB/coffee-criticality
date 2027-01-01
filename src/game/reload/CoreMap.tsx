/**
 * A quarter of the PWR core you can tap, and the whole core beside it. The middle of the core is the top left corner. The
 * loading is the same in every eighth, so one tap picks every matching spot (outage.ts).
 */
import { ARC } from "../arcadePalette";
import { flatHex } from "../screens";
import { nameOf, twins } from "./solver";

/** Black or white, whichever reads better on this colour. */
export function inkOn(fill: string): string {
  const L = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
  return 1.05 / (y + 0.05) > (y + 0.05) / 0.05 ? "#ffffff" : "#000000";
}

export interface Cell {
  /** The number or word in the square. */
  text: string;
  fill: string;
  /** Cycles already run: 0 draws the corner that says new. Leave out for no mark. */
  trips?: number;
  /** A control rod cluster is down in this one. */
  rod?: boolean;
}

const SIDE = 8;

export function QuarterMap({ cells, on, ok, onPick, label, ringed, testId }: {
  cells: Record<string, Cell>;
  /** The set that is picked up. */
  on?: string | null;
  /** Which sets can be tapped now. Leave out for all. */
  ok?: (g: string) => boolean;
  onPick: (g: string) => void;
  /** What a set is called out loud. */
  label: (g: string) => string;
  /** A set to outline. */
  ringed?: string | null;
  testId: string;
}) {
  return (
    <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${SIDE}, minmax(0, 1fr))`, background: ARC.ground, padding: 2 }} data-testid={testId} role="group" aria-label="A quarter of the core. The top left corner is the middle.">
      {Array.from({ length: SIDE * SIDE }, (_, i) => {
        const r = Math.floor(i / SIDE);
        const c = i % SIDE;
        const g = nameOf(r, c);
        const cell = cells[g];
        if (!cell) return <span key={i} aria-hidden style={{ aspectRatio: "1", background: ARC.grid }} />;
        const can = ok ? ok(g) : true;
        const picked = on === g;
        const ink = inkOn(cell.fill);
        // Both mirror squares can be tapped; only the first is read out and reached with Tab.
        const first = r >= c;
        return (
          <button
            key={i}
            type="button"
            tabIndex={first ? 0 : -1}
            aria-hidden={first ? undefined : true}
            aria-pressed={picked}
            aria-label={first ? label(g) : undefined}
            aria-disabled={!can}
            data-testid={first ? `spot-${g}` : undefined}
            onClick={() => onPick(g)}
            className="relative min-w-0 overflow-hidden"
            style={{
              aspectRatio: "1",
              background: cell.fill,
              color: ink,
              opacity: can ? 1 : 0.35,
              outline: picked ? "3px solid #ffffff" : ringed === g ? "3px solid #f6efe2" : "none",
              outlineOffset: -3,
              fontFamily: "var(--font-body)",
              fontSize: 14,
              lineHeight: 1,
            }}
          >
            {cell.trips === 0 ? (
              <span aria-hidden className="absolute right-0 top-0" style={{ width: 0, height: 0, borderTop: `12px solid ${ink}`, borderLeft: "12px solid transparent" }} />
            ) : null}
            {cell.text}
            {cell.rod ? <span aria-hidden className="absolute inset-x-[30%] bottom-[3px] h-[3px]" style={{ background: ink }} /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** All 193 assemblies, small, so the quarter has a whole to belong to. */
export function WholeCore({ power, on, size = 152 }: { power: Record<string, number>; on?: string | null; size?: number }) {
  const px = size / 15;
  const out = [];
  for (let y = -7; y <= 7; y += 1)
    for (let x = -7; x <= 7; x += 1) {
      const g = nameOf(Math.abs(x), Math.abs(y));
      if (power[g] === undefined) continue;
      out.push(<rect key={`${x},${y}`} x={(x + 7) * px} y={(y + 7) * px} width={px - 0.8} height={px - 0.8} fill={flatHex(power[g])} stroke={on === g ? "#ffffff" : "none"} strokeWidth={1.5} />);
    }
  return (
    <svg width={size} height={size} role="img" aria-label="The whole core from above, colored by power" data-testid="whole-core" className="block shrink-0">
      {out}
    </svg>
  );
}

export const spotsOf = (g: string) => (twins(g) === 1 ? "The one in the middle" : `${twins(g)} matching spots`);
