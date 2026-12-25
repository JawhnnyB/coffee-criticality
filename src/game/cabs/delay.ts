/**
 * Practice for DELAY.CAB. The game itself is DelayGame.tsx, which is frozen, and it throws a bank drop, xenon, a rod
 * withdrawal and then the lot again at you before you've worked out which way is up. This is the same core, with the
 * same six groups, the same rod and the same keys, and nothing happens in it until you're ready.
 */
import { ARC, arcFade } from "../arcadePalette";
import { type Base, type Cab, type G, type Rnd, base, box, clamp, disc, words } from "./kit";

// All of these are DelayGame.tsx's, so what you learn here is true in there.
const BETA = 0.0065, LAMBDA = 0.005, SOURCE = 0.08, N_MAX = 40, CX = 158, CY = 96, R = 62;
const GROUPS = [[0.0124, 0.000215, "#c9a227"], [0.0305, 0.001424, "#c4783a"], [0.111, 0.001274, "#6b8f71"], [0.301, 0.002568, "#8ab0c0"], [1.14, 0.000748, "#8a7864"], [3.01, 0.000273, "#b85c4a"]].map(([l, b, c]) => ({ lam: (l as number) * 8, beta: b as number, c: c as string }));
export const BAND: [number, number] = [0.12, 0.62];
export interface Delay extends Base { rnd: Rnd; insert: number; rodX: number; n: number; C: number[]; hold: number; xe: number; dollars: number; dead: number; good: boolean; acc: number; sparks: { x: number; y: number; vx: number; vy: number; life: number; g: number }[]; frags: { x: number; y: number; g: number; age: number; tau: number }[]; tell: number; told: string }
/** Settled at this much rod, with the slow ones where they'd be by then. */
export function settle(s: Delay, insert: number, n = 1): void { s.insert = insert; s.n = n; s.C = GROUPS.map((g) => ((g.beta / LAMBDA) * n) / g.lam); s.xe = 0; s.hold = 0; s.dead = 0; }

export const delay: Cab<Delay> = {
  id: "delay", title: "Delay", tag: "Teaching only", w: 320, h: 180,
  how: [["The bar", "is in dollars. Zero's steady, and a dollar is the cliff"], ["The rod", "W puts it in, S lets it out, or drag"], ["Hold it", "in the green for eighteen seconds, whatever it does to you"]],
  art: [],
  fresh({ rnd }) { const s: Delay = { ...base(), rnd, insert: 0.32, rodX: CX, n: 1, C: [], hold: 0, xe: 0, dollars: 0, dead: 0, good: false, acc: 0, sparks: [], frags: [], tell: 0, told: "" }; settle(s, 0.32); return s; },
  step(s, i, dt) {
    const r = s.rnd;
    s.t += dt; s.tell = Math.max(0, s.tell - dt); s.shake = Math.max(0, s.shake - dt * 9);
    if (i.ay) s.insert = clamp(s.insert - i.ay * 0.55 * dt, 0, 1);
    if (i.ax) s.rodX = clamp(s.rodX + i.ax * 90 * dt, CX - 48, CX + 48);
    if (i.held && i.pointer && i.on) { s.rodX = clamp(s.rodX + (i.mx - s.rodX) * 6 * dt, CX - 48, CX + 48); s.insert = clamp((i.my - 28) / 120, 0, 1); }
    s.xe = Math.max(0, s.xe - dt * 0.07);
    const rho = (0.9 - 2.8 * s.insert) * BETA - s.xe * BETA;
    s.dollars = rho / BETA;
    const late = GROUPS.reduce((a, g, k) => a + g.lam * s.C[k], 0);
    s.n = clamp(s.n + (((rho - BETA) / LAMBDA) * s.n + late + SOURCE) * dt, 0.02, N_MAX);
    s.C = s.C.map((c, k) => Math.max(0, c + ((GROUPS[k].beta / LAMBDA) * s.n - GROUPS[k].lam * c) * dt));
    s.acc += s.n * dt * 14;
    while (s.acc >= 1) {
      s.acc -= 1;
      const a = r() * 6.283, d = r() * 36, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d, b = r() * 6.283, v = 70 + r() * 90;
      if (s.sparks.length < 260) s.sparks.push({ x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: 0.28 + r() * 0.18, g: -1 });
      if (r() < 0.18 && s.frags.length < 90) { let roll = r() * BETA, g = 0; while (g < 5 && roll > GROUPS[g].beta) roll -= GROUPS[g++].beta; s.frags.push({ x: x + (r() - 0.5) * 40, y: y + (r() - 0.5) * 40, g, age: 0, tau: Math.max(0.25, -Math.log(0.15 + r() * 0.7) / GROUPS[g].lam) }); }
    }
    for (const p of s.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (Math.hypot(p.x - CX, p.y - CY) > R) { p.vx *= -0.4; p.vy *= -0.4; p.x += p.vx * dt * 2; p.y += p.vy * dt * 2; } }
    s.sparks = s.sparks.filter((p) => p.life > 0);
    for (const f of s.frags) { f.age += dt; if (f.age >= f.tau) { const a = r() * 6.283, v = 40 + r() * 40; s.sparks.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.55, g: f.g }); } }
    s.frags = s.frags.filter((f) => f.age < f.tau);
    s.good = s.dollars > BAND[0] && s.dollars < BAND[1] && s.n > 0.35 && s.n < 8;
    if (s.good) { s.hold += dt; if (Math.floor(s.hold) !== Math.floor(s.hold - dt)) s.cues.push("tick"); } else s.hold = Math.max(0, s.hold - dt * 0.12);
    s.dead = s.n < 0.12 ? s.dead + dt : 0;
    if ((s.dollars >= 0.98 || s.n > 28 || s.dead > 2.2) && !s.over) { s.cues.push("alarm"); s.over = { score: 0, head: "Prompt critical", line: "" }; }
  },
  hud: (s) => [`$${Math.max(-9, s.dollars).toFixed(2)}`, `Power ${s.n.toFixed(1)}`, `Rod ${Math.round(s.insert * 100)}% in`, `Held ${s.hold.toFixed(0)} s`],
  draw(g: G, s: Delay, o: { calm: boolean }) {
    box(g, 0, 0, 320, 180, ARC.ground);
    for (let x = 0; x < 320; x += 20) box(g, x, 0, 1, 180, ARC.grid);
    for (let y = 0; y < 180; y += 20) box(g, 0, y, 320, 1, ARC.grid);
    disc(g, CX, CY - 8, R + 6, R + 6, ARC.outline); disc(g, CX, CY - 8, R + 4, R + 4, s.good ? ARC.green : s.dollars > 0.75 ? ARC.red : ARC.graphite); disc(g, CX, CY - 8, R + 1, R + 1, ARC.graphiteDeep);
    g.save(); g.translate(0, -8);
    const glow = clamp(s.n / 8, 0, 1), q = g.createRadialGradient(CX, CY, 4, CX, CY, R); q.addColorStop(0, `rgba(60,120,255,${0.12 + glow * 0.5})`); q.addColorStop(1, "rgba(60,120,255,0)"); g.fillStyle = q; g.fillRect(CX - R, CY - R, R * 2, R * 2);
    const top = 28 + (1 - s.insert) * 86, h = 18 + s.insert * 78; box(g, s.rodX - 6, top - 1, 12, h + 2, ARC.outline); box(g, s.rodX - 5, top, 10, h, ARC.steelDim); box(g, s.rodX - 5, top, 3, h, ARC.steel); box(g, s.rodX - 6, top - 5, 12, 4, "#ffe080");
    for (const f of s.frags) { g.globalAlpha = 0.55 + 0.45 * Math.sin((f.age / f.tau) * 19); disc(g, f.x, f.y, 3, 3, GROUPS[f.g].c); g.globalAlpha = 1; }
    for (const p of s.sparks) box(g, p.x - 1, p.y - 1, p.g < 0 ? 1.5 : 2.5, p.g < 0 ? 1.5 : 2.5, p.g < 0 ? "#f3e6d0" : GROUPS[p.g].c);
    g.restore();
    // The bar. Zero, the part you want, and the edge of it.
    const X = (d: number) => 40 + clamp((d + 0.6) / 1.7, 0, 1) * 240, y = 160; box(g, 38, y - 1, 244, 12, ARC.outline); box(g, 40, y, 240, 10, ARC.graphiteDeep); box(g, X(BAND[0]), y, X(BAND[1]) - X(BAND[0]), 10, ARC.green); box(g, X(1), y, 280 - X(1), 10, ARC.red); box(g, X(0), y - 2, 1, 14, "#ffffff");
    const nx = X(s.dollars) + (o.calm ? 0 : Math.sin(s.t * 14) * 0.4); box(g, nx - 3, y - 5, 7, 20, ARC.ground); box(g, nx - 2, y - 4, 5, 18, "#ffffff");
    words(g, "Zero", X(0) - 24, y - 14, ARC.light, { k: 2, edge: null }); words(g, "A dollar", X(1) - 12, y - 14, "#ff8a90", { k: 2, edge: null });
    if (s.good) words(g, "Hold it", CX, 4, ARC.green, { k: 2 }); else if (s.dollars > BAND[1]) words(g, "Rod in", CX, 4, "#ff8a90", { k: 2 }); else if (s.dollars < 0) words(g, "Rod out", CX, 4, "#ffe080", { k: 2 });
    if (s.tell > 0) { box(g, 0, 76, 320, 26, arcFade(ARC.ground, 0.85)); words(g, s.told, CX, 82, "#ffe080", { k: 3 }); }
  },
};
