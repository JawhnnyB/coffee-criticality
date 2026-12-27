/**
 * The floor's k (floorCulture.ts, flow/floorMoves.ts, flow/FloorK.tsx).
 * The owner, 27 December 2026: "make it clear what raises and lowers the K-eff", and "the perfect K-eff is 1.0000 so we
 * should make it easier to stay steady and keep it without seeing something and saying nothing or lying ... it can't reach
 * exponential growth. We need a balance of nice and harsh personality."
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-floork-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
const read = (p) => readFileSync(join(root, "src/game", p), "utf8");
writeFileSync(join(dir, "in.ts"), `export * as M from ${g("flow/model.ts")};
export * as K from ${g("floorCulture.ts")};
export * as F from ${g("flow/floorMoves.ts")};
export * as S from ${g("flow/settle.ts")};
export * as P from ${g("flow/plan.ts")};
export * as T from ${g("floorTalks.ts")};`);
const out = join(dir, "k.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const { M, K, F, S, P, T } = await import(out);

const shift = (part, day, flags = {}) => ({ day, room: "corridor", npcLive: {}, minutes: 600, period: "morning", timeLabel: "10:00", scores: {}, dialogue: [], culture: 28, setup: {}, desktop: {}, flags: { "flow:on": true, [`cw:${part}`]: true, ...flags }, plant: { type: "pwr" }, trust: { mabel: 10, holt: 12, elena: 60, tommy: 20, marcus: 5, priya: 30, jordan: 11 }, residue: { valve: "open", tag: "open", dose: "open", log: "open" }, reports: 0, catches: 0, hides: 0, incidentOpen: true, incidentResolved: false, floatText: [], messages: [], weekLog: [], logEntries: [], goals: [] });
const dawn = (s) => K.stampDawn(s, s.day === 1);
const next = (s) => { s.day += 1; s.incidentOpen = true; s.incidentResolved = false; dawn(s); };
const part = (s) => Math.max(1, Number(Object.keys(s.flags).find((k) => k.startsWith("cw:")).slice(3)));
const call = (s, how) => S.settle(s, P.dayKit(part(s), s.day, "pwr"), how);
const talk = (s, id) => { s.flags[`choice:floor-${id}`] = true; return K.tripFloor(s); };
const eve = (s) => { s.flags[`choice:flow-eve-mabel${s.day === 1 ? "" : `-${s.day}`}`] = true; };
const sum = (moves) => moves.reduce((a, m) => a + m.x, 0);

test("what the page says a thing does is what it does, on every day of every week", () => {
  for (let w = 1; w <= 10; w++) for (let day = w === 1 ? 2 : 1; day <= 4; day++) for (const how of ["told", "wrote", "kept", "left"]) {
    const s = shift(w, day);
    dawn(s);
    const before = K.floorX(s);
    call(s, how);
    const want = F.CALLS[how === "kept" ? "hour" : how], where = `part ${w} day ${day} ${how}`;
    assert.equal(K.floorX(s) - before, want, where);
    const moves = F.movesToday(s);
    assert.equal(moves.length, 1, `${where}: one thing you did is one line`);
    assert.equal(sum(moves), want, where);
  }
  // Monday of week 1 is the same as any other day, and it has no morning of its own.
  const s = shift(1, 1, { "choice:flow-told": true, "flow:told": true });
  s.residue.valve = "caught";
  assert.deepEqual(F.movesToday(s).map((m) => [m.text, m.x]), [["You told Elena yourself.", 1]]);
  for (const r of F.HEATS) assert.ok(r.x > 0, r.text);
  for (const r of [...F.COOLS, ...F.SHUTS]) assert.ok(r.x < 0, r.text);
});

test("the day's list always adds up to what the needle did", () => {
  const ids = Object.keys(K.CHOICE_AXES).filter((id) => !/^flow-(told|wrote)/.test(id) && K.pushOf(id));
  let seed = 7;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let run = 0; run < 400; run++) {
    const s = shift(2 + rnd(9), 1, run % 3 ? {} : { "plant:colt": true });
    dawn(s);
    for (;;) {
      const from = K.floorX(s);
      call(s, ["told", "wrote", "kept", "left", "lost"][rnd(5)]);
      if (s.day > 1 && rnd(2)) S.tellLate(s, s.day - 1);
      for (let i = rnd(3); i > 0; i--) { s.flags[`choice:${ids[rnd(ids.length)]}`] = true; K.tripFloor(s); }
      if (rnd(6) === 0) s.flags["gift:tommy"] = true;
      K.tripFloor(s);
      if (K.floorX(s) > K.FLOOR.lo) assert.equal(from + sum(F.movesToday(s)), K.floorX(s), `run ${run} day ${s.day}: ${JSON.stringify(F.movesToday(s))}`);
      if (s.day === 4) break;
      next(s);
    }
  }
});

test("steady is easy: any honest way of handling a problem holds it, with an evening spent with somebody", () => {
  for (const how of ["told", "wrote", "kept"]) {
    const s = shift(3, 1);
    dawn(s);
    for (let d = 1; d <= 4; d++) {
      call(s, how);
      eve(s);
      assert.ok(K.steady(K.floorX(s)), `${how}, day ${d}: ${M.floorK(s)}`);
      if (d < 4) next(s);
    }
    assert.equal(K.cultureOf(s), "respect", how);
  }
});

test("it takes both: only kind goes soft, only straight goes hard, and the notebook says what would level it", () => {
  const week = (way, how) => {
    const s = shift(3, 1);
    dawn(s);
    for (let d = 1; ; d++) {
      call(s, how);
      if (way === "t") eve(s);
      for (const n of [1, 2]) if (K.floorX(s) < K.FLOOR.trip - 1) talk(s, `${d}${n}-${way}`);
      if (d === 4) return s;
      next(s);
    }
  };
  const soft = week("t", "told"), hard = week("c", "told");
  assert.ok(K.floorX(soft) < -1 && K.floorX(hard) > 1, `${M.floorK(soft)} ${M.floorK(hard)}`);
  assert.equal(K.cultureOf(hard), "distrust");
  assert.match(F.bandOf(K.floorX(hard)).next, /kind/i);
  assert.match(F.bandOf(K.floorX(soft)).next, /straight/i);
  // Do what it says, and it comes back.
  for (const [s, way] of [[soft, "c"], [hard, "t"]]) {
    for (let n = 0; n < 12 && !K.steady(K.floorX(s)); n++) talk(s, `fix${n}-${way}`);
    assert.ok(K.steady(K.floorX(s)));
  }
  // Nothing on the page tells you to hide anything to bring it down.
  for (let x = K.FLOOR.lo; x <= K.FLOOR.trip; x++) assert.doesNotMatch(F.bandOf(x).next, /hide|leave|quiet|nothing/i);
});

test("it can't run away: at 1.006 it's stopped, once, and starts again from below", () => {
  const s = shift(4, 2);
  dawn(s);
  let trips = 0;
  for (let n = 0; n < 40; n++) {
    if (talk(s, `hot${n}-c`)) trips += 1;
    assert.ok(K.floorX(s) < K.FLOOR.trip, String(K.floorX(s)));
    if (trips === 1 && F.movesToday(s).at(-1)?.id === "trip") assert.ok(sum(F.movesToday(s)) === K.floorX(s));
  }
  assert.ok(trips > 1);
  const once = shift(4, 2);
  dawn(once);
  for (let n = 0; n < 6; n++) talk(once, `one${n}-c`);
  assert.equal(M.floorK(once), 0.998);
  assert.ok(F.holds(false).some((t) => t.includes("1.006") && t.includes("0.998")));
  next(once);
  assert.equal(K.floorX(once), -1, "the next day doesn't remember the trip twice");
  assert.equal(K.steadyDays(once.flags), 0, "but it wasn't a steady day");
});

test("hiding something shows, stays, and goes when you say it", () => {
  const s = shift(1, 3);
  dawn(s);
  call(s, "left");
  assert.equal(M.floorK(s), 0.996);
  assert.equal(F.bandOf(K.floorX(s), true).next, "Go back and say what you left.");
  next(s);
  assert.equal(M.floorK(s), 0.996, "it doesn't settle while it's hidden");
  assert.equal(F.overnightLine(s.flags), null);
  assert.equal(K.steadyDays(s.flags), 0);
  assert.notEqual(K.cultureOf(s), "respect");
  S.tellLate(s, 3);
  assert.equal(M.floorK(s), 1, "all of it back");
  assert.deepEqual(F.movesToday(s).map((m) => [m.id, m.x, m.way]), [["late", 4, "level"]]);
  // Two in a week and heads go down. At Colt's it's three.
  for (const [flags, n] of [[{}, 2], [{ "plant:colt": true }, 3]]) {
    const at = (hides) => K.cultureOf({ flags, reports: 0, catches: 0, hides });
    assert.ok(at(n) === "fear" && at(n - 1) !== "fear");
    assert.ok(F.downLine(n === 3).includes(n === 3 ? "three" : "two"));
  }
});

test("nights and weekends bring it back toward 1.000, and Monday says so truthfully", () => {
  for (const colt of [false, true]) for (let x = K.FLOOR.lo; x < K.FLOOR.trip; x++) {
    const flags = { "flow:on": true, "cw:3": true, [`flow:dawn:x${x}:0:0:${x}`]: true, ...(colt ? { "plant:colt": true } : {}) };
    const s = { flags, reports: 0, catches: 0, hides: 0 };
    const base = K.overWeekend(s);
    K.stampDawn(s);
    const now = K.floorX(s);
    assert.ok(Math.abs(now) <= Math.abs(x) / 2 && Math.sign(now) * Math.sign(x) >= 0 && !Object.is(now, -0), `${x} to ${now}`);
    assert.ok(Math.abs(base.x) <= Math.abs(now) + 0 || colt, `a weekend is at least a night: ${x} to ${base.x}`);
    if (now !== x) assert.ok(F.overnightLine(s.flags).includes(F.kText(now)));
    const monday = {};
    K.stampBase(monday, base);
    assert.equal(K.weekStart(monday).x, base.x);
    assert.ok(F.weekendLine(monday).includes(F.kText(x)));
    assert.equal(/held/.test(F.weekendLine(monday)), base.x === x);
  }
  assert.equal(F.weekendLine({}), null, "a first week has no Friday behind it");
  // Saves from before: two rows, where four was 1.00.
  assert.deepEqual(K.floorKept({ coffee: 4, criticality: 4, k: 1.1 }), { x: 0, days: 2 });
  assert.equal(K.floorKept({ coffee: 3, criticality: 2 }).x, -2);
  assert.equal(K.weekStart({ "flow:base:coffee:-1": true, "flow:base:criticality:3": true }).x, -4);
  // What you gave people in other weeks isn't this Monday's news.
  const s = shift(4, 1, { "gift:tommy": true, "gift:elena": true, "flow:base:x:-1": true });
  dawn(s);
  assert.deepEqual([K.floorX(s), F.movesToday(s)], [-1, []]);
});

test("how people talk and what k says never disagree", () => {
  for (const colt of [false, true]) for (const days of [0, 2, 9]) for (let x = K.FLOOR.lo; x < K.FLOOR.trip; x++) {
    const s = { flags: { [`flow:dawn:x${x}:0:${days}:${x}`]: true, ...(colt ? { "plant:colt": true } : {}) }, reports: 0, catches: 0, hides: 0 };
    const culture = K.cultureOf(s), band = F.bandOf(x).name;
    assert.equal(culture === "comfort", band === "Too soft");
    assert.equal(culture === "distrust", band === "Too harsh");
    assert.equal(culture === "respect", Math.abs(x) < K.FLOOR.far && days >= 2, `${x} ${days}`);
    assert.equal(M.looksOut(s), culture === "respect");
  }
});

test("every choice that counts is a choice in the game, and says what you did", () => {
  const all = ["content.ts", "socialScenes.ts", "crewMoments.ts", "aftermath/words.ts"].map(read).join("\n");
  for (const id of Object.keys(K.CHOICE_AXES)) {
    if (id.startsWith("flow-")) continue;
    assert.ok(all.includes(`"${id}"`), `${id} isn't in the game`);
    const s = shift(2, 2);
    dawn(s);
    s.flags[`choice:${id}`] = true;
    const [m] = F.movesToday(s);
    if (!K.pushOf(id)) { assert.equal(m, undefined, id); continue; }
    assert.equal(m.x, K.pushOf(id));
    assert.match(m.text, /^(You|Elena asked, and you) .+\.$/, id);
    assert.doesNotMatch(m.text, /^You (were easy on somebody|said it out loud)\.$/, `${id} needs its own line`);
  }
  // Two people talking: it says whom you answered, and one answer heats it as much as the other cools it.
  for (const talk of T.ALL_FLOOR_TALKS) {
    for (const way of ["t", "c"]) {
      const s = shift(2, 2);
      dawn(s);
      s.flags[`choice:floor-${talk.id}-${way}`] = true;
      assert.match(F.movesToday(s)[0].text, new RegExp(` ${talk.npc[0].toUpperCase()}${talk.npc.slice(1)}\\.$`), talk.id);
      assert.equal(F.movesToday(s)[0].way, way === "t" ? "kind" : "straight");
    }
  }
  // Saying it wasn't you is never a way to cool it down kindly.
  for (const id of ["mom-valve-hid-b", "mom-tag-moved-b"]) {
    const s = shift(2, 2);
    dawn(s);
    s.flags[`choice:${id}`] = true;
    assert.equal(F.movesToday(s)[0].way, "hidden");
  }
});

test("the words", () => {
  assert.deepEqual([F.push(2), F.push(-4), F.push(0), F.kText(0), F.kText(-3)], ["+0.002", "-0.004", "No push", "1.000", "0.997"]);
  assert.equal(F.whyK(0, 1), "k goes from 1.000 to 1.001. Steady.");
  assert.equal(F.whyK(1, 3), "k goes from 1.001 to 1.003. Be kind to somebody.");
  const text = [...F.HEATS, ...F.COOLS, ...F.SHUTS].map((r) => r.text).concat(F.NEITHER, F.LEVEL, F.downLine(false), F.TRIPPED, F.TRIP_LINE, ...F.holds(false), ...F.holds(true));
  for (let x = K.FLOOR.lo; x <= K.FLOOR.trip; x++) for (const h of [false, true]) text.push(...Object.values(F.bandOf(x, h)));
  for (const t of text) assert.ok(!/[!—–]/.test(t) && t.length <= 210, t);
});

test("losing a game in the arcade isn't hiding something", () => {
  const pay = read("GameApp.tsx").split("function payCab(")[1].split("\nfunction ")[0];
  assert.match(pay, /finishArcade\(s, score, left\);[\s\S]*?s\.flags\.catchMiss = false;/);
});
