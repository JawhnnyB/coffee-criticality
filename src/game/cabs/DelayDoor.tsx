"use client";

/**
 * The way in to Delay. DelayGame.tsx is frozen, so its tutorial is in front of it: practice first if you've never had
 * it, and a way back to it from the game's own first page.
 */
import { useState } from "react";
import { wasShown } from "../arcadeBook";
import { DelayGame } from "../DelayGame";
import type { PlayerLook } from "../artSpec";
import { CabinetGame } from "./Cabinet";

export function DelayDoor({ day, look, back, onDone, onAbort }: { day: number; look: PlayerLook; back: string; onDone: (score: number) => void; onAbort: () => void }) {
  const [teach, setTeach] = useState(() => !wasShown("delay"));
  if (teach) return <CabinetGame id="delay" level={1} day={day} look={look} back={back} onPay={() => ({ tokens: 0, jar: 0, opened: null })} onLeave={onAbort} onPrizes={onAbort} onStart={() => setTeach(false)} />;
  return (
    <div className="delay-door">
      <DelayGame onDone={onDone} onAbort={onAbort} />
      <button type="button" className="cab-btn delay-help" data-testid="delay-help" onClick={() => setTeach(true)}>Show me how</button>
    </div>
  );
}
