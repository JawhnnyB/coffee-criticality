"use client";

/**
 * Mabel's prize case. Rules: parlorPrizes.ts (named so it never clashes with this file on a case-insensitive disk).
 * Six toys, one per person but Holt. A toy goes in the case when you clear level 1 of that person's cabinet.
 * Each toy is 24x24 pixel art (tools/artkit/toys.py) at 3x. Until you clear the cabinet it's only a shadow.
 *
 * It opens from the glass case in the parlor, from the ticket a cabinet prints, and from the evening.
 */
import { useState } from "react";
import { AnimeFace } from "./AnimeFace";
import { plantOf, plantText } from "./coltVoice";
import { NO_TOY_FOR_HOLT, TOYS, buyToy, readJar, toyArt, toyState, writeJar, type Jar } from "./parlorPrizes";
import { SPEAKER } from "./floorTalks";

export function PrizeShelf({ flags, onBought }: { flags: Record<string, boolean>; onBought?: () => void }) {
  const [jar, setJar] = useState<Jar>(readJar);
  const [took, setTook] = useState<string | null>(null);
  const left = TOYS.filter((t) => { const st = toyState(t, flags, jar); return st === "locked" || st === "shelf"; }).reduce((a, t) => a + t.cost, 0);
  return (
    <section className="prize-case" data-testid="prize-shelf" aria-label="Mabel's prize case">
      <div className="prize-top">
        <div className="prize-jar" aria-hidden>{Array.from({ length: Math.min(24, jar.tokens) }, (_, i) => <i key={i} style={{ left: `${4 + ((i * 11) % 34)}px`, bottom: `${3 + Math.floor(i / 4) * 7}px` }} />)}</div>
        <p>
          <b data-testid="token-count">{jar.tokens}</b> token{jar.tokens === 1 ? "" : "s"} in your jar.
          <span> A run pays 1. Clearing the level pays 2. Each cabinet pays 3 a day at most.{left ? ` Everything still here comes to ${left}.` : ""}</span>
        </p>
      </div>
      <div className="prize-row">
        {TOYS.map((toy) => {
          const st = toyState(toy, flags, jar), who = SPEAKER[toy.npc], short = toy.cost - jar.tokens;
          return (
            <div key={toy.npc} className="prize" data-testid={`toy-${toy.npc}`} data-state={st} data-took={took === toy.npc || undefined}>
              <div className="prize-stand">
                <img src={toyArt(toy.npc)} alt="" width={72} height={72} data-testid={`toy-art-${toy.npc}`} />
                <span className="prize-who"><AnimeFace id={toy.npc} mood={st === "given" ? "warm" : "even"} size={48} /></span>
              </div>
              <h3>{toy.name}</h3>
              <div className="prize-say">{st === "locked" ? `For ${who}. Clear level 1 of ${toy.cabTitle === "ROD.BANK" ? "Rods" : `${toy.cabTitle[0]}${toy.cabTitle.slice(1).split(".")[0].toLowerCase()}`} and Mabel puts it in the case.` : toy.blurb}</div>
              {st === "shelf" ? (
                <button
                  type="button"
                  className="cab-go"
                  disabled={short > 0}
                  data-testid={`buy-${toy.npc}`}
                  onClick={() => {
                    const next = buyToy(toy, flags, jar);
                    if (!next) return;
                    writeJar(next);
                    setJar(next);
                    setTook(toy.npc);
                    onBought?.();
                  }}
                >
                  {short > 0 ? `${toy.cost} tokens, ${short} to go` : `Take it for ${toy.cost}`}
                </button>
              ) : null}
              {st === "locked" ? <div className="prize-cost">{toy.cost} tokens</div> : null}
              {st === "pocket" ? <div className="prize-note">In your pocket. Give it to {who} next time you talk.</div> : null}
              {st === "given" ? <div className="prize-note">Given. {who} kept it.</div> : null}
            </div>
          );
        })}
      </div>
      <p className="prize-foot" data-testid="toy-holt">
        Nothing for {plantOf(flags) === "colt" ? "Colt" : "Holt"}. Mabel: &ldquo;{plantText(NO_TOY_FOR_HOLT, plantOf(flags))}&rdquo;
      </p>
    </section>
  );
}

/** The case on its own, when you've walked up to it. */
export function PrizeRoom({ flags, back, onBought, onLeave }: { flags: Record<string, boolean>; back: string; onBought?: () => void; onLeave: () => void }) {
  return (
    <div className="prize-room" data-testid="prize-room">
      <div className="prize-frame">
        <header>
          <h2>Mabel&rsquo;s prize case</h2>
          <button type="button" className="cab-btn" data-testid="prize-back" autoFocus onClick={onLeave}>{back}</button>
        </header>
        <PrizeShelf flags={flags} onBought={onBought} />
      </div>
    </div>
  );
}
