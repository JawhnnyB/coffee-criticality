#!/usr/bin/env node
// Mabel's arcade, rebuilt. The owner, 24 December 2026: "I want to merge the props to main and fix them on a new branch.
// Give them proper animations and a better overall experience." These are the things that were wrong, one test each.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { WHO, bots, load, play } from "./cabs-bots.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), M = await load(), { make, golfPlan } = bots(M), rnd = M.kitM.rnd, GAMES = M.gamesM.CAB_GAMES, IDS = Object.keys(GAMES), need = (id, l) => M.levels.LADDERS[id]?.clear[Math.min(l, 2) - 1] ?? GAMES[id].clear;
const runs = (id, level, who, n) => Array.from({ length: n }, (_, k) => play(GAMES[id], { level, day: 1 + (k % 5), seed: k * 7 + 1, rnd, think: make[id](WHO[who], rnd(k + 31)), most: id === "horde" ? 260 : 420 }));
const share = (list, f) => list.filter(f).length / list.length;
const pics = readdirSync(join(root, "public/art/cabs"));

test("there are ten games, and every picture they ask for is there", () => {
  assert.deepEqual([...IDS].sort(), ["bowl", "catch", "fish", "golf", "horde", "load", "pebble", "phys", "plot", "rods"]);
  for (const id of IDS) for (const a of GAMES[id].art) assert.ok(existsSync(join(root, "public", a.split("?")[0])), `${id} ${a}`);
  for (const [sheet, name] of [["HORDE", "horde"], ["GOLF", "golf"], ["BOWL", "bowl"], ["FISH", "fish"], ["PLOT", "plot"], ["CATCH", "catch"]]) { const b = readFileSync(join(root, `public/art/cabs/${name}.png`)), W = b.readUInt32BE(16), H = b.readUInt32BE(20); for (const [k, [x, y, w, h]] of Object.entries(M.artM[sheet])) assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, `${name} ${k}`); }
  assert.ok(pics.length >= 28);
});
for (const id of IDS) test(`${id}: every run ends, says how it went, and never makes a sound that isn't there`, () => {
  const def = GAMES[id]; assert.equal(def.id, id);
  for (const level of [1, 2, 3]) for (const q of runs(id, level, "ok", id === "golf" ? 2 : 4)) {
    assert.ok(q.over, `${id} level ${level} never finished`);
    for (const c of Object.keys(q.cues)) assert.ok(M.soundsM.hasSound(c), `${id} plays "${c}"`);
    if (M.hostsM.HOSTS[id]) for (const c of Object.keys(q.says)) assert.ok(M.hostsM.lineFor(id, c, 0), `${id}: nobody answers "${c}"`);
    if (!q.over) continue;
    assert.ok(Number.isInteger(q.over.score) && q.over.score >= 0, `${id} ${q.over.score}`); assert.ok(q.over.head && q.over.line, id);
  }
  assert.ok(def.how.length >= 2 && def.hud(def.fresh({ level: 1, day: 1, rnd: rnd(1) })).length, id);
});
test("somebody new can get somewhere, somebody good usually clears it, and it's not a gift", () => {
  for (const id of IDS) { const n = id === "golf" ? 6 : id === "horde" ? 8 : 40, good = share(runs(id, 1, "good", n), (q) => q.score >= need(id, 1)); assert.ok(good >= 0.6, `${id}: ${good}`); }
  // What was beatable by mashing: the old Pebble cleared about half the time with your eyes shut, and Load every time.
  const mash = Array.from({ length: 60 }, (_, k) => play(GAMES.pebble, { level: 1, seed: k + 1, rnd, think: make.pebble({ ...WHO.new, mash: true }, rnd(k + 5)) }).score), aimed = runs("pebble", 1, "good", 60).map((q) => q.score), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(mean(aimed) > mean(mash) + 1, `${mean(aimed)} ${mean(mash)}`);
  let held = 0; for (let k = 0; k < 60; k++) { const r = rnd(k + 1), R = M.loadRules; let c = R.fresh(r), bad = false; const ask = R.askFor(r); for (let t = 0; t < R.TURNS && !bad; t++) { const m = R.moves(c), o = R.resolve(c, ask[t], m[Math.floor(r() * m.length)], t, r); c = o.cells; bad = !!o.fail; } if (!bad) held++; } assert.ok(held < 12, String(held));
});
test("Phys: k is what k is, the rods are worth something, and it can be won in all four reactors", () => {
  // The old pin board: 200 tries steering by its own k, and nobody held it once. Moving the rod end to end changed nothing.
  const P = M.physM, r = rnd(8); assert.equal(+P.kOf({ fis: 100, cap: 143 }).toFixed(2), 1); assert.equal(+P.kOf({ fis: 100, cap: 100 }).toFixed(3), 1.215);
  for (const type of ["pwr", "bwr", "pebble", "msr"]) {
    const k = (insert, x = {}) => P.measure({ type, insert, xe: 0, heat: 0, steam: 0, ...x }, r, 3000), out = k(0), mid = k(0.5), inn = k(1); assert.ok(out > 1.1 && inn < 0.95 && Math.abs(mid - 1) < 0.07, `${type} ${out} ${mid} ${inn}`); assert.ok(k(0.5, { xe: 0.8 }) < mid - 0.03 && k(0.5, { heat: 0.8 }) < mid - 0.03, `${type}: xenon and heat take reactivity away`);
    const def = { ...P.phys, fresh: (o) => P.phys.fresh({ ...o, plant: type }) }, go = (think, n) => Array.from({ length: n }, (_, q) => play(def, { seed: q + 1, rnd, most: 300, think: think(q) })), won = go((q) => make.phys(WHO.ok, rnd(q + 9)), 10), slept = go(() => () => {}, 10);
    assert.ok(share(won, (q) => q.score >= 8) >= 0.8, `${type} ${won.map((q) => q.score)}`); assert.ok(slept.every((q) => q.over && q.score < 8), `${type} ${slept.map((q) => q.score)}`);
  }
  const at = P.phys.fresh({ level: 1, day: 1, rnd: rnd(2), from: "mc" }); assert.equal(at.board, "mc");
});
test("golf: every par can be made, at every speed of green", () => {
  const G = M.golfM; assert.equal(G.PAR, 15);
  for (const level of [1, 2, 3]) G.HOLES.forEach((h, at) => {
    let best = 9;
    for (let k = 0; k < 3 && best > h.par; k++) {
      const s = G.golf.fresh({ level, day: 1, rnd: rnd(3) }); s.at = at; [s.x, s.y] = h.tee; s.kettle = [0, 0]; s.clock = k * 1.7; s.phase = "aim"; let n = 0;
      while (n < 8) { const b = golfPlan(s, 2); s.clock += b.power / 0.95; G.putt(s, b.aim, b.power); n++; for (let t = 0; s.phase === "roll" && t < 9 * 60; t++) { G.rollBall(s, 1 / 60); s.clock += 1 / 60; if (Math.hypot(s.vx, s.vy) < 5) break; } if (s.phase === "sunk") break; if (s.phase === "splash") { s.x = s.fromX; s.y = s.fromY; n++; } s.phase = "aim"; s.vx = 0; s.vy = 0; }
      best = Math.min(best, n);
    }
    assert.ok(best <= h.par, `${h.name} at level ${level}: ${best}, par ${h.par}`);
  });
});
test("bowling: the same throw doesn't always knock down eight", () => {
  const first = runs("bowl", 1, "ok", 60).map((q) => q.s.frames[0][0]); assert.ok(new Set(first).size >= 4, first.join()); assert.ok(first.some((n) => n === 10) && first.some((n) => n < 8));
  const T = M.bowlM.tally; assert.equal(T([[10], [10], [10, 10, 10]]), 90); assert.equal(T([[9, 1], [5, 0], [0, 0]]), 20); assert.equal(T([[3, 4], [0, 0], [5, 5, 5]]), 22);
});
test("fishing: the bowfin can be landed, and it's the hardest one there is", () => {
  const got = {}, tried = {};
  for (let k = 0; k < 150; k++) { const t = make.fish({ ...WHO.good, reach: k % 3 ? 0.95 : 0.1 }, rnd(k + 3)); let was = ""; const q = play(GAMES.fish, { level: 1, seed: k + 1, rnd, think: (s, i) => { if (s.phase === "reel" && was !== "reel") tried[s.kind] = (tried[s.kind] ?? 0) + 1; was = s.phase; t(s, i); } }); for (const f of q.s.got) got[f.k] = (got[f.k] ?? 0) + 1; }
  const odds = (k) => (got[k] ?? 0) / (tried[k] ?? 1); assert.ok(tried[9] > 20, String(tried[9])); assert.ok(odds(9) > 0.4 && odds(9) < 0.95, String(odds(9))); assert.ok(odds(0) > odds(9));
});
test("Catch: the rule never gives it away, and a clean board really is clean", () => {
  let clean = 0, boards = 0;
  for (let k = 0; k < 200; k++) { const day = 1 + (k % 5), d = M.catchM.deal(day, rnd(k + 1)); assert.equal(d.length, 5); assert.equal(d[0].kind, { 1: "valve", 2: "tag", 3: "dose", 4: "log", 5: "gauge" }[day]); assert.ok(!d[0].clean); assert.equal(new Set(d.map((b) => b.kind)).size, 5);
    for (const b of d) { boards++; if (b.clean) clean++; assert.equal(b.items.filter((i) => i.odd).length, b.clean ? 0 : 1); assert.equal(b.rule, M.catchM.RULES[b.kind].rule); assert.ok(!/clean|nothing|sign|wrong/i.test(b.rule), b.rule); for (const i of b.items) assert.ok(i.x >= 0 && i.x + i.w <= 320 && i.y > 40 && i.y + i.h < 166, `${b.kind} ${i.y}`); } }
  assert.ok(clean / boards > 0.2 && clean / boards < 0.45);
});
test("Horde: you're never stood in a wall, every door leads to you, and a round always ends", () => {
  const H = M.hordeM; assert.equal(H.ARENAS.length, 8);
  for (const a of H.ARENAS) {
    assert.ok(!H.solid(a, a.start.x, a.start.y, 6), `${a.name}: you start in something`); const nav = H.navOf(a); H.flood(a, nav, a.start.x, a.start.y);
    for (const d of a.doors) { const c = Math.floor((d.x - a.area.x) / 8), r = Math.floor((d.y - a.area.y) / 8); let ok = false; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const v = nav.dist[(r + y) * nav.cols + c + x]; if (r + y >= 0 && r + y < nav.rows && c + x >= 0 && c + x < nav.cols && v >= 0 && v < 30000) ok = true; } assert.ok(ok, `${a.name}: a door at ${d.x},${d.y} goes nowhere`); }
  }
  for (const q of runs("horde", 1, "ok", 10)) assert.ok(q.s.round >= 3, `round ${q.s.round} in ${q.s.arena.name}`);
});
test("the plot: you water it, it ripens once, and one tap is one thing", () => {
  const P = M.plotM, s = P.plot.fresh({ level: 1, day: 1, rnd: () => 0.99 }), i = { mx: 0, my: 0, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, pointer: true, on: true }, tap = (n) => { [i.mx, i.my] = P.spot(n); i.hit = true; P.plot.step(s, i, 1 / 60); i.hit = false; for (let k = 0; k < 60 && (s.todo || s.doing > 0); k++) P.plot.step(s, i, 1 / 60); };
  tap(4); assert.equal(s.beds[4].stage, "sown"); tap(4); assert.equal(s.beds[4].stage, "growing"); assert.equal(s.can, P.CAN - 1); for (let k = 0; k < 60 * 12 && s.beds[4].stage !== "ripe"; k++) { if (P.need(s, 4) === "water") tap(4); P.plot.step(s, i, 1 / 60); } assert.equal(s.beds[4].stage, "ripe"); tap(4); assert.equal(s.cut, 1); assert.equal(s.beds[4].stage, "bare");
});
test("tokens: one for a run, two for clearing it, three a day, and the levels come with you into next week", () => {
  const f = {}; assert.equal(M.prizes.tokensForRun(f, "golf", 1, 9, true), 2); assert.equal(M.prizes.tokensForRun(f, "golf", 1, 9, true), 1); assert.equal(M.prizes.tokensForRun(f, "golf", 1, 9, true), 0); assert.equal(M.prizes.tokensForRun(f, "golf", 2, 0, false), 0);
  const s = { role: "transferred", trust: { mabel: 5 }, flags: { "cab:golf:2": true, "cab:golf:3": true, "cab:golf:d3": true, "tok:golf:d3:1": true, mabelTalked: true } }, c = M.crew.snapshotCrew(s, null), next = { trust: { mabel: 3 }, flags: {} };
  assert.ok(c); M.crew.applyCrew(next, c); assert.equal(M.levels.cabLevel(next.flags, "golf"), 3); assert.ok(!next.flags["cab:golf:d3"] && !next.flags["tok:golf:d3:1"]);
  assert.equal(M.prizes.toyState(M.prizes.TOYS.find((t) => t.cab === "golf"), next.flags, { tokens: 0, pocket: [] }), "shelf");
});
test("the prize case is somewhere you can walk up to", () => {
  const room = M.content.ROOMS.parlor, it = room.interacts.find((q) => q.id === "cab-prizes"), prop = room.props.find((q) => q.kind === "prizes"); assert.ok(it && prop); assert.ok(room.interacts.findIndex((q) => q.id === "cab-prizes") > room.interacts.findIndex((q) => q.id === "cab-plot"), "Plot's in front of it");
  const app = readFileSync(join(root, "src/game/GameApp.tsx"), "utf8"); assert.match(app, /cab-prizes/); assert.match(app, /onPrizes=\{\(\) => \{ openArcade\(s, "eod"\); setPrizes\(true\)/);
});
test("the words: plain, and no shouting", () => {
  const said = [...Object.values(M.hostsM.HOSTS).flatMap((h) => [...h.hello, ...Object.values(h.on).flat()].map((l) => l[0])), ...IDS.flatMap((id) => [GAMES[id].title, ...GAMES[id].how.flat()]), ...Object.values(M.catchM.RULES).map((r) => r.rule)];
  assert.ok(said.length > 110, String(said.length)); for (const l of said) { assert.ok(!/[!\u2013\u2014]/.test(l), l); assert.ok(!/\b(winter|summer|autumn|christmas|snow|Holt|Colt)\b/i.test(l), l); }
  for (const h of Object.values(M.hostsM.HOSTS)) for (const list of [h.hello, ...Object.values(h.on)]) assert.equal(new Set(list.map((l) => l[0])).size, list.length);
});
test("the pictures paint the same, pixel for pixel", () => {
  const r = spawnSync("python3", ["tools/roomkit/cabs.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
