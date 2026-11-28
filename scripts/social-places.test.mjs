#!/usr/bin/env node
// Where the crew's moments happen (socialPlaces.ts): the memory a gift brings back, the place each close scene is
// set, and the evening at their home. Also the 19 paintings they show (tools/roomkit/social_scenes.py).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-places-"));
const entry = join(dir, "entry.ts");
const out = join(dir, "places.mjs");
writeFileSync(entry, ["socialPlaces", "parlorPrizes", "social", "socialScenes", "floorTalks"].map((f) => `export * from ${JSON.stringify(join(root, `src/game/${f}.ts`))};`).join("\n") + `\nexport { NPCS, emptyResidue } from ${JSON.stringify(join(root, "src/game/content.ts"))};`);
const b = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--loader:.png=empty", "--external:@tauri-apps/*"], { encoding: "utf8", cwd: root });
if (b.status !== 0) throw new Error(b.stderr || b.stdout);
const P = await import(out);
if (!globalThis.localStorage) {
  const m = new Map();
  globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const TOY_NPCS = ["mabel", "jordan", "elena", "tommy", "marcus", "priya"];
const ALL = ["mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"];
// Every overheard exchange already heard, so the talk gets to the scene under test.
const heardFloor = () => Object.fromEntries(P.ALL_FLOOR_TALKS.map((f) => [P.floorKey(f.id), true]));
const talk = (npc, flags, day = 4) => ({
  mode: "dialogue", talkNpc: npc, dialogue: [{ speaker: "X", text: "Hey." }], day, trust: { [npc]: 100 },
  flags: { ...heardFloor(), [`${npc}Talked`]: true, [`talks:${npc}:1`]: true, [`talks:${npc}:2`]: true, [`talks:${npc}:3`]: true, ...flags },
  ended: null, reports: 0, catches: 0, hides: 0, residue: P.emptyResidue(), maintDone: false,
});
const seenAll = (npc) => Object.fromEntries([1, 2, 3].map((t) => [`social:${npc}:${t}`, true]));

function pngSize(path) {
  const png = readFileSync(path);
  assert.equal(png.toString("latin1", 1, 4), "PNG", path);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test("20 paintings (19 moments and the café finale), each a 320x180 PNG on disk, one memory and one home per toy and a place for everyone", () => {
  const ids = Object.keys(P.BACKDROPS);
  assert.equal(ids.length, 20);
  for (const id of ids) {
    const bd = P.BACKDROPS[id];
    assert.equal(bd.src, `/art/scenes/${id}.png`);
    assert.deepEqual(pngSize(join(root, "public", bd.src)), [320, 180], id);
    assert.ok(bd.caption.length > 8 && bd.alt.length > 20, id);
  }
  for (const n of TOY_NPCS) {
    assert.equal(P.BACKDROPS[`flash-${n}`].kind, "memory");
    assert.equal(P.BACKDROPS[`home-${n}`].kind, "home");
    assert.ok(P.BACKDROPS[`home-${n}`].caption.startsWith("That evening"));
  }
  for (const n of ALL) assert.equal(P.BACKDROPS[P.CLOSE_PLACE[n]].kind, "place", n);
});

test("the backdrop at a line is the last one set at or before it, and an empty id takes it away", () => {
  const lines = [{ text: "a" }, { text: "b", backdrop: "flash-mabel" }, { text: "c" }, { text: "d", backdrop: "" }, { text: "e" }];
  assert.equal(P.backdropAt(lines, 0), undefined);
  assert.equal(P.backdropAt(lines, 1)?.id, "flash-mabel");
  assert.equal(P.backdropAt(lines, 2)?.id, "flash-mabel", "a choice's reply line (no backdrop of its own) keeps it");
  assert.equal(P.backdropAt(lines, 3), undefined);
  assert.equal(P.backdropAt(lines, 4), undefined);
  assert.equal(P.backdropAt(lines, 99), undefined);
});

test("each gift fades into its memory right after the line that brings it back, and out on the next", () => {
  for (const toy of P.TOYS) {
    const m = P.MEMORIES[toy.npc];
    const lines = P.withMemory(toy.npc, toy.scene);
    assert.equal(lines.length, toy.scene.length + m.lines.length, toy.npc);
    assert.equal(m.lines.length, 3, toy.npc);
    const at = m.after + 1;
    assert.equal(lines[at].backdrop, `flash-${toy.npc}`, toy.npc);
    assert.equal(P.backdropAt(lines, at + 2)?.kind, "memory");
    assert.equal(lines[at + 3].backdrop, "", "the scene comes back to the room");
    assert.equal(lines[at + 3].text, toy.scene[at].text);
    assert.ok(lines.at(-1).choices?.length, "the toy's question still ends it");
    assert.ok(m.lines.every((l) => l.speaker === lines[0].speaker), "they tell their own memory");
    assert.equal(toy.scene.filter((l) => l.backdrop !== undefined).length, 0, "the shelf's scene isn't changed");
  }
});

test("giving a toy plays the memory inside the gift, with the toy held up throughout", () => {
  P.writeJar({ tokens: 0, pocket: ["marcus"] });
  const s = talk("marcus", {}, 2);
  s.trust.marcus = P.NPCS.marcus.startTrust;
  P.addScene(s, false);
  const gift = s.dialogue.slice(1);
  assert.equal(gift.filter((l) => l.backdrop === "flash-marcus").length, 1);
  assert.ok(gift.every((l) => l.item === "/art/ui/toys/toy-marcus.png"));
  assert.ok(gift.some((l) => l.text.includes("slide nine")));
  assert.ok(P.knownAbout(s, "marcus").includes(P.MEMORIES.marcus.known), "the crew page remembers it");
});

test("every close (tier 3) scene is set in its place from its first line; tiers 1 and 2 aren't", () => {
  for (const n of ALL) {
    const flags = { [`social:${n}:1`]: true, [`social:${n}:2`]: true, mabelHeard: true, holtHeard: true, ...Object.fromEntries((P.SCENES[n].find((sc) => sc.tier === 3)?.needs ?? []).map((f) => [f, true])) };
    const s = talk(n, flags, 5);
    const sc = P.addScene(s, false);
    assert.equal(sc?.tier, 3, n);
    const start = s.dialogue.findIndex((l) => l.text === sc.lines[0].text);
    assert.equal(s.dialogue[start].backdrop, P.CLOSE_PLACE[n], n);
    assert.equal(P.backdropAt(s.dialogue, s.dialogue.length - 1)?.id, P.CLOSE_PLACE[n]);
    assert.equal(P.backdropAt(s.dialogue, start - 1), undefined, "the hello is in the room");
  }
  assert.deepEqual(P.inPlace("tommy", 2, [{ text: "x" }]), [{ text: "x" }]);
});

test("a home visit waits for the close scene and the gift, plays once, and never for Holt", () => {
  for (const n of TOY_NPCS) {
    P.writeJar({ tokens: 0, pocket: [] });
    assert.equal(P.homeDue({ ...seenAll(n) }, n), null, `${n}: no gift yet`);
    assert.equal(P.homeDue({ [`gift:${n}`]: true }, n), null, `${n}: not close yet`);
    const s = talk(n, { ...seenAll(n), [`gift:${n}`]: true }, 6);
    const sc = P.addScene(s, false);
    assert.equal(sc?.title, P.HOMES[n].title, n);
    const visit = s.dialogue.slice(1);
    assert.equal(visit[0].text, P.HOMES[n].invite.text, "they ask you at work first");
    assert.equal(visit[0].backdrop, undefined);
    assert.equal(visit[1].backdrop, `home-${n}`);
    assert.ok(visit.at(-1).choices?.length === 2, `${n}: the evening ends on a question`);
    assert.ok(s.flags[P.homeKey(n)]);
    assert.ok(P.knownAbout(s, n).includes(P.HOMES[n].known));
    const again = talk(n, { ...s.flags }, 6);
    assert.notEqual(P.addScene(again, false)?.title, P.HOMES[n].title, `${n}: once`);
  }
  assert.equal(P.homeDue({ ...seenAll("holt"), "gift:holt": true }, "holt"), null);
});

test("the hint points at the evening once the scenes are heard", () => {
  const flags = seenAll("priya");
  assert.match(P.nextHint({ trust: { priya: 100 }, day: 6, flags }, "priya"), /toy/);
  assert.match(P.nextHint({ trust: { priya: 100 }, day: 6, flags: { ...flags, "gift:priya": true } }, "priya"), /ask you something/);
  assert.match(P.nextHint({ trust: { priya: 100 }, day: 6, flags: { ...flags, "gift:priya": true, "home:priya": true } }, "priya"), /heard what they have to say/);
  assert.match(P.nextHint({ trust: { holt: 100 }, day: 6, flags: seenAll("holt") }, "holt"), /heard what they have to say/);
});

test("the paintings repaint the same, pixel for pixel", () => {
  const r = spawnSync("python3", ["tools/roomkit/social_scenes.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return; // no numpy/PIL here: art-check covers it
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
