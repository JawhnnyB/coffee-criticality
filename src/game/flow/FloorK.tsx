/**
 * The floor's k on screen: two rows against one line at 1.00, what moved it today, and a page with everything that raises
 * and lowers it. The sum is floorCulture.ts and the words are floorMoves.ts.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { cultureOf, CULTURE_INFO, floorRows, ROW, type Rows } from "../floorCulture";
import { bandOf, DOES, DOWN_END, downLine, inK, LOWERS, movesToday, NEITHER, RAISES, thisMorning, TWO_ROWS, weekendLine, whyK, worth, type Move, type Rule } from "./floorMoves";
import { body, BROWN, Btn, EDGE, INK, Shade, small, title, voice as V } from "./FlowScreens";
import { beatOf, floorK, kOfRow, planned, type FlowShift } from "./model";

type Shift = FlowShift & { reports: number; catches: number; hides: number };

const UP = "#2f6b3f", DOWN = "#a3371f";
const COFFEE = "#c4783a", CRIT = "#3d5c44";
const tint = (m: Rows): string => (m.coffee + m.criticality < 0 ? DOWN : UP);

/** The line at 1.00, how far each row has got, and where it was this morning. */
export function RowBars({ now, before }: { now: Rows; before?: Rows }) {
  const cells = ROW.hi - ROW.lo, at = (n: number) => `${(100 * (n - ROW.lo)) / cells}%`;
  const low = Math.min(now.coffee, now.criticality);
  const row = (name: string, note: string, n: number, was: number | undefined, color: string) => {
    const k = kOfRow(n), sets = n === low && now.coffee !== now.criticality;
    return (
      <div className="grid items-center gap-x-3" style={{ gridTemplateColumns: "minmax(0, 122px) minmax(0, 1fr) 48px" }} role="img" aria-label={`${name}, ${note}: ${k.toFixed(2)}${sets ? ". The lower one, so it sets k" : ""}`} data-testid={`row-${name.toLowerCase()}`} data-k={k.toFixed(2)}>
        <span style={{ ...body, lineHeight: 1.2 }}>{name}<span style={{ ...small, display: "block", fontSize: 14, lineHeight: 1.2 }}>{note}</span></span>
        <span aria-hidden style={{ position: "relative", height: 22, border: `2px solid ${EDGE}`, background: "#e8d5b8", display: "block" }}>
          <span style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: at(n), background: color }} />
          {was !== undefined && was !== n ? <span style={{ position: "absolute", top: 0, bottom: 0, left: at(Math.min(was, n)), width: `${(100 * Math.abs(n - was)) / cells}%`, background: n > was ? "#ffd98a" : "transparent", border: n > was ? "none" : `2px dashed ${DOWN}` }} /> : null}
          <span style={{ position: "absolute", top: -6, bottom: -6, left: at(ROW.line), width: 3, marginLeft: -1, background: INK }} />
        </span>
        <span style={{ ...body, fontWeight: sets ? 700 : 400 }}>{k.toFixed(2)}</span>
      </div>
    );
  };
  return (
    <div className="flex flex-col gap-2" data-testid="k-rows">
      <div className="grid gap-x-3" aria-hidden style={{ gridTemplateColumns: "minmax(0, 122px) minmax(0, 1fr) 48px" }}>
        <span />
        <span style={{ position: "relative", height: 18 }}><span style={{ ...small, fontSize: 14, color: INK, position: "absolute", left: at(ROW.line), transform: "translateX(-50%)", lineHeight: 1.2 }}>1.00</span></span>
        <span />
      </div>
      {row("Coffee", "trust", now.coffee, before?.coffee, COFFEE)}
      {row("Criticality", "saying it", now.criticality, before?.criticality, CRIT)}
    </div>
  );
}

/** What you did, and what each thing was worth. */
export function Ledger({ moves, none = "Nothing you've done today has moved it." }: { moves: Move[]; none?: string }) {
  if (moves.length === 0) return <p style={small} data-testid="k-ledger">{none}</p>;
  return (
    <ul className="flex flex-col gap-1" style={{ listStyle: "none", margin: 0, padding: 0 }} data-testid="k-ledger">
      {moves.map((m) => (
        <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-3" style={{ ...body, lineHeight: 1.35 }}>
          <span>{V(m.text)}</span>
          <span style={{ ...body, fontSize: 15, lineHeight: 1.35, color: tint(m), whiteSpace: "nowrap" }}>{worth(m)}</span>
        </li>
      ))}
    </ul>
  );
}

const Head = ({ children, color = BROWN }: { children: string; color?: string }) => <h3 style={{ ...title, fontSize: 18, color, margin: "0 0 4px" }}>{children}</h3>;
const cell = (n: number | undefined, color: string) => <span style={{ ...body, lineHeight: 1.3, color, whiteSpace: "nowrap", textAlign: "right" }}>{n ? inK(n) : ""}</span>;
const COLS: CSSProperties = { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 62px 106px", columnGap: 10, alignItems: "baseline" };

/** What you do, and what it's worth to each row. */
function Rules({ head, rules, color, names, testId }: { head: string; rules: Rule[]; color: string; names?: boolean; testId: string }) {
  return (
    <section data-testid={testId}>
      <div style={COLS}>
        <Head color={color}>{head}</Head>
        {names ? <><span style={{ ...small, textAlign: "right" }}>Coffee</span><span style={{ ...small, textAlign: "right" }}>Criticality</span></> : null}
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {rules.map((r) => (
          <li key={r.text} style={{ ...COLS, borderTop: "1px solid rgba(59,35,24,0.25)", padding: "2px 0" }}>
            <span style={{ ...body, lineHeight: 1.3 }}>{V(r.text)}</span>
            {r.amount ? <span style={{ ...body, lineHeight: 1.3, color, gridColumn: "span 2", textAlign: "right" }}>{r.amount}</span> : <>{cell(r.coffee, color)}{cell(r.criticality, color)}</>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Everything about it on one page: K, or a press on the notebook. */
export function KPage({ s, onClose, back = "Back to the shift" }: { s: Shift; onClose: () => void; back?: string }) {
  const now = floorRows(s), score = floorK(s), before = thisMorning(s), band = bandOf(score.k), culture = CULTURE_INFO[cultureOf(s)];
  const moves = movesToday(s), last = planned(s) && s.day === 1 ? weekendLine(s.flags) : null, colt = !!s.flags["plant:colt"];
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
  return (
    <Shade testId="k-page" label="The floor's k">
      <div className="paper w-full max-w-[1120px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2" style={{ marginBottom: 8 }}>
          <div>
            <h2 style={title}>The floor's k: {score.k.toFixed(2)}</h2>
            <p style={{ ...body, marginTop: 4 }} data-testid="k-band"><strong>{band.name}.</strong> {band.line}</p>
          </div>
          <Btn first testId="k-close" onClick={onClose} style={{ width: "auto" }}>{back}</Btn>
        </div>
        <div className="grid gap-x-9 gap-y-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="flex flex-col gap-3">
            <RowBars now={now} before={before} />
            <p style={{ ...body, lineHeight: 1.4 }}>{TWO_ROWS}</p>
            <section>
              <Head>Today</Head>
              {last ? <p style={{ ...body, lineHeight: 1.35, marginBottom: 4 }}>{last}</p> : null}
              <Ledger moves={moves} none="Nothing you've done yet has moved it." />
            </section>
            <section>
              <Head>What it does</Head>
              {DOES.map((d) => <p key={d.at} style={{ ...body, lineHeight: 1.35, marginBottom: 4 }}><strong>{d.at}.</strong> {d.text}</p>)}
              <p style={{ ...body, lineHeight: 1.35 }}>{downLine(colt)} {V(DOWN_END)}</p>
            </section>
            <p style={{ ...body, lineHeight: 1.35 }} data-testid="k-culture"><strong>People right now: {culture.name.toLowerCase()}.</strong> {culture.line}</p>
          </div>
          <div className="flex flex-col gap-3">
            <Rules testId="k-raises" head="Raises it" rules={RAISES} color={UP} names />
            <Rules testId="k-lowers" head="Lowers it" rules={LOWERS} color={DOWN} />
            <p style={{ ...body, lineHeight: 1.35 }}>{NEITHER}</p>
          </div>
        </div>
      </div>
    </Shade>
  );
}

/** The end of the day: where each row went, what moved it, and what k did. */
export function DuskFloor({ s, onOpen }: { s: Shift; onOpen: () => void }) {
  const now = floorRows(s), before = thisMorning(s), k = floorK(s).k, was = kOfRow(Math.min(before.coffee, before.criticality));
  const mood = k > was ? `Up from ${was.toFixed(2)}.` : k < was ? `Down from ${was.toFixed(2)}.` : "No change.";
  const low = now.coffee < now.criticality ? "Coffee" : now.criticality < now.coffee ? "Criticality" : null;
  return (
    <div className="flex flex-col gap-2" style={{ marginBottom: 12 }}>
      <RowBars now={now} before={before} />
      <div>
        <div className="flex items-end justify-between gap-3">
          <Head>What moved it today</Head>
          <Btn testId="dusk-k-more" onClick={onOpen} style={{ width: "auto", minHeight: 34, padding: "3px 10px", flex: "none", marginBottom: 4 }}>What moves k</Btn>
        </div>
        <Ledger moves={movesToday(s)} />
      </div>
      <p style={body} data-testid="dusk-k">The floor's k: <strong style={{ fontSize: 20 }}>{k.toFixed(2)}</strong> <span style={{ color: BROWN }}>{mood}{low ? ` ${low} sets it.` : ""}</span></p>
    </div>
  );
}

/** What the notebook has already told you. It comes and goes with every talk, so this is kept outside it. */
let told = { day: "", ids: new Set<string>(), rows: { coffee: 0, criticality: 0 } as Rows };
let news: { moves: Move[]; before: Rows; now: Rows; until: number } | null = null;
const NEWS_MS = 11000;

/**
 * Something you just did moved a row: what it was, by how much, and what k did. It's up for a few seconds, wherever you
 * are: in the notebook while you walk, and in the corner through a talk or a job.
 */
export function KNews({ s }: { s: Shift }) {
  const [, tick] = useState(0);
  const now = floorRows(s), moves = movesToday(s), id = (m: Move) => `${m.id}:${m.coffee}:${m.criticality}`;
  const day = `${Object.keys(s.flags).filter((f) => f.startsWith("cw:")).join()} ${s.day}`, sig = moves.map(id).join(" ");
  useEffect(() => {
    // A new day, or a save that was just opened: whatever is there already isn't news.
    const fresh = told.day === day ? moves.filter((m) => !told.ids.has(id(m))) : [];
    if (fresh.length) news = { moves: fresh, before: told.rows, now, until: Date.now() + NEWS_MS };
    else if (told.day !== day) news = null;
    told = { day, ids: new Set(moves.map(id)), rows: now };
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
      {news.moves.map((m) => <p key={m.id} style={{ ...NEWS_LINE, color: INK }}>{V(m.text)} <span style={{ color: tint(m), whiteSpace: "nowrap" }}>{worth(m).split(", ").map((w) => <span key={w} style={{ display: "block" }}>{w}</span>)}</span></p>)}
      <p style={NEWS_LINE}>{whyK(news.before, news.now)}</p>
    </div>
  );
}
const NEWS_LINE: CSSProperties = { ...small, fontSize: 14, lineHeight: 1.35 };

/** The bottom line of the notebook. */
export function FloorLine({ s, onOpen }: { s: Shift; onOpen?: () => void }) {
  const k = floorK(s).k.toFixed(2);
  const monday = planned(s) && s.day === 1 && ["coffee", "brief"].includes(beatOf(s)) ? weekendLine(s.flags) : null;
  const words = <span style={{ whiteSpace: "nowrap" }}>The floor's k <strong style={{ color: INK }}>{k}</strong></span>;
  return (
    <div style={{ marginTop: 6, borderTop: "1px solid rgba(59,35,24,0.3)", paddingTop: 4 }}>
      {onOpen ? (
        <button type="button" className="pointer-events-auto flow-btn" aria-label={`The floor's k, ${k}. What moves it`} data-testid="open-k" onClick={(e) => { (e.currentTarget as HTMLElement).blur(); onOpen(); }} style={{ ...small, fontSize: 14, display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 6, background: "none", border: 0, padding: "2px 0", minHeight: 28, cursor: "pointer", textAlign: "left" }}>
          {words}<span aria-hidden style={{ border: `1px solid ${EDGE}`, padding: "0 4px", lineHeight: 1.3, color: INK }}>K</span>
        </button>
      ) : <p style={small}>{words}</p>}
      {monday ? <p style={NEWS_LINE} data-testid="k-monday">{monday}</p> : null}
      <KNews s={s} />
    </div>
  );
}
