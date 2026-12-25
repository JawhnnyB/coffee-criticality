/**
 * Someone doing exactly what each lesson says, step by step, with the same loop Cabinet.tsx runs. If a step can't be
 * finished by doing what it says, this is where it shows. `node scripts/cabs-lessons.mjs` prints how long each takes.
 */
import { pathToFileURL } from "node:url";
import { load } from "./cabs-bots.mjs";

const idle = () => ({ mx: 0, my: 0, on: false, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: false });
/** What to do at each step that wants something done: (state, input, seconds into the step). */
export function learners(M) {
  const W = M.hordeWorldM, press = (i) => { i.hit = true; i.held = true; }, at = (i, x, y) => { i.pointer = true; i.on = true; i.mx = x; i.my = y; }, pulse = (t, every = 0.5) => Math.floor(t / every) !== Math.floor((t - 1 / 60) / every);
  const go = (s, i, x, y) => { const n = s.lnav ?? (s.lnav = W.navOf(s.arena)); if (s.lgoal !== `${x},${y},${s.opened}`) { s.lgoal = `${x},${y},${s.opened}`; s.lnav = W.navOf(s.arena); W.flood(s.arena, s.lnav, x, y); } void n; const d = Math.hypot(x - s.x, y - s.y), to = d > 14 ? W.downhill(s.arena, s.lnav, s.x, s.y) : [x, y]; if (!to || d < 4) return true; const l = Math.hypot(to[0] - s.x, to[1] - s.y) || 1; i.ax = (to[0] - s.x) / l; i.ay = (to[1] - s.y) / l; return d < 9; };
  const lift = (s, i, want) => { i.ay = s.k < want - 0.03 ? -1 : s.k > want + 0.03 ? 1 : 0; };
  return {
    rods: [null, (s, i) => { i.ay = -1; }, (s, i) => { i.ay = -1; }, (s, i) => { i.ay = -1; }, (s, i, t) => { i.ay = s.sur < 0.2 && Math.floor(t * 1.4) % 2 ? -1 : 0; }, (s, i, t) => { i.ay = s.sur > 0.7 ? 1 : s.sur < 0.25 && Math.floor(t * 1.4) % 2 ? -1 : 0; }, null],
    load: [null, null, null, (s, i, t) => { at(i, 20, 78); if (t > 0.4 && s.phase === "choose") press(i); }, null, (s, i, t) => { at(i, 40 + 40 + 18, 30 + 66 + 15); if (t > 0.4 && s.phase === "choose") press(i); }, null],
    phys: [null, (s, i) => { i.ay = -1; }, (s, i) => lift(s, i, 1), null, (s, i) => { i.ax = s.lean > 0.03 ? 1 : s.lean < -0.03 ? -1 : 0; }, (s, i) => { if (!s.flying) i.key = "Space"; }, (s, i, t) => { if (s.flying) { s.aimed = false; return; } const k = s.gens.length ? s.gens[s.gens.length - 1] : null; if (k !== null) { s.want = Math.max(0, Math.min(1, s.cell.insert + (k - 1) * 0.8)); } if (Math.abs(s.cell.insert - (s.want ?? 0.5)) > 0.012) i.ay = Math.sign((s.want ?? 0.5) - s.cell.insert); else if (pulse(t)) i.key = "Space"; }, null],
    pebble: [null, (s, i) => { at(i, 147, 60); if (!s.at && s.gateX + 8 < 147 && s.gateX + s.gateW - 8 > 147) press(i); }, (s, i) => { at(i, 200, 60); if (s.at) i.held = true; else if (s.gateX + 8 < 200 && s.gateX + s.gateW - 8 > 200) press(i); if (s.at) i.mx = 147; }, (s, i) => { at(i, 147, 60); if (s.at) i.held = Math.abs(s.at.x + s.at.vx * 0.14 - 147) > 8; else if (s.gateX + 8 < 147 && s.gateX + s.gateW - 8 > 147) press(i); }, null],
    fish: [(s, i, t) => { i.held = t > 0.4 && t < 1; i.hit = t > 0.4 && t < 0.417; }, (s, i) => { if (s.phase === "bite") press(i); }, (s, i) => { i.held = s.running <= 0 && s.warn <= 0 && s.tight < 0.8; }, null],
    bowl: [(s, i, t) => { at(i, 160, 120); if (t > 0.6) press(i); }, (s, i) => { if (Math.abs(s.angle - 0.012) < 0.01) press(i); }, (s, i) => { if (s.power > 0.62 && s.power < 0.8) press(i); }, () => {}, null],
    golf: [(s, i, t) => { const h = M.golfM.HOLES[s.at]; at(i, h.cup[0], h.cup[1]); i.hit = t < 0.02; i.held = t < 0.55; }, (s, i) => { const h = M.golfM.HOLES[s.at]; if (s.phase !== "aim") return; at(i, h.cup[0], h.cup[1]); const want = Math.min(0.9, Math.max(0.05, (Math.hypot(h.cup[0] - s.x, h.cup[1] - s.y) * (s.damp + 0.35) - 34) / (M.golfM.HIT - 34))); if (!s.charging) press(i); else i.held = s.power < want; }, null],
    catch: [null, (s, i, t) => { const q = s.deck[0].items.find((k) => k.odd); at(i, q.x + 10, q.y + 10); if (t > 0.6) i.hit = true; }, (s, i, t) => { if (t > 0.6 && pulse(t)) i.key = "Space"; }, null],
    plot: [(s, i, t) => bed(M, s, i, 4, t, at, pulse), (s, i, t) => bed(M, s, i, 4, t, at, pulse), (s, i, t) => bed(M, s, i, 4, t, at, pulse), (s, i, t) => bed(M, s, i, 4, t, at, pulse), (s, i, t) => bed(M, s, i, 9, t, at, pulse)],
    delay: [null, (s, i) => { i.ay = s.dollars < 0.3 ? 1 : 0; }, () => {}, (s, i) => { i.ay = s.dollars < 0.25 ? 1 : 0; }, (s, i) => { i.ay = s.dollars > 0.35 ? -1 : 0; }, null],
    horde: [(s, i) => { i.ax = 1; }, (s, i) => { const z = s.zeds[0]; if (!z) return; at(i, z.x - Math.round(s.cam[0]), z.y - 17 - Math.round(s.cam[1])); i.held = true; }, (s, i, t) => { const z = s.zeds[0]; if (z) at(i, z.x - Math.round(s.cam[0]), z.y - Math.round(s.cam[1])); if (t > 0.5 && pulse(t, 0.8)) i.key = "KeyG"; }, null, (s, i) => { const g = W.WALL_GUNS[0]; go(s, i, g.at[0], g.at[1] + 4); i.use = !!s.prompt && s.prompt.text === "Bolt rifle"; }, (s, i) => { const d = s.doors[1].pile; go(s, i, d.x + d.w / 2, d.y - 12); i.use = !!s.prompt && s.prompt.text.startsWith("Open"); }, (s, i) => { i.use = true; }, null, null],
  };
}
function bed(M, s, i, n, t, at, pulse) { const [x, y] = M.plotM.spot(n); at(i, x, y); if (t > 0.3 && pulse(t, 0.6)) i.hit = true; }

/** Run one lesson. Says how long each step took, and where it stopped if it did. */
export function teach(M, id, { most = 40, plant } = {}) {
  const def = M.gamesM.CAB_GAMES[id] ?? M.gamesM.PRACTICE[id], L = def.lesson, how = learners(M)[id], deal = (n) => (L.fresh ?? def.fresh)({ level: 1, day: 1, rnd: M.kitM.rnd(n), plant }), took = [], bad = [];
  let s = deal(7), again = 0;
  L.steps.forEach((step, n) => {
    if (bad.length) return;
    let t = 0, ok = false;
    step.set?.(s);
    const box = () => { const b = step.at?.(s, t); if (b && (b.some((v) => !Number.isFinite(v)) || b[0] + b[2] < 0 || b[1] + b[3] < 0 || b[0] > def.w || b[1] > def.h)) bad.push(`step ${n + 1} points off the picture: ${b.map(Math.round)}`); };
    box();
    if (step.read) { took.push(0); return; }
    const i = idle();
    while (t < most && !ok) {
      t += 1 / 60; i.hit = false; i.key = null; i.held = false; i.ax = 0; i.ay = 0; i.use = false; i.on = false;
      how[n]?.(s, i, t); def.step(s, i, 1 / 60); step.keep?.(s, 1 / 60); s.cues.length = 0; s.says.length = 0; box();
      if (bad.length) return;
      if (step.done?.(s, i)) ok = true; else if (s.over) { again += 1; s = deal(again * 13 + 1); step.set?.(s); }
    }
    took.push(+t.toFixed(1));
    if (!ok) bad.push(`step ${n + 1} never finished: ${step.say}`);
    // The game goes on for a moment while it says well done.
    for (let k = 0; k < 36 && !s.over; k++) { const q = idle(); def.step(s, q, 1 / 60); step.keep?.(s, 1 / 60); s.cues.length = 0; s.says.length = 0; }
    if (s.over) s = deal(99);
  });
  return { id, steps: L.steps.length, took, again, bad };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const M = await load();
  for (const id of [...Object.keys(M.gamesM.CAB_GAMES), "delay"]) { const q = teach(M, id); console.log(id.padEnd(8), `${q.steps} steps`, q.took.join(" "), `= ${Math.round(q.took.reduce((a, b) => a + b, 0))} s`, q.again ? `restarted ${q.again}` : "", q.bad.join(" | ")); }
}
