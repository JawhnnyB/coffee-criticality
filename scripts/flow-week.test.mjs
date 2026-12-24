/** Tuesday to Friday on the flow (docs/GAME-FLOW.md): the rules in flow/model.ts, the words in flow/days.ts, the nights after. */
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-week-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
writeFileSync(join(dir, "in.ts"), `export * as M from ${g("flow/model.ts")};
export * as D from ${g("flow/days.ts")};
export * as W from ${g("flow/world.ts")};
export * as C from ${g("content.ts")};
export * as K from ${g("floorCulture.ts")};
export * as H from ${g("nightwatch/handover.ts")};
export * as N from ${g("nightwatch/model.ts")};
export * as Y from ${g("nightwatch/carryover.ts")};`);
const out = join(dir, "week.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const { M, D, W, C, K, H, N, Y } = await import(out);

const OPEN = { valve: "open", tag: "open", dose: "open", log: "open" };
const shift = (day, keys = [], more = {}) => ({ day, room: "cafe", incidentResolved: false, shuffleDone: false, residue: { ...OPEN }, ...more, flags: { [M.F.on]: true, ...Object.fromEntries(keys.map((k) => [M.dk(day, k), true])), ...(more.flags ?? {}) } });
const looks = (day) => M.DAY_STOPS[day].map((d) => `look:${d.id}`);

test("Tuesday to Thursday go coffee, brief, rounds, call, job, dusk", () => {
  for (const day of [2, 3, 4]) {
    const key = M.RESIDUE[day];
    assert.equal(M.beatOf(shift(day)), "coffee");
    assert.equal(M.beatOf(shift(day, ["cup"])), "brief");
    assert.equal(M.beatOf(shift(day, ["cup", "brief"])), "rounds");
    assert.equal(M.beatOf(shift(day, ["cup", "brief", ...looks(day)])), "rounds", "looking at all three is not finding it");
    const found = ["cup", "brief", ...looks(day), "match"];
    assert.equal(M.beatOf(shift(day, found)), "call");
    assert.equal(M.beatOf(shift(day, found, { incidentResolved: true, residue: { ...OPEN, [key]: "caught" } })), "job");
    assert.equal(M.beatOf(shift(day, [...found, "job"], { incidentResolved: true, residue: { ...OPEN, [key]: "caught" } })), "dusk");
    assert.equal(M.beatOf(shift(day, found, { incidentResolved: true, residue: { ...OPEN, [key]: "hid" } })), "dusk", "leaving it skips the job");
  }
});

test("Friday goes coffee, brief, the door, your design, the core, dusk", () => {
  assert.deepEqual([[], ["cup"], ["cup", "brief"], ["cup", "brief", "door"], ["cup", "brief", "door", "inside"], ["cup", "brief", "door", "inside", "design"]].map((k) => M.beatOf(shift(5, k))), ["coffee", "brief", "rounds", "rounds", "call", "job"]);
  assert.equal(M.beatOf(shift(5, ["cup", "brief", "door", "inside", "design"], { shuffleDone: true })), "dusk");
  assert.equal(M.beatName("rounds", 5), "The door");
  assert.equal(M.beatName("rounds", 4), "Rounds");
});

test("one day never reads another day's flags", () => {
  const all = [...looks(2), "cup", "brief", "match", "job"].map((k) => M.dk(2, k));
  assert.equal(M.beatOf({ ...shift(3), flags: Object.fromEntries(all.map((k) => [k, true])) }), "coffee");
});

test("your badge opens one more place a day, and the reactor hall only when Priya says so", () => {
  const shut = (day, keys) => M.lockedDoors(shift(day, keys)).map((l) => `${l.room}>${l.to}`).sort();
  const hall = ["breakroom>reactor", "control>reactor", "maintenance>reactor"];
  assert.deepEqual(shut(2), ["cafe>parlor", "corridor>breakroom", ...hall].sort());
  assert.deepEqual(shut(3), ["cafe>parlor", "corridor>breakroom", ...hall].sort());
  assert.deepEqual(shut(4), ["cafe>parlor", ...hall].sort());
  assert.deepEqual(shut(5), ["cafe>parlor", ...hall].sort());
  assert.deepEqual(shut(5, ["door"]), ["cafe>parlor"]);
  for (const day of [2, 3, 4, 5]) for (const l of M.lockedDoors(shift(day))) {
    assert.ok(C.ROOMS[l.room].doors.some((d) => d.to === l.to), `${l.room}>${l.to} is a real door`);
    assert.ok(M.lockLine(l.to, day).length > 5);
  }
});

test("every stop is something you can stand at in that room", () => {
  for (const day of [2, 3, 4]) {
    W.setThings({ bench: day < 4, hallDesk: false });
    for (const d of M.DAY_STOPS[day]) assert.ok(C.ROOMS[d.room].interacts.some((i) => i.id === d.near), `${day} ${d.id}`);
  }
  W.setThings({ bench: false, hallDesk: true });
  assert.ok(C.ROOMS.reactor.interacts.some((i) => i.id === "shuffle"), "on Friday the core desk is beside the vessel");
  assert.ok(!C.ROOMS.engineering.interacts.some((i) => i.id === "shuffle"));
  W.setThings({ bench: false, hallDesk: false });
  assert.ok(C.ROOMS.engineering.interacts.some((i) => i.id === "shuffle"), "and back in Engineering after");
  assert.ok(!C.ROOMS.maintenance.interacts.some((i) => i.id.startsWith("flow-")));
});

test("the notebook always knows the way from any room", () => {
  const rooms = ["cafe", "gate", "corridor", "control", "engineering", "maintenance", "breakroom"];
  for (const from of rooms) for (const to of rooms) assert.equal(M.wayToRoom(from, to) === "", from === to, `${from} to ${to}`);
  for (const day of [2, 3, 4, 5]) for (const room of rooms) for (const keys of [[], ["cup"], ["cup", "brief"], ["cup", "brief", "inside"]]) assert.ok(M.notebookLine({ ...shift(day, keys), room }).length > 8);
});

const talk = (day) => [...Object.values(D.BEAT[day]).flatMap((b) => [b.title, ...b.exchanges.map((e) => e.line)]), ...Object.values(D.SMALL[day]).map((l) => l.text)];
test("rule 1: nobody names the problem before you have looked", () => {
  const names = { 2: /in service|2A|\btags?\b|card/i, 3: /40|forty|micro|milli|unit|sticker/i, 4: /blank|initial|signed?\b|03:00|at three/i, 5: /^$/ };
  for (const day of [2, 3, 4, 5]) for (const t of talk(day)) if (!/four words out loud|Isolate\. Lock\. Tag\. Try/.test(t)) assert.doesNotMatch(t, names[day], `day ${day}: ${t}`);
  for (const day of [2, 3, 4]) for (const room of ["cafe", "corridor"]) assert.doesNotMatch(M.notebookLine({ ...shift(day, ["cup", "brief"]), room }), names[day === 3 ? 2 : day]);
});

test("the two lists disagree on exactly one line, whichever way the coins fall", () => {
  for (const day of [2, 3, 4]) for (let seed = 0; seed < 8; seed++) {
    const { a, b, wrong } = D.dayLists(day, seed);
    assert.deepEqual(a.rows.map((r) => r.id), b.rows.map((r) => r.id));
    const off = a.rows.filter((r, i) => (day === 3 ? Number(r.value) / 1000 !== Number(b.rows[i].value) : r.value !== b.rows[i].value)).map((r) => r.id);
    assert.deepEqual(off, [wrong], `day ${day} seed ${seed}`);
  }
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => D.dayLists(3, i).a.rows.map((r) => r.id).join())).size, 6, "the lists change from one first week to the next");
});

test("the third look has one right answer, and says why", () => {
  for (const day of [2, 3, 4]) {
    const t = D.THIRD[day];
    assert.equal(t.parts.filter((p) => p.id === t.right).length, 1);
    assert.ok(t.yes.length > 20 && t.no.length > 10);
  }
});

test("rule 2: every call costs something, and it is paid that evening", () => {
  for (const day of [2, 3, 4]) {
    assert.deepEqual(D.NOTES[day].calls.map((c) => c.id), ["who", "holt", "leave"]);
    for (const c of D.NOTES[day].calls) assert.ok(c.gain.length > 10 && c.cost.length > 10);
    const who = M.DAY_WHO[day];
    assert.deepEqual(M.evenings("told", day).filter((e) => e.open).map((e) => e.id), [who]);
    assert.ok(M.evenings("wrote", day).every((e) => e.open === (e.id !== who)));
    assert.ok(M.evenings("left", day).every((e) => e.open));
    for (const call of ["told", "wrote", "left"]) for (const e of M.evenings(call, day)) if (e.open) assert.ok(D.laterEvening(day, e.id, call).length >= 1);
  }
});

test("rule 6: never more than four taps of talk between things to do", () => {
  for (const day of [2, 3, 4, 5]) for (const b of Object.values(D.BEAT[day])) assert.ok(b.exchanges.length <= 4, `${day} ${b.title}`);
  for (const day of [2, 3, 4]) for (const set of [D.TOLD, D.WROTE, D.LEFT]) assert.ok(set[day].length <= 4);
  assert.ok(D.DOOR.length <= 4 && D.SIGNED.length <= 4);
});

const strings = (v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
test("lines fit a phone, nobody uses a dash for a breath, and titles have no letters the title font lacks", () => {
  for (const t of strings(D)) {
    assert.doesNotMatch(t, /—|–/, t);
    assert.ok(t.length <= 190, `${t.length}: ${t}`);
  }
  const spoken = [...[2, 3, 4, 5].flatMap(talk), ...[2, 3, 4].flatMap((d) => [...D.TOLD[d], ...D.WROTE[d], ...D.LEFT[d]].map((l) => l.text)), ...strings([D.LOCKOUT, D.NIGHT, D.BENCH]).filter((t) => /^\w+: /.test(t))];
  for (const t of spoken) assert.ok(t.replace(/[“”]/g, "").length <= 125, `${t.length}: ${t}`);
  for (const day of [2, 3, 4, 5]) for (const b of Object.values(D.BEAT[day])) assert.match(b.title, /^[A-Za-z0-9 .,!?]+$/, b.title);
});

test("the night's slips are never dealt in order, and every early pick gets an answer", () => {
  const ids = D.NIGHT.slips.map((s) => s.id);
  assert.deepEqual([...D.NIGHT.slips].map((s) => s.time), [...D.NIGHT.slips].map((s) => s.time).sort());
  for (const id of ids) assert.ok(D.NIGHT.early[id]);
  assert.equal(D.NIGHT.gapPicks.filter((p) => p.id === D.NIGHT.gapRight).length, 1);
  assert.equal(D.NIGHT.signLines.filter((p) => p.id === D.NIGHT.signRight).length, 1);
});

test("told, written up or left: each moves the floor's k its own way, and an honest week reaches 1.00", () => {
  const week = (call, eve) => {
    const flags = {};
    for (const d of [1, 2, 3, 4]) {
      if (call !== "left") flags[d === 1 ? `choice:flow-${call}` : `choice:flow-${call}-${d}`] = true;
      if (eve && call !== "told") flags[d === 1 ? "choice:flow-eve-mabel" : `choice:flow-eve-mabel-${d}`] = true;
    }
    return M.floorK({ flags, reports: call === "wrote" ? 4 : 0, catches: call === "left" ? 0 : 4, hides: call === "left" ? 4 : 0 }).k;
  };
  assert.ok(week("told") >= 1, `told ${week("told")}`);
  assert.ok(week("wrote", true) >= 1, "written up, with evenings spent with people");
  assert.ok(week("wrote", false) < 1, "written up, and home alone every night");
  assert.equal(week("left"), 0.5);
  assert.equal(K.cultureOf({ flags: {}, reports: 0, catches: 0, hides: 4 }), "fear");
});

test("three write-ups pay for one repair, once, on Friday after the core", () => {
  const f = { [M.dk(1, "wrote")]: true, [M.dk(2, "wrote")]: true };
  assert.equal(M.repairDue({ day: 5, shuffleDone: true, flags: f }), false, "two is not three");
  f[M.dk(4, "wrote")] = true;
  assert.equal(M.repairDue({ day: 5, shuffleDone: true, flags: f }), true);
  assert.equal(M.repairDue({ day: 5, shuffleDone: false, flags: f }), false);
  assert.equal(M.repairDue({ day: 5, shuffleDone: true, flags: { ...f, "repair:coffee": true } }), false);
  assert.deepEqual(M.leftOver({ residue: { ...OPEN, dose: "hid" } }), ["dose"]);
  assert.equal(M.chalkMarks({ flags: {}, residue: { valve: "caught", tag: "caught", dose: "hid", log: "caught" } }), 4);
});

test("each repair does what it says on the nights", () => {
  const deal = (flags, night = 2) => { const n = N.newNight("pwr", night, 1234); Y.applyRepairs(n, flags); return n; };
  const pour = (n) => { n.minute = n.nextPot; assert.ok(N.brew(n)); return n.nextPot - n.minute; };
  assert.equal(pour(deal({})), N.COFFEE.brewEvery);
  assert.equal(pour(deal({ "repair:coffee": true })), N.COFFEE.secondPot);
  assert.ok(N.COFFEE.secondPot < N.COFFEE.brewEvery);
  const dim = deal({});
  dim.streak = 30;
  assert.equal(N.fatigueOf(dim), 1);
  const sharp = deal({ "repair:camera": true });
  sharp.streak = 30;
  assert.equal(N.fatigueOf(sharp), 0);
  for (const night of [1, 2, 3, 4]) {
    const n = deal({ "repair:rover": true }, night);
    const calls = n.carriedRadio.filter((r) => r.who === "rover");
    assert.equal(calls.length, 2, `night ${night}`);
    for (const r of calls) {
      assert.ok(r.at < N.NIGHT_MINUTES);
      assert.ok(n.events.some((e) => Math.round(e.start + 10) === r.at && r.text.startsWith(n.watch.cameras.find((c) => c.id === e.def.camera).name)), "the second rover only calls in what is really there");
    }
  }
  assert.equal(deal({}).carriedRadio.filter((r) => r.who === "rover").length, 0);
});

test("the card before a night says which repair was paid for, and nothing when there was none", () => {
  assert.equal(H.repairRow({}), null);
  for (const k of ["coffee", "rover", "camera"]) assert.equal(H.repairRow({ [`repair:${k}`]: true }).good, true);
  assert.equal(H.repairRow({ "repair:fixed": true }), null, "what was fixed has its own line");
});
