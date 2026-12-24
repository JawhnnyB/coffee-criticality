"use client";

/**
 * The browser on the plant's desktop. Links open here, never in the player's own browser, unless they press the button
 * that says so. Our own pages (cc://…) list what the game takes from each document and on which page; web pages are
 * shown live in a frame.
 *
 * A site can refuse to be framed, and a page can't tell when that happens: the frame just stays empty. So the live
 * view always says what an empty page means and offers our notes. Public-domain documents can also be packed with the
 * game (scripts/fetch-sources.mjs writes public/sources/), and then they open from there.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PAL } from "../palette";
import { REFS, citeText, refUrl, type Cite, type Ref, type RefKey } from "../academy/refs";
import { NRC_CHECKED, NRC_INDEX_URL, NRC_ROWS, TITLE_10_URL } from "../nrcIndex";
import { ownKeys } from "../keyOwner";
import { back, closeOverlay, forward, go, openLink, useNav } from "./nav";
import { HOME, citeAddress, pageOf, search, titleOf, usesOf } from "./pages";

const LINK: CSSProperties = { color: PAL.copperD, textDecoration: "underline", background: "none", border: 0, padding: 0, font: "inherit", textAlign: "left", cursor: "pointer" };
const BTN: CSSProperties = { minHeight: 32, padding: "2px 10px", background: PAL.cream, color: PAL.ink, border: `2px solid ${PAL.outline}`, fontFamily: "var(--font-body)", fontSize: "var(--text-small)", cursor: "pointer" };
const ZOOMS = [0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];

/** A link that opens in the game's browser. */
export function InLink({ to, children, testId, style }: { to: string; children: ReactNode; testId?: string; style?: CSSProperties }) {
  return (
    <button type="button" data-testid={testId} style={{ ...LINK, ...style }} onClick={() => openLink(to)}>
      {children}
    </button>
  );
}

/** The sources under a number, each with its page. */
export function Cites({ cites, color }: { cites: Cite[]; color?: string }) {
  return (
    <span data-testid="cites" style={{ display: "block" }}>
      {cites.map((c, i) => (
        <InLink key={c.ref + c.page + i} to={citeAddress(c)} style={{ display: "block", ...(color ? { color } : null) }}>
          {citeText(c)}
        </InLink>
      ))}
    </span>
  );
}

/** Leaves the game on purpose, and says so. */
function Outside({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" data-testid="browser-outside" style={{ ...BTN, display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
      Open outside the game ↗
    </a>
  );
}

const H = ({ children }: { children: ReactNode }) => <h2 style={{ fontFamily: "var(--font-title)", fontSize: "var(--text-title-sm)", lineHeight: 1.2, margin: "0 0 10px" }}>{children}</h2>;
const Small = ({ children, testId }: { children: ReactNode; testId?: string }) => (
  <p data-testid={testId} style={{ fontSize: "var(--text-small)", lineHeight: 1.5, margin: "6px 0" }}>
    {children}
  </p>
);

function Home() {
  return (
    <>
      <H>Parlor Browser</H>
      <Small>Type a web address above, or a word to search what the game cites.</Small>
      <ul style={{ margin: "14px 0", padding: 0, listStyle: "none", display: "grid", gap: 12 }}>
        <li>
          <InLink to="cc://nrc">NRC regulations</InLink>
          <Small>Title 10, the rules a US plant lives by. Each part opens in this window.</Small>
        </li>
        <li>
          <InLink to="cc://sources">Sources</InLink>
          <Small>Every document the game takes a number from, and the page each number is on.</Small>
        </li>
      </ul>
    </>
  );
}

function NrcList() {
  return (
    <>
      <H>NRC regulations</H>
      <Small>
        <InLink to={TITLE_10_URL} testId="browser-title10">
          Title 10 on eCFR
        </InLink>{" "}
        is the official text. <InLink to={NRC_INDEX_URL}>The NRC keeps its own index</InLink>. Titles below were read on both on {NRC_CHECKED}.
      </Small>
      <table className="app-table" style={{ fontSize: "var(--text-small)", marginTop: 10, width: "100%" }}>
        <tbody>
          {NRC_ROWS.map((r) => (
            <tr key={r.id}>
              <td style={{ whiteSpace: "nowrap" }}>{r.url ? <InLink to={`cc://nrc/${r.id}`}>{r.label}</InLink> : r.label}</td>
              <td>{r.title || r.about}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function SourceList() {
  return (
    <>
      <H>Sources</H>
      <table className="app-table" style={{ fontSize: "var(--text-small)", width: "100%" }}>
        <tbody>
          {(Object.keys(REFS) as RefKey[]).map((k) => (
            <tr key={k}>
              <td>
                <InLink to={`cc://source/${k}`}>{REFS[k].title}</InLink>
                <br />
                {REFS[k].publisher}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function SourcePage({ k, at }: { k: RefKey; at?: string }) {
  const r: Ref = REFS[k];
  const uses = usesOf(k);
  const mark = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    // Braces matter: Chrome now returns a promise from scrollIntoView, and React would take it for a clean-up.
    mark.current?.scrollIntoView({ block: "center" });
  }, [k, at]);
  return (
    <>
      <H>{r.short}</H>
      <Small>
        {r.title}. {r.publisher}.
      </Small>
      {r.pages && <Small>{r.pages}</Small>}
      <p style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0" }}>
        <button type="button" style={BTN} data-testid="source-open" onClick={() => go(refUrl(k, uses.find((u) => u.page === at)?.pdf))}>
          {at && r.kind === "pdf" ? `Open the document at ${at}` : r.kind === "pdf" ? "Open the document" : "Open the page"}
        </button>
        <Outside url={refUrl(k, uses.find((u) => u.page === at)?.pdf)} />
      </p>
      {uses.length > 0 ? (
        <table className="app-table" style={{ fontSize: "var(--text-small)", width: "100%" }} data-testid="source-uses">
          <thead>
            <tr>
              <th>Page</th>
              <th>What the game takes from it</th>
            </tr>
          </thead>
          <tbody>
            {uses.map((u, i) => {
              const on = u.page === at;
              const first = on && uses.findIndex((v) => v.page === at) === i;
              return (
                <tr key={u.topic + u.label + u.page} ref={first ? mark : undefined} style={on ? { background: PAL.goldL } : undefined} data-on={on ? "1" : undefined}>
                  <td style={{ paddingLeft: 6, minWidth: 120 }}>
                    <button type="button" style={LINK} onClick={() => go(refUrl(k, u.pdf))}>
                      {u.page}
                    </button>
                  </td>
                  <td>
                    <b>{u.label}</b>
                    {u.value ? `: ${u.value}` : ""}
                    {u.prints ? <span style={{ display: "block" }}>{u.prints}</span> : null}
                    <span style={{ display: "block", color: PAL.wood }}>{u.topic}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <Small>Background reading. No number in the game rests on it alone.</Small>
      )}
    </>
  );
}

function Live({ url, refKey, zoom }: { url: string; refKey?: RefKey; zoom: number }) {
  const rule = NRC_ROWS.find((r) => r.url === url);
  const [packed, setPacked] = useState<Record<string, string>>({});
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    let on = true;
    fetch("/sources/index.json")
      .then((r) => r.json())
      .then((v) => on && setPacked(v))
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, []);
  // Where this copy of the game is itself on a page that forbids outside frames, the browser reports it.
  useEffect(() => {
    setBlocked(false);
    const f = (e: SecurityPolicyViolationEvent) => {
      if (/frame-src|child-src|default-src/.test(e.effectiveDirective)) setBlocked(true);
    };
    document.addEventListener("securitypolicyviolation", f);
    return () => document.removeEventListener("securitypolicyviolation", f);
  }, [url]);
  const file = refKey ? packed[refKey] : undefined;
  const src = file ? `/sources/${file}${url.includes("#") ? url.slice(url.indexOf("#")) : ""}` : url;
  const pdf = !!file || (refKey ? REFS[refKey].kind === "pdf" : /\.pdf($|[?#])/i.test(url));
  const host = new URL(url).host;
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div data-testid="browser-livebar" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "6px 10px", background: PAL.creamD, color: PAL.ink, fontSize: "var(--text-small)", lineHeight: 1.4 }}>
        <span style={{ flex: "1 1 260px" }}>{file ? "The document, packed with the game." : blocked ? `This copy of the game can't show outside pages, so ${host} stays empty here.` : `Live from ${host}. If it stays blank, that site doesn't let itself be shown inside anything else.`}</span>
        {refKey && (
          <button type="button" style={BTN} onClick={() => go(`cc://source/${refKey}`)}>
            Our notes, with pages
          </button>
        )}
        {rule && (
          <button type="button" style={BTN} onClick={() => go(`cc://nrc/${rule.id}`)}>
            Our notes on it
          </button>
        )}
        <Outside url={url} />
      </div>
      <div style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", background: PAL.white }}>
        <iframe
          key={src}
          title={host}
          data-testid="browser-frame"
          src={src}
          referrerPolicy="no-referrer"
          // Without allow-popups and allow-top-navigation a page can't open the player's own browser or replace the game.
          // The built-in PDF viewer won't run in a sandbox at all.
          sandbox={pdf ? undefined : "allow-scripts allow-same-origin allow-forms"}
          style={{ position: "absolute", left: 0, top: 0, border: 0, width: `${100 / zoom}%`, height: `${100 / zoom}%`, transform: `scale(${zoom})`, transformOrigin: "0 0" }}
        />
      </div>
    </div>
  );
}

export function BrowserApp() {
  const nav = useNav();
  const address = nav.stack[nav.i];
  const own = typeof location === "undefined" ? "" : location.host;
  const page = useMemo(() => pageOf(address, own), [address, own]);
  const [typed, setTyped] = useState(address);
  const [zoom, setZoom] = useState(1);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setTyped(/^cc:/.test(address) ? decodeURIComponent(address) : address);
    // A page opened at a citation scrolls itself to the cited row.
    if (!address.includes("?at=")) body.current?.scrollTo(0, 0);
  }, [address]);
  const step = (d: number) => setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + d))]);
  const hits = page.kind === "search" ? search(page.q) : [];
  return (
    <div data-testid="app-browser" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 260, color: PAL.ink, background: PAL.cream, fontFamily: "var(--font-body)", fontSize: "var(--text-body)" }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(typed);
        }}
        style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: 8, background: PAL.creamD, borderBottom: `2px solid ${PAL.outline}` }}
      >
        <button type="button" style={BTN} aria-label="Back a page" data-testid="browser-back" disabled={nav.i === 0} onClick={back}>
          ←
        </button>
        <button type="button" style={BTN} aria-label="Forward a page" data-testid="browser-forward" disabled={nav.i === nav.stack.length - 1} onClick={forward}>
          →
        </button>
        <button type="button" style={BTN} data-testid="browser-home" onClick={() => go(HOME)}>
          Home
        </button>
        <input
          type="text"
          inputMode="url"
          aria-label="Address or search"
          data-testid="browser-address"
          spellCheck={false}
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onFocus={(e) => e.target.select()}
          style={{ flex: "1 1 200px", minWidth: 0, minHeight: 32, padding: "2px 8px", background: PAL.white, color: PAL.ink, border: `2px solid ${PAL.outline}`, fontFamily: "inherit", fontSize: "var(--text-small)" }}
        />
        <button type="submit" style={BTN} data-testid="browser-go">
          Go
        </button>
        <button type="button" style={BTN} aria-label="Smaller" data-testid="browser-smaller" disabled={zoom === ZOOMS[0]} onClick={() => step(-1)}>
          A−
        </button>
        <button type="button" style={BTN} aria-label="Bigger" data-testid="browser-bigger" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => step(1)}>
          A+
        </button>
      </form>
      <div ref={body} data-testid="browser-page" data-kind={page.kind} style={{ flex: 1, minHeight: 0, overflow: page.kind === "live" ? "hidden" : "auto" }}>
        {page.kind === "live" ? (
          <Live url={page.url} refKey={page.ref} zoom={zoom} />
        ) : (
          <div style={{ padding: 16, zoom, maxWidth: 820, lineHeight: 1.5 }}>
            {page.kind === "home" && <Home />}
            {page.kind === "nrc" && <NrcList />}
            {page.kind === "nrc-part" && (
              <>
                <H>{`10 CFR ${page.row.label}`}</H>
                {page.row.title && <p style={{ margin: 0 }}>{page.row.title}</p>}
                <Small>{page.row.about}</Small>
                {page.row.url && (
                  <p style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "12px 0" }}>
                    <button type="button" style={BTN} data-testid="nrc-open" onClick={() => go(page.row.url!)}>
                      Read the official text
                    </button>
                    <Outside url={page.row.url} />
                  </p>
                )}
                {page.row.points && (
                  <>
                    <table className="app-table" style={{ fontSize: "var(--text-small)", width: "100%" }} data-testid="nrc-points">
                      <tbody>
                        {page.row.points.map(([sec, says]) => (
                          <tr key={sec}>
                            <td style={{ whiteSpace: "nowrap", verticalAlign: "top" }}>{sec}</td>
                            <td>{says}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Small>In our words, from eCFR as read on {NRC_CHECKED}. Rules change. The official text is what counts.</Small>
                  </>
                )}
                <Small>
                  <InLink to="cc://nrc">All parts</InLink>
                </Small>
              </>
            )}
            {page.kind === "sources" && <SourceList />}
            {page.kind === "source" && <SourcePage k={page.key} at={page.at} />}
            {page.kind === "refused" && (
              <>
                <H>Can't open that</H>
                <Small testId="browser-refused">{page.why}</Small>
              </>
            )}
            {page.kind === "search" && (
              <>
                <H>{`Search: ${page.q}`}</H>
                {hits.length === 0 && <Small testId="browser-none">Nothing the game cites matches that. This searches the game's own pages, not the web. For a website, type its full address.</Small>}
                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
                  {hits.map((h) => (
                    <li key={h.address + h.title}>
                      <InLink to={h.address}>{h.title}</InLink>
                      <Small>{h.line}</Small>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** The browser as a sheet, for a link pressed where the desktop has no window to put it in. */
export function BrowserOverlay() {
  const nav = useNav();
  const own = typeof location === "undefined" ? "" : location.host;
  useEffect(() => {
    if (!nav.overlay) return;
    const release = ownKeys();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      e.preventDefault();
      closeOverlay();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      release();
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, [nav.overlay]);
  if (!nav.overlay) return null;
  return (
    <div role="dialog" aria-label="Browser" data-testid="browser-overlay" className="fixed inset-0 z-[90] flex flex-col sm:p-6" style={{ background: "rgba(22,17,13,0.72)" }}>
      <header className="flex items-center justify-between gap-2 px-2" style={{ height: 48, background: PAL.woodDark, color: PAL.cream, fontFamily: "var(--font-title)", fontSize: "var(--text-title-sm)" }}>
        <span className="truncate">{titleOf(nav.stack[nav.i], own)}</span>
        <button type="button" data-testid="browser-overlay-close" onClick={closeOverlay} style={{ ...BTN, minHeight: 40 }}>
          Close
        </button>
      </header>
      <div className="min-h-0 flex-1">
        <BrowserApp />
      </div>
    </div>
  );
}
