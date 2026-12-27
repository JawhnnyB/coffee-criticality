/** The flow of a shift (docs/GAME-FLOW.md): the rules in src/game/flow/model.ts and Monday's words. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-flow-"));
const entry = join(dir, "in.ts");
const src = join(root, "src/game");
writeFileSync(entry, `export * as M from ${JSON.stringify(join(src, "flow/model.ts"))};
export * as W from ${JSON.stringify(join(src, "flow/monday.ts"))};
export * as D from ${JSON.stringify(join(src, "flow/world.ts"))};
export * as C from ${JSON.stringify(join(src, "content.ts"))};
export * as S from ${JSON.stringify(join(src, "social.ts"))};
export * as L from ${JSON.stringify(join(src, "deskLock.ts"))};`);
const out = join(dir, "flow.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout || "esbuild failed");
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { M, W, D, C, L, S } = await import(out);
const { F } = M;

const shift = (flags = {}, more = {}) => ({ day: 1, room: "control", incidentResolved: false, residue: { valve: "open" }, flags: { [F.on]: true, ...flags }, ...more });
const upTo = (...keys) => Object.fromEntries(keys.map((k) => [F[k], true]));

test("a shift goes coffee, brief, rounds, call, job, dusk, and never back", () => {
  assert.equal(M.beatOf(shift()), "coffee");
  assert.equal(M.beatOf(shift(upTo("cup"))), "brief");
  assert.equal(M.beatOf(shift(upTo("cup", "elena", "holt"))), "rounds");
  const looked = upTo("cup", "elena", "holt", "board", "log", "valves", "match");
  assert.equal(M.beatOf(shift(upTo("cup", "elena", "holt", "board", "log", "valves"))), "rounds", "copying both lists is not finding it");
  assert.equal(M.beatOf(shift(looked)), "call");
  assert.equal(M.beatOf(shift(looked, { incidentResolved: true, residue: { valve: "caught" } })), "job");
  assert.equal(M.beatOf(shift({ ...looked, [F.job]: true }, { incidentResolved: true, residue: { valve: "caught" } })), "dusk");
  assert.equal(M.beatOf(shift(looked, { incidentResolved: true, residue: { valve: "hid" } })), "dusk", "leaving it skips the job");
});

test("all five days of a first week are on the flow, and nothing else is", () => {
  for (let day = 1; day <= 5; day++) assert.equal(M.flowOn({ ...shift(), day }), true);
  assert.equal(M.flowOn({ day: 1, flags: {} }), false, "a save from before the flow keeps the old days");
  assert.equal(M.flowOn({ day: 3, flags: {} }), false);
  assert.equal(M.flowOn(shift({ "rot:nights": true })), false);
  assert.equal(M.flowOn({ ...shift({ endingWalk: true }), day: 5 }), false);
});

test("rule 1: the notebook never names the problem before you have found it", () => {
  const steps = [shift(), shift(upTo("cup")), shift(upTo("cup", "elena", "holt")), shift(upTo("cup", "elena", "holt", "board")), shift(upTo("cup", "elena", "holt", "valves", "log"))];
  for (const s of steps) for (const room of ["cafe", "gate", "corridor", "control"]) assert.doesNotMatch(M.notebookLine({ ...s, room }), /14|open|closed|wrong|leak|steam/i);
  for (const t of [...W.MABEL_BEAT.exchanges, ...W.ELENA_BEAT.exchanges, ...W.HOLT_BEAT.exchanges]) assert.doesNotMatch(t.line, /14|valve/i);
});

test("the board and the log disagree on one line, and it is 14", () => {
  for (let seed = 0; seed < 8; seed++) {
    const { board, log, wrong } = M.lineup(seed);
    assert.equal(board.length, 6);
    assert.deepEqual(board.map((r) => r.id), log.map((r) => r.id), "line by line");
    const off = board.filter((r, i) => r.valve !== log[i].valve || r.state !== log[i].state);
    assert.deepEqual(off.map((r) => r.id), [wrong]);
    assert.deepEqual([board, log].map((l) => l.find((r) => r.id === "14")).map((r) => `${r.valve} ${r.state}`), ["14-B OPEN", "14-R CLOSED"]);
    const nums = board.map((r) => parseInt(r.valve, 10));
    assert.deepEqual(nums, [...nums].sort((a, b) => a - b), "in order");
  }
});

test("Mabel's wall has exactly one thing wrong, whichever it is", () => {
  const seen = new Set();
  for (let seed = 0; seed < 8; seed++) {
    const wrong = M.cafeWrong(seed);
    seen.add(wrong);
    const right = W.cafeParts(wrong).filter((p) => M.cafeRight(wrong, p.id)).map((p) => p.id);
    assert.deepEqual(right, wrong === "cake" ? ["sign", "cake"] : [wrong]);
  }
  assert.equal(seen.size, 3);
});

test("rule 2: every call costs something, and the choice changes the evening", () => {
  assert.equal(W.CALLS.length, 3);
  for (const c of W.CALLS) assert.ok(c.gain && c.cost);
  assert.deepEqual(M.evenings("told").filter((e) => e.open).map((e) => e.id), ["mabel"], "telling her costs the evening: you both end up at Mabel's counter");
  // A sunset with somebody you met that morning is a lot (the owner, 26 December 2026).
  assert.ok(!M.evenings("left").some((e) => e.id === "elena"), "Elena isn't an evening of her own on the first day");
  assert.ok(M.evenings("left", 4).some((e) => e.id === "elena"), "she is by Thursday");
  assert.ok(W.eveningScene("mabel", "told").some((l) => l.who === "elena"), "telling her gets you ten minutes with her");
  assert.ok(!W.eveningScene("mabel", "wrote").some((l) => l.who === "elena"), "writing it up costs her company");
  assert.ok(M.evenings("left").every((e) => e.open));
});

test("the floor's k: the weaker of the two sets it, and 1.00 is where Respect starts", () => {
  const none = { flags: {}, reports: 0, catches: 0, hides: 0 };
  assert.equal(M.floorK(none).k, 0.8);
  const told = M.floorK({ flags: { "choice:flow-told": true, "choice:flow-eve-elena": true }, reports: 0, catches: 1, hides: 0 });
  const wrote = M.floorK({ flags: { "choice:flow-wrote": true, "choice:flow-eve-mabel": true }, reports: 1, catches: 1, hides: 0 });
  const left = M.floorK({ flags: {}, reports: 0, catches: 0, hides: 1 });
  assert.ok(told.coffee > told.criticality, "telling someone yourself is mostly trust");
  assert.ok(wrote.criticality > wrote.coffee, "writing it up is mostly candor");
  assert.deepEqual([told.k, wrote.k, left.k], [0.85, 0.85, 0.7]);
  const four = M.floorK({ flags: {}, reports: 0, catches: 4, hides: 0 });
  assert.equal(four.k, 1);
  assert.equal(M.floorK({ flags: {}, reports: 9, catches: 0, hides: 0 }).k, 0.8, "candor alone does not carry a floor");
});

test("the valve: shut has a window you can hit, and past it is tight", () => {
  assert.equal(M.seatOf(0), "open");
  assert.equal(M.seatOf(M.TURN.shut), "shut");
  assert.equal(M.seatOf(M.TURN.tight + 1), "tight");
  assert.equal(M.steamAt(0), 40);
  assert.equal(M.steamAt(M.TURN.shut), 0);
  let last = Infinity;
  for (let a = 0; a <= M.TURN.shut; a += 30) { assert.ok(M.steamAt(a) <= last); last = M.steamAt(a); }
  // At the seat's own speed the window lasts long enough to let go in.
  assert.ok((M.TURN.tight - M.TURN.shut) / M.turnRate(M.TURN.shut) > 0.7);
});

test("Monday's doors: shut for the shift, open again after, and every one says something", () => {
  const had = Object.fromEntries(Object.entries(C.ROOMS).map(([id, r]) => [id, r.doors.map((d) => d.to)]));
  const list = M.lockedDoors(shift());
  D.setLocks(list);
  for (const l of list) {
    assert.ok(!C.ROOMS[l.room].doors.some((d) => d.to === l.to));
    assert.equal(D.lockedHere(l.room).some((d) => d.to === l.to), true);
    assert.ok(M.lockLine(l.to).length > 10);
  }
  // Café, lot, hall and Control stay joined.
  for (const [a, b] of [["cafe", "gate"], ["gate", "corridor"], ["corridor", "control"]]) assert.ok(C.ROOMS[a].doors.some((d) => d.to === b));
  D.setLocks(M.lockedDoors(shift({ endingWalk: true })));
  assert.deepEqual(Object.fromEntries(Object.entries(C.ROOMS).map(([id, r]) => [id, r.doors.map((d) => d.to)])), had);
});

test("rule 6: never more than four lines of talk between things to do", () => {
  for (const b of [W.MABEL_BEAT, W.ELENA_BEAT, W.HOLT_BEAT]) assert.ok(b.exchanges.length <= 4, b.kicker);
  for (const l of [W.MABEL_AFTER, W.TOLD, W.LEFT, C.VALVE_CALL.after.report]) assert.ok(l.length <= 4);
  for (const who of ["mabel", "elena", "holt", "home"]) for (const c of ["told", "wrote", "left"]) assert.ok(W.eveningScene(who, c).length <= 4);
});

test("lines fit a phone, and nobody uses a dash for a breath", () => {
  const all = [...W.MABEL_AFTER, ...W.TOLD, ...W.LEFT].map((l) => l.text).concat(["mabel", "elena", "holt", "home"].flatMap((w) => ["told", "wrote", "left"].flatMap((c) => W.eveningScene(w, c).map((l) => l.text))));
  for (const t of all) {
    assert.ok(t.length <= 125, `${t.length}: ${t}`);
    assert.doesNotMatch(t, /[—–]/);
  }
});

test("the computer comes last: shut on a new machine, open after week 10, and it stays open", () => {
  store.clear();
  assert.equal(L.deskOpen(), false);
  L.setDeskEarly(true);
  assert.equal(L.deskOpen(), true);
  L.setDeskEarly(false);
  assert.equal(L.deskOpen(), false);
  let told = 0;
  const off = L.watchDesk(() => told++);
  assert.equal(L.earnDesk(), true);
  assert.equal(L.earnDesk(), false, "only the first time");
  assert.equal(told, 1);
  off();
  L.setDeskEarly(false);
  assert.equal(L.deskOpen(), true);
});


test("with the computer shut, a reload signed on the floor still opens Priya's last scene", () => {
  assert.equal(S.needMet({}, "outage:c2:done"), false);
  assert.equal(S.needMet({ "outage:c2:done": true }, "outage:c2:done"), true);
  assert.equal(S.needMet({ [S.RELOAD_SIGNED]: true }, "outage:c2:done"), true);
  assert.equal(S.needMet({ [S.RELOAD_SIGNED]: true }, "marcusSay"), false);
});
