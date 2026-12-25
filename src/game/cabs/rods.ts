/**
 * ROD.BANK. Four control banks, counted in steps withdrawn (0 all the way in, 228 all the way out). Reactivity is each
 * bank's integral worth, the period comes from the six-group inhour equation, and the startup rate from
 * SUR = 26.06/T (academy/physics.ts). None of that has changed. You can see it now, and hear the counts.
 *   Level 1, startup: pull A to D in overlap and go critical on a startup rate between 0.2 and 1 DPM.
 *   Levels 2 and 3, at power: hold the core critical with the banks while boron and xenon drift.
 * Over 1 DPM the rate trip comes in.
 * The boron's a bit different every time, so it isn't critical in the same place twice. You get an estimate, the way you
 * would for a real startup, and it's an estimate.
 *
 * It's the plant's own screen, so it keeps the plant's own colours (docs/STYLE-RULES.md).
 */
import { ARC, arcFade } from "../arcadePalette";
import { STARTUP_BANKS, STARTUP_RHO_ALL_IN, STEPS_OUT, differentialWorth, integralWorthInserted, kOfRho, multiplication, rhoForBanks, sequenceOk, stablePeriod, startupRate } from "../academy/physics";
import { type Base, type Bit, type Cab, type G, base, box, clamp, disc, drawBits, ease, puff, stepBits, words } from "./kit";
import type { Rnd } from "./kit";

const W = 320, H = 180;
export interface Rods extends Base {
  rnd: Rnd; level: number; steps: number[]; shown: number[]; pick: number; cool: number; hold: number; held: number; clock: number; n: number; rho: number; tau: number; sur: number; blocked: number;
  trace: number[]; tr: number; click: number; marks: number; ended: number; ok: boolean; bits: Bit[]; good: boolean; drop: number; boron: number; guess: { bank: number; at: number }; par: number; fast: number; told: Record<string, number>;
}
export const HOLD = { startup: 10, power: 12 };
export const need = (s: Rods) => (s.level === 1 ? HOLD.startup : HOLD.power);
const drift = (level: number, t: number) => (level === 3 ? 70 * Math.sin(t * 0.32) + 30 * Math.sin(t * 1.1) : 45 * Math.sin(t * 0.22));
export const bandOf = (level: number) => (level === 3 ? 15 : 25);
const BASE = integralWorthInserted(180, STARTUP_BANKS[3]) - (STARTUP_RHO_ALL_IN + STARTUP_BANKS.reduce((x, w) => x + w, 0));
/** Move a bank one notch of four steps. False if it's out of its turn. */
export function nudge(s: Rods, bank: number, dir: number): boolean {
  const next = [...s.steps];
  next[bank] = clamp(next[bank] + dir * 4, 0, STEPS_OUT);
  if (next[bank] === s.steps[bank]) return true;
  if (!sequenceOk(next)) return false;
  s.steps = next;
  return true;
}
/** The bank whose turn it is to move, going out or coming in. */
export function turnOf(steps: number[], dir: number): number {
  const s = [...steps];
  for (const b of dir > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]) {
    const next = [...s];
    next[b] = clamp(next[b] + dir * 4, 0, STEPS_OUT);
    if (next[b] !== s[b] && sequenceOk(next)) return b;
  }
  return -1;
}
/** The banks with this many steps out in all, one after another. */
const after = (steps: number) => [0, 1, 2, 3].map((k) => clamp(steps - k * STEPS_OUT, 0, STEPS_OUT));
/** Where it'll go critical at this boron: how many steps out in all. */
export function criticalAt(boron: number): number {
  let lo = 0, hi = 4 * STEPS_OUT;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (rhoForBanks(after(m)) + boron < 0) lo = m; else hi = m; }
  return hi;
}
/** Ten for doing it about as fast as it can safely be done. It costs you to dawdle, and to run it up at the trip. */
export const scoreRods = (s: Rods) => clamp(10 - Math.floor(Math.max(0, s.clock - s.par) / 5) - Math.min(2, s.fast), 7, 10);
const colX = (i: number) => 14 + i * 40;

export const rods: Cab<Rods> = {
  id: "rods", title: "Rod bank", tag: "Teaching only", w: W, h: H,
  how: [["Pull", "hold up, or the top half of a bank. Down puts it back"], ["In order", "A, B, C, D, each starting before the last one's out"], ["Wait", "it lags. Keep the rate in the green for ten seconds"]],
  art: [],
  fresh({ level, rnd }) {
    const steps = level === 1 ? [0, 0, 0, 0] : [228, 228, 228, 180], boron = level === 1 ? Math.round(-220 + rnd() * 980) : 0, want = criticalAt(boron), near = after(clamp(want + (rnd() - 0.5) * 36, 0, 4 * STEPS_OUT - 8)), bank = near[3] > 0 ? 3 : near[2] > 0 ? 2 : 1;
    return { ...base(), rnd, level, steps, shown: [...steps], pick: level === 1 ? 0 : 3, cool: 0, hold: 0, held: 0, clock: 0, n: 1, rho: 0, tau: 0, sur: 0, blocked: 0, trace: [], tr: 0, click: 0, marks: 0, ended: 0, ok: false, bits: [], good: false, drop: 0, boron, guess: { bank, at: Math.round(near[bank] / 4) * 4 }, par: level === 1 ? want * 0.03 + HOLD.startup + 4 : HOLD.power + 3, fast: 0, told: {} };
  },
  step(s, i, dt) {
    const startup = s.level === 1;
    s.t += dt; s.cool = Math.max(0, s.cool - dt); s.blocked = Math.max(0, s.blocked - dt); s.shake = Math.max(0, s.shake - dt * 8);
    stepBits(s.bits, dt);
    s.shown = s.shown.map((v, k) => v + (s.steps[k] - v) * (1 - Math.exp(-18 * dt)));
    if (s.ended > 0) {
      s.ended += dt;
      if (!s.ok) s.steps = s.steps.map((v) => Math.max(0, v - dt * 420));
      if (s.ended > 1.7 && !s.over) s.over = s.ok
        ? { score: scoreRods(s), head: startup ? "Critical" : "Held critical", line: startup ? `Critical in ${Math.round(s.clock)} seconds, and rising on a steady period of ${Math.round(Math.abs(s.tau))} seconds. The estimate said ${"ABCD"[s.guess.bank]} at ${s.guess.at}, and it was ${"ABCD"[s.pick]} at ${Math.round(s.steps[s.pick])}.${s.fast ? ` It got close to the trip ${s.fast === 1 ? "once" : `${s.fast} times`}, and that costs a point each, up to two.` : ""}` : "You held it while boron and xenon drifted. Rods are for minutes. Boron's for months." }
        : { score: Math.min(6, Math.round(s.held / 2)), head: "Rate trip", line: `The startup rate went past 1 DPM, so the trip put every rod in. That's what it's for. Smaller pulls near critical, and a wait after each.` };
      return;
    }
    s.clock += dt;
    // Which bank, and which way.
    if (i.key) { const n = /^Digit([1-4])$/.exec(i.key); if (n) s.pick = Number(n[1]) - 1; }
    if (i.key && /Left|KeyA/.test(i.key)) { s.pick = Math.max(0, s.pick - 1); s.cues.push("tick"); }
    if (i.key && /Right|KeyD/.test(i.key)) { s.pick = Math.min(3, s.pick + 1); s.cues.push("tick"); }
    let dir = i.ay < -0.3 ? 1 : i.ay > 0.3 ? -1 : 0;
    if (i.held && i.pointer && i.on) for (let b = 0; b < 4; b++) if (i.mx >= colX(b) - 3 && i.mx < colX(b) + 37) { s.pick = b; dir = i.my < 92 ? 1 : -1; }
    if (dir && s.cool <= 0) {
      s.cool = 0.12;
      if (nudge(s, s.pick, dir)) {
        s.cues.push("step");
        // It hands over to the next bank by itself when this one's done.
        const top = dir > 0 ? s.steps[s.pick] >= STEPS_OUT : s.steps[s.pick] <= 0;
        if (top && startup) { const to = turnOf(s.steps, dir); if (to >= 0) s.pick = to; }
      } else { if (s.blocked <= 0) { s.cues.push("no"); s.says.push("sequence"); } s.blocked = 1.2; const to = turnOf(s.steps, dir); if (to >= 0 && startup) s.pick = to; }
    }
    s.rho = startup ? rhoForBanks(s.steps) + s.boron : rhoForBanks(s.steps) + BASE + drift(s.level, s.clock);
    s.tau = stablePeriod(s.rho / 1e5);
    s.sur = s.rho === 0 ? 0 : startupRate(s.tau);
    const was = s.n;
    if (startup) {
      if (s.rho < 0) { const to = multiplication(kOfRho(s.rho / 1e5)) / multiplication(kOfRho((STARTUP_RHO_ALL_IN + s.boron) / 1e5)); s.n += (to - s.n) * Math.min(1, dt / 1.5); }
      else s.n *= Math.exp((dt * 4) / s.tau);
    } else s.n = clamp(s.n * Math.exp((dt * 1.2) / s.tau), 0.4, 2.5);
    const lg = Math.log2(Math.max(1, s.n));
    if (startup && Math.floor(lg) > s.marks) { s.marks = Math.floor(lg); if (!s.told.doubled || s.t - s.told.doubled > 14) { s.told.doubled = s.t; s.says.push("doubled"); } }
    if (startup && s.rho > -400 && s.rho < 0 && !s.told.close) { s.told.close = s.t; s.says.push("close"); }
    // The counts, the way you'd hear them: slow, then a rattle.
    s.click += dt * clamp(1.4 + lg * 1.6, 1, 15);
    if (s.click > 1) { s.click -= 1 + s.rnd() * 0.3; s.cues.push("count"); }
    s.tr += dt;
    if (s.tr > 0.22) { s.tr = 0; s.trace.push(startup ? Math.log10(Math.max(1, s.n)) : s.n); if (s.trace.length > 74) s.trace.shift(); }
    void was;
    s.good = startup ? s.sur >= 0.2 && s.sur <= 1 : Math.abs(s.rho) <= bandOf(s.level);
    if (s.good) { if (s.hold <= 0) s.says.push(startup ? "critical" : "hold"); s.hold += dt; s.held = Math.max(s.held, s.hold); if (Math.floor(s.hold) !== Math.floor(s.hold - dt)) s.cues.push("tick"); }
    else s.hold = Math.max(0, s.hold - dt * 0.3);
    if (s.sur > 0.82 && s.sur <= 1 && (!s.told.fast || s.t - s.told.fast > 5)) { s.told.fast = s.t; s.fast += 1; s.says.push("fast"); s.cues.push("tock"); }
    if (s.sur > 1) { s.ended = dt; s.ok = false; s.shake = 5; s.cues.push("alarm"); s.says.push("trip"); return; }
    if (s.hold >= need(s)) { s.ended = dt; s.ok = true; s.cues.push("great"); puff(s.bits, s.rnd, 30, 92, 96, [ARC.green, ARC.blue, ARC.purple, "#ffffff"], { v: 90, life: 1 }); }
  },
  hud: (s) => [s.level === 1 ? `Rate ${s.sur.toFixed(2)} DPM` : `Reactivity ${s.rho >= 0 ? "+" : ""}${Math.round(s.rho)} pcm`, `Period ${Math.abs(s.tau) > 999 ? "infinite" : `${Math.round(s.tau)} s`}`, s.level === 1 ? `Counts x${s.n < 1000 ? s.n.toFixed(1) : Math.round(s.n)}` : `Band ${bandOf(s.level)} pcm`, ...(s.level === 1 ? [`Estimate ${"ABCD"[s.guess.bank]} ${s.guess.at}`] : [])],
  draw,
};

function draw(g: G, s: Rods, o: { calm: boolean }): void {
  const startup = s.level === 1, lg = startup ? clamp(Math.log2(Math.max(1, s.n)) / 9, 0, 1) : clamp(s.n / 2, 0, 1), trip = s.ended > 0 && !s.ok, t = o.calm ? 0 : s.t;
  g.save();
  if (s.shake > 0 && !o.calm) g.translate(Math.sin(s.t * 95) * s.shake * 0.5, 0);
  box(g, -6, 0, W + 12, H, ARC.ground);
  for (let x = 0; x < W; x += 20) box(g, x, 0, 1, H, ARC.grid);
  for (let y = 0; y < H; y += 20) box(g, 0, y, W, 1, ARC.grid);
  // The core: fuel standing in water, and the banks coming down into it between the pins.
  box(g, 10, 20, 166, 132, ARC.outline); box(g, 11, 21, 164, 130, ARC.graphiteDeep);
  const glow = g.createLinearGradient(0, 48, 0, 150); glow.addColorStop(0, "rgba(36,92,255,0)"); glow.addColorStop(0.5, `rgba(36,92,255,${0.1 + lg * 0.55})`); glow.addColorStop(1, "rgba(36,92,255,0.04)"); g.fillStyle = glow; g.fillRect(11, 21, 164, 130);
  for (let k = 0; k < 4; k++) {
    const x = colX(k), out = s.shown[k] / STEPS_OUT, len = 92 * (1 - out), power = lg * (0.42 + 0.58 * out) * (k === 1 || k === 2 ? 1 : 0.8), warm = power < 0.22 ? ARC.green : power < 0.46 ? ARC.blue : power < 0.74 ? ARC.purple : ARC.red, on = s.pick === k && !s.ended, hot = differentialWorth(s.steps[k], STARTUP_BANKS[k]) / ((2 * STARTUP_BANKS[k]) / STEPS_OUT);
    if (on) { box(g, x - 3, 22, 40, 128, arcFade(ARC.light, 0.1)); }
    for (let f = 0; f < 5; f++) {
      const fx = x + f * 8;
      box(g, fx, 50, 5, 96, ARC.outline); box(g, fx + 1, 51, 3, 94, "#2a2f4a");
      // Heat runs green, blue, purple, red, and more of it where the rod isn't.
      const from = 51 + Math.max(0, len - 2);
      g.globalAlpha = (0.3 + 0.7 * clamp(power * 1.5, 0, 1)) * (f % 4 ? 1 : 0.8); box(g, fx + 1, from, 3, Math.max(0, 145 - from), warm); g.globalAlpha = 1;
      if (f < 4) { box(g, fx + 5, 26 + 0, 3, 24, ARC.graphite); box(g, fx + 5, 50, 3, len, ARC.steel); box(g, fx + 5, 50, 1, len, "#ffffff"); box(g, fx + 5, 50 + len - 2, 3, 2, ARC.steelDim); }
    }
    box(g, x + 2, 46 - out * 16, 33, 6, ARC.outline); box(g, x + 3, 47 - out * 16, 31, 4, on ? ARC.light : ARC.steelDim);
    words(g, "ABCD"[k], x + 18, 6, on ? "#ffffff" : ARC.steelDim, { k: 2, edge: null });
    words(g, String(Math.round(s.steps[k])), x + 18, 158, on ? "#ffffff" : ARC.steelDim, { k: 2, edge: null });
    // Where the estimate puts it.
    if (startup && s.guess.bank === k) { const y = 50 + 92 * (1 - s.guess.at / STEPS_OUT), b = o.calm ? 0 : Math.sin(s.t * 4) * 1; g.fillStyle = "#ffe080"; for (const d of [-1, 1]) { const ex = d < 0 ? x - 3 - b : x + 39 + b; g.beginPath(); g.moveTo(ex - d * 5, y); g.lineTo(ex, y - 4); g.lineTo(ex, y + 4); g.closePath(); g.fill(); } g.globalAlpha = 0.6; for (let q = x + 3; q < x + 36; q += 5) box(g, q, y, 2, 1, "#ffe080"); g.globalAlpha = 1; }
    if (hot > 0.55 && s.steps[k] > 0 && s.steps[k] < STEPS_OUT) box(g, x + 2, 171, Math.round(32 * clamp(hot, 0, 1)), 2, ARC.purple);
    if (on) { const b = o.calm ? 0 : Math.sin(s.t * 5) * 1.5; g.fillStyle = ARC.light; for (const [y, d] of [[27 - b, -1], [143 + b, 1]]) { g.beginPath(); g.moveTo(x + 18, y + d * 4); g.lineTo(x + 11, y - d * 3); g.lineTo(x + 25, y - d * 3); g.closePath(); g.fill(); } }
  }
  if (!o.calm) for (let k = 0; k < 26 * lg; k++) { const u = (t * (0.5 + (k % 5) * 0.12) + k * 0.37) % 1; g.globalAlpha = 1 - u; box(g, 14 + ((k * 53) % 156), 146 - u * 90, 1, 2, k % 3 ? "#8cd2fa" : "#ffffff"); g.globalAlpha = 1; }
  // How fast it's rising, on a dial, with the part you want in green.
  const cx = 250, cy = 66, R = 42, ang = (v: number) => Math.PI * (1.08 + 0.84 * clamp(v, 0, 1)), arc = (a: number, b: number, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, R, ang(a), ang(b)); g.stroke(); };
  arc(0, 1, ARC.graphite, 9); arc(0, 1, ARC.graphiteDeep, 7);
  const v = startup ? clamp((s.sur + 0.3) / 1.6, 0, 1) : clamp((s.rho + 100) / 200, 0, 1), lo = startup ? 0.5 / 1.6 : (100 - bandOf(s.level)) / 200, hi = startup ? 1.3 / 1.6 : (100 + bandOf(s.level)) / 200;
  arc(lo, hi, ARC.green, 7); if (startup) arc(hi, 1, ARC.red, 7);
  const a = ang(v) + (o.calm ? 0 : Math.sin(s.t * 13) * 0.008); g.strokeStyle = "#ffffff"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2)); g.stroke(); disc(g, cx, cy, 5, 5, ARC.outline); disc(g, cx, cy, 3, 3, ARC.light);
  words(g, startup ? "Startup rate" : "Reactivity", cx, 73, ARC.light, { k: 2, edge: null });
  // Held for how long.
  const h = clamp(s.hold / need(s), 0, 1); box(g, 200, 88, 100, 11, ARC.outline); box(g, 201, 89, 98, 9, ARC.graphiteDeep); box(g, 201, 89, Math.round(98 * h), 9, s.good ? ARC.green : ARC.graphite); words(g, s.good ? "Hold it" : s.blocked > 0 ? "Out of order" : startup ? (s.rho < 0 ? "Not yet" : "Steady") : "Chase it", 250, 104, s.good ? ARC.green : s.blocked > 0 ? "#ff8a90" : ARC.light, { k: 2, edge: null });
  // The counts on a strip of paper, except it's a screen.
  box(g, 190, 122, 120, 46, ARC.outline); box(g, 191, 123, 118, 44, ARC.graphiteDeep); for (let y = 133; y < 166; y += 11) box(g, 191, y, 118, 1, ARC.grid);
  const top = startup ? 2.8 : 2; g.strokeStyle = ARC.green; g.lineWidth = 1.6; g.beginPath(); s.trace.forEach((q, k) => { const x = 308 - (s.trace.length - 1 - k) * 1.58, y = 165 - (clamp(q, 0, top) / top) * 40; if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
  if (s.trace.length) { const y = 165 - (clamp(s.trace[s.trace.length - 1], 0, top) / top) * 40; disc(g, 308, y, 2, 2, "#ffffff"); }
  words(g, startup ? "Counts" : "Power", 218, 127, ARC.light, { k: 2, edge: null });
  drawBits(g, s.bits);
  if (s.ended > 0) { const k = ease(s.ended * 3); g.globalAlpha = trip ? 0.28 * (0.6 + 0.4 * Math.sin(s.ended * 20)) : 0; box(g, -6, 0, W + 12, H, ARC.red); g.globalAlpha = 1; box(g, 0, 74, W, 34 * k, arcFade(ARC.ground, 0.85)); if (k > 0.7) words(g, trip ? "Rate trip" : "Critical", 160, 81, trip ? "#ff8a90" : ARC.green, { k: 4 }); }
  g.restore();
}
