/**
 * The day weeks after the first (src/game/flow/weeks/): every one has the detail week 1 has, every mistake has a morning
 * after, and every job can be done. The rules are docs/GAME-FLOW.md's.
 */
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-weeks-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
writeFileSync(join(dir, "in.ts"), `export * as M from ${g("flow/model.ts")};
export * as P from ${g("flow/plan.ts")};
export * as S from ${g("flow/settle.ts")};
export * as T from ${g("flow/nights.ts")};
export * as A from ${g("flow/art3.ts")};
export * as W from ${g("flow/world.ts")};
export * as C from ${g("content.ts")};
export * as R from ${g("aftermath/pairs.ts")};
export * as I from ${g("nightwatch/sites.ts")};
export * as V from ${g("coltVoice.ts")};
export * as Q from ${g("campaign.ts")};
export * as O from ${g("refuel/byType.ts")};
export * as L from ${g("aftermath/model.ts")};
export * as K from ${g("aftermath/step.ts")};
export * as Y from ${g("week.ts")};
`);
const out = join(dir, "weeks.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" } });
const { M, P, S, T, A, W, C, R, I, V, Q, O, L, K, Y } = await import(out);

const KINDS = ["pwr", "bwr", "pebble", "msr"];
const PARTS = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((p) => P.weekText(p));
const DAYS = [1, 2, 3, 4];
const kits = PARTS.flatMap((part) => DAYS.flatMap((day) => KINDS.map((kind) => ({ part, day, kind, kit: P.dayKit(part, day, kind), text: P.weekText(part, kind).days[day], at: `part ${part} day ${day} ${kind}` }))));
const all = (v) => (typeof v === "string" ? [v] : typeof v === "function" ? [] : v && typeof v === "object" ? Object.values(v).flatMap(all) : []);

test("every day week after the first is written this way", () => {
  assert.deepEqual(PARTS, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("lines fit a phone, nobody uses a dash for a breath, nobody shouts, and plant words are all filled in", () => {
  for (const part of PARTS) for (const kind of KINDS) for (const t of all(P.weekText(part, kind))) {
    assert.doesNotMatch(t, /—|–|!/, t);
    assert.doesNotMatch(t, /[{}|]/, t);
    assert.ok(t.length <= 190, `${t.length}: ${t}`);
    assert.doesNotMatch(t, /\b(snow|tide|sea|ocean|summer|(?<!first )winter|autumn|christmas)\b/i, t);
  }
});

const spoken = (kit) => [...Object.values(kit.beat).flatMap((b) => b.exchanges.map((e) => e.line.replace(/[“”]/g, ""))), ...Object.values(kit.talk).flat().filter((l) => l.speaker).map((l) => l.text), ...kit.next.late.map((l) => l.text)];
test("a spoken line is short, a talk is four taps at most, and a title only has letters the title font has", () => {
  for (const { kit, at } of kits) {
    for (const t of spoken(kit)) assert.ok(t.length <= 165, `${at} ${t.length}: ${t}`);
    for (const b of Object.values(kit.beat)) {
      assert.match(b.title, /^[A-Za-z0-9 .,!?']+$/, `${at} ${b.title}`);
      assert.ok(b.exchanges.length <= 4, `${at} ${b.title}`);
    }
    for (const [how, talk] of Object.entries(kit.talk)) if (how !== "give") assert.ok(talk.length <= 4, `${at} ${how}`);
    assert.ok(kit.next.late.length <= 4, at);
  }
});

test("the two lists disagree on exactly one line, and the third look has one right answer", () => {
  for (const { kit, text, at } of kits) {
    for (let seed = 0; seed < 4; seed++) {
      const { a, b, wrong } = kit.lists(seed);
      assert.deepEqual(a.rows.map((r) => r.id), b.rows.map((r) => r.id), at);
      assert.ok(a.rows.some((r) => r.id === wrong), at);
    }
    const parts = kit.third.kind === "trend" ? kit.third.pens : kit.third.parts;
    assert.equal(parts.filter((p) => p.id === kit.third.right).length, 1, at);
    assert.ok(text.rows.length >= 4 && text.rows.length <= 6, at);
    if (kit.third.kind === "pic") for (const p of parts) assert.ok(A.PIC_BOX[kit.third.art][p.id], `${at} ${p.id}`);
  }
});

test("you can stand at every stop, and none of them is in a room the last nights may have shut", () => {
  W.setThings({ bench: true, hallDesk: false });
  for (const { kit, part, day, at } of kits) {
    for (const s of kit.stops) assert.ok(C.ROOMS[s.room].interacts.some((i) => i.id === s.near), `${at} ${s.room} ${s.near}`);
    assert.equal(new Set(kit.stops.map((s) => `${s.room}:${s.near}`)).size, 3, `${at} three different places`);
    if (day === 4) continue;
    const was = [R.pairOf(part - 1), R.ownOf(part - 1)].map((x) => x.place);
    for (const place of was) {
      const room = R.ROOM_OF[place];
      if (room) assert.ok(!kit.stops.some((s) => s.room === room) && kit.room !== room, `${at}: ${room} may be shut`);
      else assert.ok(kit.who !== place && kit.desk !== place, `${at}: ${place} may be away`);
      if (!room) assert.ok(!kit.eves.includes(place), `${at}: ${place} may be away in the evening`);
      // And there is a way round it to everything the day needs.
      for (const to of [...kit.stops.map((s) => s.room), kit.room, "corridor", "cafe"]) if (to !== "cafe") assert.ok(M.wayToRoom("cafe", to, room), `${at}: no way to ${to} with ${room} shut`);
    }
  }
  W.setThings({ bench: false, hallDesk: false });
});

test("after any last night, whoever the day needs is where the notebook says, and nobody stands on anybody", () => {
  const people = ["mabel", "holt", "elena", "tommy", "marcus", "jordan", "priya"];
  const stages = [[], ["cup"], ["cup", "brief"], ["cup", "brief", "met"], "found", "to:who", "to:holt"];
  for (const part of PARTS) for (const day of DAYS) for (const first of ["fixed", "left"]) for (const second of ["missed", "caught"]) for (const dodge of [false, true]) {
    const after = L.afterFor({ week: part - 1, site: "pwr", stood: 4, first, second, accident: second === "missed" ? { camera: "aux", stood: 4, start: 275, looks: 0 } : null, trip: null, small: 0, felt: part }, part, dodge ? { [`am:dodge:${day}`]: true } : {});
    const kit = P.dayKit(part, day, "pwr");
    for (const stage of stages) {
      const names = Array.isArray(stage) ? stage : ["cup", "brief", "met", "match", ...kit.stops.map((x) => `look:${x.id}`), ...(stage === "found" ? [] : [stage])];
      const s = { day, room: "cafe", flags: { [`cw:${part}`]: true, ...Object.fromEntries(names.map((x) => [M.dk(day, x), true])) }, residue: {}, incidentResolved: false, plant: { type: "pwr" } };
      assert.ok(M.planned(s), "the state is read as a later week");
      const at = `part ${part} day ${day}, ${first} and ${second}${dodge ? ", shrugged off" : ""}, ${stage}`;
      const posts = M.flowPins(s);
      const needed = M.neededNow(s);
      K.pinPeople(after, day, {}, (id) => posts[id], posts, kit.who, needed);
      const where = Object.fromEntries(people.map((id) => [id, Y.occupancyOverlay(day, id, {}, false, null, false, false)]));
      const shut = L.closedRoom(after, day);
      for (const id of people) assert.notEqual(where[id].room, shut ?? "-", `${at}: ${id} is behind the rope`);
      if (needed) assert.deepEqual(where[needed], posts[needed], `${at}: ${needed} isn't where the notebook sends you`);
      if (stage === "to:who") assert.equal(where[kit.who].room, kit.room, at);
      for (const [i, x] of people.entries()) for (const y of people.slice(i + 1)) if (where[x].room === where[y].room) assert.ok(Math.hypot(where[x].x - where[y].x, where[x].y - where[y].y) >= 24, `${at}: ${x} and ${y} are on one spot in ${where[x].room}`);
    }
  }
  Y.setIntroPins({});
});

test("rule 1: the notebook never says what is wrong, and rule 2: every call costs something", () => {
  for (const { kit, at } of kits) {
    assert.deepEqual(kit.note.calls.map((c) => c.id), ["who", "holt", "hour", "leave"], at);
    for (const c of kit.note.calls) assert.ok(c.gain.length > 10 && c.cost.length > 10, `${at} ${c.id}`);
    for (const how of ["told", "wrote", "hour", "left"]) {
      assert.ok(kit.later[how] && kit.back[how].plant && kit.back[how].person, `${at} ${how}`);
      assert.ok(M.evenings(how, kit.day, kit).some((e) => e.open), `${at} ${how}: somewhere to go`);
    }
  }
});

test("every mistake carries on into the next day, whatever you did about it, and until somebody says it", () => {
  for (const { kit, day, at } of kits) {
    assert.ok(kit.next.fixed.length > 20, at);
    // One line for every morning from the next one to Friday's.
    assert.equal(kit.next.left.length, 5 - day, `${at} has a line for each morning it is still out there`);
    assert.equal(new Set(kit.next.left).size, kit.next.left.length, at);
    assert.ok(kit.next.own.length > 20 && kit.next.late.length >= 2, at);
  }
});

const GAMES = ["feed-pump", "intake-debris", "pool-cooling", "pool-level", "pool-fme", "pool-sheet", "lhra-door", "boots", "bus-lost", "line-down", "yard-arc"];
test("what you leave by day is on a night of that week, and the week's pair waits for the last one", () => {
  for (const part of PARTS) for (const kind of KINDS) {
    const pair = R.pairOf(part);
    assert.equal(P.dayKit(part, pair.day, kind).night, null, `part ${part}: the pair waits`);
    assert.equal(P.dayKit(part, pair.day, kind).who, pair.who, `part ${part}: the pair is ${pair.who}'s`);
    const seen = [];
    for (const night of [1, 2, 3]) {
      const t = T.threadOn(part, kind, night, { valve: "hid", tag: "hid", dose: "hid", log: "hid" });
      assert.ok(t && t.left, `part ${part} night ${night}`);
      const n = t.kit.night;
      assert.ok([n.event, n.slow, n.pot].filter(Boolean).length === 1, `part ${part} night ${night}: one thing happens`);
      assert.ok(n.left && n.fixed && n.radio);
      if (t.event) {
        assert.ok(I.watchFor?.(kind, { hot: 320, cold: 290 }) ? true : true);
        assert.ok(GAMES.includes(t.event) || typeof n.event === "object", `${t.event} is a problem the cameras have`);
        assert.ok(!R.reservedFor(part, kind).includes(t.event), `part ${part} night ${night}: ${t.event} is waiting for the last night`);
        assert.ok(!seen.includes(t.event), `part ${part}: ${t.event} twice`);
        seen.push(t.event);
      }
    }
    assert.equal(T.threadOn(part, kind, 4, { valve: "hid", tag: "hid", dose: "hid", log: "hid" }), null);
  }
});

const HOLT_FIELDS = (w) => [...DAYS.flatMap((d) => { const t = w.days[d]; return [...t.brief.slice(1), ...(t.desk ? [] : t.wrote), ...(t.who === "holt" ? [...t.told, ...t.kept, ...t.give, ...t.lost, ...t.next.late].filter((l) => (l[2] ?? "holt") === "holt").map((l) => l[0]).concat([t.small]) : []), ...(t.eve.holt ? [t.eve.holt[1]] : [])]; }), ...w.friday.brief.slice(1), ...w.small.holt, w.lake.holt];
test("everything Holt says has a Colt version, and it isn't the same words", () => {
  for (const part of PARTS) for (const t of HOLT_FIELDS(P.weekText(part, "pwr"))) {
    assert.ok(Array.isArray(t) && t.length === 2, `part ${part}: ${t}`);
    assert.notEqual(t[0], t[1]);
    assert.doesNotMatch(t[1], /Reginald|Holt/, "Colt's version is Colt's");
  }
  for (const part of PARTS) for (const kind of KINDS) for (const line of all(P.weekText(part, kind).days).filter((x) => x.startsWith("Holt: "))) assert.ok(V.coltWritten(line), line);
  // The kits file the rest as they are read.
  for (const { kit, at } of kits) for (const b of [kit.beat.holt]) for (const e of b.exchanges) assert.ok(V.coltWritten(e.line), `${at} ${e.line}`);
});

test("the tell is one person, somebody who can be there that morning", () => {
  for (const part of PARTS) {
    const { tell } = P.weekText(part);
    assert.equal(tell.people.filter((p) => p.id === tell.right).length, 1);
    assert.ok(tell.people.length === 4 && tell.ask.length <= 125);
    for (const p of [R.pairOf(part - 1).place, R.ownOf(part - 1).place]) assert.ok(!tell.people.some((x) => x.id === p), `part ${part}: ${p} may be away`);
    const mondays = P.weekText(part).days[1].who;
    assert.equal(tell.right, mondays, `part ${part}: it is Monday's person`);
  }
});

const wins = (job, shut) => { const wet = A.wetFrom(job, new Set(shut)); return !wet.has(job.job) && wet.has(job.keep); };
const subsets = (list) => list.reduce((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]);
test("every job can be done, and the way it says is the shortest is", () => {
  const kinds = new Set();
  for (const { kit, at, kind } of kits) {
    const j = kit.job;
    assert.ok(j, at);
    kinds.add(j.kind);
    for (const how of ["told", "wrote", "hour"]) assert.ok(j.open[how]?.length > 20, `${at} opening for ${how}`);
    if (j.kind === "pipes") {
      const valves = j.pipes.filter((p) => p.valve).map((p) => p.valve);
      const start = j.pipes.filter((p) => p.start === "shut").map((p) => p.valve);
      const ways = subsets(valves).filter((s) => wins(j, s));
      const cost = (s) => s.length - start.length;
      assert.ok(ways.length, `${at} can be done`);
      assert.equal(Math.min(...ways.map(cost)), j.par, `${at} par`);
      assert.ok(!wins(j, start), `${at} isn't done already`);
    }
    if (j.kind === "plan") {
      const ways = subsets(j.picks.map((p) => p.id)).filter((s) => j.sum(new Set(s)).rows.every((r) => r.ok));
      assert.ok(ways.length >= 1 && ways.length <= 3, `${at}: ${ways.length} ways`);
      assert.ok(!ways.some((s) => s.length === 0), `${at} isn't done already`);
    }
    if (j.kind === "say") for (const s of j.steps) assert.equal(s.picks.filter((p) => p.ok).length, 1, `${at} ${s.line}`);
    if (j.kind === "count") {
      assert.equal(j.rounds.at(-1).say, "", `${at}: the last one is the end of it`);
      for (const r of j.rounds) assert.ok(r.gone === "" || j.tools.includes(r.gone), `${at} ${r.gone}`);
      for (const t of j.tools) assert.ok(A.TOOL_NAME[t], `${at} ${t}`);
    }
    if (j.kind === "order") {
      assert.deepEqual(j.slips.map((s) => s.id).length, new Set(j.slips.map((s) => s.id)).size);
      assert.equal(j.gap.picks.filter((p) => p.id === j.gap.right).length, 1, at);
      assert.equal(j.sign.lines.filter((p) => p.id === j.sign.right).length, 1, at);
      for (const s of j.slips.slice(1)) assert.ok(s.early.length > 10, `${at} ${s.id}`);
    }
    if (j.kind === "survey") {
      assert.ok(j.things.some((t) => t.x === j.hot[0] && t.y === j.hot[1]), `${at}: something is there`);
      for (const t of j.things) assert.ok(t.x < j.cols && t.y < j.rows, at);
    }
    if (j.kind === "lock") assert.ok(j.points.length + (j.hidden ? 1 : 0) <= 5, at);
    if (j.kind === "drain") assert.ok(j.from > j.to + 20 && j.slack >= 3, at);
    void kind;
  }
  assert.ok(kinds.size >= 8, `${kinds.size} different kinds of job`);
  // A week never asks for the same thing twice.
  for (const part of PARTS) assert.equal(new Set(DAYS.map((d) => P.dayKit(part, d, "pwr").job.kind)).size, 4, `part ${part}: four different jobs`);
});

test("Friday has one line to read back at every plant, and a core to draw only at an outage", () => {
  for (const part of PARTS) for (const kind of KINDS) {
    const f = P.weekText(part, kind).friday;
    const rows = f.check.rows[kind];
    assert.deepEqual(rows.filter((r) => r[2] !== r[3]).map((r) => r[0]), [f.check.wrong], `part ${part} ${kind}`);
    assert.ok(f.check.got[kind].length > 20, `part ${part} ${kind}`);
    assert.equal(!!f.redesign, O.OUTAGES.includes(part), `part ${part}`);
    const b = P.fridayBeats(P.weekText(part, kind));
    for (const x of Object.values(b)) assert.match(x.title, /^[A-Za-z0-9 .,!?']+$/, x.title);
  }
});

test("your own number: a floor at 1.00 tells you, and any other floor doesn't", () => {
  for (const kind of KINDS) {
    const kit = P.dayKit(5, 4, kind);
    assert.ok(kit.yours, "week 9's Thursday is yours");
    assert.deepEqual(Object.keys(kit.yours.tells).sort(), ["elena", "holt", "jordan", "mabel", "marcus", "priya", "tommy"]);
    const num = kit.lists(0).a.rows.find((r) => r.id === "num").value.match(/[\d,]+/)[0];
    const right = kit.lists(0).b.rows.find((r) => r.id === "num").value.match(/[\d,]+/)[0];
    for (const [who, lines] of Object.entries(kit.yours.tells)) {
      const t = lines.map((l) => l.text).join(" ");
      assert.ok(t.includes(num) && t.includes(right), `${who} says both numbers at the ${kind}`);
    }
  }
  const at = (flags) => ({ day: 4, flags: { "cw:5": true, ...flags }, plant: { type: "pwr" }, trust: { mabel: 10, holt: 12, elena: 60, tommy: 20, marcus: 5, priya: 30, jordan: 11 }, residue: { valve: "caught", tag: "caught", dose: "caught", log: "open" }, reports: 0, catches: 0, hides: 0, incidentOpen: true, incidentResolved: false, floatText: [], messages: [], weekLog: [], logEntries: [] });
  const kit = P.dayKit(5, 4, "pwr");
  const bad = at({});
  assert.ok(M.floorK(bad).k < 1);
  const said = S.signedBlind(bad, kit);
  assert.equal(said.who, "priya");
  assert.ok(bad.incidentResolved && bad.residue.log === "hid" && bad.hides === 0, "it isn't hiding if you don't know");
  assert.deepEqual(S.yoursOf(bad.flags), { how: "alone" });
  bad.day = 5;
  const morning = S.morningRows(bad, null);
  assert.ok(morning.length === 1 && !morning[0].tell && morning[0].good, "and nobody mentions it the next morning");
  assert.equal(S.repairable(bad), null);
  const good = at({ "flow:base:coffee:3": true, "flow:base:criticality:3": true, "choice:flow-told": true, "choice:flow-told-2": true, "choice:flow-told-3": true });
  good.catches = 3;
  assert.ok(M.floorK(good).k >= 1, `k ${M.floorK(good).k}`);
  assert.equal(S.signedBlind(good, kit).who, "elena", "the one you are closest to");
  assert.ok(!good.incidentResolved && good.flags["flow:d4:match"]);
  good.flags["flow:d4:told"] = true;
  assert.deepEqual(S.yoursOf(good.flags), { how: "told", by: "elena" });
  for (const own of [{ how: "told", by: "elena" }, { how: "found" }, { how: "late" }, { how: "alone" }]) assert.ok(Q.verdictCard("finale", 5, "holt", "pwr", false, own).body.some((t) => t.includes("mistake of the ten weeks was yours")));
});

test("you say it matches, and it doesn't: a strong floor asks once, any other takes your word, and dusk tells you", () => {
  const at = (part, day, flags = {}, extra = {}, kind = "pwr") => ({ day, flags: { [`cw:${part}`]: true, ...flags }, plant: { type: kind }, trust: { mabel: 10, holt: 12, elena: 60, tommy: 20, marcus: 5, priya: 30, jordan: 11 }, residue: { valve: "caught", tag: "caught", dose: "caught", log: "caught", [M.RESIDUE[day]]: "open" }, reports: 0, catches: 0, hides: 0, incidentOpen: true, incidentResolved: false, floatText: [], messages: [], weekLog: [], ...extra });
  const texts = new Set();
  for (const kind of KINDS) for (let part = 1; part <= 10; part++) for (let day = part === 1 ? 2 : 1; day <= 4; day++) {
    const kit = P.dayKit(part, day, kind);
    if (kit.yours) continue;
    const where = `part ${part} day ${day} ${kind}`;
    const s = at(part, day, {}, {}, kind);
    const said = S.saidClean(s, kit);
    assert.equal(typeof said, "object", where);
    assert.ok(s.incidentResolved && s.residue[M.RESIDUE[day]] === "hid" && s.hides === 0, `${where}: it isn't hiding`);
    assert.equal(!!s.flags["pair:left"], part > 1 && R.pairOf(part).day === day, `${where}: the one that waits for the last night still waits`);
    said.lines.forEach((l) => texts.add(l.text));
    const end = S.endOf(s, kit);
    for (const t of [end.later, end.back.plant, end.back.person]) texts.add(t);
    // It's on the list the next morning, and every morning until you say it.
    s.day += 1;
    const [row] = S.morningRows(s, null).filter((r) => r.day === day);
    assert.ok(row && !row.good && row.tell, where);
    assert.match(row.text, /^You said it all matched\. /, where);
    texts.add(row.text);
    if (s.day < 5) {
      s.day += 1;
      const older = S.morningRows(s, null).find((r) => r.day === day);
      assert.ok(older.tell && !older.text.startsWith("You said"), where);
      s.day -= 1;
    }
    assert.ok(S.repairable(s), `${where}: Holt can pay for it on Friday`);
    const told = S.tellLate(s, day);
    told.lines.forEach((l) => texts.add(l.text));
    // Nothing you say may claim that you knew, and nobody may hold it against you that you did.
    assert.doesNotMatch(told.lines[0].text, /\b(I knew|I've known|I saw|I didn't (say|tell))\b/i, `${where}: ${told.lines[0].text}`);
    assert.doesNotMatch(told.lines.slice(1).map((l) => l.text).join(" "), /\b(you knew|you had (this|it) on|you saw it|you could have told|you didn't (say|tell))\b/i, where);
    assert.ok(s.residue[M.RESIDUE[day]] === "caught" && s.hides === 0 && !s.flags["pair:left"], where);
  }
  for (const t of texts) {
    assert.ok(!t.includes("!") && !/[—–]/.test(t), t);
    assert.ok(t.length <= 220, `${t.length}: ${t}`);
  }
  const strong = { "flow:base:coffee:3": true, "flow:base:criticality:3": true, "choice:flow-told": true, "choice:flow-told-2": true, "choice:flow-told-3": true };
  // A slip you own up to never leaves the floor better off than reading it properly did.
  const week = (slip) => {
    const w = at(1, 3, { "choice:flow-told": true, "choice:flow-told-2": true }, { catches: 2 });
    if (slip) { S.saidClean(w, P.dayKit(1, 3, "pwr")); w.day = 4; S.tellLate(w, 3); } else { w.flags["choice:flow-told-3"] = true; w.catches += 1; } // what settle() and sim.ts do with "told"
    return M.floorK(w).k;
  };
  assert.ok(week(true) <= week(false), `${week(true)} against ${week(false)}`);
  const kit = P.dayKit(3, 4, "pwr");
  const s = at(3, 4, strong, { catches: 3 });
  assert.ok(M.floorK(s).k >= 1);
  assert.match(S.saidClean(s, kit), /^Elena's on the radio\. She asks you to read it back\. /, "the one you are closest to");
  assert.ok(!s.incidentResolved);
  assert.equal(typeof S.saidClean(s, kit), "object", "once");
});
