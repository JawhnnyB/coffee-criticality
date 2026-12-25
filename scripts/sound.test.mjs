// The game makes its own sound (src/game/sound). These listen to it the only way a test can: is it there, is it as loud
// as it says, does it go round without a click, and does every name the game asks for exist.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-sound-"));
const src = (f) => JSON.stringify(join(root, "src/game", f));
writeFileSync(join(dir, "e.ts"), [
  `export * from ${src("sound/render.ts")};`,
  `export { EFFECTS } from ${src("sound/effects.ts")};`,
  `export { NAMES, isEffect } from ${src("sound/names.ts")};`,
  `export { SONGS } from ${src("sound/songs.ts")};`,
  `export { perform } from ${src("sound/score.ts")};`,
  `export { sceneFor, toneFor } from ${src("sound/jukebox.ts")};`,
  `export { hasSound } from ${src("cabs/sounds.ts")};`,
  `export { there } from ${src("cabs/kit.ts")};`,
  `export { voiceFor } from ${src("audio.ts")};`,
].join("\n"));
const out = join(dir, "e.mjs");
const built = spawnSync("npx", ["esbuild", join(dir, "e.ts"), "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--define:import.meta.env={}"], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr);
const S = await import(out);
/** The worst sample, and whether there's anything in there that isn't a number. */
const worst = (x) => {
  let m = 0;
  for (const s of [x.l, x.r]) for (const v of s) { if (!Number.isFinite(v)) return Infinity; if (Math.abs(v) > m) m = Math.abs(v); }
  return m;
};

test("every sound the game can ask for is made, as loud as it says, and never clips", () => {
  assert.deepEqual(Object.keys(S.EFFECTS).sort(), [...S.NAMES].sort());
  for (const id of S.NAMES) {
    const e = S.EFFECTS[id];
    const takes = S.render("fx", id);
    assert.equal(takes.length, e.takes ?? 1, id);
    for (const x of takes) {
      assert.ok(worst(x) < 0.985, `${id} clips`);
      assert.ok(Math.abs(x.l[x.l.length - 1]) < 0.003, `${id} ends on a click`);
    }
    // Shorter than the meter's window reads high, so only the rest are held to it.
    if (takes[0].l.length > S.RATE.fx * 0.06) assert.ok(Math.abs(S.loudness(takes[0], S.RATE.fx, 0.05).top - e.level) < 1.6, `${id} is ${S.loudness(takes[0], S.RATE.fx, 0.05).top.toFixed(1)}, not ${e.level}`);
  }
});

test("nothing that repeats is the same twice", () => {
  for (const id of ["foot.stone", "pistol", "lmg", "groan", "thud", "voice.mabel", "pin"]) {
    const [a, b] = S.render("fx", id);
    let same = a.l.length === b.l.length;
    if (same) for (let i = 0; i < a.l.length && same; i++) same = a.l[i] === b.l[i];
    assert.ok(!same, id);
  }
});

test("a step is under a voice, a voice is under a gun, and a grenade is over all of it", () => {
  const L = (id) => S.EFFECTS[id].level;
  assert.ok(L("foot.stone") < L("voice.mabel") && L("voice.mabel") < L("smg") && L("smg") < L("shotgun") && L("shotgun") < L("boom"));
});

test("every song is as loud as it says, has no hole in it, and goes round without a click", () => {
  const R = 16000;
  for (const [id, make] of Object.entries(S.SONGS)) {
    const song = make(), x = S.perform(song, R), n = x.l.length;
    assert.ok(worst(x) < 0.985, `${id} clips`);
    assert.ok(Math.abs(S.loudness(x, R).mean - song.level) < 0.8, `${id} loudness`);
    assert.ok(n / R > 45, `${id} is long enough to live with`);
    let step = 0;
    for (let i = 1; i < n; i++) step = Math.max(step, Math.abs(x.l[i] - x.l[i - 1]));
    assert.ok(Math.abs(x.l[0] - x.l[n - 1]) <= step, `${id} clicks where it joins`);
    for (let i = 0; i + R < n; i += R / 2) assert.ok(S.loudness({ l: x.l.subarray(i, i + R), r: x.r.subarray(i, i + R) }, R).top > song.level - 14, `${id} goes quiet at ${(i / R).toFixed(1)} s`);
  }
});

test("every place has a sound of its own, under the music", () => {
  for (const id of S.IDS.rooms) {
    const [x] = S.render("rooms", id);
    const q = S.loudness(x, S.RATE.rooms);
    assert.ok(q.mean < -32 && q.mean > -40, `${id} ${q.mean}`);
    assert.ok(worst(x) < 0.5, id);
  }
});

test("the same game makes the same sound", () => {
  const [a] = S.render("fx", "boom"), [b] = S.render("fx", "boom");
  assert.deepEqual(a.l.slice(0, 4000), b.l.slice(0, 4000));
});

test("every mode and room has a song, and the halls change after dark", () => {
  const modes = [...readFileSync(join(root, "src/game/sim.ts"), "utf8").split("export type Mode =")[1].split(";")[0].matchAll(/"([a-z]+)"/g)].map((m) => m[1]);
  assert.ok(modes.length > 20);
  for (const m of modes) for (const r of ["cafe", "parlor", "gate", "corridor", "control", "engineering", "reactor", "maintenance", "breakroom"]) assert.ok(S.sceneFor(r, m), `${r} ${m}`);
  assert.equal(S.sceneFor("cafe", "menu"), "title");
  assert.equal(S.sceneFor("cafe", "play"), "cafe");
  assert.equal(S.sceneFor("control", "play"), "plant");
  assert.equal(S.sceneFor("control", "play", true), "night");
  assert.equal(S.sceneFor("cafe", "play", true), "cafe");
  assert.equal(S.sceneFor("parlor", "horde"), "horde");
  assert.equal(S.sceneFor("gate", "play"), "lot");
  assert.equal(S.toneFor("cafe", "menu"), null);
});

test("a cue can say where it is", () => {
  assert.equal(S.there("groan", 0, 0), "groan@0.00,1.00");
  assert.equal(S.there("groan", -900, 0), "groan@-0.85,0.14");
  assert.ok(S.hasSound("groan@-0.85,0.14"));
  assert.ok(!S.hasSound("quack"));
});

test("everyone who talks has a voice", () => {
  for (const who of ["Mabel", "Mr. Holt", "Colt", "Elena", "Tommy", "Marcus", "Priya", "Jordan", "You", "Tommy's kid", "The board"]) assert.ok(S.isEffect(`voice.${S.voiceFor(who)}`), who);
});

test("no recordings: not one audio file ships with the game", () => {
  const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? all(join(d, f.name)) : [f.name]));
  assert.deepEqual(all(join(root, "public")).filter((f) => /\.(mp3|ogg|wav|m4a|aac|flac|opus)$/i.test(f)), []);
});
