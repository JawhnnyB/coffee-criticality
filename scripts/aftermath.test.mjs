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
const mods = ["aftermath/model", "aftermath/words", "aftermath/talk", "aftermath/step", "aftermath/left", "nightwatch/harm", "nightwatch/model", "nightwatch/carryover", "nightwatch/handover", "campaign", "week", "content", "flow/world", "aftermath/pairs", "aftermath/pairWords", "nightwatch/pairNight", "aftermath/ownWords"];
writeFileSync(entry, mods.map((f, i) => `export * as m${i} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const [A, WD, T, ST, L, H, N, CO, HO, K, W, C, FW, P, PW, PN, OW] = mods.map((_, i) => M[`m${i}`]);
const SITES = ["pwr", "bwr", "pebble", "msr"];
const WEEKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FIRSTS = ["left", "unseen", "fixed"];
const PEOPLE = Object.keys(WD.NAME);

/** A story night of this week, dealt the way NightShift.tsx deals it. */
const deal = (site, week, night, first = "left", book = null, attempt = 0) => {
  const reserve = P.reservedFor(week, site);
  const n = N.newNight(site, night, undefined, attempt, A.nightEffects(book, week, 15), { week, reserve });
  PN.applyPair(n, week, first, book);
  return n;
};
/** Only the accident, so nothing else can end the night first. */
const alone = (site, week, first = "left") => {
  const n = deal(site, week, 4, first);
  n.events = n.events.filter((e) => e.spill);
  n.oddities = [];
  return n;
};
const run = (n, to = 999) => {
  while (!n.over && n.minute < to) N.tick(n, 0.5);
  return n;
};
const missed = (week, site = "pwr", first = "left") => A.noteNight(null, week, run(alone(site, week, first)), first);
const next = (week) => (week === 10 ? 1 : week + 1);
const after = (week, flags = {}, over = {}, site = "pwr") => A.afterFor({ ...A.carryInto(missed(week, site, over.first ?? "left"), week, next(week)), ...over }, next(week), flags);
/** The same week, called in time. */
const clean = (week, flags = {}, first = "left", site = "pwr") => after(week, flags, { first, second: "caught", accident: null }, site);
/** Every way a week can end: both causes, missed and called. */
const ENDINGS = WEEKS.flatMap((week) => FIRSTS.flatMap((first) => ["missed", "caught"].map((second) => ({ week, first, second }))));
const ended = (e, flags = {}, site = "pwr") => (e.second === "caught" ? clean(e.week, flags, e.first, site) : after(e.week, flags, { first: e.first }, site));

test("one pair a week: a first half by day, a second on the last night", () => {
  assert.deepEqual(P.PAIRS.map((p) => p.week), WEEKS);
  for (const p of P.PAIRS) {
    assert.ok(p.day >= 1 && p.day <= 5);
    for (const site of SITES) {
      const id = p.event[site];
      assert.ok(id === "valve-14" || N.siteWatch(site).events.some((e) => e.id === id), `${site} has ${id}`);
      const w = PW.pairWords(p.week, site);
      assert.ok(w.why.length > 40 && (p.week === 1 ? w.seed === null : w.seed.lines.length >= 2));
    }
  }
  // Ten different causes, and each of the crew's seven has at least one, Holt too.
  assert.equal(new Set(WEEKS.map((w) => PW.pairWords(w, "pwr").why)).size, 10);
  assert.deepEqual([...new Set(P.PAIRS.map((p) => p.who))].sort(), [...PEOPLE].sort());
});

test("a week whose pair was put right has an accident of its own, and it is nobody's mistake", () => {
  assert.deepEqual(P.OWN.map((p) => p.week), WEEKS);
  for (const own of P.OWN) for (const site of SITES) {
    assert.ok(N.siteWatch(site).events.some((e) => e.id === own.event[site]), `${site} has ${own.event[site]}`);
    assert.notEqual(own.event[site], P.pairOf(own.week).event[site]);
    assert.notEqual(own.place, P.pairOf(own.week).place, "the two never cost the same thing");
    const w = OW.ownWords(own.week, site);
    assert.ok(w.why.length > 40 && w.sign.length > 20);
    assert.doesNotMatch(w.rope.lines.map((l) => l[0]).join(" "), /my half/, "nobody has a half to own up to");
    // The plant is on a lake in Pennsylvania (region.ts), whatever the season is.
    assert.doesNotMatch(JSON.stringify(w), /jellyfish|\bsea\b|ocean|tide|snow|frost|christmas/i);
  }
  // Twenty different causes in all.
  assert.equal(new Set([...WEEKS.map((w) => PW.pairWords(w, "pwr").why), ...WEEKS.map((w) => OW.ownWords(w, "pwr").why)]).size, 20);
  // Two weeks running never lose the same thing, whichever accident each of them had. Week 20 is followed by week 1.
  for (const week of WEEKS) for (const a of [P.pairOf(week), P.ownOf(week)]) for (const b of [P.pairOf(next(week)), P.ownOf(next(week))]) assert.notEqual(a.place, b.place, `${week} then ${next(week)}`);
});

test("every last night has exactly one accident, no other night has any, and nothing else can spill over", () => {
  for (const site of SITES) for (const week of WEEKS) for (const first of FIRSTS) for (let k = 0; k < 4; k++) {
    for (const night of [1, 2, 3]) {
      const n = deal(site, week, night, first, null, k);
      assert.ok(!n.events.some((e) => e.spill), `${site} week ${week} night ${night}`);
      // Night 1 of the game teaches with the feed pump, whatever is waiting for the last night.
      if (week > 1 || night > 1 || k) for (const e of n.events) assert.ok(![P.pairOf(week).event[site], P.ownOf(week).event[site]].includes(e.def.id), `${e.def.id} turns up early`);
      assert.equal(A.noteNight(null, week, run(n), first).accident, null);
    }
    const last = deal(site, week, 4, first, null, k);
    assert.deepEqual(last.events.filter((e) => e.spill).map((e) => e.def.id), [P.spillOf(week, first).event[site]]);
    assert.equal(last.events.length, 3, "it takes a place; the night is never longer for it");
    assert.equal(new Set(last.events.map((e) => e.def.camera)).size, 3, "one problem to a camera");
    assert.ok(last.events.at(-1).spill && last.events.every((e, i) => !i || e.start - last.events[i - 1].start > 60), "it comes last, with room around it");
    assert.ok(last.events.every((e) => e.start + e.def.escalate <= 360));
    // The other two can be as bad as they like. They cost points, not a room.
    last.events = last.events.filter((e) => !e.spill && e.def.consequence !== "trip");
    assert.equal(A.noteNight(null, week, run(last), first).accident, null);
  }
});

test("a transformer never burns by chance on a story night, and no two weeks deal the same nights", () => {
  const dealtIn = (site, week) => [1, 2, 3, 4].map((night) => deal(site, week, night, "fixed").events.map((e) => `${e.def.id}@${e.start}`).join());
  for (const site of SITES) {
    for (const week of WEEKS) assert.ok(!dealtIn(site, week).join().match(/xfmr-fire|radwaste-leak/), `${site} ${week}`);
    assert.equal(new Set(WEEKS.map((w) => dealtIn(site, w).join("|"))).size, 10);
  }
  // Only the very first night teaches the door and the pump.
  assert.deepEqual(deal("pwr", 1, 1).events.map((e) => e.def.id), ["lhra-door", "feed-pump"]);
});

test("speak up by day and it never happens, and the week has its own instead; let it go and you hear it get worse", () => {
  for (const site of SITES) for (const week of WEEKS) {
    const w = PW.pairWords(week, site);
    const fixed = deal(site, week, 4, "fixed");
    assert.ok(!fixed.events.some((e) => e.def.id === P.pairOf(week).event[site]));
    assert.ok(fixed.carriedRadio.some((r) => r.text === w.held));
    // One line of warning, before it starts. Nobody hears it when the pair is what's coming.
    const sign = OW.ownWords(week, site).sign;
    const at = fixed.carriedRadio.find((r) => r.text === sign).at;
    assert.ok(at < fixed.events.find((e) => e.spill).start - 15, `${site} ${week}: ${at}`);
    assert.ok(!deal(site, week, 4, "left").carriedRadio.some((r) => r.text === sign));
    for (const night of [1, 2, 3]) {
      assert.ok(deal(site, week, night, "left").carriedRadio.some((r) => r.text === w.whispers[night - 1]));
      assert.ok(!deal(site, week, night, "fixed").carriedRadio.some((r) => w.whispers.includes(r.text)));
    }
  }
  assert.equal(P.firstHalf(1, {}, "hid"), "left");
  assert.equal(P.firstHalf(1, {}, "caught"), "fixed");
  assert.equal(P.firstHalf(0, {}, "open"), "unseen");
  assert.equal(P.firstHalf(5, { "pair:left": true }, "caught"), "left", "after week 1, valve 14 is not the pair");
});

test("missed, called, or seen to by Elena: every night that ends at dawn has settled it", () => {
  for (const site of SITES) for (const week of WEEKS) for (const first of FIRSTS) {
    const l = missed(week, site, first);
    assert.equal(l.second, "missed");
    assert.ok(l.accident && l.trip === null, "its own trip is not counted twice");
    const c = alone(site, week, first);
    const e = c.events[0];
    run(c, e.start + 25);
    c.camera = e.def.camera;
    assert.ok(N.report(c, e.def.accept[0]).ok, `${site} ${week}`);
    assert.equal(A.noteNight(null, week, run(c), first).second, "caught");
    // Whatever else happens, a night you reach dawn on leaves something for Monday.
    const all = run(deal(site, week, 4, first));
    if (all.over.why === "dawn") assert.ok(A.noteNight(null, week, all, first).second, `${site} ${week} ${first}`);
  }
  const r = run(alone("pwr", 3), 290);
  N.relieve(r);
  const l = A.noteNight(null, 3, r, "left");
  assert.equal(l.accident, null);
  assert.equal(l.second, "caught", "she was in the chair, and she saw to it");
});

test("standing the last night again does not undo it, and does not deal it twice", () => {
  for (const week of WEEKS) for (const first of ["left", "fixed"]) {
    const l = missed(week, "pwr", first);
    const again = deal("pwr", week, 4, first, l, 1);
    assert.ok(!again.events.some((e) => e.spill));
    if (P.spillOf(week, first).place === "jordan") {
      assert.equal(again.after.alone, true);
      again.minute = 200;
      assert.equal(N.sendJordan(again), false);
      assert.ok(!N.radioLog(again).some((x) => x.who === "jordan"));
    } else {
      assert.equal(again.after.closed, l.accident.camera);
      assert.equal(again.after.walk, 25);
      assert.ok(!again.events.some((e) => e.def.camera === l.accident.camera));
      again.camera = l.accident.camera;
      N.report(again, "barrier");
      assert.equal(again.falseReports, 0, "calling a roped place is not a false report");
    }
    again.events = [];
    assert.ok(A.noteNight(l, week, run(again), first).accident, "still out");
  }
});

test("nights are felt in the week after them, once, and no other", () => {
  const l = missed(3);
  assert.equal(A.afterFor(l, 3, {}), null, "not in the week they belong to");
  const n = A.carryInto(l, 3, 4);
  assert.equal(A.afterFor(n, 4, {}).pair.week, 3);
  assert.equal(A.afterFor(n, 5, {}), null);
  assert.equal(A.carryInto(n, 4, 5), null, "it does not carry twice");
  assert.equal(A.carryInto(l, 2, 3), null);
  assert.equal(A.noteNight(n, 4, run(deal("pwr", 4, 1)), "left").accident, null, "the next rotation starts a clean page");
  // Week 10's is felt when the ten weeks begin again.
  assert.equal(A.afterFor(A.carryInto(missed(10), 10, 1), 1, {}).pair.week, 10);
});

test("saying it opens the room the next day; a shrug takes until Thursday, and can be taken back", () => {
  const at = (flags) => after(1, flags);
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => A.closedRoom(at({}), d)), ["engineering", "engineering", "engineering", null, null]);
  assert.deepEqual([1, 2, 3].map((d) => A.closedRoom(at({ "am:own:1": true }), d)), ["engineering", null, null]);
  assert.deepEqual([2, 3].map((d) => A.closedRoom(at({ "am:dodge:1": true, "am:own:2": true }), d)), ["engineering", null]);
  assert.equal(A.hostWaiting(at({ "am:dodge:1": true }), 1), false);
  assert.equal(A.hostWaiting(at({ "am:dodge:1": true }), 2), true);
  assert.equal(A.mendedOn(at({ "am:own:1": true })), 2);
  assert.equal(A.mendedOn(at({})), 4);
});

test("how far it spills depends on you: Monday morning, until Wednesday, or until Thursday", () => {
  const open = (a) => [1, 2, 3, 4, 5].filter((d) => A.openOn(a, d)).length;
  for (const week of WEEKS) {
    // Every ending reaches the next workday. That is the owner's rule.
    for (const e of ENDINGS.filter((x) => x.week === week)) assert.ok(A.openOn(ended(e), 1), JSON.stringify(e));
    assert.equal(open(after(week)), 3, "yours, and never said");
    assert.equal(open(after(week, {}, { first: "fixed" })), 2, "nobody's, and never said");
    for (const first of ["left", "fixed"]) {
      assert.equal(open(after(week, { "am:own:1": true }, { first })), 1);
      assert.equal(open(clean(week, {}, first)), 1);
      assert.equal(open(clean(week, { "am:own:1": true }, first)), 0, "seen to while you stand there");
      assert.equal(A.mendedOn(clean(week, { "am:own:1": true }, first)), 1);
      assert.equal(A.mendedOn(clean(week, { "am:dodge:1": true }, first)), 2);
    }
  }
});

test("a roped room never cuts the plant in half, and never shuts a room the day's work needs", () => {
  const doors = Object.fromEntries(Object.values(C.ROOMS).map((r) => [r.id, r.doors.map((d) => d.to)]));
  for (const e of ENDINGS) {
    const week = JSON.stringify(e);
    const shut = A.closedRoom(ended(e), 1);
    assert.ok(!["control", "maintenance", "corridor", "gate", "cafe"].includes(shut), `${week}: ${shut}`);
    assert.equal(A.openOn(ended(e), 4), false, "everything is open again on Thursday");
    if (!shut) continue;
    const seen = new Set(["cafe"]);
    const q = ["cafe"];
    while (q.length) for (const to of doors[q.pop()]) if (to !== shut && !seen.has(to)) {
      seen.add(to);
      q.push(to);
    }
    for (const id of Object.keys(doors)) if (id !== shut) assert.ok(seen.has(id), `${week}: ${id} can't be reached`);
  }
});

test("the ropes are real: the door closes, the rope is solid, and all of it goes away again", () => {
  const before = JSON.stringify(Object.values(C.ROOMS).map((r) => [r.doors.length, r.props.length]));
  for (const e of ENDINGS) {
    const a = ended(e);
    const ropes = ST.ropesNow(a, 1, false, "holt", 2);
    assert.equal(ropes.length > 0, P.ROOM_OF[a.spill.place] !== null);
    FW.setLocks(ropes);
    for (const { room, to } of ropes) {
      assert.ok(!C.ROOMS[room].doors.some((d) => d.to === to));
      const r = FW.ropesHere(room).find((x) => x.to === to).strip.rect;
      assert.ok(C.ROOMS[room].props.some((x) => x.kind === "rope" && x.block && JSON.stringify(x.rect) === JSON.stringify(r)), `${room} rope is solid`);
    }
    FW.setLocks([]);
    assert.equal(JSON.stringify(Object.values(C.ROOMS).map((r) => [r.doors.length, r.props.length])), before);
  }
});

test("nobody waits inside a roped room, and whoever lost their room stands somewhere open", () => {
  for (const e of ENDINGS) for (const period of ["morning", "midday", "afternoon"]) for (const day of [1, 2, 3]) {
    const a = ended(e);
    const week = JSON.stringify(e);
    if (!A.openOn(a, day)) continue;
    const shut = A.closedRoom(a, day);
    const home = C.NPC_SCHEDULE[period];
    const moved = A.movedPeople(a, day, (id) => home[id].room);
    for (const id of PEOPLE) assert.notEqual((moved[id] ?? home[id]).room, shut ?? "-", `week ${week}, ${period}: ${id}`);
    assert.deepEqual(moved[A.hostOf(a).npc], a.spill.host.slot);
    const spots = PEOPLE.map((id) => moved[id] ?? home[id]).map((m) => `${m.room}:${m.x},${m.y}`);
    assert.equal(new Set(spots).size, spots.length, `week ${week}, ${period}: two people on one spot`);
  }
});

test("the brief and the jobs change, fit the page, and never send you behind the rope", () => {
  const ctx = (week, a, plant = "holt", standDown = false) => ({ week, plant, standDown, kind: "pwr", after: a });
  for (const week of WEEKS) {
    const states = [{}, { "am:own:1": true }, { "am:dodge:1": true }, { "am:dodge:1": true, "am:own:2": true }].map((f) => after(week, f));
    for (const a of states) for (const day of W.WEEK) {
      const d = K.dayVariant(day, ctx(next(week), a));
      assert.ok(d.items.length <= 4 && d.title.length <= 48, d.title);
      assert.equal(new Set(d.goals.map((g) => g.id)).size, d.goals.length);
      if (A.closedRoom(a, d.n) === "engineering") assert.ok(!d.goals.some((g) => g.label.includes("ΔT")), "no ΔT job behind the rope");
      if (d.n === 1) {
        assert.equal(d.goals[0].id, "mabel", "a Monday still starts with Mabel");
        assert.equal(d.title, PW.pairWords(week, "pwr").brief.title);
        assert.ok(WD.fromTheNights(a).length <= 76, WD.fromTheNights(a));
      }
      if (A.openOn(a, d.n)) assert.ok(d.goals.some((g) => g.id === "after"));
    }
  }
  // Forty different Mondays: two causes a week, missed or called.
  const titles = new Set();
  for (const e of ENDINGS) for (const site of SITES) for (const flags of [{}, { "am:own:1": true }, { "am:dodge:1": true }]) {
    const a = ended(e, flags, site);
    const w = WD.spillWords(e.week, site, e.first);
    const d = K.dayVariant(W.WEEK[0], { ...ctx(next(e.week), a), kind: site });
    const want = e.second === "caught" ? w.clean : w;
    assert.equal(d.title, want.brief.title);
    assert.ok(d.items.includes(want.shut) && d.items.length <= 4);
    assert.equal(d.goals[1].label, want.tell);
    titles.add(d.title);
    assert.ok(WD.fromTheNights(a).length <= 76, WD.fromTheNights(a));
    // One you called in time is over by Tuesday, with no job left behind.
    if (e.second === "caught") for (const day of W.WEEK.slice(1)) assert.ok(!K.dayVariant(day, ctx(next(e.week), a)).goals.some((g) => g.id.startsWith("after")));
  }
  assert.ok(titles.size >= 40, `${titles.size}`);
  // A night week from before this rule (nothing settled) still has a Monday.
  const old = { accident: null, second: null, trip: null, small: 0 };
  assert.equal(K.dayVariant(W.WEEK[0], ctx(4, after(3, {}, old))).title, WD.BRIEF_QUIET.title);
  assert.equal(K.dayVariant(W.WEEK[0], ctx(4, after(3, {}, { ...old, trip: { night: 2, at: 100, title: "x" } }))).title, WD.BRIEF_TRIP.title);
  for (const w of [WD.BRIEF_TRIP, WD.BRIEF_QUIET]) assert.ok(w.holt.length <= 102 && w.title.length <= 48 && !w.title.includes("'"));
  // With nothing on the page, the week reads as it always did, and week 1 has no extra job.
  assert.deepEqual(K.dayVariant(W.WEEK[0], ctx(1, null)), W.WEEK[0]);
  // A stand-down keeps Holt's own words, but not a meeting in a room that's shut.
  const sd = K.dayVariant(W.WEEK[0], ctx(4, after(3), "holt", true));
  assert.match(sd.title, /Stand-down/);
  assert.doesNotMatch(sd.holt, /break room/);
});

test("the first half is a job on its day, once, and nothing says which answer is right", () => {
  for (const week of WEEKS.slice(1)) {
    const p = P.pairOf(week);
    const on = W.WEEK.filter((d) => K.dayVariant(d, { week, plant: "holt", standDown: false, kind: "pwr", after: null }).goals.some((g) => g.id === "pair")).map((d) => d.n);
    assert.deepEqual(on, [p.day]);
    const s = { mode: "dialogue", talkNpc: p.who, dialogue: [{ speaker: "x", text: "usual" }], day: p.day, trust: {}, flags: {} };
    assert.ok(T.pairTalk(s, null, week, "pwr"));
    assert.equal(s.dialogue.at(-1).speaker, WD.NAME[p.who], "they ask, and they answer; a sheet of paper doesn't");
    const [speak, let_] = s.dialogue.at(-1).choices;
    assert.equal(speak.flag, "pair:fixed");
    assert.equal(let_.flag, "pair:left");
    assert.equal(speak.trust, let_.trust, "letting it go is not marked as the wrong one");
    assert.ok(!(let_.culture < 0));
    // Before the day, nothing. Answered, nothing more. Still there on Friday if you never came.
    assert.equal(P.pairWaiting(week, p.day - 1, p.who, {}), false);
    assert.equal(P.pairWaiting(week, 5, p.who, {}), true);
    assert.equal(P.pairWaiting(week, 5, p.who, { "pair:left": true }), false);
  }
});

const talk = (npc, a, day, flags = {}) => {
  const s = { mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "x", text: "usual" }], day, trust: { [npc]: 40 }, flags };
  return { s, took: T.pairTalk(s, a, 1, "pwr") };
};

test("the Monday after: they say their half, and ask for yours", () => {
  for (const week of WEEKS) {
    const a = after(week);
    const host = a.spill.host.npc;
    const { s, took } = talk(host, a, 1);
    assert.ok(took);
    assert.match(s.dialogue.map((l) => l.text).join(" "), /my half/i, `week ${week}`);
    const [own, dodge] = s.dialogue.at(-1).choices;
    assert.equal(own.label, PW.pairWords(week, "pwr").rope.own);
    assert.equal(own.flag, "am:own:1");
    assert.ok(own.trust > 0 && dodge.trust < 0);
    // The person whose half it was is the one who says so, except in the story's last part, when it was yours.
    if (week !== 5) assert.equal(host, a.pair.who);
    else assert.deepEqual([host, a.pair.who], ["holt", "priya"]);
    // You can only own a half you had: if you never got there by day, you say what your night did.
    const u = talk(host, after(week, {}, { first: "unseen" }), 1).s.dialogue.at(-1).choices[0].label;
    assert.match(u, /^0[34]:\d\d\. (I never opened|I had it)/);
    // Nobody's mistake, and they still need the time.
    const nobodys = after(week, {}, { first: "fixed" });
    const o = talk(nobodys.spill.host.npc, nobodys, 1).s.dialogue;
    assert.match(o.at(-1).choices[0].label, /^0[34]:\d\d\. (I never opened|I had it)/);
    assert.match(o.at(-1).text, /\?$/);
  }
});

test("called in time: thanks, one job, and two answers that are both all right", () => {
  for (const week of WEEKS) for (const first of FIRSTS) {
    const a = clean(week, {}, first);
    const host = A.hostOf(a).npc;
    assert.equal(host, first === "fixed" ? P.ownOf(week).host.npc : P.pairOf(week).who, "the person whose half it was, or whoever dealt with it");
    const { s, took } = talk(host, a, 1);
    assert.ok(took && s.dialogue.length <= 3, `${week}: ${s.dialogue.length}`);
    const [yes, no] = s.dialogue.at(-1).choices;
    assert.equal(yes.trust, no.trust);
    assert.ok(yes.trust > 0 && yes.culture > 0);
    // Either way the job is done. Only one of them opens the room now.
    for (const flag of [yes.flag, no.flag]) {
      const flags = { [flag]: true };
      const f = { day: 1, minutes: 500, room: "cafe", mode: "play", flags, goals: [{ id: "after", done: false }] };
      ST.floorStep(f, clean(week, flags, first), next(week));
      assert.equal(f.goals[0].done, true, flag);
      assert.equal(A.openOn(clean(week, flags, first), 1), flag === no.flag);
    }
  }
});

test("everyone else has one thing to say about it, once", () => {
  for (const week of WEEKS) for (const first of ["left", "fixed"]) {
    const a = after(week, {}, { first });
    for (const npc of PEOPLE) {
      if (npc === a.spill.host.npc || (first === "fixed" && npc === a.pair.who)) continue;
      const flags = {};
      const one = talk(npc, a, 1, flags);
      assert.ok(one.took, `week ${week}: ${npc}`);
      assert.equal(one.s.dialogue[1].text, "usual", "what they'd have said anyway still follows");
      assert.equal(talk(npc, a, 1, flags).took, false);
    }
  }
});

test("a half that was put right is thanked for, by day or by night", () => {
  for (const week of WEEKS) {
    const w = PW.pairWords(week, "pwr").thanks;
    const night = clean(week);
    assert.equal(talk(night.pair.who, night, 1).s.dialogue[0].text, w.caught[0]);
    // Put right by day is thanked for whatever happened on the last night, after they've said anything more urgent.
    for (const a of [after(week, {}, { first: "fixed" }), clean(week, {}, "fixed")]) {
      const flags = A.hostOf(a).npc === a.pair.who ? { "am:dodge:1": true } : {};
      const b = flags["am:dodge:1"] ? A.afterFor({ week, site: "pwr", first: "fixed", stood: 4, second: a.second, accident: a.accident, trip: null, small: 0, felt: next(week) }, next(week), flags) : a;
      assert.equal(talk(a.pair.who, b, 1, flags).s.dialogue[0].text, w.fixed[0], `week ${week}`);
    }
  }
});

test("the grade weighs a miss by how bad it was, and only the pair is an accident", () => {
  const g = (ids) => {
    const n = N.newNight("pwr", 3, 5, 3);
    n.oddities = [];
    n.events = ids.map(([id, start, spill]) => N.dealt(N.timed(n.watch.events.find((e) => e.id === id), 50), start, { spill }));
    run(n);
    assert.equal(Math.max(0, 100 + N.gradeSum(n).reduce((s, r) => s + r.points, 0)), n.over.why === "dawn" ? N.grade(n).points : Math.max(0, 100 + N.gradeSum(n).reduce((s, r) => s + r.points, 0)));
    return N.grade(n);
  };
  assert.deepEqual(g([["pool-fme", 20]]), { points: 90, letter: "B" });
  assert.deepEqual(g([["radwaste-leak", 20]]), { points: 80, letter: "C" });
  assert.deepEqual(g([["radwaste-leak", 20, true]]), { points: 70, letter: "C" });
  assert.equal(g([["radwaste-leak", 20, true], ["pool-fme", 60]]).letter, "D");
  assert.equal(g([["rcp-seal", 20]]).letter, "F");
});

test("the last turnover shows both halves", () => {
  for (const week of WEEKS) {
    const n = run(alone("pwr", week));
    const pair = L.halves(n, week, "left");
    assert.equal(pair.length, 2);
    assert.equal(pair[0].when, WD.WEEKDAY[P.pairOf(week).day]);
    assert.match(pair[1].text, /Nobody called it/);
    assert.match(L.leftRows(n, null, week, false, "left")[0].text, /won't undo it/);
    // Put right by day: the card still shows your day, and then what the night did on its own.
    const o = run(alone("pwr", week, "fixed"));
    const own = L.halves(o, week, "fixed");
    assert.ok(own[0].good && !own[1].good);
    assert.equal(L.leftRows(o, null, week, true, "fixed")[0].text, OW.ownWords(week, "pwr").out);
  }
  assert.equal(L.halves(run(deal("pwr", 2, 3)), 2, "left"), null, "no other night");
});

test("the card before a night says exactly what the week put on it", () => {
  const base = { residue: { valve: "open", tag: "open", dose: "open", log: "open" }, maintDone: true, shuffleDone: false, ended: "a" };
  const pair = (week, first = "left", more = {}) => ({ week, site: "pwr", first, settled: false, over: null, ...more });
  for (const week of WEEKS) for (const night of [1, 2, 3, 4]) for (const key of ["valve", "tag", "dose", "log"]) for (const how of ["hid", "caught"]) {
    if (week === 1 && key === "valve") continue;
    const s = { ...base, residue: { ...base.residue, [key]: how } };
    const seed = CO.carryover(s, night, week);
    const real = seed.extras.length > 0 || seed.pin.length > 0 || seed.dose || seed.curt || seed.tag || seed.slow || seed.firstPot > 0 || seed.radios.length > 0;
    const rows = HO.handoverRows(s, night, pair(week));
    // Something you left is on the card exactly when it does something tonight. Something you put right may just be said.
    if (how === "hid" || week === 1) assert.equal(rows.length > 1, !!real, `week ${week} night ${night} ${key} ${how}`);
    else assert.ok(!real && rows.every((r, i) => i === 0 || r.good), `week ${week} night ${night} ${key} ${how}`);
  }
  assert.equal(CO.carryover({ ...base, residue: { ...base.residue, valve: "hid" } }, 1, 1).extras.length, 0, "week 1's valve waits for the last night");
  for (const week of WEEKS) for (const first of ["left", "fixed", "unseen"]) {
    const [row] = HO.handoverRows(base, 2, pair(week, first));
    assert.equal(row.from, WD.WEEKDAY[P.pairOf(week).day]);
    assert.equal(row.good, first === "fixed");
  }
  assert.equal(HO.handoverRows(base, 4, pair(3, "left", { settled: true })).length, 0);
  assert.equal(HO.handoverRows(base, 4, pair(3, "left", { settled: true, over: "Aux corridor" }))[0].from, "Your last try");
});

test("the lines keep the house rules", () => {
  const texts = new Set();
  const walk = (v) => {
    if (typeof v === "string") texts.add(v);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(Object.fromEntries(Object.entries(WD).filter(([, v]) => typeof v !== "function")));
  for (const week of WEEKS) for (const site of SITES) {
    for (const w of [PW.pairWords(week, site), OW.ownWords(week, site)]) {
    walk(w);
    // The painted list is about 68 letters wide, and its small font has no accents.
    for (const t of [w.shut, w.still, w.open, w.clean.shut]) assert.ok(t.length <= 68 && /^[\x20-\x7e]*$/.test(t), `${t.length}: ${t}`);
    for (const b of [w.brief, w.clean.brief]) {
      assert.ok(b.holt.length <= 102 && b.title.length <= 48, `${b.holt.length}: ${b.holt}`);
      assert.match(b.title, /^[A-Za-z0-9 .]+$/, "the title's painted font has no apostrophe and no comma");
    }
    for (const t of [w.tell, w.back, w.clean.tell, ...(w.seed ? [w.seed.goal] : [])]) assert.ok(t.length <= 34, `${t.length}: ${t}`);
    for (const t of [...(w.rope.own ? [w.rope.own] : []), w.rope.dodge, w.clean.yes.label, w.clean.no.label, ...(w.seed ? [w.seed.speak.label, w.seed.let.label] : [])]) assert.ok(t.length <= 90, `${t.length}: ${t}`);
    }
  }
  for (const t of texts) {
    assert.ok(!t.includes("!"), t);
    assert.ok(!/[—–]/.test(t), t);
    assert.ok(t.length <= 172, `${t.length}: ${t}`);
  }
  assert.ok(texts.size > 1000);
});
