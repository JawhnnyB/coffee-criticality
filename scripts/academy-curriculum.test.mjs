#!/usr/bin/env node
// The Academy's numbers are either cited or marked approximate with how near they are, and the ΔT bench's
// approximate coefficients sit inside the real ranges the bench tells the player about.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-accur-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "cur.mjs");
writeFileSync(
  entry,
  [
    `export { CURRICULUM, topicForDay } from ${JSON.stringify(join(root, "src/game/academy/curriculum.ts"))};`,
    `export { REFS, NO_PAGES } from ${JSON.stringify(join(root, "src/game/academy/refs.ts"))};`,
    `export { POWER_DEFECT, COOLANT_COEFF, KINETICS } from ${JSON.stringify(join(root, "src/game/benchStep.ts"))};`,
  ].join("\n"),
);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const C = await import(out);

test("every key number is either cited or marked approximate with a reason", () => {
  let approx = 0;
  for (const t of C.CURRICULUM) {
    for (const n of t.numbers) {
      if (n.approx) {
        approx++;
        assert.ok(n.approx.length > 20, `${t.id}: ${n.label} says how near`);
      } else assert.ok(n.cites?.length, `${t.id}: ${n.label} has a source`);
      for (const c of n.cites ?? []) {
        const r = C.REFS[c.ref];
        assert.ok(r, `${t.id}: ${c.ref} exists`);
        assert.ok(t.refs.includes(c.ref), `${t.id}: ${c.ref} is in the topic's source list`);
        // The page itself. Only a web page may say it has none.
        if (c.page === C.NO_PAGES) assert.equal(r.kind, "web", `${t.id}: ${n.label} cites ${c.ref} with no page`);
        else assert.match(c.page, /\d/, `${t.id}: ${n.label} names a page in ${c.ref}`);
      }
    }
    for (const r of t.refs) assert.ok(C.REFS[r], `${t.id}: ref ${r}`);
    assert.ok(Array.isArray(t.approx), `${t.id} lists its approximations`);
  }
  assert.ok(approx >= 5, `the known approximations are flagged (${approx})`);
});

test("the approximate values the owner asked about are flagged where they appear", () => {
  const rows = C.CURRICULUM.flatMap((t) => t.numbers.map((n) => ({ ...n, t: t.id })));
  for (const [topic, label] of [["lifecycle", /k∞/], ["leakage", /M²/], ["poisons", /Peak size/], ["types", /BWR pressure/]]) {
    const r = rows.find((x) => x.t === topic && label.test(x.label));
    assert.ok(r && r.approx, `${topic}: ${label} is marked approximate`);
  }
});

test("every question has exactly one right answer and a reason on every choice", () => {
  for (const t of C.CURRICULUM) {
    for (const q of [...t.questions, ...(t.floor ? [t.floor.question] : [])]) {
      assert.equal(q.choices.filter((c) => c.ok).length, 1, q.id);
      for (const c of q.choices) assert.ok(c.why.length > 10, `${q.id}: ${c.label}`);
    }
  }
});

test("the ΔT bench's approximate PWR coefficients sit inside the ranges it quotes", () => {
  const defect = C.POWER_DEFECT.pwr * 1e5;
  assert.ok(defect >= 1000 && defect <= 3000, `power defect ${defect} pcm`);
  const perF = (C.COOLANT_COEFF.pwr * 1e5) / 1.8;
  assert.ok(perF <= 0 && perF >= -45, `coolant coefficient ${perF} pcm/°F`);
  assert.equal(C.KINETICS.beta, 0.0065);
  assert.ok(C.KINETICS.lambda >= 0.05 && C.KINETICS.lambda <= 0.1, "λ_eff within DOE's 0.05–0.1 /s");
});

test("Fridays read peaking; the other days walk the path in order", () => {
  for (const d of [5, 10, 15, 45]) assert.equal(C.topicForDay(d).id, "limits");
  assert.equal(C.topicForDay(1).id, "fission");
  assert.equal(C.topicForDay(6).id, "delayed");
});

test("a DOE handbook citation opens the PDF at the page it names", () => {
  // The covers and earlier modules put a fixed number of pages in front of each module.
  const front = { "NP-01": 21, "NP-03": 24, "NP-04": 92 };
  let seen = 0;
  for (const t of C.CURRICULUM) {
    for (const n of t.numbers) {
      for (const c of n.cites ?? []) {
        const m = /^(NP-0\d) p\. (\d+)$/.exec(c.page);
        if (!m) continue;
        seen++;
        assert.equal(c.pdf, Number(m[2]) + front[m[1]], `${n.label}: ${c.page}`);
      }
    }
  }
  assert.ok(seen >= 25, `${seen} handbook pages`);
});
