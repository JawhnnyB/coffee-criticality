/**
 * What's in the gun, bottom left. Every round that's in the magazine is there, and the one that's next is up in the
 * chamber. Pull the trigger and that's the one that goes: the bullet up and out, the case off to the side, and the rest
 * of them move up. The number goes down on the same frame, because it's the same number the gun uses.
 */
import { type GunId, magOf } from "./hordeGuns";
import { type Horde, gunOf } from "./hordePlay";
import { type G, box, clamp, ease, wide, words } from "./kit";

interface Round { w: number; h: number; pitch: number; tip: number; case: string; lit: string; lead: string; rim: string }
const BRASS = { case: "#c8922e", lit: "#f4d474", lead: "#c87848", rim: "#8a5a20" };
const SHELL = { tip: 0, case: "#c8402e", lit: "#f08070", lead: "#c8402e", rim: "#e8b848" }, TANK = { tip: 3, case: "#5a88b0", lit: "#b8e0f4", lead: "#d8e4e8", rim: "#34506c" };
/** Small enough for two rows of them. */
const SHORT: Round = { w: 5, h: 10, pitch: 6, tip: 4, ...BRASS }, LONG: Round = { w: 5, h: 13, pitch: 6, tip: 5, ...BRASS };
/** And as big as there's room for, when it's one. */
const BIG: Partial<Record<GunId, Round>> = { pistol: { w: 8, h: 17, pitch: 9, tip: 6, ...BRASS }, carbine: { w: 5, h: 18, pitch: 6, tip: 7, ...BRASS }, bolt: { w: 8, h: 23, pitch: 10, tip: 9, ...BRASS }, pump: { w: 10, h: 19, pitch: 12, ...SHELL }, db: { w: 10, h: 19, pitch: 12, ...SHELL }, steam: { w: 9, h: 18, pitch: 10, ...TANK } };
const kindOf = (id: GunId, mag: number): Round => (mag <= ROW ? BIG[id] : undefined) ?? (id === "mp40" || id === "pistol" ? SHORT : LONG);
/** The most there's room to show: two rows. A belt's longer than that, so you see the end of it that's going in. */
export const ROW = 15, SHOWN = 30;
const X = 4, PAD = 4, BASE = 188;

function round(g: G, r: Round, x: number, y: number, o: { only?: "case" | "tip"; blue?: boolean }): void {
  const lead = o.blue ? "#4aa0ff" : r.lead, top = r.tip;
  if (o.only !== "tip") {
    box(g, x, y + top, r.w, r.h - top, "#1a0f0c"); box(g, x + 1, y + top, r.w - 2, r.h - top - 1, r.case); box(g, x + 1, y + top, 1, r.h - top - 1, r.lit); box(g, x + 1, y + r.h - 3, r.w - 2, 2, r.rim);
    if (!top) { box(g, x + 1, y, r.w - 2, 1, "#1a0f0c"); box(g, x + 1, y + r.h - 5, r.w - 2, 4, r.rim); if (o.blue) box(g, x + 1, y + 1, r.w - 2, 3, lead); }
  }
  if (top && o.only !== "case") { box(g, x, y + 2, r.w, top - 2, "#1a0f0c"); box(g, x + 1, y, r.w - 2, top, "#1a0f0c"); box(g, x + 1, y + 2, r.w - 2, top - 2, lead); if (r.w > 5) box(g, x + 2, y + 1, r.w - 4, 1, lead); else box(g, x + 2, y + 1, 1, 1, lead); box(g, x + 1, y + 2, 1, top - 2, o.blue ? "#b8e0ff" : "#f0b088"); }
}
/** Draws it, and says where its right-hand edge is so nothing else goes on top. */
export function ammo(g: G, s: Horde, calm: boolean): number {
  const h = gunOf(s), mag = magOf(h), r = kindOf(h.id, mag), cap = Math.min(SHOWN, mag), across = Math.min(ROW, cap), rows = cap > ROW ? 2 : 1, digits = Math.max(2, String(mag).length), numW = digits * 12 - 3, low = h.ammo <= Math.max(1, Math.floor(mag * 0.25)), loading = s.reload > 0, up = calm ? 0 : (1 - ease(s.swap / 0.16)) * 14;
  const listW = across * r.pitch - (r.pitch - r.w), w = PAD * 2 + numW + 7 + listW + 2, tall = rows * (r.h + 2) + 5, ht = Math.max(35, tall + 5), y = BASE - ht + up, bx = X + PAD + numW + 7;
  g.globalAlpha = 0.88; box(g, X, y, w, ht, "#1a0f0c"); g.globalAlpha = 1; box(g, X, y, w, 1, "#6a4a34"); box(g, X, y + ht - 1, w, 1, "#6a4a34"); box(g, X, y, 1, ht, "#6a4a34"); box(g, X + w - 1, y, 1, ht, "#6a4a34");
  // How many, and how many more you've got on you.
  const c = loading ? "#8a7a6c" : h.ammo <= 0 ? "#ff5a4a" : low ? (Math.floor(s.t * 6) % 2 && !calm ? "#ffd0a0" : "#ff7a5c") : s.kick > 0.55 ? "#ffffff" : "#ffe080", ny = y + Math.floor((ht - 27) / 2) + (calm ? 0 : Math.round(-s.kick * 1.4));
  words(g, String(h.ammo), X + PAD + numW / 2, ny, c, { k: 3, edge: null });
  if (h.id === "pistol") endless(g, X + PAD + numW / 2, ny + 21); else { const t = String(h.spare); words(g, t, X + PAD + numW / 2, ny + 17, h.spare ? "#c8b49c" : "#ff7a5c", { k: wide(t, 2) > numW + 4 ? 1 : 2, edge: null }); }
  box(g, bx - 4, y + 4, 1, ht - 8, "#4a3428");
  // Where each one sits. The next is on the right, and the second row feeds up into the first at the far end.
  const y0 = y + Math.floor((ht - tall) / 2) + 4, spot = (n: number): [number, number] => { if (n <= 0) return [bx + (across - 1) * r.pitch, y0 - 2]; const row = n < ROW ? 0 : 1, k = row ? across - 1 - (n - ROW) : n; return [bx + (across - 1 - k) * r.pitch, y0 + row * (r.h + 2)]; };
  const at = (n: number): [number, number] => { if (n <= 0) return spot(0); const a = Math.floor(n), k = n - a, p = spot(a), q = spot(Math.min(a + 1, SHOWN - 1)); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  g.save(); g.beginPath(); g.rect(bx - 2, y + 1, w, ht - 2); g.clip();
  { const [px, py] = spot(0); box(g, px - 1, py - 1, r.w + 2, r.h + 2, "#4a3428"); box(g, px, py, r.w, r.h, "#241610"); }
  for (let n = 1; n < cap; n++) { const [px, py] = spot(n); g.globalAlpha = 0.5; box(g, px + 1, py + r.tip, r.w - 2, r.h - r.tip, "#3a2820"); if (r.tip) box(g, px + 2, py + 2, Math.max(1, r.w - 4), r.tip, "#3a2820"); g.globalAlpha = 1; }
  const k = loading ? 1 - s.reload / (s.loadOf || 1) : 1, single = h.id === "bolt" || h.id === "pump" || h.id === "db", want = h.id === "pistol" ? mag : Math.min(mag, h.ammo + h.spare), slide = calm ? 0 : s.slide;
  if (!loading || single) {
    // One at a time, for the ones that load like that. They're dim until they're in.
    const show = Math.min(cap, h.ammo), going = loading ? Math.min(cap, h.ammo + Math.floor(k * (want - h.ammo + 0.99))) : show;
    for (let n = going - 1; n >= 0; n--) { const [px, py] = at(n + (n < show ? slide : 0)); g.globalAlpha = n < show ? 1 : 0.5; round(g, r, Math.round(px), Math.round(py), { blue: h.bench }); }
  } else {
    // The old magazine drops out and a full one goes in.
    const out = k < 0.4, dy = calm ? 0 : out ? ease(k / 0.35) * (tall + 6) : (1 - ease((k - 0.5) / 0.4)) * (tall + 6), n0 = out ? Math.min(cap, h.ammo) : k > 0.5 ? Math.min(cap, want) : 0; g.globalAlpha = 0.6;
    for (let n = n0 - 1; n >= 0; n--) { const [px, py] = spot(n); round(g, r, px, Math.round(py + dy), { blue: h.bench }); }
  }
  g.globalAlpha = 1; g.restore();
  // The ones that have gone.
  const [cx, cy] = spot(0);
  for (const q of s.spent) {
    const a = r, t = q.t;
    if (t < 0.13) { const f = 1 - t / 0.13; g.globalAlpha = f; box(g, cx - 3, cy - 4, a.w + 6, 5, "#ffb040"); box(g, cx - 1, cy - 8 * f - 2, a.w + 2, 8, "#ffe080"); box(g, cx + 1, cy - 11 * f - 1, a.w - 2, 11, "#ffffff"); g.globalAlpha = 1; }
    if (calm) continue;
    // The bullet, up and out.
    if (t < 0.17) { const by = cy - 8 - t * 360; g.globalAlpha = clamp((0.17 - t) * 12, 0, 1); box(g, cx + 1, by + 6, a.w - 2, 15, q.bench ? "rgba(90,170,255,0.6)" : "rgba(255,214,120,0.55)"); if (a.tip) round(g, a, cx, Math.round(by), { only: "tip", blue: q.bench }); else for (let n = 0; n < 5; n++) box(g, cx + n * 2 - 1, by + ((n * 7) % 5), 2, 2, "#d8d0c8"); g.globalAlpha = 1; }
    // Its case, over the side.
    const ex = cx + a.w / 2 + q.vx * t, ey = cy + a.h / 2 - 110 * t + 0.5 * 420 * t * t; if (ey > BASE + 10) continue;
    g.save(); g.globalAlpha = clamp((0.75 - t) * 5, 0, 1); g.translate(Math.round(ex), Math.round(ey)); g.rotate(q.spin * t); round(g, a, -a.w / 2, -a.h / 2, { only: "case" }); g.restore();
  }
  g.globalAlpha = 1;
  return X + w;
}
/** The pistol's never short. */
function endless(g: G, x: number, y: number): void {
  g.fillStyle = "#c8b49c"; for (const [a, b] of [[-5, -2], [-4, -3], [-3, -3], [-2, -2], [-1, -1], [0, 0], [1, 1], [2, 2], [3, 2], [4, 1], [4, 0], [4, -1], [4, -2], [3, -3], [2, -3], [1, -2], [-1, 1], [-2, 2], [-3, 2], [-4, 2], [-5, 1], [-6, 0], [-6, -1]]) g.fillRect(Math.round(x + a), Math.round(y + b), 1.6, 1.6);
}
