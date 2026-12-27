/**
 * The floor's k on screen: a needle that wants to sit at 1.000, what pushed it today, and a page with everything that
 * heats it, cools it or shuts it down. The sum is floorCulture.ts and the words are floorMoves.ts.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cultureOf, CULTURE_INFO, FLOOR, floorX, type CultureInput } from "../floorCulture";
import { bandOf, COOLS, downLine, HEATS, holds, kText, LEVEL, movesToday, NEITHER, overnightLine, push, SHUTS, steadyLine, thisMorning, weekendLine, whyK, type Move, type Rule, type Way } from "./floorMoves";
import { body, BROWN, Btn, EDGE, INK, Shade, small, title, voice as V } from "./FlowScreens";
import { beatOf, planned, type FlowShift } from "./model";

type Shift = FlowShift & CultureInput;

const HOT = "#a8481c", COOL = "#1f5f78", BAD = "#a3271f", OK = "#2f6b3f";
/** Neither straight nor kind is the good one, so neither is green. */
export const WAY_COLOR: Record<Way, string> = { straight: HOT, kind: COOL, hidden: BAD, level: OK };

const LO = -7.5, HI = 7.5;
const at = (x: number): string => `${(100 * (Math.max(LO + 0.3, Math.min(HI - 0.3, x)) - LO)) / (HI - LO)}%`;
const wide = (a: number, b: number): CSSProperties => ({ position: "absolute", top: 0, bottom: 0, left: `${(100 * (a - LO)) / (HI - LO)}%`, width: `${(100 * (b - a)) / (HI - LO)}%` });

/** Too soft on the left, too harsh on the right, and 1.000 in the middle. `was`: where it stood this morning. */
export function Gauge({ x, was, hidden }: { x: number; was?: number; hidden: boolean }) {
  const band = bandOf(x, hidden);
  return (
    <div role="img" aria-label={`The floor's k is ${kText(x)}. ${band.name}. 1.000 is steady.`} data-testid="k-gauge" data-k={kText(x)}>
      <div aria-hidden style={{ position: "relative", height: 20 }}>
        <span style={{ ...small, fontSize: 14, lineHeight: 1.3, color: COOL, position: "absolute", left: 0 }}>Coffee cools it</span>
        <span style={{ ...small, fontSize: 14, lineHeight: 1.3, color: HOT, position: "absolute", right: 0 }}>Criticality heats it</span>
      </div>
      <div aria-hidden style={{ position: "relative", height: 34 }}>
        <div style={{ position: "absolute", inset: "6px 0", border: `2px solid ${EDGE}`, overflow: "hidden", background: "#c9d8d6" }}>
          <span style={{ ...wide(LO, -FLOOR.far + 0.5), background: "#8fb0b8" }} />
          <span style={{ ...wide(-FLOOR.band - 0.5, FLOOR.band + 0.5), background: "#8fbf7f" }} />
          <span style={{ ...wide(FLOOR.band + 0.5, FLOOR.far - 0.5), background: "#ecd0a8" }} />
          <span style={{ ...wide(FLOOR.far - 0.5, FLOOR.trip - 0.5), background: "#dd9a62" }} />
          <span style={{ ...wide(FLOOR.trip - 0.5, HI), background: "repeating-linear-gradient(135deg, #b8402c 0 6px, #7d2418 6px 12px)" }} />
          <span style={{ position: "absolute", top: 0, bottom: 0, left: "50%", width: 2, marginLeft: -1, background: INK, opacity: 0.55 }} />
        </div>
        {was !== undefined && was !== x ? <span style={{ position: "absolute", top: 3, bottom: 3, left: at(was), width: 0, borderLeft: `2px dashed ${BROWN}` }} /> : null}
        <span className="k-needle" style={{ position: "absolute", top: 0, bottom: 0, left: at(x), width: 8, marginLeft: -4, background: hidden ? BAD : INK, border: "2px solid #f3e6d0", outline: `2px solid ${EDGE}` }} />
      </div>
      <div aria-hidden className="flex justify-between" style={{ ...small, fontSize: 14, lineHeight: 1.3 }}>
        <span style={{ flex: 1 }}>Too soft</span><span style={{ color: INK, fontWeight: 700 }}>1.000</span><span style={{ flex: 1, textAlign: "right" }}>Too harsh</span>
      </div>
    </div>
  );
}

/** What you did, and which way each thing pushed. */
export function Ledger({ moves, none }: { moves: Move[]; none: string }) {
  if (moves.length === 0) return <p style={small} data-testid="k-ledger">{none}</p>;
  return (
    <ul className="flex flex-col gap-1" style={{ listStyle: "none", margin: 0, padding: 0 }} data-testid="k-ledger">
      {moves.map((m) => (
        <li key={m.id} className="flex items-baseline justify-between gap-x-3" style={{ ...body, lineHeight: 1.35 }}>
          <span>{V(m.text)}</span>
          <span style={{ ...body, fontSize: 15, lineHeight: 1.35, color: WAY_COLOR[m.way], whiteSpace: "nowrap" }}>{push(m.x)}</span>
        </li>
      ))}
    </ul>
  );
}

const Head = ({ children, color = BROWN }: { children: ReactNode; color?: string }) => <h3 style={{ ...title, fontSize: 18, color, margin: "0 0 4px" }}>{children}</h3>;

function Rules({ head, note, rules, color, testId }: { head: string; note: string; rules: Rule[]; color: string; testId: string }) {
  return (
    <section data-testid={testId}>
      <div className="flex items-baseline justify-between gap-3"><Head color={color}>{head}</Head><span style={{ ...small, fontSize: 14 }}>{note}</span></div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {rules.map((r) => (
          <li key={r.text} className="flex items-baseline justify-between gap-3" style={{ borderTop: "1px solid rgba(59,35,24,0.25)", padding: "2px 0", ...body, lineHeight: 1.3 }}>
            <span>{V(r.text)}</span><span style={{ color, whiteSpace: "nowrap" }}>{push(r.x)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Everything about it on one page: K, or a press on the notebook. */
export function KPage({ s, onClose, back = "Back to the shift" }: { s: Shift; onClose: () => void; back?: string }) {
  const x = floorX(s), hidden = s.hides > 0, band = bandOf(x, hidden), culture = CULTURE_INFO[cultureOf(s)], colt = !!s.flags["plant:colt"];
  const before = planned(s) && s.day === 1 ? weekendLine(s.flags) : overnightLine(s.flags), long = steadyLine(s.flags);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code !== "KeyK" && e.code !== "Escape") || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const para: CSSProperties = { ...body, lineHeight: 1.35 };
  return (
    <Shade testId="k-page" label="The floor's k">
      <div className="paper w-full max-w-[1120px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:flex-nowrap" style={{ marginBottom: 8 }}>
          <div className="min-w-0">
            <h2 style={title}>The floor's k: {kText(x)}</h2>
            <p style={{ ...body, marginTop: 4 }} data-testid="k-band"><strong>{band.name}.</strong> {band.line} {band.next}</p>
          </div>
          <Btn first testId="k-close" onClick={onClose} style={{ width: "auto", flex: "none" }}>{back}</Btn>
        </div>
        <div className="grid gap-x-9 gap-y-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <Gauge x={x} was={thisMorning(s)} hidden={hidden} />
            <section>
              <Head>Today</Head>
              {before ? <p style={{ ...para, marginBottom: 4 }}>{before}</p> : null}
              <Ledger moves={movesToday(s)} none="Nothing you've done yet has pushed it." />
            </section>
            <section>
              <Head>How it holds</Head>
              {holds(colt).map((t) => <p key={t} style={{ ...para, marginBottom: 3 }}>{t}</p>)}
            </section>
            <p style={para} data-testid="k-culture"><strong>People right now: {culture.name.toLowerCase()}.</strong> {culture.line}{long ? ` ${long}` : ""}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Rules testId="k-heats" head="Heats it" note="Straight" rules={HEATS} color={HOT} />
            <Rules testId="k-cools" head="Cools it" note="Kind" rules={COOLS} color={COOL} />
            <Rules testId="k-shuts" head="Shuts it down" note="Never worth it" rules={SHUTS} color={BAD} />
            <p style={para}>{LEVEL} {downLine(colt)}</p>
            <p style={para}>{NEITHER}</p>
          </div>
        </div>
      </div>
    </Shade>
  );
}

/** The end of the day: where the needle is, what pushed it, and what would level it. */
export function DuskFloor({ s, onOpen }: { s: Shift; onOpen: () => void }) {
  const x = floorX(s), before = thisMorning(s), hidden = s.hides > 0, band = bandOf(x, hidden), long = steadyLine(s.flags);
  return (
    <div className="flex flex-col gap-2" style={{ marginBottom: 12 }}>
      <Gauge x={x} was={before} hidden={hidden} />
      <div>
        <div className="flex items-end justify-between gap-3">
          <Head>What pushed it today</Head>
          <Btn testId="dusk-k-more" onClick={onOpen} style={{ width: "auto", minHeight: 34, padding: "3px 10px", flex: "none", marginBottom: 4 }}>How k works</Btn>
        </div>
        <Ledger moves={movesToday(s)} none="Nothing you did today pushed it." />
      </div>
      <p style={body} data-testid="dusk-k">The floor's k: <strong style={{ fontSize: 20 }}>{kText(x)}</strong> <span style={{ color: BROWN }}>{band.name}. {band.name === "Steady" ? (long ?? band.line) : band.next}</span></p>
    </div>
  );
}

/** What the notebook has already told you. It comes and goes with every talk, so this is kept outside it. */
let told = { day: "", ids: new Set<string>(), x: 0 };
let news: { moves: Move[]; before: number; now: number; hidden: boolean; until: number } | null = null;
const NEWS_MS = 11000;
const NEWS_LINE: CSSProperties = { ...small, fontSize: 14, lineHeight: 1.35 };

/**
 * Something you just did pushed it: what it was, which way, and what would level it. It's up for a few seconds, wherever
 * you are: in the notebook while you walk, and in the corner through a talk or a job.
 */
export function KNews({ s }: { s: Shift }) {
  const [, tick] = useState(0);
  const now = floorX(s), moves = movesToday(s), id = (m: Move) => `${m.id}:${m.x}`;
  const day = `${Object.keys(s.flags).filter((f) => f.startsWith("cw:")).join()} ${s.day}`, sig = moves.map(id).join(" ");
  useEffect(() => {
    // A new day, or a save that was just opened: whatever is there already isn't news.
    const fresh = told.day === day ? moves.filter((m) => !told.ids.has(id(m))) : [];
    if (fresh.length) news = { moves: fresh, before: told.x, now, hidden: s.hides > 0, until: Date.now() + NEWS_MS };
    else if (told.day !== day) news = null;
    told = { day, ids: new Set(moves.map(id)), x: now };
    tick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, sig]);
  const until = news?.until ?? 0;
  useEffect(() => {
    const left = until - Date.now();
    if (left <= 0) return;
    const t = window.setTimeout(() => tick((n) => n + 1), left + 30);
    return () => window.clearTimeout(t);
  }, [until]);
  if (!news || Date.now() >= news.until) return null;
  return (
    <div role="status" data-testid="k-news" className="cc-fade-in" style={{ background: "#fff6e2", border: `2px solid ${EDGE}`, padding: "4px 6px", marginTop: 4 }}>
      {news.moves.map((m) => <p key={m.id} style={{ ...NEWS_LINE, color: INK }}>{V(m.text)} <span style={{ color: WAY_COLOR[m.way], whiteSpace: "nowrap" }}>{push(m.x)}</span></p>)}
      <p style={NEWS_LINE}>{whyK(news.before, news.now, news.hidden, news.moves.some((m) => m.id === "trip"))}</p>
    </div>
  );
}

/** The bottom line of the notebook: the number, and what would level it when it isn't. */
export function FloorLine({ s, onOpen }: { s: Shift; onOpen?: () => void }) {
  const x = floorX(s), hidden = s.hides > 0, band = bandOf(x, hidden), early = ["coffee", "brief"].includes(beatOf(s));
  const morning = early ? (planned(s) && s.day === 1 ? weekendLine(s.flags) : overnightLine(s.flags)) : null;
  const words = <span style={{ whiteSpace: "nowrap" }}>The floor's k <strong style={{ color: hidden ? BAD : INK }}>{kText(x)}</strong></span>;
  return (
    <div style={{ marginTop: 6, borderTop: "1px solid rgba(59,35,24,0.3)", paddingTop: 4 }}>
      {onOpen ? (
        <button type="button" className="pointer-events-auto flow-btn" aria-label={`The floor's k, ${kText(x)}, ${band.name}. How it works`} data-testid="open-k" onClick={(e) => { (e.currentTarget as HTMLElement).blur(); onOpen(); }} style={{ ...small, fontSize: 14, display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 6, background: "none", border: 0, padding: "2px 0", minHeight: 28, cursor: "pointer", textAlign: "left" }}>
          {words}<span aria-hidden className="hidden sm:inline" style={{ border: `1px solid ${EDGE}`, padding: "0 4px", lineHeight: 1.3, color: INK }}>K</span>
        </button>
      ) : <p style={small}>{words}</p>}
      <p style={NEWS_LINE} data-testid="k-state">{band.name}.{band.name === "Steady" ? "" : ` ${band.next}`}</p>
      {morning ? <p style={NEWS_LINE} data-testid="k-monday">{morning}</p> : null}
      <KNews s={s} />
    </div>
  );
}
