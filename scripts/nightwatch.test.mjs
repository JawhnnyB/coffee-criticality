import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["nightwatch/model.ts", "nightwatch/turnover.ts", "nightwatch/carryover.ts", "nightwatch/monitor.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);
const SITES = ["pwr", "bwr", "pebble", "msr"];

const event = (site, id) => W.siteWatch(site).events.find((e) => e.id === id);
const live = (def, start, more = {}) => ({ def: W.timed(def, 60), start, caughtAt: null, early: false, doneAt: null, ...more });
/** A night with only these problems, and nothing strange. */
const nightOf = (site, events, night = 2) => Object.assign(W.newNight(site, night), { events, oddities: [] });
const dawn = (n) => Object.assign(n, { over: { why: "dawn", at: 360 }, minute: 360 });

test("every site: eight cameras, a quiet board at rest, every problem on a real camera with its words", () => {
  for (const site of SITES) {
    const w = W.siteWatch(site);
    assert.equal(w.cameras.length, 8, site);
    for (let m = 0; m < 360; m += 7) assert.deepEqual(W.alarms({ ...nightOf(site, []), minute: m }), [], `${site} at ${m}`);
    assert.ok(w.events.length >= 22, `${site} has ${w.events.length} problems`);
    // The owner, 23 December 2026: "The jelly fish problem should leave." The plant is on a lake.
    assert.doesNotMatch(JSON.stringify(w), /jelly/i);
    assert.equal(new Set(w.events.map((e) => e.id)).size, w.events.length);
    for (const e of w.events) {
      assert.ok(w.cameras.some((c) => c.id === e.camera), e.id);
      for (const id of Object.keys(e.effect)) assert.ok(w.metrics.some((m) => m.id === id), `${site} ${e.id} reads ${id}`);
      assert.ok(e.accept.length && e.accept.every((c) => W.CATEGORIES.includes(c)), e.id);
      for (const text of [e.look, e.why, e.log, e.title]) assert.ok(text.length > 5 && text.length < 160 && !text.includes("!"), `${e.id}: ${text}`);
      assert.ok(/^[a-z]/.test(e.look) && !e.look.endsWith("."), `${e.id} look finishes "I see ..."`);
    }
    for (const call of W.CATEGORIES) if (site === "pwr") assert.ok(w.events.some((e) => e.accept[0] === call), call);
  }
});

test("the five calls are safety functions, and the board is grouped by them", () => {
  assert.deepEqual(W.CATEGORIES.map((c) => W.CATEGORY_LABEL[c]), ["Reactivity control", "Heat removal", "Radiation barrier", "Electrical power", "Foreign material"]);
  for (const site of SITES) for (const m of W.siteWatch(site).metrics) assert.ok(["reactivity", "heat", "barrier", "power"].includes(m.group), m.id);
});

test("a board problem lights a window under a call that is right, in time to act; a camera-only one lights nothing", () => {
  for (const site of SITES) {
    const w = W.siteWatch(site);
    for (const def of w.events) {
      const n = nightOf(site, [live(def, 0)]);
      n.minute = n.events[0].def.develop;
      const lit = W.alarms(n);
      if (W.isBlind(def)) assert.deepEqual(lit, [], def.id);
      else {
        assert.ok(lit.some((id) => id in def.effect && def.accept.includes(w.metrics.find((m) => m.id === id).group)), `${site} ${def.id} lights ${lit}`);
        // Even on the shortest endless night there are twelve minutes from the first alarm.
        const tight = nightOf(site, [{ ...live(def, 0), def: W.timed(def, 28) }]);
        tight.minute = tight.events[0].def.escalate - 12;
        assert.ok(W.onBoard(tight, tight.events[0]), `${site} ${def.id} alarms too late`);
      }
    }
  }
});

test("a deal: the planned count, one problem to a camera, one faint limit, and nothing strange on a camera with a problem", () => {
  for (const site of SITES)
    for (let night = 1; night <= 8; night++)
      for (let k = 0; k < 60; k++) {
        const n = W.newNight(site, night, undefined, k);
        assert.equal(n.events.length, n.plan.starts.length);
        assert.equal(new Set(n.events.map((e) => e.def.camera)).size, n.events.length, `${site} ${night} ${k}`);
        assert.equal(n.events.filter((e) => W.isBlind(e.def)).length, n.plan.blind);
        assert.ok(n.events.every((e) => e.def.level <= n.plan.level));
        for (const o of n.oddities) assert.ok(!n.events.some((e) => e.def.camera === o.def.camera && o.start < e.start + e.def.escalate && o.end > e.start));
      }
  assert.deepEqual(W.NIGHTS.map((x) => x.starts.length), [2, 3, 4, 5]);
  for (const site of SITES)
    for (let night = 2; night <= 6; night++)
      for (let k = 0; k < 30; k++) assert.ok(W.newNight(site, night, undefined, k).events.some((e) => ["core", "pzr", "steamline"].includes(e.def.camera)), `${site} ${night}: nothing of its own`);
});

test("bug 10: the same seed is the same night, a night stood again is a new one, and no two plants share a night", () => {
  const key = (n) => n.events.map((e) => `${e.def.id}@${e.start}`).join();
  assert.equal(key(W.newNight("pwr", 3)), key(W.newNight("pwr", 3)));
  assert.notEqual(key(W.newNight("pwr", 3, undefined, 0)), key(W.newNight("pwr", 3, undefined, 1)));
  for (let night = 1; night <= 4; night++) assert.equal(new Set(SITES.map((x) => W.seedFor(x, night))).size, 4);
  assert.notDeepEqual(W.newNight("pwr", 3).events.map((e) => e.start), W.newNight("bwr", 3).events.map((e) => e.start));
  const flags = {};
  for (let k = 1; k <= 3; k++) {
    const n = nightOf("pwr", []);
    n.over = { why: "trip", at: 90 };
    W.recordNight(flags, n, 2, false);
    assert.equal(W.attemptsOf(flags, 2), k);
  }
  W.recordNight(flags, dawn(nightOf("pwr", [])), 2, true);
  assert.equal(W.attemptsOf(flags, 2), 3, "a replay is not an attempt");
});

test("the right call on the right camera catches it, early if before the alarm, and the readings recover", () => {
  const n = nightOf("pwr", [live(event("pwr", "rcp-seal"), 10)]);
  W.tick(n, 14);
  assert.deepEqual(W.alarms(n), []);
  n.camera = "core";
  const r = W.report(n, "barrier");
  assert.equal(r.ok, true);
  assert.equal(r.early, true);
  W.tick(n, 9);
  assert.equal(W.development(n.events[0], n.minute), 0);
  for (let m = 0; m < 400 && !n.over; m++) W.tick(n, 1);
  assert.equal(n.over.why, "dawn");
});

test("the right camera with the wrong call is not a false report: you hear what is there, and lose only the early catch", () => {
  const n = nightOf("pwr", [live(event("pwr", "rcp-seal"), 10)]);
  n.minute = 14;
  n.camera = "core";
  assert.deepEqual(W.report(n, "power"), { ok: false, reason: "wrong-call" });
  assert.equal(n.falseReports, 0);
  assert.ok(n.said.at(-1).text.includes(event("pwr", "rcp-seal").look));
  const r = W.report(n, "barrier");
  assert.equal(r.ok, true);
  assert.equal(r.early, false);
});

test("bug 2: when two problems do share a camera, the right call on either one is right", () => {
  const n = nightOf("pwr", [live(event("pwr", "pool-fme"), 10), live(event("pwr", "pool-level"), 12)]);
  n.minute = 30;
  n.camera = "pool";
  assert.equal(W.report(n, "barrier").event.def.id, "pool-level");
  assert.equal(W.report(n, "foreign").event.def.id, "pool-fme");
  assert.equal(n.falseReports, 0);
});

test("a safe camera is a false report, a camera just handled is not, and three send you home", () => {
  const n = nightOf("pwr", [live(event("pwr", "pool-fme"), 10)]);
  n.minute = 12;
  n.camera = "pool";
  assert.equal(W.report(n, "foreign").ok, true);
  assert.equal(W.report(n, "heat").reason, "logged");
  n.minute = 40;
  for (let k = 1; k <= 3; k++) {
    assert.equal(W.report(n, "heat").reason, "nothing");
    assert.equal(n.falseReports, k);
  }
  assert.equal(n.over.why, "relieved");
  assert.equal(W.grade(n).letter, "F");
});

test("Jordan is always right, takes fifteen minutes, and goes one place at a time", () => {
  const n = nightOf("pwr", [live(event("pwr", "lhra-door"), 5)]);
  n.oddities = [{ def: n.watch.oddities.find((o) => o.id === "deer"), start: 0, end: 200 }];
  n.minute = 10;
  assert.equal(W.sendJordan(n, "aux"), true);
  assert.equal(W.sendJordan(n, "yard"), false);
  W.tick(n, 14);
  assert.equal(n.events[0].caughtAt, null);
  W.tick(n, 1.5);
  assert.equal(n.events[0].by, "jordan");
  assert.ok(W.visualsOn(n, "aux").some((v) => v.startsWith("rover:")), "and the camera shows him there");
  W.sendJordan(n, "yard");
  W.tick(n, 15.5);
  assert.ok(n.said.at(-1).text.includes("deer"));
  W.sendJordan(n, "core");
  assert.ok(n.said.at(-1).text.includes("panel at the door"), "nobody walks into containment at power");
  assert.equal(n.falseReports, 0);
});

test("the hardest night is the second or the third, never the last, and no night week is longer than four", () => {
  assert.equal(W.NIGHTS_A_WEEK, 4);
  for (let week = 1; week <= 10; week++) {
    const nights = W.weekOfNights(week);
    assert.equal(nights.length, 4);
    const hard = W.hardestNight(week);
    assert.ok(hard === 2 || hard === 3);
    nights.forEach((p, i) => {
      assert.equal(W.nightPlan(i + 1, week), p);
      if (i + 1 === hard) return;
      // More to find, and less time for each, than on any other night of the week.
      assert.ok(p.starts.length < nights[hard - 1].starts.length && p.window > nights[hard - 1].window, `week ${week} night ${i + 1}`);
    });
    for (const site of SITES) for (let night = 1; night <= 4; night++) assert.equal(W.newNight(site, night, undefined, 1, undefined, { week, reserve: [] }).lastNight, 4);
  }
  assert.deepEqual([1, 2, 3, 4].map((w) => W.hardestNight(w)), [3, 2, 3, 2]);
  assert.equal(W.weekOfNights(1)[2].starts.length, 4, "your first hard night is a gentler one");
});

test("the hardest night: the grid problem takes a feed pump with it, unless it is called first", () => {
  const hard = (site) => W.newNight(site, 3, undefined, 0, undefined, { week: 3, reserve: [] });
  for (const site of SITES) {
    const n = hard(site);
    const grid = n.events.find((e) => e.def.camera === "yard");
    const pump = n.events.find((e) => e.chained);
    assert.equal(pump.def.id, "feed-pump");
    assert.equal(grid.start, 200);
    const left = hard(site);
    left.minute = pump.start + 5;
    assert.ok(W.isLive(left, left.events.find((e) => e.chained)));
    n.minute = grid.start + 2;
    n.camera = "yard";
    assert.equal(W.report(n, "power").ok, true);
    assert.equal(pump.prevented, true);
    n.minute = pump.start + 20;
    assert.equal(W.liveOn(n, "turbine"), null);
    assert.ok(W.turnoverRows(dawn(n)).some((r) => r.prevented));
  }
  const other = nightOf("pwr", [live(event("pwr", "bus-lost"), 10), live(event("pwr", "feed-pump"), 90, { chained: true })]);
  other.minute = 15;
  other.camera = "aux";
  W.report(other, "power");
  assert.ok(!other.events[1].prevented, "only the switchyard saves the pump");
});

test("a trip problem nobody calls ends the night; Elena warns first", () => {
  const n = nightOf("pwr", [live(event("pwr", "feed-pump"), 10)]);
  for (let m = 0; m < 200 && !n.over; m++) W.tick(n, 1);
  assert.equal(n.over.why, "trip");
  assert.equal(n.over.at, 70);
  assert.equal(W.readings(n).power, 0);
  const warned = n.said.find((l) => l.who === "elena");
  assert.ok(warned && warned.at < 55);
  assert.deepEqual(W.grade(n), { points: 0, letter: "F" });
});

test("a tripped feed pump runs the plant back, and low power alone is not an alarm", () => {
  for (const site of SITES) {
    const n = nightOf(site, [live(event(site, "feed-pump"), 0)]);
    n.minute = 40;
    assert.ok(W.readings(n).power < 70);
    assert.ok(!W.alarms(n).includes("power"));
    assert.ok(W.alarms(n).includes("feed"));
  }
});

test("coffee has no limit, only a wait: a cup gives sixty, the next pot takes 75 minutes, and the tablet drops when you run dry", () => {
  const n = nightOf("pwr", []);
  assert.equal(W.setTablet(n, true), true);
  while (n.coffee > 0) W.tick(n, 1);
  assert.equal(n.tablet, false);
  assert.equal(W.setTablet(n, true), false);
  let cups = 0;
  while (!n.over) {
    if (W.brew(n)) {
      cups += 1;
      assert.equal(W.setTablet(n, true), false, "hands full");
      const at = n.minute;
      W.tick(n, 4);
      assert.ok(n.coffee >= 60);
      assert.equal(n.nextPot, at + 75);
    }
    W.tick(n, 1);
  }
  assert.ok(cups >= 4, `${cups} cups`);
});

test("the emergency can: once, only from 04:00, and it fills you up at once", () => {
  const n = nightOf("pwr", []);
  n.coffee = 0;
  n.minute = 239;
  assert.equal(W.drinkCan(n), false);
  n.minute = 240;
  assert.equal(W.drinkCan(n), true);
  assert.equal(n.coffee, 100);
  assert.equal(W.drinkCan(n), false);
});

test("an 8× clock covers the same night as 1×", () => {
  const run = (speed) => {
    const n = nightOf("pwr", [live(event("pwr", "sg-packing"), 0)]);
    n.tablet = true;
    n.camera = "steamline";
    for (let i = 0; i < 480 / speed; i++) W.tick(n, W.gameMinutes(0.125, speed));
    return n;
  };
  const a = run(1);
  const b = run(8);
  assert.ok(Math.abs(a.minute - b.minute) < 1e-6 && Math.abs(a.coffee - b.coffee) < 1.7);
  assert.equal(a.findings, b.findings);
});

test("grades: a miss is 20, a false report 8, and an A needs one catch before the board", () => {
  const done = (early, late, missed, falseReports) => {
    const def = event("pwr", "porv");
    const n = dawn(nightOf("pwr", []));
    n.events = [
      ...Array.from({ length: early }, () => live(def, 10, { caughtAt: 12, early: true })),
      ...Array.from({ length: late }, () => live(def, 10, { caughtAt: 50 })),
      ...Array.from({ length: missed }, () => live(def, 10, { doneAt: 70 })),
    ];
    n.falseReports = falseReports;
    return W.grade(n).letter;
  };
  assert.equal(done(1, 1, 0, 0), "A");
  assert.equal(done(0, 2, 0, 0), "B", "all of them after the alarm");
  assert.equal(done(2, 0, 0, 1), "B");
  assert.equal(done(3, 0, 1, 0), "C");
  assert.equal(done(3, 0, 2, 0), "D");
  assert.equal(done(1, 0, 3, 0), "F");
});

test("bug 7: Elena never says what the log does not", () => {
  const say = (letter, facts, why = "dawn") => W.elenaLine(letter, false, why, { early: 1, missed: 0, falseReports: 0, ...facts });
  assert.ok(!say("B", { falseReports: 1 }).includes("clean log"));
  assert.ok(say("B", { early: 0 }).includes("before the board knows"));
  assert.ok(!say("C", { falseReports: 2 }).includes("What you missed"));
  assert.ok(say("C", { missed: 1 }).includes("What you missed"));
  assert.ok(say("A", {}).includes("before the board did"));
  assert.ok(!say("F", {}, "relieved").includes("won't count"));
  for (const l of ["A", "B", "C", "D", "F"]) for (const curt of [true, false]) assert.ok(!W.elenaLine(l, curt, "dawn", { early: 0, missed: 0, falseReports: 2 }).includes("!"));
});

test("bug 5: the turnover pictures a missed problem fully in view, not at the minute it began", () => {
  const n = nightOf("pwr", [live(event("pwr", "feed-pump"), 10, { doneAt: 70 }), live(event("pwr", "lhra-door"), 300)]);
  n.over = { why: "trip", at: 70 };
  n.minute = 70;
  const rows = W.turnoverRows(n);
  assert.equal(rows.length, 1, "what had not begun is not on the sheet");
  assert.equal(rows[0].picture, "f-pump");
  assert.equal(rows[0].call, "Heat removal");
  assert.ok(rows[0].look && rows[0].why);
});

test("bug 6: lowering the tablet ends a look, and a look already going when it began counts", () => {
  const n = nightOf("pwr", []);
  n.camera = "pool";
  const watch = (m) => {
    W.setTablet(n, true);
    W.tick(n, m);
    W.setTablet(n, false);
    W.tick(n, 2);
  };
  watch(5);
  watch(5);
  assert.equal(n.gaze.length, 2);
  assert.equal(W.looksAfter(n, "pool", 0), 2);
  assert.equal(W.looksAfter(n, "pool", 3), 2, "the first look was still going at minute 3");
  assert.equal(W.looksAfter(n, "pool", 6), 1);
  assert.equal(W.looksAfter(n, "yard", 0), 0);
});

test("bug 8: every harmless thing has a name, and one you called in is not praised", () => {
  for (const site of SITES) for (const o of W.siteWatch(site).oddities) assert.ok(o.name && o.say && !o.say.includes("!"), o.id);
  const n = nightOf("pwr", []);
  n.oddities = [{ def: n.watch.oddities.find((o) => o.id === "gull"), start: 0, end: 60 }];
  n.minute = 10;
  n.camera = "intake";
  assert.deepEqual(W.oddityNotes(n), ["You left the gull alone. Good."]);
  assert.equal(W.report(n, "heat").reason, "nothing");
  assert.deepEqual(W.oddityNotes(n), ["You called in the gull. It was only the gull."]);
});

test("bug 9: the radio reads in order, whoever is talking", () => {
  for (const voice of ["plain", "warm", "terse"]) {
    const n = W.newNight("pwr", 1);
    n.voice = voice;
    n.carriedRadio = [{ at: 130, who: "jordan", text: "Later." }, { at: 5, who: "elena", text: "Sooner." }];
    n.camera = "yard";
    n.minute = 30;
    W.report(n, "heat");
    n.minute = 359;
    const at = W.radioLog(n).map((l) => l.at);
    assert.deepEqual(at, [...at].sort((a, b) => a - b), voice);
    assert.ok(W.radio(n)[0].startsWith("00:00 Control:"));
  }
});

test("bug 12: a problem that runs its course at night is not found by the day shift until six", () => {
  const n = nightOf("pwr", [live(event("pwr", "boots"), 5)]);
  for (let m = 0; m < 110; m++) W.tick(n, 1);
  assert.equal(n.findings, 1);
  assert.ok(!n.log.join().includes("day shift"));
  assert.ok(n.log.at(-1).includes("never called"));
  n.over = { why: "trip", at: 111 };
  assert.ok(!W.turnoverRows(n)[0].how.includes("six"));
  assert.ok(W.turnoverRows(dawn(n))[0].how.includes("at six"));
  // The radiation door is different when it is week 4's pair: Jordan finds that one himself (aftermath/pairs.ts).
  const d = nightOf("pwr", [{ ...live(event("pwr", "lhra-door"), 5), spill: true }]);
  for (let m = 0; m < 110; m++) W.tick(d, 1);
  assert.ok(W.turnoverRows(dawn(d))[0].how.includes("Jordan"));
});

test("leaving the watch is an F, and anything open is a miss", () => {
  const n = nightOf("pwr", [live(event("pwr", "porv"), 10), live(event("pwr", "pool-fme"), 200)]);
  n.minute = 40;
  W.relieve(n);
  assert.equal(n.events[0].doneAt, 40);
  assert.equal(n.events[1].doneAt, null);
  const flags = {};
  const g = W.recordNight(flags, n, 1, false);
  assert.deepEqual([g.letter, g.done, g.trust], ["F", false, -2]);
  assert.equal(flags["night:1:done"], undefined);
  assert.equal(W.openerLine(2, true), "Night 2, again. Elena wants it stood properly.");
});

test("a grade is kept once, and a replay moves nothing", () => {
  const flags = {};
  const n = dawn(nightOf("pwr", [live(event("pwr", "porv"), 10, { caughtAt: 12, early: true })]));
  const a = W.recordNight(flags, n, 1, false);
  assert.deepEqual([a.letter, a.trust, flags["night:1:done"], flags["night:1:grade:A"]], ["A", 3, true, true]);
  assert.equal(W.recordNight(flags, n, 1, true).trust, 0);
});

test("a pending seed is used for one night only", () => {
  W.setNextNightSeed(99);
  assert.equal(W.newNight("pwr", 1).seed, 99);
  assert.equal(W.newNight("pwr", 1).seed, W.seedFor("pwr", 1));
});

test("Jordan walks two rounds, only where people go, one place at a time; the supervisor arrives before six", () => {
  for (const site of SITES) {
    const n = nightOf(site, []);
    assert.ok(n.rounds.length >= 10, site);
    for (const rd of n.rounds) assert.ok(!n.watch.cameras.find((c) => c.id === rd.camera).sealed);
    for (let k = 1; k < n.rounds.length; k++) assert.ok(n.rounds[k].start >= n.rounds[k - 1].end);
    const rd = n.rounds[0];
    n.minute = rd.start + 1;
    assert.ok(W.visualsOn(n, rd.camera).some((v) => v.startsWith("rover:")));
    n.minute = W.VAN_AT + 3;
    assert.ok(W.visualsOn(n, "yard").some((v) => v.startsWith("van:")));
  }
});

test("the passive monitor alarms on a trip and on high ΔT, never on plain low power", () => {
  const run = (o) => ({ powerPct: 100, flowPct: 100, rodsWithdrawnPct: 80, scram: false, history: [{ t: 0, dT: 30, inBand: true, k: 1 }], ...o });
  assert.equal(W.monitorAlarm("pwr", run({}), 600), false);
  assert.equal(W.monitorAlarm("pwr", run({ powerPct: 40, flowPct: 50 }), 600), false, "40% power: ΔT below the band is normal, not an alarm");
  const trip = W.monitorState("pwr", run({ scram: true }), 600);
  assert.ok(trip.tripped && trip.alarms.includes("trip"));
  assert.equal(trip.values.find((x) => x.m.id === "power").v, 0);
  const hot = W.monitorState("pwr", run({ powerPct: 100, flowPct: 55 }), 600);
  assert.ok(hot.alarms.includes("dT"), "full power on 55% flow: ΔT above the band");
  assert.ok(hot.values.find((x) => x.m.id === "hot").v > hot.values.find((x) => x.m.id === "cold").v);
  assert.equal(W.shiftAt(23 * 60), "Night");
  assert.equal(W.shiftAt(7 * 60), "Day");
  assert.equal(W.shiftAt(15 * 60), "Swing");
});
