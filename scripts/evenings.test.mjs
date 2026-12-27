// The first look (the owner, 25 December 2026: "Do step 1 and 2"): the title, Mabel before the letter, and every
// evening in a painted place that fits its words.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const read = (f) => readFileSync(join(root, "src/game", f), "utf8");
const dir = mkdtempSync(join(tmpdir(), "evenings-"));
await build({ entryPoints: ["flow/eveningPlaces", "flow/monday", "flow/days", "flow/plan", "motion/scenes"].map((m) => join(root, "src/game", `${m}.ts`)), outdir: dir, outbase: join(root, "src/game"), bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, define: { "import.meta.env": "{}" }, logLevel: "error" });
const at = (m) => import(pathToFileURL(join(dir, `${m}.mjs`)));
const [P, M, D, L, { MOVING }] = await Promise.all(["flow/eveningPlaces", "flow/monday", "flow/days", "flow/plan", "motion/scenes"].map(at));

const PEOPLE = ["mabel", "elena", "holt", "tommy", "marcus", "jordan", "priya"];
/** Every evening there is: who, the line you arrive on, and where that is. */
const all = [];
const firstWeek = [];
for (const who of ["mabel", "holt", "home"]) for (const call of ["told", "wrote", "left"]) { const l = M.eveningScene(who, call); firstWeek.push([1, l]); if (!l[0].at) all.push([1, 1, who, l[0].text]); }
for (const day of [2, 3, 4]) for (const who of [...PEOPLE, "home"]) for (const call of ["told", "left"]) {
  const first = D.laterEvening(day, who, call)[0].text;
  firstWeek.push([day, D.laterEvening(day, who, call)]);
  // Nobody offers an evening with Priya in the first week, so there's nothing written for one.
  if (who === "home" || !/^You go home/.test(first)) all.push([1, day, who, first]);
}
for (let w = 2; w <= 10; w++) {
  const text = L.weekText(w, "pwr");
  assert.ok(text, `week ${w}`);
  for (const day of [1, 2, 3, 4]) for (const who of Object.keys(text.days[day].eve)) all.push([w, day, who, L.eveLines(text, day, who, 0)[0].text]);
  text.mabels.forEach((_, n) => all.push([w, n + 1, "mabel", L.eveLines(text, 1, "mabel", n)[0].text]));
}

test("every evening has a painted place, with a picture and something moving in it", () => {
  assert.ok(all.length > 100, String(all.length));
  for (const [w, day, who, first] of all) {
    const p = P.evePlace(who, first);
    assert.ok(p, `week ${w} day ${day} ${who}: ${first}`);
    assert.ok(existsSync(join(root, "public", p.src)), p.src);
    assert.ok(MOVING[p.id], p.id);
    assert.ok(p.alt.length > 40, p.id);
  }
  for (const id of Object.keys(P.EVE_PLACES)) assert.ok(all.some(([, , who, first]) => P.evePlace(who, first).id === id) || firstWeek.some(([, l]) => l.some((x) => x.at === id)), `${id} is never seen`);
});

test("the place fits the words", () => {
  const where = (who, first, shut) => P.evePlace(who, first, shut).id;
  for (const [, , who, first] of all) {
    const id = where(who, first);
    if (/tailgate/.test(first)) assert.equal(id, "eve-tailgate", first);
    // She's in the picture on the tailgate, so it's only for evenings when she's sitting there.
    if (id === "eve-tailgate") assert.ok(who === "elena" && /tailgate/.test(first), first);
    if (/ROD\.BANK|CATCH|parlor/.test(first)) assert.equal(id, "eve-parlor", first);
    if (/lane|bowl/i.test(first)) assert.equal(id, "place-jordan", first);
    if (who === "home") assert.equal(id, "eve-home", first);
  }
  assert.equal(where("holt", M.eveningScene("holt", "told")[0].text), "eve-office");
  // Roped off after a bad night: you don't sit in the parlor.
  const golf = all.find(([, , who, first]) => who === "mabel" && where(who, first) === "eve-parlor");
  assert.notEqual(where("mabel", golf[3], true), "eve-parlor");
});

test("Monday ends at Mabel's counter, and Elena is out of the picture once she's gone", () => {
  for (const [day, lines] of firstWeek) for (const l of lines) if (l.at) { assert.ok(P.EVE_PLACES[l.at], l.at); assert.ok(MOVING[l.at], l.at); assert.ok(existsSync(join(root, "public", P.EVE_PLACES[l.at].src)), l.at); assert.equal(day, 1); }
  for (const call of ["told", "left"]) {
    let at = null;
    for (const l of M.eveningScene("mabel", call)) { at = l.at ?? at; if (l.who === "elena") assert.equal(at, "eve-cafe", l.text); }
    assert.equal(at, "eve-counter", "she's off to get her daughter");
  }
  assert.ok(M.eveningScene("mabel", "wrote").every((l) => (l.at ?? "eve-counter") === "eve-counter"));
  // No tailgate before Thursday of the first week.
  for (const [day, lines] of firstWeek) if (day < 4) for (const l of lines) assert.doesNotMatch(l.text, /tailgate/);
  // The owner's lines, word for word.
  const told = M.eveningScene("mabel", "told").map((l) => l.text).join(" ");
  assert.ok(told.includes("That's the whole reason for two sets of eyes. Everybody here is somebody's ride home."));
  assert.ok(told.includes("She's six. She thinks I drive the reactor. I've stopped correcting her."));
});

test("the title says what the game is called, and there's no terminal before it", () => {
  const menu = read("PixelMenu.tsx"), app = read("GameApp.tsx");
  assert.match(menu, /data-testid="game-title"/);
  assert.match(read("content.ts"), /TITLE = "Coffee & Criticality"/);
  // The page is sent before the browser's save has been read: nothing that depends on it is drawn until it has.
  assert.match(menu, /\{up \? <div [^\n]*data-testid="menu-ways"/);
  assert.ok(menu.indexOf("{plantPick}") > menu.indexOf('data-testid="menu-ways"'));
  assert.match(menu, /useState\(false\);\n {2}const \[sheet/);
  assert.ok(!/BootLog|BOOT_LINES/.test(app + read("ParlorApps.tsx")));
  // Two plants are only offered to somebody who has been to one.
  assert.match(app, /plantPick=\{\(saved \? !peekSave\(\)\?\.flags\[F\.letter\] : readYou\(\)\) \?/);
});

test("Mabel first, then the letter; and it comes back if you close the game before reading it", () => {
  const app = read("GameApp.tsx");
  assert.match(app, /walkIn\(readYou\(\) \?\? NEWCOMER, null, true\)/);
  const step = app.indexOf("s.flags[F.letter] && s.flags[F.cup]"), coffee = app.indexOf('free && beat === "coffee" && s.room === "cafe"');
  assert.ok(step > 0 && step < coffee);
  assert.match(app, /delete s\.flags\[F\.letter\];\s+setSaved\(writeSave\(s, true\)\)/);
});

test("the floor's k isn't on Monday's page until Monday's last card says what it is", () => {
  assert.match(read("GameApp.tsx"), /floor=\{s\.day === 1 && !planned\(s\) \? null : <FloorLine/);
  assert.ok(!read("flow/FlowScreens.tsx").includes("The floor's k "), "the notebook only shows what it's handed");
  assert.match(M.K_FIRST, /^In a reactor, a number called k/);
  for (const t of [M.K_FIRST, M.K_SHORT]) assert.ok(!/[!—–]/.test(t));
});

test("what a choice costs is in letters as big as the rest of it", () => {
  const f = read("flow/FlowScreens.tsx"), btn = f.slice(f.indexOf("export function CallBtn"), f.indexOf("/** What you saw, in Holt"));
  for (const n of [...btn.matchAll(/fontSize: (\d+)/g)].map((m) => Number(m[1]))) assert.ok(n >= 16, String(n));
  assert.ok(read("flow/WeekScreens.tsx").includes("<CallBtn"), "Tuesday on uses the same card");
});
if (process.env.LIST) for (const a of all) console.log(P.evePlace(a[2], a[3]).id.padEnd(13), `w${a[0]}d${a[1]}`.padEnd(6), a[2].padEnd(7), a[3].slice(0, 120));
