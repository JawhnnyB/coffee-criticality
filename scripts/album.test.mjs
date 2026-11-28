#!/usr/bin/env node
// The scrapbook (album.ts): nineteen pages earned with the crew, kept on this machine across weeks, and the
// twentieth (everyone at the café) once the rest are in.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-album-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "album.mjs");
writeFileSync(entry, ["album", "socialPlaces", "parlorPrizes", "social", "floorTalks"].map((f) => `export * from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n") + `\nexport { NPCS, emptyResidue } from ${JSON.stringify(join(root, "src/game/content.ts"))};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const A = await import(out);
const fresh = () => mem.clear();

const heardFloor = () => Object.fromEntries(A.ALL_FLOOR_TALKS.map((f) => [A.floorKey(f.id), true]));
const talk = (npc, flags, day = 6) => ({
  mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "X", text: "Hey." }], day, trust: { [npc]: 100 },
  flags: { ...heardFloor(), [`${npc}Talked`]: true, [`talks:${npc}:1`]: true, [`talks:${npc}:2`]: true, [`talks:${npc}:3`]: true, ...flags },
  ended: null, reports: 0, catches: 0, hides: 0, residue: A.emptyResidue(), maintDone: false,
});

function pngSize(path) {
  const png = readFileSync(path);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test("nineteen pages and the last one, each with its painting and a locked mosaic", () => {
  assert.equal(A.PAGES.length, 19);
  assert.equal(A.ALL_PAGES.length, 20);
  assert.equal(new Set(A.ALL_PAGES.map((p) => p.id)).size, 20);
  for (const p of A.ALL_PAGES) {
    assert.ok(A.BACKDROPS[p.id], p.id);
    assert.deepEqual(pngSize(join(root, "public/art/scenes/locked", `${p.id}.png`)), [32, 18], p.id);
    assert.ok(p.how.length > 20 && p.lines.length >= 4, p.id);
  }
  for (const npc of A.ALBUM_ORDER) assert.equal(A.personCount(npc, []).of, npc === "holt" ? 1 : 3, npc);
  assert.match(A.PAGES.find((p) => p.id === "flash-tommy").how, /toy padlock/);
});

test("a page goes in once, survives a new week (the profile, not the save), and ignores ids that aren't pages", () => {
  fresh();
  assert.deepEqual(A.readAlbum(), []);
  assert.equal(A.addToAlbum("place-holt"), true);
  assert.equal(A.addToAlbum("place-holt"), false);
  assert.equal(A.addToAlbum("nonsense"), false);
  assert.deepEqual(A.readAlbum(), ["place-holt"]);
  mem.delete("cc.save.v2");
  assert.deepEqual(A.readAlbum(), ["place-holt"], "kept in cc.profile");
  assert.deepEqual(A.albumCount(), { got: 1, of: 20 });
  assert.ok(A.freshPages.has("place-holt"), "marked new this session");
});

test("pages already earned in this week's save come in", () => {
  fresh();
  const got = A.backfillAlbum({ "gift:priya": true, "social:priya:3": true, "home:priya": true, "social:holt:3": true, "gift:holt": true });
  assert.deepEqual(got.sort(), ["flash-priya", "home-priya", "place-holt", "place-priya"]);
  assert.deepEqual(A.backfillAlbum({ "gift:priya": true }), []);
  assert.deepEqual(A.personCount("priya"), { got: 3, of: 3 });
});

test("playing a gift, a close scene and an evening puts each page in", () => {
  fresh();
  A.writeJar({ tokens: 0, pocket: ["elena"] });
  const g = talk("elena", {}, 2);
  g.trust.elena = A.NPCS.elena.startTrust;
  A.addScene(g, false);
  assert.ok(A.readAlbum().includes("flash-elena"));
  const c = talk("elena", { "social:elena:1": true, "social:elena:2": true });
  A.addScene(c, false);
  assert.ok(A.readAlbum().includes("place-elena"));
  const h = talk("elena", { ...c.flags, "gift:elena": true });
  A.addScene(h, false);
  assert.ok(A.readAlbum().includes("home-elena"));
  assert.deepEqual(A.personCount("elena"), { got: 3, of: 3 });
});

test("the café evening waits for all nineteen, plays once, and only through Mabel", () => {
  fresh();
  for (const p of A.PAGES.slice(1)) A.addToAlbum(p.id);
  assert.equal(A.finaleDue(), false, "eighteen isn't enough");
  A.addToAlbum(A.PAGES[0].id);
  assert.equal(A.finaleDue(), true);
  const done = { "social:holt:1": true, "social:holt:2": true, "social:holt:3": true, "gift:mabel": true, "home:mabel": true, "social:mabel:1": true, "social:mabel:2": true, "social:mabel:3": true };
  const notMabel = talk("holt", done);
  assert.notEqual(A.addScene(notMabel, false)?.title, A.FINALE.title);
  const s = talk("mabel", done);
  const sc = A.addScene(s, false);
  assert.equal(sc?.title, A.FINALE.title);
  const lines = s.dialogue.slice(1);
  assert.equal(lines[0].text, A.FINALE.invite.text);
  assert.equal(lines[1].backdrop, A.FINALE_ID);
  assert.deepEqual(new Set(lines.slice(1, -1).map((l) => l.speaker)), new Set(["Mabel", "Holt", "Elena", "Tommy", "Marcus", "Priya", "Jordan"]), "everyone speaks");
  assert.equal(lines.at(-1).choices.length, 2);
  assert.deepEqual(A.albumCount(), { got: 20, of: 20 });
  assert.equal(A.finaleDue(), false);
  assert.notEqual(A.addScene(talk("mabel", done), false)?.title, A.FINALE.title, "once");
});
