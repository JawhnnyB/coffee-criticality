import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-nw-"));
const entry = join(dir, "entry.ts");
writeFileSync(entry, ["nightwatch/model.ts", "nightwatch/plates.ts", "nightwatch/cameras.ts", "nightwatch/carryover.ts"].map((f) => `export * from ${JSON.stringify(join(root, "src/game", f))};`).join("\n"));
const out = join(dir, "nw.mjs");
const built = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr || built.stdout);
const W = await import(out);
const SITES = ["pwr", "bwr", "pebble", "msr"];

const file = (url) => join(root, "public", url.replace(/^\//, ""));

/** WebP width and height, from the file header. No decoder. */
function webpSize(buf) {
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  const b = buf.readUInt32LE(21);
  return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1];
}

const residue = { valve: "hid", tag: "hid", dose: "open", log: "open" };
const carried = [1, 2, 3, 4].flatMap((k) => W.carryover({ residue, maintDone: true, shuffleDone: false, ended: null }, k, 1).extras.map((x) => x.def)).concat(W.VALVE_14); // the valve waits for week 1's last night
const wanted = new Set(["pwr-5-corridor-valve", W.YOUR_TAG.visual, ...carried.map((e) => e.visual)]);
for (const site of SITES) {
  const w = W.siteWatch(site);
  for (const c of w.cameras) wanted.add(c.scene);
  for (const e of w.events) wanted.add(e.visual);
  for (const o of w.oddities) wanted.add(o.visual);
}

test("every camera, problem and oddity has its own picture, 960×540 and under 100 KB, and no file is unused", () => {
  for (const name of wanted) {
    if (W.LOOP_ONLY.has(name)) continue;
    const buf = readFileSync(file(W.plateUrl(name)));
    assert.deepEqual(webpSize(buf), [960, 540], name);
    assert.ok(buf.length < 100 * 1024, `${name} is ${buf.length} bytes`);
  }
  const used = new Set([...wanted].map((n) => `${n}.webp`));
  for (const url of Object.values(W.DESK_PICTURES)) used.add(url.split("/").pop());
  assert.deepEqual(readdirSync(join(root, "public/nightwatch/plates")).filter((f) => !used.has(f)), []);
  for (const site of SITES) {
    const events = [...W.siteWatch(site).events, ...carried];
    assert.equal(new Set(events.map((e) => e.visual)).size, events.length, `${site}: two problems share a picture`);
  }
});

test("every loop is a file with a still beside it, except the flicker, which is only motion", () => {
  for (const name of Object.keys(W.LOOPS)) {
    assert.ok(existsSync(file(W.loopUrl(name))), name);
    assert.ok(wanted.has(name), name);
    if (!W.LOOP_ONLY.has(name)) assert.ok(existsSync(file(W.plateUrl(name))), name);
  }
});

test("a night asks for every picture it can show, and the folder fits its budget", () => {
  const n = W.newNight("pwr", 4);
  const names = W.picturesFor(n);
  for (let m = 0; m < 360; m += 5) for (const c of n.watch.cameras) for (const v of W.visualsOn({ ...n, minute: m }, c.id)) {
    const { name } = W.parseVisual(v);
    if (name !== "rover" && name !== "van") assert.ok(names.includes(name), name);
  }
  const size = (d) => readdirSync(d).reduce((sum, f) => sum + (statSync(join(d, f)).isDirectory() ? size(join(d, f)) : statSync(join(d, f)).size), 0);
  // 88 stills and 10 loops. Two old sets of pictures would not fit beside them.
  assert.ok(size(join(root, "public/nightwatch")) < 7 * 1024 * 1024);
});

/** A stand-in 2D context that records what it is asked to draw. */
function recorder() {
  const ops = [];
  const props = { globalAlpha: 1 };
  return {
    ops,
    g: new Proxy(props, {
      get: (t, k) => (k in t ? t[k] : (...a) => (ops.push(`${String(k)}(${a.map(String)})`), { addColorStop() {} })),
      set: (t, k, v) => ((t[k] = v), true),
    }),
  };
}

test("the feed says so when a picture is missing, shows people only where they can walk, and Compare hides everything", () => {
  const blank = recorder();
  W.paintCamera(blank.g, "pwr-4-turbine", [], 1);
  assert.ok(blank.ops.some((o) => o.includes("NO PICTURE")));
  const draws = (scene, visuals, opts) => {
    const r = recorder();
    W.paintCamera(r.g, scene, visuals, 1, opts);
    return r.ops.length;
  };
  assert.ok(draws("pwr-4-turbine", ["rover:0.5"]) > draws("pwr-4-turbine", []));
  assert.equal(draws("pwr-1-containment", ["rover:0.5"]), draws("pwr-1-containment", []));
  assert.equal(draws("pwr-4-turbine", ["rover:0.5"], { normal: true }), draws("pwr-4-turbine", [], { normal: true }));
  for (const site of SITES) for (const c of W.siteWatch(site).cameras) assert.equal(W.canWalk(c.scene), !c.sealed, c.scene);
});
