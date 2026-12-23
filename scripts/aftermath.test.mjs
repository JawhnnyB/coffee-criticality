#!/usr/bin/env node
// What the nights leave for the days, and the days for the nights (src/game/aftermath, nightwatch/harm.ts, handover.ts).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-am-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "am.mjs");
const mods = ["aftermath/model", "aftermath/words", "aftermath/talk", "aftermath/step", "aftermath/left", "nightwatch/harm", "nightwatch/model", "nightwatch/carryover", "nightwatch/handover", "campaign", "week", "content", "flow/world"];
writeFileSync(entry, mods.map((f, i) => `export * as m${i} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const [A, WD, T, ST, L, H, N, CO, HO, K, W, C, FW] = mods.map((_, i) => M[`m${i}`]);
const SITES = ["pwr", "bwr", "pebble", "msr"];
const KINDS = ["leak", "fire", "spill", "exposure"];

const accident = (kind, more = {}) => ({ kind, event: { leak: "rcp-seal", fire: "xfmr-fire", spill: "radwaste-leak", exposure: "lhra-door" }[kind], camera: "aux", night: 2, stood: 2, start: 130, ran: 200, looks: 0, fromDays: false, nudged: false, ...more });
const felt = (over = {}) => ({ week: 1, stood: 4, accident: null, trip: null, saves: [], small: 0, felt: 2, ...over });
const night = (site, no, ids, after) => {
  const n = N.newNight(site, no, 5, 3, after);
  n.oddities = [];
  n.events = ids.map(([id, start]) => N.dealt(N.timed(n.watch.events.find((e) => e.id === id), 50), start));
  return n;
};
const run = (n) => {
  while (!n.over) N.tick(n, 0.5);
  return n;
};

test("only four kinds of miss are accidents, and most problems are not one", () => {
  for (const site of SITES) {
    const ids = N.siteWatch(site).events.map((e) => e.id);
    const bad = ids.filter((id) => H.accidentOf(id));
    assert.ok(bad.length >= 3 && bad.length <= 6, `${site}: ${bad}`);
    assert.ok(bad.length / ids.length < 0.27, `${site}: ${bad.length} of ${ids.length}`);
    for (const kind of KINDS) assert.ok(ids.some((id) => H.accidentOf(id) === kind), `${site} has a ${kind}`);
  }
});

test("a night's accidents count only when they ran their course, and the worst one wins", () => {
  const n = run(night("pwr", 3, [["lhra-door", 20], ["radwaste-leak", 40]]));
  assert.deepEqual(A.accidentsIn(n).map((x) => x.kind), ["spill", "exposure"]);
  let l = A.noteNight(null, 1, n);
  assert.equal(l.accident.kind, "spill");
  assert.equal(l.accident.start, 40);
  // A lesser one does not replace it. A worse one does.
  l = A.noteNight(l, 1, run(night("pwr", 3, [["lhra-door", 20]])));
  assert.equal(l.accident.kind, "spill");
  l = A.noteNight(l, 1, run(night("pwr", 4, [["rcp-seal", 20]])));
  assert.equal(l.accident.kind, "leak");
  assert.equal(l.trip.night, 4);
  assert.equal(l.stood, 3);
  // Caught in time, it is a save, not an accident.
  const c = night("pwr", 3, [["radwaste-leak", 40]]);
  while (c.minute < 60) N.tick(c, 0.5);
  c.camera = "aux";
  assert.ok(N.report(c, "barrier").ok);
  l = A.noteNight(null, 1, run(c));
  assert.equal(l.accident, null);
  assert.deepEqual(l.saves, ["spill"]);
  // Elena taking the chair with one still open is a miss, not an accident: she sees to it.
  const r = night("pwr", 3, [["radwaste-leak", 40]]);
  while (r.minute < 60) N.tick(r, 0.5);
  N.relieve(r);
  assert.equal(A.noteNight(null, 1, r).accident, null);
});

test("small and serious misses never close anything", () => {
  const n = run(night("pwr", 3, [["pool-fme", 20], ["boots", 40]]));
  const l = A.noteNight(null, 1, n);
  assert.equal(l.accident, null);
  assert.equal(l.small, 2);
  const a = A.afterFor(A.carryInto(l, 1, 2), 2, {});
  for (let d = 1; d <= 5; d++) assert.equal(A.closedRoom(a, d), null);
  assert.match(WD.fromTheNights(a), /day shift fixed 2 things/);
});

test("nights are felt in the week after them, once, and no other", () => {
  const l = A.noteNight(null, 3, run(night("pwr", 3, [["radwaste-leak", 40]])));
  assert.equal(A.afterFor(l, 3, {}), null, "not in the week they belong to");
  const next = A.carryInto(l, 3, 4);
  assert.equal(A.afterFor(next, 4, {}).accident.kind, "spill");
  assert.equal(A.afterFor(next, 5, {}), null);
  assert.equal(A.carryInto(next, 4, 5), null, "it does not carry twice");
  assert.equal(A.carryInto(l, 2, 3), null);
  // The next rotation starts a clean page.
  assert.equal(A.noteNight(next, 4, run(night("pwr", 3, [["boots", 40]]))).accident, null);
});

test("saying it opens the room the next day; a shrug takes until Thursday, and can be taken back", () => {
  const l = felt({ accident: accident("spill") });
  const at = (flags) => A.afterFor(l, 2, flags);
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => A.closedRoom(at({}), d)), ["engineering", "engineering", "engineering", null, null]);
  assert.deepEqual([1, 2, 3].map((d) => A.closedRoom(at({ "am:own:1": true }), d)), ["engineering", null, null]);
  assert.deepEqual([2, 3].map((d) => A.closedRoom(at({ "am:dodge:1": true, "am:own:2": true }), d)), ["engineering", null]);
  assert.equal(A.hostWaiting(at({ "am:dodge:1": true }), 1), false);
  assert.equal(A.hostWaiting(at({ "am:dodge:1": true }), 2), true);
  assert.equal(A.mendedOn(at({ "am:own:1": true })), 2);
  assert.equal(A.mendedOn(at({})), 4);
});

test("a roped room never cuts the plant in half, and never shuts a room the day's work needs", () => {
  const doors = Object.fromEntries(Object.values(C.ROOMS).map((r) => [r.id, r.doors.map((d) => d.to)]));
  for (const kind of KINDS) {
    const shut = A.closedRoom(A.afterFor(felt({ accident: accident(kind) }), 2, {}), 1);
    assert.ok(![undefined, "control", "maintenance", "corridor", "gate", "cafe"].includes(shut), `${kind}: ${shut}`);
    if (!shut) continue;
    const seen = new Set(["cafe"]);
    const q = ["cafe"];
    while (q.length) for (const to of doors[q.pop()]) if (to !== shut && !seen.has(to)) {
      seen.add(to);
      q.push(to);
    }
    for (const id of Object.keys(doors)) if (id !== shut) assert.ok(seen.has(id), `${kind}: ${id} can't be reached`);
  }
  // Whatever happened, everything is open again on Thursday, so Friday's desk always is.
  for (const kind of KINDS) assert.equal(A.openOn(A.afterFor(felt({ accident: accident(kind) }), 2, {}), 4), false);
});

test("the ropes are real: the door closes, the rope is solid, and all of it goes away again", () => {
  const before = JSON.stringify(Object.values(C.ROOMS).map((r) => [r.doors.length, r.props.length]));
  for (const kind of ["spill", "leak", "fire"]) {
    const a = A.afterFor(felt({ accident: accident(kind) }), 2, {});
    const ropes = ST.ropesNow(a, 1, false, "holt", 2);
    assert.ok(ropes.length >= 1);
    FW.setLocks(ropes);
    for (const { room, to } of ropes) {
      assert.ok(!C.ROOMS[room].doors.some((d) => d.to === to));
      const rope = FW.ropesHere(room).find((r) => r.to === to);
      const r = rope.strip.rect;
      assert.ok(C.ROOMS[room].props.some((x) => x.kind === "rope" && x.block && JSON.stringify(x.rect) === JSON.stringify(r)), `${room} rope is solid`);
      assert.equal(FW.ropeAt(room, r.x + r.w / 2, r.y - 8) ?? FW.ropeAt(room, r.x - 8, r.y + r.h / 2), to);
    }
    FW.setLocks([]);
    assert.equal(JSON.stringify(Object.values(C.ROOMS).map((r) => [r.doors.length, r.props.length])), before);
  }
});

test("nobody waits inside a roped room, and whoever lost their room stands somewhere open", () => {
  for (const kind of KINDS) for (let day = 1; day <= 3; day++) {
    const a = A.afterFor(felt({ accident: accident(kind) }), 2, {});
    const shut = A.closedRoom(a, day);
    const home = { mabel: "parlor", jordan: "parlor", marcus: "engineering", priya: day === 1 ? "engineering" : "reactor", tommy: "maintenance", elena: "gate", holt: "control" };
    const moved = A.movedPeople(a, day, (id) => home[id]);
    for (const id of Object.keys(home)) assert.notEqual(moved[id]?.room ?? home[id], shut ?? "-", `${kind} day ${day}: ${id}`);
    assert.deepEqual(moved[A.HOST[kind].npc], A.HOST[kind].slot);
    const spots = Object.values(moved).map((m) => `${m.room}:${m.x},${m.y}`);
    assert.equal(new Set(spots).size, spots.length, `${kind}: two people on one spot`);
  }
});

test("the week's brief and jobs change, fit the page, and never send you to a bench behind the rope", () => {
  const ctx = (after, plant = "holt", standDown = false) => ({ week: 2, plant, standDown, kind: "pwr", after });
  const states = [
    ...KINDS.flatMap((k) => [{}, { "am:own:1": true }, { "am:dodge:1": true }, { "am:dodge:1": true, "am:own:2": true }].map((f) => A.afterFor(felt({ accident: accident(k) }), 2, f))),
    A.afterFor(felt({ accident: accident("spill", { event: "valve-14" }) }), 2, {}),
    A.afterFor(felt({ trip: { night: 2, at: 100, title: "x" } }), 2, {}),
    A.afterFor(felt({ saves: ["leak"], small: 1 }), 2, {}),
    A.afterFor(felt({}), 2, {}),
  ];
  for (const a of states) for (const day of W.WEEK) {
    const d = K.dayVariant(day, ctx(a));
    assert.ok(d.items.length <= 4, `${d.n}: ${d.items.length} items`);
    assert.ok(d.title.length <= 48, d.title);
    assert.equal(new Set(d.goals.map((g) => g.id)).size, d.goals.length);
    if (A.closedRoom(a, d.n) === "engineering") assert.ok(!d.goals.some((g) => g.label.includes("ΔT")), "no ΔT job behind the rope");
    if (d.n === 1) {
      assert.ok(!d.title.startsWith("Unit 1 held all weekend. Good"), "Monday knows what the nights did");
      assert.equal(d.goals[0].id, "mabel", "a Monday still starts with Mabel");
      const line = WD.fromTheNights(a);
      assert.ok(line === null || line.length <= 76, line);
    }
    if (a.accident && A.openOn(a, d.n)) assert.ok(d.goals.some((g) => g.id === "after"));
  }
  // The painted list is about 68 letters wide, and its small font has no accents.
  for (const set of [WD.SHUT_ITEM, WD.STILL_ITEM, WD.OPEN_ITEM]) for (const t of Object.values(set)) assert.ok(t.length <= 68 && /^[\x20-\x7e]*$/.test(t), t);
  for (const w of [...Object.values(WD.BRIEF), WD.BRIEF_YOURS, WD.BRIEF_TRIP, WD.BRIEF_SAVED, WD.BRIEF_QUIET]) assert.ok(w.holt.length <= 102, `${w.holt.length}: ${w.holt}`);
  // With nothing on the page, the week reads as it always did.
  assert.deepEqual(K.dayVariant(W.WEEK[0], ctx(null)), K.dayVariant(W.WEEK[0], ctx(undefined)));
  // A stand-down keeps Holt's own words, and still has the rope.
  const sd = K.dayVariant(W.WEEK[0], ctx(states[0], "holt", true));
  assert.match(sd.title, /Stand-down/);
  assert.ok(sd.goals.some((g) => g.id === "after"));
});

const talk = (npc, a, day, flags = {}) => {
  const s = { mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "x", text: "usual" }], day, trust: { [npc]: 40 }, flags };
  return { s, took: T.afterTalk(s, a) };
};

test("the person at the rope asks, and what you can say back is what your night really did", () => {
  for (const kind of KINDS) {
    const a = A.afterFor(felt({ accident: accident(kind) }), 2, {});
    const { s, took } = talk(A.HOST[kind].npc, a, 1);
    assert.ok(took);
    const last = s.dialogue.at(-1);
    assert.equal(last.choices.length, 2);
    assert.match(last.choices[0].label, /02:10/);
    assert.equal(last.choices[0].flag, "am:own:1");
    assert.ok(last.choices[0].trust > 0 && last.choices[1].trust < 0);
  }
  assert.match(WD.ownLabel(accident("leak", { looks: 0 })), /never opened/);
  assert.match(WD.ownLabel(accident("leak", { looks: 2 })), /didn't see it/);
  assert.match(WD.ownLabel(accident("spill", { event: "valve-14" })), /last Monday/);
});

test("everyone else has one thing to say about it, once", () => {
  for (const kind of KINDS) {
    const a = A.afterFor(felt({ accident: accident(kind) }), 2, {});
    for (const npc of Object.keys(WD.NAME)) {
      if (npc === A.HOST[kind].npc) continue;
      const flags = {};
      const one = talk(npc, a, 1, flags);
      assert.ok(one.took, `${kind} ${npc}`);
      assert.equal(one.s.dialogue.length, 2);
      assert.equal(one.s.dialogue[1].text, "usual", "what they'd have said anyway still follows");
      assert.equal(talk(npc, a, 1, flags).took, false);
    }
  }
});

test("good nights are felt too", () => {
  for (const kind of KINDS) {
    const a = A.afterFor(felt({ saves: [kind], small: 1 }), 2, {});
    assert.ok(talk(WD.SAVED[kind].npc, a, 1).took);
  }
  assert.ok(talk("mabel", A.afterFor(felt({}), 2, {}), 1).took);
  assert.ok(talk("elena", A.afterFor(felt({ trip: { night: 2, at: 1, title: "x" } }), 2, {}), 1).took);
});

test("the rest of the rotation remembers: a roped camera, a slower Jordan, or no Jordan", () => {
  for (const site of SITES) for (const camera of ["aux", "yard", "core", "pzr"]) for (const no of [2, 3, 4]) for (let k = 0; k < 20; k++) {
    const n = N.newNight(site, no, undefined, k, { closed: camera, walk: 25, alone: false });
    assert.ok(n.events.length >= n.plan.starts.length - 1, `${site} ${no} ${camera}: ${n.events.length}`);
    assert.ok(!n.events.some((e) => e.def.camera === camera));
    assert.ok(!n.oddities.some((o) => o.def.camera === camera));
    assert.ok(!n.rounds.some((r) => r.camera === camera));
    assert.ok(!n.events.some((e) => e.chained) || n.events.some((e) => e.def.camera === "yard"));
  }
  const l = { ...felt({ accident: accident("spill") }), felt: undefined };
  assert.deepEqual(A.nightEffects(l, 1, 15), { closed: "aux", walk: 25, alone: false });
  const e = { ...felt({ accident: accident("exposure", { stood: 4 }) }), felt: undefined };
  assert.equal(A.nightEffects(e, 1, 15).alone, true);
  assert.equal(A.nightEffects({ ...e, stood: 5 }, 1, 15).alone, false, "only the very next night");
  assert.deepEqual(A.nightEffects(l, 2, 15), { closed: null, walk: 15, alone: false });
  const off = N.newNight("pwr", 2, 9, 0, { closed: null, walk: 15, alone: true });
  off.minute = 200;
  assert.equal(N.sendJordan(off), false);
  assert.ok(!N.radioLog(off).some((x) => x.who === "jordan"));
  const roped = N.newNight("pwr", 2, 9, 0, { closed: "aux", walk: 25, alone: false });
  roped.camera = "aux";
  N.report(roped, "barrier");
  assert.equal(roped.falseReports, 0, "calling a roped place is not a false report");
});

test("the grade weighs a miss by how bad it was, and the turnover's sum is the grade", () => {
  const g = (ids) => N.grade(run(night("pwr", 3, ids)));
  assert.deepEqual(g([["pool-fme", 20]]), { points: 90, letter: "B" });
  assert.deepEqual(g([["boots", 20]]), { points: 80, letter: "C" });
  assert.deepEqual(g([["radwaste-leak", 20]]), { points: 70, letter: "C" });
  assert.equal(g([["radwaste-leak", 20], ["pool-fme", 60]]).letter, "D");
  assert.equal(g([["rcp-seal", 20]]).letter, "F");
  const n = run(night("pwr", 3, [["pool-fme", 20], ["radwaste-leak", 40]]));
  assert.equal(100 + N.gradeSum(n).reduce((s, r) => s + r.points, 0), N.grade(n).points);
});

test("the turnover says what gets out, what was held, and what the day crew just fixes", () => {
  const n = run(night("pwr", 3, [["radwaste-leak", 20], ["boots", 60]]));
  const rows = L.leftRows(n, null, false, 3);
  assert.equal(rows[0].kind, "accident");
  assert.match(rows[0].text, /won't undo it/);
  assert.ok(rows.some((r) => /one thing you missed/.test(r.text)));
  const before = { ...felt({ accident: accident("leak") }), felt: undefined };
  assert.equal(L.leftRows(n, before, true, 3)[0].text, WD.FOLDED);
  const quiet = run(night("pwr", 3, []));
  assert.deepEqual(L.leftRows(quiet, null, true, 3).map((r) => r.kind), ["none"]);
});

test("the card before a night says exactly what the week put on it", () => {
  const base = { residue: { valve: "open", tag: "open", dose: "open", log: "open" }, maintDone: true, shuffleDone: false, ended: "a" };
  for (const night of [1, 2, 3, 4]) for (const key of ["valve", "tag", "dose", "log"]) for (const how of ["hid", "caught"]) {
    const s = { ...base, residue: { ...base.residue, [key]: how } };
    const seed = CO.carryover(s, night);
    const real = seed.extras.length > 0 || seed.pin.length > 0 || seed.dose || seed.curt || seed.tag || seed.radios.length > 0;
    assert.equal(HO.handoverRows(s, night, null).length > 0, real, `night ${night} ${key} ${how}`);
  }
  assert.equal(HO.handoverRows(base, 2, null).length, 0);
  assert.equal(HO.handoverRows({ ...base, maintDone: false }, 2, null).length, 1);
});

test("the lines keep the house rules", () => {
  const texts = [];
  const walk = (v) => {
    if (typeof v === "string") texts.push(v);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(Object.fromEntries(Object.entries(WD).filter(([, v]) => typeof v !== "function")));
  for (const kind of KINDS) for (const again of [false, true]) walk(WD.ropeLines(accident(kind), 1, again));
  for (const t of texts) {
    assert.ok(!t.includes("!"), t);
    assert.ok(!/[—–]/.test(t), t);
    assert.ok(t.length <= 170, `${t.length}: ${t}`);
  }
});
