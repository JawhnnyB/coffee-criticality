"use client";

import { type ReactNode, createContext, useContext } from "react";
import { HALL, arcFade } from "./arcadePalette";
import { SRC } from "./cabs/art";

export type CabId = "catch" | "fish" | "plot" | "horde" | "delay" | "golf" | "rods" | "pebble" | "bowl" | "phys" | "load";

export type CabWall = "unit" | "after" | "compare";

export const CABS: { id: CabId; title: string; line: string; wall: CabWall }[] = [
  { id: "catch", title: "Catch", line: "Five boards. Find what's wrong, if anything is.", wall: "unit" },
  { id: "delay", title: "Delay", line: "Hold it steady on the delayed neutrons.", wall: "unit" },
  { id: "rods", title: "Rods", line: "Four banks, in order, and stop at critical.", wall: "unit" },
  { id: "load", title: "Load", line: "Give the grid what it asks for.", wall: "unit" },
  { id: "phys", title: "Phys", line: "One neutron at a time.", wall: "unit" },
  { id: "pebble", title: "Pebble", line: "Seven pebbles, down through the bed.", wall: "compare" },
  { id: "fish", title: "Fish", line: "Six casts off Elena's end of the dock.", wall: "after" },
  { id: "golf", title: "Golf", line: "Five holes round Mabel's.", wall: "after" },
  { id: "bowl", title: "Bowl", line: "Three frames on lane two.", wall: "after" },
  { id: "horde", title: "Horde", line: "The other night shift. Hold the floor.", wall: "after" },
  { id: "plot", title: "Plot", line: "Nine beds, one can, and the beetles.", wall: "after" },
];

/** The fun ones first: they were under the fold, below the work ones and a row with one cabinet in it. */
const WALLS: { id: CabWall; also?: CabWall; title: string }[] = [
  { id: "after", title: "After the shift" },
  { id: "unit", also: "compare", title: "The plant" },
];

const ShownLevel = createContext<number | null>(null);

/** Puts the cabinet's level on every bezel inside, including the end card. */
export function CabLevelFrame({ level, children }: { level: number; children: ReactNode }) {
  return <ShownLevel.Provider value={level}>{children}</ShownLevel.Provider>;
}

/** `tag` is what it says on the right of the marquee. Some of these are for teaching, and Horde isn't. `badge` goes
 *  where the level does, when what you're playing hasn't got one. */
export function Bezel({ children, tag = "CRT · teaching only", badge }: { children: ReactNode; tag?: string; badge?: string }) {
  const level = useContext(ShownLevel);
  return (
    <div
      className="cab-shell absolute inset-0 z-30 flex items-stretch justify-center p-2 sm:p-4"
      style={{ backgroundColor: arcFade(HALL.veil, 0.8) }}
    >
      <div className="cabinet w-full max-w-6xl">
        <div className="cabinet-marquee">
          <span>Mabel’s parlor</span>
          <span>{tag}</span>
        </div>
        <div className="cabinet-screen">
          {children}
          {level || badge ? (
            <span data-testid="cab-level" className="cab-level">
              {badge ?? `Level ${level}`}
            </span>
          ) : null}
        </div>
        <div className="cabinet-deck" aria-hidden>
          <span />
        </div>
      </div>
    </div>
  );
}

export function ArcadeHall({
  onPick,
  onAbort,
  fromEod = false,
  levelOf,
  children,
}: {
  onPick: (id: CabId) => void;
  onAbort: () => void;
  fromEod?: boolean;
  /** The level a cabinet's on, for the ones that have levels. */
  levelOf?: (id: CabId) => number | null;
  /** Under the cabinets: Mabel's prize case (PrizeShelf.tsx). */
  children?: ReactNode;
}) {
  return (
    <Bezel tag="Eleven cabinets">
      <div className="hall">
        <header>
          <h2>Mabel&rsquo;s arcade</h2>
          <button type="button" className="cab-btn cab-quiet" onClick={onAbort}>{fromEod ? "Back to the evening" : "Back"}</button>
        </header>
        {WALLS.map((w) => (
          <section key={w.id}>
            <h3>{w.title}</h3>
            <div className="hall-row">
              {CABS.filter((c) => c.wall === w.id || c.wall === w.also).map((c) => {
                const level = levelOf?.(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => onPick(c.id)} className="hall-cab" data-testid={"cab-" + c.id}>
                    <img src={SRC(`card-${c.id}`)} alt="" width={88} height={134} />
                    <span><b>{c.title}</b>{c.line}{level ? <i>Level {level}</i> : null}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {children}
      </div>
    </Bezel>
  );
}
