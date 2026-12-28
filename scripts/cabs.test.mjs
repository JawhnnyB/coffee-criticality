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
import { teach } from "./cabs-lessons.mjs";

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
  const H = M.hordeWorldM; assert.equal(H.ARENAS.length, 8);
  for (const a of H.ARENAS) {
    assert.ok(!H.solid(a, a.start.x, a.start.y, 6), `${a.name}: you start in something`); const nav = H.navOf(a); H.flood(a, nav, a.start.x, a.start.y);
    for (const d of a.doors) { const c = Math.floor((d.x - a.area.x) / 8), r = Math.floor((d.y - a.area.y) / 8); let ok = false; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const v = nav.dist[(r + y) * nav.cols + c + x]; if (r + y >= 0 && r + y < nav.rows && c + x >= 0 && c + x < nav.cols && v >= 0 && v < 30000) ok = true; } assert.ok(ok, `${a.name}: a door at ${d.x},${d.y} goes nowhere`); }
  }
  const all = [1, 2, 3].flatMap((l) => runs("horde", l, "ok", 10));
  for (const q of all) { assert.ok(q.over, `stuck in ${q.s.arena.name}, round ${q.s.round}, with ${q.s.zeds.length} left`); assert.ok(q.s.round - q.s.first <= M.hordePlayM.NIGHT - 1, "it's one night"); }
  assert.ok(all.some((q) => q.s.won) && all.some((q) => !q.s.won), "it can go either way");
  assert.ok(all.some((q) => q.says.crawler) && all.every((q) => q.s.round - q.s.first < 3 || q.says.dogs), "crawlers and dogs, in the basic one too");
});
const endless = (k = 1) => M.hordePlayM.make({ level: 1, rnd: rnd(k), mode: "endless" });
test("Endless: the guns you were promised, on the walls, and the LMG last, in the reactor hall", () => {
  const W = M.hordeWorldM, s = endless(); assert.deepEqual(s.guns.map((g) => g.id), ["pistol"]);
  assert.deepEqual(W.WALL_GUNS.map((w) => w.gun).sort(), ["bolt", "carbine", "lmg", "m16", "mp40", "pump"]);
  const lmg = W.WALL_GUNS.find((w) => w.gun === "lmg"); assert.equal(lmg.room, "reactor"); assert.equal(Math.max(...W.WALL_GUNS.map((w) => w.cost)), lmg.cost);
  for (const d of s.doors) assert.equal(d.power, d.joins.includes("reactor"), `${d.id}: only the hall waits on the power`);
});
test("Endless: you can walk to everything, but only once you've paid to get there", () => {
  const W = M.hordeWorldM, P = M.hordePlayM, s = endless(); s.points = 1e6; s.zeds = [];
  const reach = (x, y) => { const n = W.navOf(s.arena); W.flood(s.arena, n, s.arena.start.x, s.arena.start.y); let best = 32000; for (let j = -2; j < 4; j++) for (let i = -2; i < 3; i++) best = Math.min(best, n.dist[W.cellOf(s.arena, n, x + i * 8, y + j * 8)]); return best < 32000; };
  const far = () => W.WALL_GUNS.filter((w) => w.room !== "corridor").map((w) => reach(...w.at)); assert.ok(far().every((q) => !q), "shut is shut");
  /** Stand somewhere, see what E would do, and do it. */
  const press = (x, y, want) => { s.x = x; s.y = y; const o = P.offer(s); assert.ok(o && want.test(o.p.text), `at ${x},${y}: ${o?.p.text} for ${want}`); if (!o.p.why) o.go(); return o.p; };
  const door = (id) => { const d = s.doors.find((q) => q.id === id), p = d.pile, was = s.points, o = press(p.x + p.w / 2 + (p.h > p.w ? -(p.w / 2 + 8) : 0), p.y + (p.h > p.w ? p.h / 2 : id === "engineering" || id === "reactor-break" ? -8 : p.h + 8), /Open/); return { d, o, paid: was - s.points }; };
  const shut = door("reactor-break"); assert.ok(shut.o.why && !shut.d.open, "the hall's sealed"); for (const id of ["breakroom", "engineering", "control", "tunnel"]) { const q = door(id); assert.ok(q.d.open, id); assert.equal(q.paid, q.d.cost); }
  assert.ok(!reach(...W.WALL_GUNS.find((w) => w.gun === "lmg").at)); const pw = W.SPOTS.find((q) => q.id === "power"); press(pw.x, pw.y + 10, /Power/); assert.ok(s.power);
  assert.ok(door("stair").d.open); for (const w of W.WALL_GUNS) { assert.ok(reach(...w.at), w.gun); press(...w.at, new RegExp(M.hordeGunsM.GUNS[w.gun].name)); assert.ok(s.guns.some((g) => g.id === w.gun), w.gun); assert.ok(s.guns.length <= 2, "two hands"); }
  for (const q of W.SPOTS) { assert.ok(reach(q.x, q.y + 12), q.id); if (!["power", "raffle", "bench"].includes(q.id)) { s.x = q.x; s.y = q.y + 8; P.offer(s).go(); assert.ok(s.drunk[q.id], q.id); } }
  assert.equal(s.hp, 7); for (const g of s.gaps) assert.ok(reach(g.x - g.dx * 14, g.y - g.dy * 14), `gap in ${g.room}`);
});
test("Endless: wherever one ends up, wall edges and furniture and all, it gets to you", () => {
  // They come in crowds here on purpose. Two of them in a gap used to be able to hold each other up for ever.
  const P = M.hordePlayM, view = { cx: 0, cy: 0 }, s = endless(5), i = { mx: 0, my: 0, on: false, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: false }, pts = []; s.power = true; for (const d of s.doors) P.openDoor(s, d);
  for (const w of s.arena.walk) for (let x = w.x + 1; x < w.x + w.w; x += 24) for (let y = w.y + 1; y < w.y + w.h; y += 24) pts.push([x, y]); pts.push([593, 233], [728, 582], [164, 583], [165, 583], [789, 71]);
  for (let k = 0; k < pts.length; k += 20) {
    s.zeds = []; for (const [x, y] of pts.slice(k, k + 20)) { P.send(s, false); Object.assign(s.zeds[s.zeds.length - 1], { gap: -1, enter: 0, x, y, px: x, py: y, v: 72, kind: "chase", crawl: false, hp: 1e9, full: 1e9 }); }
    for (let t = 0; t < 60 * 40 && s.zeds.length; t++) { Object.assign(s, { x: 192, y: 406, hp: 4, safe: 1, due: 1, wait: 9 }); P.step(s, i, 1 / 60, view); s.zeds = s.zeds.filter((z) => Math.hypot(z.x - s.x, z.y - s.y) > 26); }
    assert.deepEqual(s.zeds.map((z) => [Math.round(z.x), Math.round(z.y)]), [], "stood about");
  }
});
test("Endless: grenades take their legs, the last dog has your ammo, and it gets you in the end", () => {
  const P = M.hordePlayM, view = { cx: 0, cy: 0 }, idle = () => ({ mx: 0, my: 0, on: false, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: false }), run = (s, secs, f) => { for (let k = 0; k < secs * 60; k++) { f?.(s); P.step(s, idle(), 1 / 60, view); } };
  let crawled = 0; for (let k = 0; k < 12; k++) { const s = endless(k + 1); s.due = 1; s.wait = 99; P.send(s, false); const z = s.zeds[0]; Object.assign(z, { gap: -1, enter: 0, crawl: false, hp: 40, full: 40, v: 1, x: s.x + 60, y: s.y }); P.throwBomb(s, z.x, z.y); run(s, 1.6); if (s.zeds[0]?.crawl) crawled++; } assert.ok(crawled >= 10, `${crawled} of 12`);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9, 10, 15].filter((r) => P.dogRound({ mode: "endless", first: 1 }, r)), [5, 10, 15]);
  const s = endless(3); P.give(s, "mp40"); s.guns[1].spare = 0; s.guns[1].ammo = 3; s.bombs = 0; P.begin(s, 5); assert.ok(s.dogs); s.due = 0; s.wait = 0; for (let k = 0; k < 3; k++) P.send(s, true); assert.ok(s.zeds.length && s.zeds.every((z) => z.kind === "dog")); for (const z of [...s.zeds]) P.hurt(s, z, 999, 1, 0, "shot");
  const drop = s.drops.find((d) => d.kind === "mags"); assert.ok(drop, "the last one drops mags"); s.x = drop.x; s.y = drop.y; s.zeds = []; run(s, 0.1); assert.equal(s.guns[1].ammo, 32); assert.equal(s.guns[1].spare, M.hordeGunsM.GUNS.mp40.spare); assert.equal(s.bombs, P.MOST_BOMBS);
  // Someone who shops, right through to the end of it.
  const def = GAMES.horde, went = [3, 5, 9].map((k) => play(def, { level: 1, seed: k, rnd, from: "endless", most: 1500, think: make.endless(WHO.good, rnd(k + 9)) }));
  for (const q of went) { assert.ok(q.over, `round ${q.s.round} never ended`); assert.ok(q.s.opened >= 1 && q.s.round >= 4, `round ${q.s.round}, ${q.s.opened} doors`); assert.equal(q.over.best.n, q.s.round); for (const c of Object.keys(q.cues)) assert.ok(M.soundsM.hasSound(c), c); for (const c of Object.keys(q.says)) assert.ok(M.hostsM.lineFor("horde", c, 0), `nobody answers "${c}"`); }
});
test("Horde: pull the trigger once and one round goes, in the gun and in the picture of it, on the same step", () => {
  const P = M.hordePlayM, view = { cx: 0, cy: 0 }, i = { mx: 300, my: 60, on: true, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: true }, go = (s, held) => { i.held = held; i.hit = held; P.step(s, i, 1 / 60, view); };
  assert.equal(M.hordeGunsM.GUNS.pistol.mag, 9);
  for (const id of Object.keys(M.hordeGunsM.GUNS)) {
    const s = endless(2); s.guns = [M.hordeGunsM.take(id)]; s.at = 0; s.wait = 99; for (let k = 0; k < 40; k++) go(s, false); const full = s.guns[0].ammo, all = full + s.guns[0].spare; assert.equal(s.spent.length, 0);
    go(s, true); assert.equal(s.guns[0].ammo, full - 1, id); assert.equal(s.guns[0].ammo + s.guns[0].spare, all - 1, `${id}, all of them`); assert.equal(s.spent.length, 1, id); assert.ok(s.slide > 0 && s.spent[0].gun === id); for (let k = 0; k < 90; k++) go(s, false); assert.equal(s.spent.length, 0, `${id} tidies up`); assert.ok(s.slide < 0.01);
  }
  const s = endless(2); P.give(s, "mp40"); s.wait = 99; for (let k = 0; k < 20; k++) go(s, false); let was = s.guns[1].ammo, went = 0; for (let k = 0; k < 120; k++) { const n = s.spent.length ? s.spent.at(-1) : null; go(s, true); if (s.spent.at(-1) !== n && s.spent.length) went++; } assert.equal(was - s.guns[1].ammo, went, "one for one, held down");
  i.key = "KeyQ"; go(s, false); i.key = null; go(s, false); assert.equal(s.spent.length, 0, "the other gun starts clean"); assert.ok(s.swap < 0.1);
});
test("Horde: point at any of a zombie and the shot goes into it, head, chest or boots", () => {
  const P = M.hordePlayM, W = M.hordeWorldM, view = { cx: 0, cy: 0 }; let tries = 0;
  for (const kind of ["chase", "crawl", "dog"]) for (let n = 0; n < 16; n++) for (const part of kind === "chase" ? [40, 20, 1] : [16, 9, 2]) {
    const s = endless(n + 1), a = (n / 16) * Math.PI * 2, x = s.x + Math.cos(a) * 70, y = s.y + Math.sin(a) * 42; if (W.solid(s.arena, x, y, 5) || !W.clear(s.arena, s.x, s.y, x, y, 2)) continue;
    s.guns = [{ ...M.hordeGunsM.take("bolt") }]; s.at = 0; s.due = 1; s.wait = 99; P.send(s, false); const z = s.zeds[0]; Object.assign(z, { gap: -1, enter: 0, x, y, px: x, py: y, v: 0.01, kind: kind === "dog" ? "dog" : "chase", crawl: kind === "crawl", hp: 50, full: 50 });
    const i = { mx: x + 3, my: y - part, on: true, held: true, hit: true, let: false, ax: 0, ay: 0, key: null, use: false, pointer: true }; for (let k = 0; k < 30; k++) { P.step(s, i, 1 / 60, view); i.held = i.hit = false; } tries++; assert.ok(z.hp < 50, `${kind}, ${part} up, from ${Math.round((a * 180) / Math.PI)} degrees`); assert.ok(s.sight && !s.mark);
  }
  assert.ok(tries > 80, String(tries));
  // With nobody pointing, it picks one and says who.
  const s = endless(3); s.due = 1; s.wait = 99; P.send(s, false); Object.assign(s.zeds[0], { gap: -1, enter: 0, x: s.x + 60, y: s.y, v: 0.01 }); P.step(s, { mx: 0, my: 0, on: false, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: true }, 1 / 60, view); assert.equal(s.mark, s.zeds[0]); assert.equal(s.sight, null);
});
test("Uranium: the bench loads what you're holding, it hits three times as hard, and it leaves them blue", () => {
  const P = M.hordePlayM, G = M.hordeGunsM, W = M.hordeWorldM, view = { cx: 0, cy: 0 }, idle = { mx: 0, my: 0, on: false, held: false, hit: false, let: false, ax: 0, ay: 0, key: null, use: false, pointer: false }, at = W.SPOTS.find((q) => q.id === "bench");
  const s = endless(4); s.power = true; for (const d of s.doors) P.openDoor(s, d); s.guns = [G.take("carbine"), G.take("pistol")]; s.at = 0; s.points = at.cost; s.wait = 99; s.x = at.x; s.y = at.y + 14;
  const o = P.offer(s); assert.match(o.p.text, /^Uranium for the M1 carbine$/); assert.equal(o.p.cost, at.cost); o.go(); assert.equal(s.points, 0); assert.deepEqual(s.guns.map((g) => g.id), ["pistol"]); for (let k = 0; k < 200; k++) P.step(s, idle, 1 / 60, view);
  const back = P.offer(s); assert.match(back.p.text, /uranium M1 carbine/); back.go(); const gun = s.guns.find((g) => g.id === "carbine"); assert.ok(gun.bench); assert.equal(gun.ammo, Math.round(G.GUNS.carbine.mag * G.BENCH.mag)); s.x = at.x; s.y = at.y + 14; assert.ok(P.offer(s).p.why, "once is enough");
  const hit = (bench) => { const q = endless(6); q.guns = [G.take("carbine", bench)]; q.at = 0; q.due = 1; q.wait = 99; P.send(q, false); const z = q.zeds[0]; Object.assign(z, { gap: -1, enter: 0, x: q.x + 60, y: q.y, v: 0.01, hp: 100, full: 100, kind: "chase", crawl: false }); const i = { ...idle, mx: z.x, my: z.y - 20, on: true, pointer: true, held: true, hit: true }; for (let k = 0; k < 14; k++) { P.step(q, i, 1 / 60, view); i.held = i.hit = false; } return [100 - z.hp, z.glow, q.struck.length ? q.struck[0].blue : null]; };
  const plain = hit(false), blue = hit(true); assert.ok(plain[0] > 0); assert.ok(Math.abs(blue[0] / plain[0] - 3) < 0.01, `${blue[0]} against ${plain[0]}`); assert.equal(plain[1], 0); assert.ok(blue[1] > 0);
  assert.equal(G.nameOf({ id: "pump", bench: true }), "Uranium pump shotgun"); assert.equal(G.nameOf({ id: "mp40", bench: true }), "Uranium MP-40");
  // And one night ends with it, whatever level it's on.
  for (const level of [1, 2, 3]) { const n = P.make({ level, rnd: rnd(level), mode: "basic" }); for (let r = n.first + 1; r < n.first + P.NIGHT; r++) { assert.ok(!n.guns.some((g) => g.bench)); P.begin(n, r); } assert.ok(n.guns[n.at].bench && n.guns[n.at].id === "lmg", `level ${level}`); assert.equal(n.news, "Uranium LMG"); }
});
test("Tommy answers everything Horde can tell him", () => {
  const src = readFileSync(join(root, "src/game/cabs/hordePlay.ts"), "utf8"), said = new Set([...src.matchAll(/say\(s, "([^"]+)"/g)].map((q) => q[1])); for (const r of M.hordePlayM.TOLD) said.add(`round${r}`); for (const w of M.hordeWorldM.WALL_GUNS) said.add(`gun-${w.gun}`); for (const q of M.hordeWorldM.SPOTS) if (!["power", "raffle", "bench"].includes(q.id)) said.add(`cup-${q.id}`); for (const id of ["breakroom", "engineering", "control", "tunnel"]) said.add(`open-${id}`); for (const k of ["hall", "raffle", "steamgun", "endless", "basic"]) said.add(k);
  for (const k of said) assert.ok(M.hostsM.lineFor("horde", k, 0), k); for (const g of Object.values(M.hordeGunsM.GUNS)) assert.ok(M.soundsM.hasSound(g.sound), g.name);
});
for (const id of [...IDS, "delay"]) test(`${id}: you can be shown how, and doing what it says always works`, () => {
  const def = GAMES[id] ?? M.gamesM.PRACTICE[id], q = teach(M, id, { most: 60 }); assert.deepEqual(q.bad, []); assert.ok(q.steps >= 3 && q.steps <= 9, `${q.steps} steps`);
  for (const l of def.lesson.steps) for (const t of [l.say, l.touch].filter(Boolean)) { assert.ok(t.length <= 175, `${t.length}: ${t}`); assert.ok(!/[!\u2013\u2014]/.test(t), t); assert.ok(!/\b(winter|summer|autumn|christmas|snow|Holt|Colt)\b/i.test(t), t); }
  for (const l of def.lesson.steps) if (/\b(WASD|Space|mouse|press [A-Z]\b|hold [A-Z]\b|[WS] (lets|puts))/.test(l.say)) assert.ok(l.touch, `a thumb can't do this: ${l.say}`);
});
test("Rods: it isn't critical in the same place twice, and the estimate's a fair one", () => {
  const R = M.rodsM, s = Array.from({ length: 60 }, (_, k) => R.rods.fresh({ level: 1, day: 1, rnd: rnd(k + 1) })), at = s.map((q) => Math.round(R.criticalAt(q.boron))); assert.ok(new Set(at).size > 40); assert.ok(Math.max(...at) - Math.min(...at) > 150);
  for (const [k, q] of s.entries()) { const said = q.guess.bank * 228 + q.guess.at; assert.ok(Math.abs(said - at[k]) <= 24, `said ${said}, was ${at[k]}`); assert.ok(at[k] < 900, "there has to be some rod left to pull"); }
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
  const app = readFileSync(join(root, "src/game/GameApp.tsx"), "utf8"); assert.match(app, /cab-prizes/); assert.match(app, /onParlor=\{\(\) => \{ openArcade\(s, "eod"\)/, "every evening, from the evening's page"); assert.match(app, /<ArcadeHall[\s\S]{0,900}<PrizeShelf/, "and it's in the parlor with the cabinets");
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
