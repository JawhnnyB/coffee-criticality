import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["nightwatch/model.ts", "nightwatch/carryover.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);
const SITES = ["pwr", "bwr", "pebble", "msr"];

const open = { residue: { valve: "open", tag: "open", dose: "open", log: "open" }, maintDone: true, shuffleDone: false, ended: null, weekLog: [] };
const week = (r, more = {}) => ({ ...open, ...more, residue: { ...open.residue, ...r } });
const ids = (n) => n.events.map((e) => e.def.id).sort();
const stand = (input, night, site = "pwr", attempt = 0) => {
  const n = W.newNight(site, night, undefined, attempt);
  // Week 2 on: in week 1 valve 14 is the week's pair and waits for the last night (aftermath.test.mjs).
  W.applyCarry(n, W.carryover(input, night, 2));
  return n;
};
const heard = (n, text) => n.carriedRadio.some((r) => r.text.includes(text));

test("a clean week changes nothing, and the same save is the same night", () => {
  for (let k = 1; k <= 4; k++) assert.deepEqual(ids(stand(open, k)), ids(W.newNight("pwr", k)));
  assert.deepEqual(W.carryover(week({ valve: "hid" }), 1), W.carryover(week({ valve: "hid" }), 1));
});

test("what you hid takes one of tonight's places, on a camera of its own, and never makes the night longer", () => {
  for (const site of SITES)
    for (const [input, night, id] of [
      [week({ valve: "hid" }), 1, "valve-14"],
      [week({ tag: "hid" }), 2, "tag-sticker"],
      [week({}, { maintDone: false }), 2, "feed-pump"],
    ])
      for (let a = 0; a < 8; a++) {
        const n = stand(input, night, site, a);
        const hit = n.events.find((e) => e.def.id === id);
        assert.ok(hit?.fromDays, `${site} ${id}`);
        assert.equal(n.events.length, n.plan.starts.length);
        assert.equal(new Set(n.events.map((e) => e.def.camera)).size, n.events.length);
        assert.ok(!n.oddities.some((o) => o.def.camera === hit.def.camera));
      }
});

test("valve 14's pipe is on camera all night, so Compare does not give it away", () => {
  const scene = (n) => n.watch.cameras.find((c) => c.id === "aux").scene;
  assert.equal(scene(stand(week({ valve: "hid" }), 1)), "pwr-5-corridor-valve");
  assert.equal(scene(stand(open, 1)), "pwr-5-corridor");
  assert.ok(heard(stand(week({ valve: "hid" }), 1), "back on the floor"));
  assert.ok(heard(stand(week({ valve: "caught" }), 1), "repack is holding"));
});

test("the tag you hung is still there, and calling it in would be a mistake", () => {
  for (let a = 0; a < 12; a++) {
    const n = stand(week({ tag: "caught" }), 2, "pwr", a);
    assert.ok(heard(n, "still on pump B"));
    const busy = n.events.some((e) => e.def.camera === "turbine");
    assert.equal(n.oddities.some((o) => o.def.id === "tag"), !busy);
  }
});

test("a hidden dose sticker brings a radiation barrier problem sooner, with less time; the grid is not radiation", () => {
  for (const site of SITES)
    for (let a = 0; a < 12; a++) {
      const base = W.newNight(site, 3, undefined, a);
      const n = stand(week({ dose: "hid" }), 3, site, a);
      const hit = n.events.find((e) => e.fromDays);
      assert.equal(hit.def.accept[0], "barrier");
      const before = base.events.find((e) => e.def.id === hit.def.id);
      if (before) assert.ok(hit.start <= before.start && hit.def.escalate < before.def.escalate);
      assert.ok(heard(n, "chirping"));
    }
});

test("a hidden day log leaves the first pot empty for an hour, and Elena is curt; a kept one is quoted", () => {
  const hid = stand(week({ log: "hid" }), 1);
  assert.equal(hid.curt, true);
  assert.equal(W.brew(hid), false);
  hid.minute = 60;
  assert.equal(W.brew(hid), true);
  const kept = stand(week({ log: "caught" }, { weekLog: [{ text: "Caught the valve." }] }), 1);
  assert.ok(heard(kept, "Caught the valve.") && heard(kept, "kept the line"));
  assert.equal(stand({ ...open, ended: "a", shuffleDone: true }, 4).voice, "warm");
  assert.ok(heard(stand({ ...open, shuffleDone: true }, 4), "new core"));
  assert.equal(stand({ ...open, ended: "c" }, 1).voice, "terse");
});
