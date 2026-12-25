#!/usr/bin/env node
// Day weeks and night weeks take turns (src/game/calendar.ts), and what people are like on the first day of each
// (src/game/weekend): their weekend if you're on good terms, silence if something is wrong between you.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-swing-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "swing.mjs");
const mods = ["calendar", "campaign", "weekend/issues", "weekend/talk", "weekend/weekends", "weekend/coldWords", "aftermath/model", "aftermath/pairs", "aftermath/words", "nightwatch/handover", "content", "coltVoice", "aftermath/pairWords"];
writeFileSync(entry, mods.map((f, i) => `export * as m${i} from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n"));
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8" });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const M = await import(out);
const [CAL, K, I, T, WE, CW, A, P, WD, HO, C, V, PW] = mods.map((_, i) => M[`m${i}`]);
const PARTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const PEOPLE = Object.keys(C.NPCS);
const app = readFileSync(join(root, "src/game/GameApp.tsx"), "utf8");

test("week 1 is days, week 2 is nights, and the story is ten weeks; after it the count goes on", () => {
  const wall = PARTS.flatMap((n) => [CAL.weekName(n, false), CAL.weekName(n, true)]);
  assert.equal(wall.length, CAL.LAST_WEEK);
  wall.forEach((name, i) => assert.equal(name, `Week ${i + 1} · ${i % 2 ? "Night" : "Day"} shift`));
  for (const kind of ["pwr", "bwr", "pebble", "msr"]) for (const n of PARTS) assert.ok(K.cycleWeek(n, kind).label.startsWith(`Week ${2 * n - 1}${n <= 5 ? " of 10" : ""} · Day shift · `), K.cycleWeek(n, kind).label);
  assert.equal(CAL.nightWeek(CAL.STORY_PARTS), CAL.STORY_WEEKS);
  assert.deepEqual([CAL.weekOnWall(5, true), CAL.weekOnWall(6, false)], ["Week 10 of 10 · Night shift", "Week 11 · Day shift"]);
});

test("there is no way round the nights", () => {
  const friday = (verdict) => ({ ...K.freshCampaign(), holt: { ...K.freshRun(), week: 4, decided: { week: 4, verdict } } });
  for (const v of ["held", "lifted", "standdown"]) {
    const skipped = K.advanceWeek(friday(v), false, "holt").holt;
    assert.deepEqual([skipped.week, skipped.decided, skipped.standDown], [4, null, false], "it is the same week again");
    assert.equal(K.advanceWeek(friday(v), true, "holt").holt.week, 5);
  }
  // Leaving one plant's nights unfinished says nothing about the other plant.
  assert.equal(K.advanceWeek(friday("held"), false, "colt").holt.week, 5);
  // The Friday card has one way on, and it is the night week.
  assert.ok(!app.includes("new-shift-ending"));
  assert.ok(CAL.nightsUnfinished({ "rot:nights": true }));
  assert.ok(!CAL.nightsUnfinished({ "rot:nights": true, "rot:complete": true }) && !CAL.nightsUnfinished({}));
});

test("a first week whose nights were never stood starts again from the letter, even after Friday's card", () => {
  const done = { ...K.freshCampaign(), holt: { ...K.freshRun(), week: 1, decided: { week: 1, verdict: "held" } } };
  assert.equal(K.firstWeekAgain(K.freshCampaign(), false, false), true, "given up part-way");
  assert.equal(K.firstWeekAgain(done, false, false), true, "Friday done, nights not stood");
  assert.equal(K.firstWeekAgain(done, false, true), false, "the nights are stood: on to week 3");
  assert.equal(K.firstWeekAgain(done, true, false), false, "the crew already knows you");
});

test("starting a night week again keeps the days", () => {
  const flags = { "rot:nights": true, "rot:reported": true, "rot:dawn": true, "night:1:done": true, "night:2:try:1": true, "pair:left": true, "held:tommy:tag": true, "cw:3": true };
  CAL.restartNights(flags);
  assert.deepEqual(Object.keys(flags).sort(), ["cw:3", "held:tommy:tag", "pair:left", "rot:nights"]);
});

test("the buttons name the week that comes next, and the end waits for the last night", () => {
  assert.equal(K.verdictCard("held", 1, "holt").next, "Week 3 · Day shift");
  assert.equal(K.verdictCard("standdown", 4, "holt").next, "Week 9 · Stand-down");
  assert.equal(K.verdictCard("lifted", 5, "holt").next, "Week 11 · Day shift");
  assert.equal(K.verdictCard("finale", 5, "holt").next, "Week 11 · Day shift", "the ending is not the end of the save");
  assert.equal(K.verdictCard("held", 10, "holt").next, "Begin again from week 1");
  assert.equal(K.lastFriday(5).next, "Week 10 · Night shift");
  assert.match(K.lastFriday(5).body[0], /of the ten weeks\. Four nights/);
  assert.match(K.verdictCard("standdown", 4, "holt").body[0], /nights stand/);
  assert.match(K.verdictCard("finale", 5, "holt").body[0], /^Ten weeks\. Three outages/);
  // Nobody walks through a rope, not even for the last page.
  const book = { week: 5, site: "pwr", first: "left", second: "missed", accident: { camera: "core", stood: 4, start: 255, looks: 0 } };
  assert.ok(A.hallShutAtDawn(book, 5) && !A.hallShutAtDawn({ ...book, first: "fixed" }, 5) && !A.hallShutAtDawn({ ...book, accident: null }, 5) && !A.hallShutAtDawn(null, 5));
  assert.doesNotMatch(K.verdictCard("finale", 5, "holt", "pwr", true).body.join(" "), /walks the reactor hall/);
  // Your own mistake is the last pair of the story, and Marcus's comes on an outage week, the day before his board.
  assert.equal(PW.pairWords(5, "pwr").tell, "Tell Holt whose number it was");
  assert.match(PW.pairWords(4, "pwr").seed.goal, /Marcus before his board/);
  assert.ok(K.cycleWeek(4).outageFriday && P.pairOf(4).day === 4);
  // The three who see you on nights know which week is the last one.
  for (const who of ["elena", "jordan", "mabel"]) assert.deepEqual(WE.NIGHT_WEEKENDS[who].map((x, i) => (/last week of nights/i.test(x) ? i + 1 : 0)).filter(Boolean), [5], who);
});

// ---------------------------------------------------------------------------------------------------------------

const week1 = { flags: {}, residue: { valve: "open", tag: "open", dose: "open", log: "open" }, hides: 0, trust: {} };
const start = Object.fromEntries(PEOPLE.map((id) => [id, 40]));
const issues = (over, book = null, week = 1) => I.issuesOf({ ...week1, trust: { ...start }, ...over }, start, book, week);

test("people hold against you what you really did to them, and nothing else", () => {
  assert.deepEqual(issues({}), {});
  const res = (k) => ({ residue: { ...week1.residue, [k]: "hid" }, hides: 1 });
  assert.deepEqual(issues(res("valve")), { elena: "valve" });
  assert.deepEqual(issues(res("tag")), { tommy: "tag" });
  assert.deepEqual(issues(res("dose")), { marcus: "dose" });
  assert.deepEqual(issues(res("log")), { holt: "log" });
  // From week 3 on, each week's problems belong to other people. The week's pair has a Monday of its own.
  for (const week of PARTS.slice(1)) {
    const left = { residue: { valve: "hid", tag: "hid", dose: "hid", log: "hid" } };
    const got = issues(left, null, week);
    assert.equal(Object.keys(got).length, 3, `part ${week}`);
    assert.ok(Object.values(got).every((x) => x === "saw") && !got[P.pairOf(week).who] === !Object.keys(got).includes(P.pairOf(week).who));
  }
  assert.deepEqual(issues({ hides: 2 }), { jordan: "hides" });
  assert.deepEqual(issues({ hides: 3 }), { jordan: "hides", mabel: "hides" });
  assert.deepEqual(issues({ trust: { ...start, priya: 34 } }), { priya: "trust" });
  assert.deepEqual(issues({ trust: { ...start, priya: 37 } }), {}, "a bad day is not a problem");
  // Speaking up never costs you anybody.
  assert.deepEqual(issues({ residue: { valve: "caught", tag: "caught", dose: "caught", log: "caught" }, trust: { ...start, tommy: 60 } }), {});
  // Asked what you saw, more than once, and never answered.
  const book = { week: 2, site: "pwr", stood: 4, first: "left", second: "missed", accident: { camera: "yard", stood: 4, start: 270, looks: 0 }, trip: null, small: 0, felt: 3 };
  assert.deepEqual(issues({ flags: { "am:dodge:1": true, "am:dodge:2": true } }, book, 3), { tommy: "half" });
  assert.deepEqual(issues({ flags: { "am:dodge:1": true, "am:own:2": true } }, book, 3), {}, "said in the end");
  assert.deepEqual(issues({ flags: { "am:dodge:1": true } }, { ...book, first: "fixed" }, 3), {}, "nobody's half, so nobody's grudge");
  assert.deepEqual(issues({ flags: { "am:dodge:1": true } }, { ...book, second: "caught", accident: null }, 3), {});
  // It rides on the shift from Friday to Monday.
  const flags = {};
  I.holdIssues(flags, { tommy: "tag", jordan: "hides" });
  assert.deepEqual(I.heldIssues(flags), { tommy: "tag", jordan: "hides" });
  assert.deepEqual(I.heldIssues({}), {});
});

const talk = (npc, over = {}, day = 1, flags = {}) => {
  const s = { mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "x", text: "usual" }], day, trust: { [npc]: 60 }, flags };
  const took = T.openingTalk(s, { after: null, week: 3, site: "pwr", plant: "holt", issues: {}, close: true, ...over });
  return { s, took, texts: s.dialogue.map((l) => l.text) };
};

test("the first day of every day week, all seven have something new to tell you", () => {
  const heard = new Set();
  for (const plant of ["holt", "colt"]) for (const week of PARTS.slice(1)) for (const npc of PEOPLE) {
    const { s, took, texts } = talk(npc, { week, plant });
    assert.ok(took, `${npc} ${week}`);
    assert.ok(!texts.includes("usual"), "it replaces welcome back, which was the same every week");
    assert.equal(s.dialogue.length, 3);
    assert.ok(s.dialogue.every((l) => l.speaker === WD.NAME[npc]));
    const c = s.dialogue.at(-1).choices;
    assert.equal(c.length, 2);
    assert.equal(c[0].trust, c[1].trust, "neither answer is the wrong one");
    if (npc === "holt" || plant === "holt") {
      assert.ok(!heard.has(texts[0]), texts[0]);
      heard.add(texts[0]);
    }
    // Once. After that they're at work.
    assert.equal(talk(npc, { week, plant }, 1, s.flags).took, false);
    assert.equal(talk(npc, { week, plant }, 2).took && !P.pairWaiting(week, 2, npc, {}), false, "only on the first day");
  }
  assert.equal(heard.size, 9 * 8);
  assert.equal(talk("tommy", { week: 1 }).took, false, "nobody asks a stranger about their weekend");
});

test("somebody who only knows you a little stops after a line", () => {
  for (const week of PARTS.slice(1)) for (const npc of PEOPLE) {
    const { s, texts } = talk(npc, { week, close: false });
    assert.equal(texts.length, 2);
    assert.equal(texts[0], WE.weekendOf(npc, week).open[0]);
    assert.ok(!s.dialogue.some((l) => l.choices));
  }
});

test("somebody with a problem with you doesn't talk to you until you say it", () => {
  const cases = [["elena", "valve"], ["tommy", "tag"], ["marcus", "dose"], ["holt", "log"], ["jordan", "hides"], ["mabel", "hides"], ...PEOPLE.flatMap((n) => [[n, "half"], [n, "trust"]])];
  for (const plant of ["holt", "colt"]) for (const [npc, issue] of cases) {
    const o = { issues: { [npc]: issue }, plant };
    const flags = {};
    const one = talk(npc, o, 1, flags);
    assert.equal(one.s.dialogue.length, 2);
    assert.ok(!one.s.dialogue[0].choices && one.s.dialogue[0].speaker !== WD.NAME[npc], "you see it before you hear it");
    assert.ok(one.texts[1].length < 125 && one.s.dialogue[1].speaker === WD.NAME[npc]);
    const [own, leave] = one.s.dialogue[1].choices;
    // Leave it: nothing more today, and it's still there tomorrow.
    flags[leave.flag] = true;
    const two = talk(npc, o, 1, flags);
    assert.equal(two.texts.length, 1);
    assert.ok(!two.s.dialogue[0].choices);
    assert.ok(talk(npc, o, 2, flags).s.dialogue[1].choices);
    // Say it: they answer at length, and on the first day you get their weekend after all.
    flags[own.flag] = true;
    assert.ok(own.reply.length > 60 && own.trust > 0 && own.culture > 0);
    assert.equal(talk(npc, o, 1, flags).texts[0], WE.weekendOf(npc === "holt" && plant === "colt" ? "colt" : npc, 3).open[0]);
  }
  // Only them.
  assert.equal(talk("priya", { issues: { tommy: "tag" } }).texts.length, 3);
});

test("work comes before a grudge, and a grudge keeps a warning from you", () => {
  // They have been waiting to ask about the last night: that, first.
  const ledger = { week: 2, site: "pwr", stood: 4, first: "left", second: "missed", accident: { camera: "yard", stood: 4, start: 270, looks: 0 }, trip: null, small: 0, felt: 3 };
  const after = A.afterFor(ledger, 3, {});
  assert.match(talk("tommy", { after, issues: { tommy: "tag" } }).texts.join(" "), /my half/);
  // The week's first half goes unsaid while they aren't speaking to you.
  const p = P.pairOf(3);
  const seed = PW.pairWords(3, "pwr").seed.lines[0][0];
  assert.equal(talk(p.who, {}, p.day).texts[0], seed);
  const cold = talk(p.who, { issues: { [p.who]: "trust" } }, p.day);
  assert.ok(!cold.texts.includes(seed));
  assert.equal(talk(p.who, { issues: { [p.who]: "trust" } }, p.day, { [I.saidIt(p.who)]: true }).texts[0], seed);
  // And the card before each night says so.
  const base = { residue: week1.residue, maintDone: true, shuffleDone: false, ended: "a" };
  for (const week of PARTS.slice(1)) {
    const row = (c) => HO.handoverRows(base, 2, { week, site: "pwr", first: "unseen", settled: false, over: null, cold: c })[0].text;
    assert.match(row(true), /weren't speaking/);
    assert.doesNotMatch(row(false), /weren't speaking/);
  }
});

test("the last night and the weekend share a Monday talk, last night first", () => {
  const ledger = { week: 2, site: "pwr", stood: 4, first: "left", second: "missed", accident: { camera: "yard", stood: 4, start: 270, looks: 0 }, trip: null, small: 0, felt: 3 };
  const { texts } = talk("marcus", { after: A.afterFor(ledger, 3, {}) });
  assert.equal(texts.length, 4);
  assert.equal(texts[0], PW.pairWords(2, "pwr").during.marcus);
  assert.equal(texts[1], WE.weekendOf("marcus", 3).open[0]);
});

test("the first night of every night week: Elena, Jordan and Mabel, once each", () => {
  const seen = new Set();
  for (const week of PARTS) {
    const e = T.turnoverWeekend(week, {}, {});
    assert.equal(e.who, "elena");
    seen.add(e.text);
    for (const npc of ["mabel", "jordan"]) {
      const s = { mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "x", text: "usual" }], day: 5, trust: {}, flags: { endingWalk: true } };
      T.nightWalkTalk(s, 1, week, {});
      // One more line in the weeks when the weekend itself was theirs to tell (weekend/socials.ts).
      const outing = T.outingNight(npc, week, {}, "holt");
      assert.equal(s.dialogue.length, outing ? 3 : 2);
      if (outing) assert.equal(s.dialogue[0].text, outing);
      seen.add(s.dialogue[outing ? 1 : 0].text);
      if (npc === "jordan") assert.equal(T.radioWeekend(week, {}, s.flags), null, "not twice");
      T.nightWalkTalk(s, 2, week, {});
      assert.equal(s.dialogue.length, 1, "only on the first night");
    }
    assert.equal(T.radioWeekend(week, {}, {}), WE.NIGHT_WEEKENDS.jordan[week - 1], "on the radio if you didn't walk past him");
  }
  assert.equal(seen.size, 30);
  // Cold: she doesn't ask, he only checks the radio.
  assert.equal(T.turnoverWeekend(4, { elena: "valve" }, {}).who, null);
  assert.equal(T.radioWeekend(4, { jordan: "hides" }, {}), "Radio check.");
});

test("the lines keep the house rules", () => {
  const texts = new Set();
  const walk = (v) => {
    if (typeof v === "string") texts.add(v);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  for (const m of [WE, CW]) walk(Object.fromEntries(Object.entries(m).filter(([, v]) => typeof v !== "function")));
  for (const p of ["holt", "colt"]) for (const n of PEOPLE) for (const i of ["valve", "tag", "dose", "log", "hides", "half", "trust"]) walk(T.coldLines(n, i, 1, {}, p));
  for (const t of texts) {
    assert.ok(!t.includes("!"), t);
    assert.ok(!/[—–]/.test(t), t);
    assert.ok(t.length <= 190, `${t.length}: ${t}`);
    assert.doesNotMatch(t, /\b(snow|christmas|summer|autumn|ocean|tide|jellyfish)\b/i, t);
  }
  for (const who of Object.keys(WE.WEEKENDS)) for (const w of WE.WEEKENDS[who]) for (const [label] of w.ask) assert.ok(label.length <= 90);
  // Holt doesn't use contractions about himself. Colt does.
  const holt = JSON.stringify(WE.WEEKENDS.holt.map((w) => [w.open, w.more, w.ask.map((a) => a[1])]));
  assert.doesNotMatch(holt, /\b(I'm|I've|don't|didn't|it's|can't|won't)\b/i);
  assert.ok(texts.size > 600, `${texts.size}`);
});
