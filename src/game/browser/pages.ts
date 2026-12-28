/**
 * The in-game browser's addresses and its own pages. Pure: no DOM, so node can test it.
 *
 * An address is either one of ours (cc://home, cc://nrc, cc://nrc/part-50, cc://sources, cc://source/DOE2,
 * cc://search/xenon) or an https page on the web, which is shown live.
 */
import { CURRICULUM } from "../academy/curriculum";
import { REFS, type Cite, type RefKey } from "../academy/refs";
import { CODEX } from "../codex";
import { NRC_ROWS, filterNrc, type NrcRow } from "../nrcIndex";
import { ALL_FACTS } from "../radiation";
import { CASES } from "../safety/cases";
import { CLIMATE_CITES, SEASON_PA, seasonLine } from "../region";
import type { Season } from "../parlorOS";

export const HOME = "cc://home";

export type Page =
  | { kind: "home" }
  | { kind: "nrc" }
  | { kind: "nrc-part"; row: NrcRow }
  | { kind: "sources" }
  | { kind: "source"; key: RefKey; at?: string }
  | { kind: "search"; q: string }
  | { kind: "live"; url: string; ref?: RefKey }
  | { kind: "refused"; url: string; why: string };

/** What someone typed, as an address. Words that are not an address become a search of the game's own pages. */
export function toAddress(typed: string): string {
  const t = typed.trim();
  if (t === "") return HOME;
  if (/^cc:\/\//i.test(t)) return t;
  if (/^https?:\/\//i.test(t)) return t.replace(/^http:/i, "https:");
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(t) && !/^\d+(\.\d+)*$/.test(t)) return `https://${t}`;
  return `cc://search/${encodeURIComponent(t)}`;
}

/** `own` is the host the game is running on: the game never shows itself inside itself. */
export function pageOf(address: string, own = ""): Page {
  if (/^cc:\/\//i.test(address)) {
    const [path, query = ""] = address.slice(5).split("?");
    const [head, ...rest] = path.split("/").filter(Boolean);
    const tail = decodeURIComponent(rest.join("/"));
    if (head === "nrc" && tail) {
      const row = NRC_ROWS.find((r) => r.id === tail);
      return row ? { kind: "nrc-part", row } : { kind: "nrc" };
    }
    if (head === "nrc") return { kind: "nrc" };
    if (head === "source" && tail in REFS) return { kind: "source", key: tail as RefKey, at: new URLSearchParams(query).get("at") ?? undefined };
    if (head === "sources" || head === "source") return { kind: "sources" };
    if (head === "search") return { kind: "search", q: tail };
    return { kind: "home" };
  }
  let u: URL;
  try {
    u = new URL(address);
  } catch {
    return { kind: "refused", url: address, why: "That is not a web address." };
  }
  if (u.protocol !== "https:") return { kind: "refused", url: address, why: "Only secure (https) pages open here." };
  if (own && u.host === own) return { kind: "refused", url: address, why: "That is the game itself." };
  return { kind: "live", url: u.href, ref: refOfUrl(u.href) };
}

const bare = (u: string) => u.split("#")[0].toLowerCase();
/** The game's source behind a web address, if it is one. */
export function refOfUrl(url: string): RefKey | undefined {
  return (Object.keys(REFS) as RefKey[]).find((k) => bare(REFS[k].url) === bare(url));
}

export const citeAddress = (c: Cite) => `cc://source/${c.ref}?at=${encodeURIComponent(c.page)}`;

export function titleOf(address: string, own = ""): string {
  const p = pageOf(address, own);
  if (p.kind === "nrc") return "NRC regulations";
  if (p.kind === "nrc-part") return `10 CFR ${p.row.label}`;
  if (p.kind === "sources") return "Sources";
  if (p.kind === "source") return REFS[p.key].short;
  if (p.kind === "search") return `Search: ${p.q}`;
  if (p.kind === "live") return new URL(p.url).host;
  if (p.kind === "refused") return "Can't open that";
  return "Home";
}

export type Use = { topic: string; label: string; value: string; prints?: string; page: string; pdf?: number };

/** Everything the game takes from one source, with the page each thing is on. */
export function usesOf(key: RefKey): Use[] {
  const out: Use[] = [];
  for (const t of CURRICULUM) {
    for (const n of t.numbers) for (const c of n.cites ?? []) if (c.ref === key) out.push({ topic: t.title, label: n.label, value: n.value, prints: n.prints ?? n.approx, page: c.page, pdf: c.pdf });
  }
  for (const e of CODEX) for (const c of e.cites ?? []) if (c.ref === key) out.push({ topic: "How real is this?", label: e.title, value: "", page: c.page, pdf: c.pdf });
  for (const f of ALL_FACTS) for (const c of f.cites) if (c.ref === key) out.push({ topic: "Radiation", label: f.label, value: f.value, page: c.page, pdf: c.pdf });
  for (const c of CLIMATE_CITES) if (c.ref === key) for (const k of Object.keys(SEASON_PA) as Season[]) out.push({ topic: "The season", label: SEASON_PA[k].month, value: seasonLine(k), page: c.page });
  // The safety analysis: a rule says what it asks for, anything else just says which case leans on it.
  const seen = new Set<string>();
  for (const c of Object.values(CASES).flat())
    for (const x of c.cites)
      if (x.ref === key && !seen.has(c.name)) {
        seen.add(c.name);
        out.push({ topic: "Safety analysis", label: c.name, value: /^(GDC|CFR|IN)/.test(key) ? c.law : "", page: x.page, pdf: x.pdf });
      }
  return out;
}

export type Hit = { address: string; title: string; line: string };

export function search(q: string): Hit[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const has = (...s: string[]) => s.join(" ").toLowerCase().includes(needle);
  const hits: Hit[] = filterNrc(NRC_ROWS, needle).map((r) => ({ address: `cc://nrc/${r.id}`, title: `10 CFR ${r.label}`, line: r.title || r.about }));
  for (const k of Object.keys(REFS) as RefKey[]) if (has(REFS[k].title, REFS[k].short, REFS[k].publisher)) hits.push({ address: `cc://source/${k}`, title: REFS[k].short, line: REFS[k].title });
  for (const t of CURRICULUM) {
    for (const n of t.numbers) {
      const c = n.cites?.[0];
      if (c && has(n.label, n.value, t.title)) hits.push({ address: citeAddress(c), title: n.label, line: `${n.value} · ${REFS[c.ref].short}, ${c.page}` });
    }
  }
  for (const f of ALL_FACTS) if (has(f.label, f.value)) hits.push({ address: citeAddress(f.cites[0]), title: f.label, line: `${f.value} · ${REFS[f.cites[0].ref].short}` });
  return hits;
}
