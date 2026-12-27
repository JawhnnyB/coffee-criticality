/**
 * The floor's k: what raises it and what lowers it (floorCulture.ts, flow/floorMoves.ts, flow/FloorK.tsx).
 * The owner, 27 December 2026: "its good to have but make it clear what raises and lowers the K-eff".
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
const call = (s, how) => S.settle(s, P.dayKit(Math.max(1, Number(Object.keys(s.flags).find((k) => k.startsWith("cw:")).slice(3))), s.day, "pwr"), how);
const sum = (moves) => moves.reduce((a, m) => ({ coffee: a.coffee + m.coffee, criticality: a.criticality + m.criticality }), { coffee: 0, criticality: 0 });

test("what the page says a thing is worth is what it's worth, on every day of every week", () => {
  for (let part = 1; part <= 10; part++) for (let day = part === 1 ? 2 : 1; day <= 4; day++) for (const how of ["told", "wrote", "kept", "left"]) {
    const s = shift(part, day);
    dawn(s);
    const before = K.floorRows(s);
    call(s, how);
    const now = K.floorRows(s), want = F.CALLS[how === "kept" ? "hour" : how], where = `part ${part} day ${day} ${how}`;
    assert.deepEqual({ coffee: now.coffee - before.coffee, criticality: now.criticality - before.criticality }, { ...want }, where);
    const moves = F.movesToday(s);
    assert.equal(moves.length, 1, `${where}: one thing you did is one line`);
    assert.deepEqual(sum(moves), { ...want }, where);
  }
  // Monday of week 1 is the same as any other day, and it has no morning of its own.
  const s = shift(1, 1, { "choice:flow-told": true, "flow:told": true });
  s.catches = 1;
  s.residue.valve = "caught";
  assert.deepEqual(F.movesToday(s).map((m) => [m.text, m.coffee, m.criticality]), [["You told Elena yourself.", 2, 1]]);
});

test("the day's list always adds up to what the rows did", () => {
  const ids = Object.keys(K.CHOICE_AXES).filter((id) => !/^flow-(told|wrote|hour|late)/.test(id));
  let seed = 7;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let run = 0; run < 400; run++) {
    const s = shift(2 + rnd(9), 1);
    dawn(s);
    for (;;) {
      const raw = K.cultureAxes(s);
      const how = ["told", "wrote", "kept", "left", "lost"][rnd(5)];
      call(s, how);
      if (s.day > 1 && rnd(2) && S.tellLate(s, s.day - 1)) assert.ok(F.movesToday(s).some((m) => m.id === "late"));
      for (let i = rnd(4); i > 0; i--) s.flags[`choice:${ids[rnd(ids.length)]}`] = true;
      if (rnd(3) === 0) s.flags["choice:floor-c2-holt-marcus-c"] = true;
      if (rnd(6) === 0) s.flags["gift:tommy"] = true;
      const now = K.cultureAxes(s);
      assert.deepEqual(sum(F.movesToday(s)), { coffee: now.trust - raw.trust, criticality: now.candor - raw.candor }, `run ${run} day ${s.day} ${how}`);
      for (const m of F.movesToday(s)) assert.ok(m.id !== "other", `run ${run}: something moved that has no name: ${JSON.stringify(m)}`);
      if (s.day === 4) break;
      next(s);
    }
  }
});

test("hiding something always shows, however good the week has been", () => {
  const s = shift(1, 1, { "choice:flow-told": true });
  s.catches = 1;
  for (let d = 2; d <= 3; d++) { next(s); call(s, "told"); s.flags[`choice:flow-eve-elena-${d}`] = true; s.flags[`choice:floor-x${d}-c`] = true; s.flags[`choice:floor-y${d}-c`] = true; }
  next(s);
  s.flags["choice:floor-z-c"] = s.flags["choice:floor-z-t"] = true;
  K.capRows(s);
  const good = M.floorK(s).k;
  assert.ok(good >= 1.05, String(good));
  call(s, "left");
  assert.ok(M.floorK(s).k <= good - 0.05, `${good} to ${M.floorK(s).k}`);
  // At the very top, one more kindness first doesn't soften it.
  const top = shift(3, 2, { "flow:base:coffee:4": true, "flow:base:criticality:4": true });
  dawn(top);
  for (const id of ["a", "b", "c", "d"]) { top.flags[`choice:floor-${id}-c`] = true; top.flags[`choice:floor-${id}-t`] = true; K.capRows(top); }
  assert.equal(M.floorK(top).k, 1.1);
  call(top, "left");
  K.capRows(top);
  assert.equal(M.floorK(top).k, 1, "two steps down from the top");
});

test("an honest week climbs a step at a time and reaches 1.00 by Thursday", () => {
  for (const how of ["told", "wrote"]) {
    const s = shift(1, 1, { [`choice:flow-${how}`]: true, "choice:flow-eve-mabel": true });
    s.catches = 1;
    s.reports = how === "wrote" ? 1 : 0;
    const ks = [M.floorK(s).k];
    for (let d = 2; d <= 4; d++) { next(s); call(s, how); s.flags[`choice:flow-eve-mabel-${d}`] = true; ks.push(M.floorK(s).k); }
    assert.deepEqual(ks, [0.85, 0.9, 0.95, 1], how);
  }
});

test("a weekend does what the game says it does: at 1.00 it holds, below that half of it fades", () => {
  const kOf = (coffee, criticality) => M.kOfRow(Math.min(coffee, criticality));
  for (let c = K.ROW.lo; c <= K.ROW.hi; c++) for (let k = K.ROW.lo; k <= K.ROW.hi; k++) {
    const was = kOf(c, k), base = M.keepFloor({ coffee: c, criticality: k, k: was }), now = kOf(base.coffee, base.criticality);
    if (was >= 1) assert.equal(now, 1, `${c}/${k}`);
    else assert.ok(now < 1 && now >= 0.75 && (was < 0.8 || now <= was), `${c}/${k}: ${was} to ${now}`);
    // What Monday says about it, and that it's true.
    const flags = {};
    M.stampFloor(flags, base);
    const line = F.weekendLine(flags);
    assert.ok(line.includes(was.toFixed(2)), line);
    if (/holds at 1\.00|it held/.test(line)) assert.equal(now, 1);
    if (/fades/.test(line)) assert.ok(now < was);
    if (/took the edge off/.test(line)) assert.ok(now > was);
  }
  assert.equal(F.weekendLine({}), null, "a first week has no Friday behind it");
  assert.equal(F.weekendLine({ "flow:base:coffee:3": true, "flow:base:criticality:3": true }), null, "nor has a save from before this");
  // What you gave people in other weeks isn't this Monday's news.
  const s = shift(4, 1, { "gift:tommy": true, "gift:elena": true, "flow:base:coffee:2": true, "flow:base:criticality:2": true });
  dawn(s);
  assert.deepEqual([K.floorRows(s), F.movesToday(s)], [{ coffee: 2, criticality: 2 }, []]);
});

test("how people talk and what k says never disagree", () => {
  for (const colt of [false, true]) for (let c = K.ROW.lo; c <= K.ROW.hi; c++) for (let k = K.ROW.lo; k <= K.ROW.hi; k++) {
    const s = { flags: { [`flow:base:coffee:${c}`]: true, [`flow:base:criticality:${k}`]: true, ...(colt ? { "plant:colt": true } : {}) }, reports: 0, catches: 0, hides: 0 };
    const culture = K.cultureOf(s), n = M.floorK(s).k;
    assert.equal(culture === "respect", n >= 1, `${c}/${k}: ${culture} at ${n}`);
    assert.equal(culture === "fear", n <= 0.7, `${c}/${k}: ${culture} at ${n}`);
  }
  assert.match(F.downLine(false), /^At 0\.70 or less, or with two things/);
  assert.match(F.downLine(true), /three things/);
});

test("every choice that counts is a choice in the game, and says what you did", () => {
  const all = ["content.ts", "socialScenes.ts", "crewMoments.ts", "aftermath/words.ts"].map(read).join("\n");
  for (const [id, w] of Object.entries(K.CHOICE_AXES)) {
    if (id.startsWith("flow-")) continue;
    assert.ok(all.includes(`"${id}"`), `${id} isn't in the game`);
    const s = shift(2, 2);
    dawn(s);
    s.flags[`choice:${id}`] = true;
    const [m] = F.movesToday(s);
    assert.deepEqual([m.coffee, m.criticality], [w.t ?? 0, w.c ?? 0]);
    assert.match(m.text, /^(You|Elena asked, and you) .+\.$/, id);
  }
  // Two people talking: it says whom you answered.
  for (const talk of T.ALL_FLOOR_TALKS) for (const way of ["t", "c"]) {
    const s = shift(2, 2);
    dawn(s);
    s.flags[`choice:floor-${talk.id}-${way}`] = true;
    assert.match(F.movesToday(s)[0].text, new RegExp(` ${talk.npc[0].toUpperCase()}${talk.npc.slice(1)}\\.$`), talk.id);
  }
  // Owning up, or not, used to count for nothing.
  for (const id of [...read("crewMoments.ts").matchAll(/id: "(mom-[a-z-]+-hid-[ab]|mom-[a-z-]+-moved-[ab])"/g)].map((m) => m[1])) assert.ok(K.CHOICE_AXES[id], id);
});

test("the words: what moved, by how much, and why k did or didn't", () => {
  assert.equal(F.worth({ coffee: 2, criticality: 1 }), "Coffee +0.10, Criticality +0.05");
  assert.equal(F.worth({ coffee: -2, criticality: -2 }), "Both -0.10");
  assert.equal(F.whyK({ coffee: 3, criticality: 2 }, { coffee: 4, criticality: 2 }), "k stays at 0.90. Criticality is still the lower one.");
  assert.equal(F.whyK({ coffee: 3, criticality: 2 }, { coffee: 3, criticality: 3 }), "k goes from 0.90 to 0.95.");
  assert.equal(F.whyK({ coffee: 6, criticality: 6 }, { coffee: 6, criticality: 6 }), "k stays at 1.10. That's as high as it goes.");
  const text = [...F.RAISES, ...F.LOWERS].flatMap((r) => [r.text, r.amount ?? ""]).concat(F.NEITHER, F.TWO_ROWS, F.DOWN_END, F.downLine(false), ...F.DOES.map((d) => d.text), ...[0.5, 0.75, 0.9, 1, 1.1].map((k) => F.bandOf(k).line));
  for (const t of text) assert.ok(!/[!—–]/.test(t) && t.length <= 210, t);
  for (const r of F.RAISES) assert.ok(r.amount ? r.amount.includes("+") : (r.coffee ?? 0) + (r.criticality ?? 0) > 0, r.text);
  for (const r of F.LOWERS) assert.ok(r.amount ? /-|fades/.test(r.amount) : (r.coffee ?? 0) + (r.criticality ?? 0) < 0, r.text);
});

test("losing a game in the arcade isn't hiding something", () => {
  const pay = read("GameApp.tsx").split("function payCab(")[1].split("\nfunction ")[0];
  assert.match(pay, /finishArcade\(s, score, left\);[\s\S]*?s\.flags\.catchMiss = false;/);
});
