/**
 * Weeks 3 to 19 (the owner, 26 December 2026: "take the lessons learned from this week one debug and apply it to the
 * rest of the weeks"): everybody you pass, every evening and every morning at Mabel's lets you answer, nobody says the
 * same thing twice, and the talks you walk in on have both people in them.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-asks-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
const read = (p) => readFileSync(join(root, "src/game", p), "utf8");
writeFileSync(join(dir, "in.ts"), `export * as S from ${g("sim.ts")};
export * as M from ${g("flow/model.ts")};
export * as P from ${g("flow/plan.ts")};
export * as A from ${g("flow/weekAsks.ts")};
export * as T from ${g("flow/weekTalk.ts")};
export * as H from ${g("flow/settle.ts")};
export * as F from ${g("floorTalks.ts")};
export * as O from ${g("social.ts")};
export * as V from ${g("coltVoice.ts")};
export * as X from ${g("plant.ts")};
export * as N from ${g("weekend/weekends.ts")};
export * as Q from ${g("weekend/talk.ts")};
`);
const out = join(dir, "asks.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" } });
const { S, M, P, A, T, H, F, O, V, X, N, Q } = await import(out);

const PEOPLE = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];
const PARTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const DAYS = [1, 2, 3, 4];
/** Every answer in a week, with who it is and where. */
const asksOf = (part) => {
  const w = A.WEEK_ASKS[part];
  return [
    ...PEOPLE.flatMap((id) => w.small[id].map((ask, i) => ({ who: id, at: `part ${part} ${id} ${i}`, ask, pass: true }))),
    ...w.mornings.map((ask, i) => ({ who: "mabel", at: `part ${part} morning ${i + 1}`, ask, day: i + 1 })),
    ...DAYS.flatMap((d) => Object.entries(w.eve[d]).map(([who, ask]) => ({ who, at: `part ${part} evening ${d} ${who}`, ask }))),
    ...w.mabels.map((ask, i) => ({ who: "mabel", at: `part ${part} Mabel's ${i}`, ask })),
  ];
};

test("every line somebody says to you in weeks 3 to 19 has two answers", () => {
  for (const part of PARTS) {
    const w = P.weekText(part), a = A.WEEK_ASKS[part];
    assert.ok(a, `part ${part}`);
    for (const id of PEOPLE) assert.equal(a.small[id].length, w.small[id].length, `part ${part} ${id}`);
    assert.equal(a.mornings.length, 5);
    assert.equal(a.mabels.length, w.mabels.length, `part ${part}`);
    for (const d of DAYS) assert.deepEqual(Object.keys(a.eve[d]).sort(), Object.keys(w.days[d].eve).sort(), `part ${part} day ${d}`);
    for (const { ask, at } of asksOf(part)) { assert.equal(ask.length, 2, at); assert.notEqual(ask[0][0], ask[1][0], at); assert.notEqual(ask[0][1], ask[1][1], at); }
  }
});

test("they fit a phone, nobody shouts or uses a dash for a breath, and nobody says what time of year it is", () => {
  for (const part of PARTS) for (const { ask, at } of asksOf(part)) for (const [you, them] of ask) {
    assert.ok(you.length <= 48, `${at} ${you.length}: ${you}`);
    for (const plant of ["holt", "colt"]) { const t = V.plantText(them, plant); assert.ok(t.length <= 165, `${at} ${t.length}: ${t}`); }
    for (const t of [you, them]) { assert.doesNotMatch(t, /—|–|!|[{}|]/, `${at}: ${t}`); assert.doesNotMatch(t, /\b(snow|tide|sea|ocean|summer|winter|autumn|spring|christmas)\b/i, `${at}: ${t}`); }
  }
});

test("nobody gives you the same answer twice, in any week", () => {
  const every = PARTS.flatMap((p) => asksOf(p).flatMap((a) => a.ask.map(([, them]) => them)));
  assert.ok(every.length > 500, String(every.length));
  assert.equal(new Set(every).size, every.length);
});

test("Holt has his own words and Colt has his, and Holt doesn't say don't", () => {
  for (const part of PARTS) for (const { who, ask, at } of asksOf(part)) {
    if (who !== "holt") continue;
    for (const [, them] of ask) {
      const holt = V.plantText(them, "holt"), colt = V.plantText(them, "colt");
      assert.notEqual(holt, colt, at);
      assert.doesNotMatch(holt, /\b(don|can|won|isn|didn|I)['’](t|m|ll|ve|d)\b/, `${at}: ${holt}`);
    }
  }
});

test("rule 1 still holds: the mornings and the people you pass don't give you the number", () => {
  for (const part of PARTS) {
    const w = P.weekText(part);
    for (const d of DAYS) {
      const numbers = (w.days[d].got.match(/\d[\d,.]+/g) ?? []).map((n) => n.replace(/[.,]$/, "")).filter((n) => n.length > 1);
      for (const { ask, at, day, pass } of asksOf(part)) {
        if (!pass && day !== d) continue;
        for (const t of ask.flat()) for (const n of numbers) assert.ok(!new RegExp(`(^|[^\\d])${n.replace(".", "\\.")}($|[^\\d])`).test(t), `${at} says ${n}: ${t}`);
      }
    }
  }
});

const week = (part, day, kind = "pwr") => {
  const s = S.createState();
  s.flags[`cw:${part}`] = true;
  s.flags[M.F.on] = true;
  s.plant = X.withTypeDefaults(X.DEFAULT_PLANT, kind);
  s.day = day;
  return s;
};

test("two real talks a week with everybody, on two different days, and never the same one again", () => {
  for (const part of PARTS) for (const id of PEOPLE) {
    const s = week(part, 1), heard = [];
    for (const day of [1, 2, 3, 4, 5]) {
      s.day = day;
      const word = H.passing(s, id);
      if (word) {
        heard.push(word.lines[0].text);
        // Until it's been said, it keeps.
        assert.equal(H.passing(s, id).lines[0].text, word.lines[0].text);
        word.had();
      }
      assert.equal(H.passing(s, id), null, `part ${part} ${id}: once a day`);
    }
    assert.equal(new Set(heard).size, heard.length, `part ${part} ${id} repeats`);
    assert.ok(heard.length >= 2, `part ${part} ${id}`);
    const talks = heard.length - [1, 2, 3, 4].filter((d) => M.kitFor({ ...s, day: d })?.small[id]).length;
    assert.equal(talks, 2, `part ${part} ${id}: ${talks} real talks`);
  }
  for (const id of PEOPLE) assert.equal(new Set(T.AGAIN_LATER[id]).size, 3, id);
});

test("an evening asks you something, whoever you spend it with, in every later week", () => {
  for (const part of PARTS) for (const day of DAYS) {
    const w = P.weekText(part);
    for (const who of [...Object.keys(w.days[day].eve), "mabel"]) for (const nth of [0, 1, 2]) {
      const lines = P.eveLines(w, day, who, nth);
      assert.equal(lines.filter((l) => l.ask).length, 1, `part ${part} day ${day} ${who}`);
      assert.ok(lines[lines.length - 1].ask, "at the end, so that you answer what they said");
    }
  }
  // Her daughter answers the door, so it isn't under Elena's name.
  assert.equal(P.eveLines(P.weekText(3), 3, "elena", 0)[1].who, null);
});

test("the talks you walk in on wait until both of them are standing there", () => {
  const talk = (npc, n) => {
    const s = week(4, 2);
    s.mode = "dialogue"; s.talkNpc = npc; s.dialogue = [];
    for (let i = 1; i < n; i++) s.flags[F.talkKey(npc, i)] = true;
    return s;
  };
  for (const set of F.FLOOR_TALK_SETS) for (const t of set.talks) {
    const s = talk(t.npc, t.n);
    for (const w of [set.weeks[0]]) { for (const k of Object.keys(s.flags)) if (k.startsWith("cw:")) delete s.flags[k]; s.flags[`cw:${w}`] = true; }
    const due = F.dueFloorTalk(s.flags, t.npc, t.n);
    O.addScene(s, false, []);
    assert.ok(!s.dialogue.some((l) => l.text === due.scene), `${due.id} played to an empty room`);
    const two = talk(t.npc, t.n); two.flags = { ...two.flags }; for (const k of Object.keys(two.flags)) if (k.startsWith("cw:")) delete two.flags[k]; two.flags[`cw:${set.weeks[0]}`] = true;
    O.addScene(two, false, [due.with]);
    assert.equal(two.dialogue[0].text, F.SEEN_HERE[due.id] ?? due.scene, due.id);
  }
  const ids = new Set(F.FLOOR_TALK_SETS.flatMap((x) => x.talks.map((t) => t.id)));
  for (const [id, line] of Object.entries(F.SEEN_HERE)) { assert.ok(ids.has(id), id); assert.ok(line.length <= 135, `${line.length}: ${line}`); assert.doesNotMatch(line, /office|doorway|\bdesk\b|—|–|!/, id); }
  const app = read("GameApp.tsx");
  assert.match(app, /guestRef\.current = flowOn\(s\) && planned\(s\)/);
  assert.match(app, /pins\[guest\.id\] = guest\.post/);
});

test("night weeks: on the way in, Mabel and Jordan tell you something you can answer, and don't say good night the same way four times", () => {
  for (const who of ["mabel", "jordan"]) {
    assert.equal(N.NIGHT_ASKS[who].length, N.NIGHT_WEEKENDS[who].length);
    assert.equal(new Set(N.NIGHT_BYE[who]).size, 4);
    for (let w = 1; w <= 10; w++) {
      const talk = (night) => { const s = { mode: "dialogue", talkNpc: who, dialogue: [], flags: {}, trust: {}, day: 1 }; Q.nightWalkTalk(s, night, w, {}, "holt"); return s.dialogue; };
      const first = talk(1);
      assert.equal(first.filter((l) => l.choices?.length === 2).length, 1, `${who} week ${w}`);
      assert.ok(!first[first.length - 1].choices, "and then they send you up");
      assert.deepEqual([2, 3, 4].map((n) => talk(n).at(-1).text), N.NIGHT_BYE[who].slice(1));
    }
    for (const t of [...N.NIGHT_BYE[who], ...N.NIGHT_ASKS[who].flat(2)]) { assert.ok(t.length <= 150, `${t.length}: ${t}`); assert.doesNotMatch(t, /—|–|!/, t); assert.doesNotMatch(t, /\b(snow|summer|winter|autumn|spring|christmas)\b/i, t); }
  }
});
