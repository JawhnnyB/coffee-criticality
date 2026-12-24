#!/usr/bin/env node
// What the core page says must match the k it shows, and Priya signs only at a finished run that holds best.
// A "holding" verdict at k 1.20 would tell the player a runaway core is fine.
import assert from "node:assert/strict";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-desk-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
writeFileSync(join(dir, "in.ts"), `export * from ${g("neutrons/model.ts")};\nexport { TERM_LESSONS } from ${g("academy/lessons.ts")};\nexport { CURRICULUM } from ${g("academy/curriculum.ts")};\nexport { OPENMC } from ${g("academy/openmcResults.ts")};\nexport { withTypeDefaults, DEFAULT_PLANT } from ${g("plant.ts")};`);
const out = join(dir, "desk.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const M = await import(out);
const KINDS = ["pwr", "bwr", "msr", "pebble"];

test("a runaway core is never called holding, and a fading one is called fading", () => {
  assert.equal(M.verdict(1.2).word, "Growing");
  assert.equal(M.verdict(1.0).word, "Holding");
  assert.equal(M.verdict(0.8).word, "Dying out");
  assert.match(M.verdict(1.2).line, /1,000 neutrons make 1,200/);
});

test("Priya signs at the finished run closest to k = 1, and the builder starts somewhere else", () => {
  for (const kind of KINDS) {
    const pts = M.KNOB[kind].pts;
    const at = M.holdIndex(kind);
    for (const [, k] of pts) assert.ok(Math.abs(pts[at][1] - 1) <= Math.abs(k - 1), kind);
    assert.ok(Math.abs(pts[at][1] - 1) < 0.016, `${kind}: the best run is ${pts[at][1]}`);
    assert.notEqual(M.START[kind], at, `${kind}: nothing to find if the slider already holds`);
  }
});

test("a plant shows the k of the run it was signed at, and an old save gets the run that holds", () => {
  assert.equal(M.runOf({ type: "pwr", setting: 500 }).k, 1.14774);
  assert.equal(M.runOf({ type: "pwr" }).x, 1500);
  assert.equal(M.runOf({ type: "pebble", setting: 1500 }).x, 100);
});

test("every lesson an Academy page asks for exists, and every lesson has a page", () => {
  const asked = new Set(M.CURRICULUM.flatMap((t) => t.desk));
  for (const id of asked) assert.ok(M.TERM_LESSONS[id], id);
  for (const id of Object.keys(M.TERM_LESSONS)) assert.ok(asked.has(id), `${id} is on no page`);
});

test("no lesson points at a control that is not there, or repeats the old mistakes", () => {
  const all = Object.values(M.TERM_LESSONS).map((l) => [l.id, [l.title, l.what, l.plain, ...l.steps, l.equation].join("\n")]);
  for (const [id, text] of all) assert.doesNotMatch(text, /toggle|slider|size class|this card|these cards|k-ladder|classroom|less rod|heroics/i, id);
  const say = Object.fromEntries(all);
  assert.match(say["B²"], /not of the vessel/);
  assert.match(say.k, /k is a little high, put a rod in/);
  assert.match(say.six, /raises f and η, and lowers p/);
  assert.match(say.MTC, /k went up/);
});

test("the slowing-down lesson's bumps come from the formula it prints", () => {
  const u = Math.log(2e6 / 0.025);
  const xi = (A) => (A === 1 ? 1 : 1 + ((A - 1) ** 2 / (2 * A)) * Math.log((A - 1) / (A + 1)));
  assert.equal(Math.round(u / xi(1)), 18);
  assert.equal(Math.round(u / xi(12)), 115);
  assert.equal(Math.round(u / xi(4)), 43);
  const text = M.TERM_LESSONS["Σ_s1→2"].steps.join(" ");
  for (const n of ["18", "115", "43"]) assert.ok(text.includes(n), n);
});

test("no screen shows the old made-up k", () => {
  for (const f of ["ReactorBuilder.tsx", "ParlorApps.tsx", "ResultsApp.tsx", "CoreCamApp.tsx", "GameApp.tsx", "academy/AcademyStage.tsx"]) {
    assert.doesNotMatch(readFileSync(join(root, "src/game", f), "utf8"), /computeKeff|kAt\(/, f);
  }
});
