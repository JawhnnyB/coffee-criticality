// Weekends you can say yes to (src/game/weekend/socials.ts and outings/). The owner, 24 December 2026: "Create social
// events and other events. We can turn it into weekend socials the player can opt into."
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k) };
const dir = mkdtempSync(join(tmpdir(), "socials-"));
const mods = ["weekend/socials", "weekend/places", "weekend/talk", "weekend/issues", "weekend/weekends", "weekend/outings/after", "flow/model", "flow/plan", "calendar", "coltVoice"];
await build({ entryPoints: mods.map((m) => join(root, "src/game", `${m}.ts`)), outdir: dir, outbase: join(root, "src/game"), bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, define: { "import.meta.env": "{}" }, logLevel: "error" });
const [S, P, T, I, W, A, M, , , V] = await Promise.all(mods.map((m) => import(pathToFileURL(join(dir, `${m}.mjs`)))));

const PLANTS = ["holt", "colt"];
const stepsOf = (s, plant) => (Array.isArray(s.steps[0]) ? s.steps[plant === "colt" ? 1 : 0] : s.steps);
const ALL = (n) => (n ? ALL(n - 1).flatMap((p) => [[...p, 0], [...p, 1]]) : [[]]);

test("somebody asks you somewhere after every week but the last", () => {
  assert.deepEqual(S.SOCIALS.map((s) => s.after), Array.from({ length: 19 }, (_, i) => i + 1));
  const hosts = S.SOCIALS.map((s) => s.host);
  assert.equal(new Set(hosts).size, 7, "all seven of them ask you, once at least");
  for (let i = 1; i < hosts.length; i++) assert.notEqual(hosts[i], hosts[i - 1], `the same person twice running, week ${i + 1}`);
  assert.equal(new Set(S.SOCIALS.map((s) => s.title)).size, 19);
  // Two of them go to homes that were painted before.
  const places = S.SOCIALS.flatMap((s) => PLANTS.map((p) => S.forPlant(s.scene, p)));
  for (const id of places) {
    const b = P.placeOf(id);
    assert.ok(b, id);
    assert.ok(existsSync(join(root, "public", b.src)), b.src);
    assert.ok(b.alt.length > 40);
  }
  assert.ok(new Set(places).size >= 19);
});

test("it is asked once, before the week begins, and never in the middle of one", () => {
  // Part 2 of the campaign: weeks 3 and 4 on the wall.
  assert.equal(S.socialDue({ "cw:1": true }, 1), null, "nobody asks a stranger");
  assert.equal(S.socialDue({ "cw:2": true }, 1).after, 2);
  assert.equal(S.socialDue({ "cw:2": true }, 2), null);
  assert.equal(S.socialDue({ "cw:2": true, "flow:tell": true }, 1), null, "a save from the middle of Monday");
  assert.equal(S.socialDue({ "cw:2": true }, 1, [2]), null, "you have been to that one");
  assert.equal(S.socialDue({ "cw:1": true, "rot:nights": true }, 5).after, 1);
  assert.equal(S.socialDue({ "cw:10": true, "rot:nights": true }, 5).after, 19);
  assert.equal(S.socialDue({ "cw:1": true, "rot:nights": true, "rot:reported": true }, 5), null);
  for (const flag of [S.wentKey(2), S.restKey(2)]) assert.equal(S.socialDue({ "cw:2": true, [flag]: true }, 1), null);
  // The weekend before the nights is still ahead of you when you've answered the one before the days.
  assert.equal(S.socialDue({ "cw:2": true, [S.wentKey(2)]: true, "rot:nights": true }, 5).after, 3);
  assert.equal(S.socialDue({}, 1), null, "a save from before the weeks");
});

test("going is worth something, and so is a weekend asleep", () => {
  for (const s of S.SOCIALS) {
    const st = { flags: { "cw:2": true } };
    const trust = {};
    S.wentTo(s, st, "holt", {}, (npc, n) => (trust[npc] = n));
    assert.equal(trust[s.host], 5);
    for (const n of s.there) assert.ok(trust[n] >= 3);
    assert.ok(st.flags[S.wentKey(s.after)]);
  }
  assert.equal(S.readOutings("holt").length, 19);
  assert.deepEqual(S.readOutings("colt"), []);
  S.clearOutings("holt");
  assert.deepEqual(S.readOutings("holt"), []);
  // Before the days: tell somebody on Monday, and you still have your evening.
  const f = { "cw:2": true };
  assert.ok(!S.restedDays(f));
  S.restedFrom(S.socialAfter(2), { flags: f });
  assert.ok(S.restedDays(f) && !S.restedNights(f));
  assert.equal(M.evenings("told", 1, null, false).filter((e) => e.open).length, 1);
  assert.ok(M.evenings("told", 1, null, true).every((e) => e.open));
  // Before the nights: the screen wears you down more slowly.
  S.restedFrom(S.socialAfter(3), { flags: f });
  assert.ok(S.restedNights(f) && S.RESTED_DRAIN < 1 && S.RESTED_DRAIN > 0.5);
  assert.match(S.cardOf(S.socialAfter(3), "holt", {}, {}, true).stayNote, /first night/);
  assert.match(S.cardOf(S.socialAfter(2), "holt", {}, {}, false).stayNote, /Monday evening/);
});

test("somebody who isn't speaking to you didn't ask you, and you can go and say it", () => {
  const s = S.socialAfter(12); // Tommy's
  const issues = { tommy: "tag" };
  const card = S.cardOf(s, "holt", issues, {}, false);
  assert.equal(card.who, null);
  assert.match(card.line, /didn't ask you/);
  assert.match(card.go, /say it to Tommy/);
  const scene = S.sceneOf(s, "holt", [], [], [["tommy", "tag"]]);
  assert.match(scene[0].text, /You say: “I saw the wrong tag/);
  assert.equal(scene[1].who, "tommy");
  const st = { flags: {} };
  S.wentTo(s, st, "holt", issues, () => {});
  assert.equal(I.coldOver(issues, st.flags, "tommy"), null, "and then it's over");
  // Somebody else who will be there: they are named on the card, and it works the same way.
  const other = S.cardOf(S.socialAfter(1), "holt", { jordan: "hides" }, {}, true);
  assert.equal(other.who, "mabel");
  assert.match(other.goNote, /Jordan still aren't speaking/);
  // Staying home doesn't settle it.
  const home = { flags: {} };
  S.restedFrom(s, home);
  assert.equal(I.coldOver(issues, home.flags, "tommy"), "tag");
});

test("every scene can be played to the end, both ways, at both plants", () => {
  for (const s of S.SOCIALS) for (const plant of PLANTS) {
    const n = stepsOf(s, plant).filter((x) => "say" in x).length;
    assert.equal(n, 2, `week ${s.after}: two things to say`);
    for (let k = 0; k < n; k++) {
      const part = S.sceneOf(s, plant, Array(k).fill(0), [], []);
      assert.equal(part[part.length - 1].kind, "say");
      assert.equal(new Set(part[part.length - 1].labels).size, 2);
    }
    for (const picks of ALL(n)) for (const been of [[], S.SOCIALS.map((x) => x.after)]) {
      const all = S.sceneOf(s, plant, picks, been, []);
      assert.ok(all.every((b) => b.kind === "beat" && b.text), `week ${s.after} ${plant}`);
      assert.ok(all.length >= 12 && all.length <= 27, `week ${s.after} ${plant}: ${all.length}`);
      assert.ok(all.some((b) => b.who === s.host));
      // Everybody who gets trust for it has something to say in it, or you see them.
      const words = all.map((b) => `${b.as} ${b.text}`).join(" ");
      for (const npc of s.there) assert.ok(words.includes(S.nameOf(npc, plant)), `week ${s.after}: where is ${npc}?`);
    }
  }
});

test("an earlier weekend is remembered", () => {
  const text = (after, been) => S.sceneOf(S.socialAfter(after), "holt", [0, 0], been, []).map((b) => b.text).join(" ");
  assert.match(text(16, [1]), /right where you left it/);
  assert.doesNotMatch(text(16, []), /right where you left it/);
  assert.match(text(18, [4]), /You remember the stones/);
  assert.doesNotMatch(text(18, []), /You remember the stones/);
});

test("the next time you see them, they talk about it", () => {
  const words = new Set();
  for (let part = 2; part <= 10; part++) {
    const after = part * 2 - 2;
    const host = S.socialAfter(after).host;
    const missed = T.weekendLines(host, part, true, "holt", {});
    const went = T.weekendLines(host, part, false, "holt", { [S.wentKey(after)]: true });
    assert.equal(went[0].text, A.YOU_WERE_THERE[after].open[0], "and you hear all of it, however well they know you");
    assert.ok(went[went.length - 1].choices);
    assert.notEqual(went[0].text, missed[0].text);
    words.add(went[0].text);
    // Only the person whose weekend it was.
    const someone = ["mabel", "elena", "tommy", "marcus", "priya", "jordan"].find((n) => n !== host);
    assert.equal(T.weekendLines(someone, part, true, "holt", { [S.wentKey(after)]: true })[0].text, W.weekendOf(someone, part).open[0]);
  }
  assert.equal(words.size, 9);
  for (let part = 1; part <= 10; part++) {
    const after = part * 2 - 1;
    const n = S.socialAfter(after).night;
    assert.ok(n, `week ${after}: somebody says something on the first night`);
    for (const plant of PLANTS) {
      const went = T.outingNight(n.who, part, { [S.wentKey(after)]: true }, plant);
      const missed = T.outingNight(n.who, part, {}, plant);
      assert.ok(went && missed && went !== missed);
    }
  }
});

test("the lines keep the house rules", () => {
  const texts = new Map();
  const add = (t, most, where) => texts.set(`${where}: ${t}`, [t, most]);
  for (const s of S.SOCIALS) for (const plant of PLANTS) {
    const at = `week ${s.after} ${plant}`;
    assert.match(s.title, /^[A-Za-z0-9 .,']+$/, s.title);
    assert.ok(s.title.length <= 34, s.title);
    for (const [k, most] of [["ask", 200], ["rest", 200], ["when", 40], ["where", 40]]) add(S.forPlant(s[k], plant), most, at);
    if (s.night) for (const k of ["went", "missed"]) add(S.forPlant(s.night[k], plant), 190, at);
    for (const picks of ALL(2)) for (const been of [[], [1, 4]]) for (const b of S.sceneOf(s, plant, picks, been, [])) add(b.text, b.who ? 200 : 210, at);
    for (const st of stepsOf(s, plant)) if ("say" in st) for (const o of st.say) add(o.label, 60, at);
  }
  for (const w of Object.values(A.YOU_WERE_THERE)) for (const t of [w.open[0], ...w.more.map((m) => m[0]), ...w.ask.flat()]) add(t, 190, "after");
  for (const [where, [t, most]] of texts) {
    assert.ok(t.length > 1 && t.length <= most, `${t.length} of ${most}. ${where}`);
    assert.ok(!t.includes("!"), where);
    assert.ok(!/[—–]/.test(t), where);
    assert.doesNotMatch(t, /\b(snow|christmas|summer|autumn|winter|ocean|tide)\b/i, where);
    // They live in Pennsylvania.
    assert.doesNotMatch(t.replace(/Biscuit/g, ""), /\b(biscuits?|queue|rota|fortnight|car park|mum|whilst|crisps|rang|half past (one|two|three|four|five|seven|eight|nine|ten))\b/i, where);
  }
  assert.ok(texts.size > 400, `${texts.size}`);
});

test("Holt's weekends are not Colt's", () => {
  for (const s of S.SOCIALS) {
    const say = (plant) => ALL(2).flatMap((p) => S.sceneOf(s, plant, p, [1, 4], [])).concat([{ who: s.host, text: S.forPlant(s.ask, plant) }]);
    const mine = new Set(say("holt").filter((b) => b.who === "holt").map((b) => b.text));
    for (const b of say("colt")) {
      if (b.who === "holt") assert.ok(!mine.has(b.text), b.text);
      assert.doesNotMatch(b.text, /\b(Holt|Reggie|Reginald)\b/, b.text);
    }
    for (const b of say("holt")) assert.doesNotMatch(b.text, /\b(Colt|Russ)\b/, b.text);
    // Holt doesn't use contractions. Colt can't help it.
    for (const t of mine) assert.doesNotMatch(t, /\b(I'm|I've|don't|didn't|it's|can't|won't)\b/i, t);
  }
});

void V;

// The owner, 24 December 2026, about the race: "Could we get something racing on them? ... it feels off being empty".
test("the picture of the race goes with the story", () => {
  const s = S.SOCIALS.find((q) => q.scene === "out-track");
  assert.deepEqual(S.placesIn(s, "holt"), ["out-track", "out-track-grid", "out-track-crash", "out-track-over", "out-track-help"]);
  for (const pick of [0, 1]) {
    const seen = S.sceneOf(s, "holt", [pick, pick], [], []), told = seen.filter((b) => b.place).map((b) => [b.place, b.text]);
    assert.deepEqual(told.map(([p]) => p), ["out-track-grid", "out-track", "out-track-crash", "out-track-over", "out-track-help"]);
    assert.match(told[0][1], /five go-karts/); assert.match(told[2][1], /into the bales/); assert.match(told[3][1], /pulls off onto the grass/); assert.match(told[4][1], /down on one knee beside it/);
  }
  for (const w of S.SOCIALS) for (const plant of PLANTS) for (const id of S.placesIn(w, plant)) {
    const p = P.placeOf(id);
    assert.ok(p && existsSync(join(root, "public", p.src)), `${w.title}: ${id}`);
  }
});
