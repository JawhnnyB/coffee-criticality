// The lot, painted again, and people who talk like people. The owner, 24 December 2026: "Is there any aspect like the van
// or buildings that need a touch up? ... Is there any talking animation or issues around the game that need to be
// addressed to make it feel like it's a real game?"
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const dir = mkdtempSync(join(tmpdir(), "finish-"));
await build({ entryPoints: ["chatter", "audio", "content", "roomAtlas", "plantLoops"].map((m) => join(root, "src/game", `${m}.ts`)), outdir: dir, bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, define: { "import.meta.env": "{}" }, logLevel: "error" });
const [Chat, Audio, C, A] = await Promise.all(["chatter", "audio", "content", "roomAtlas"].map((m) => import(pathToFileURL(join(dir, `${m}.mjs`)))));
const size = (f) => { const b = readFileSync(join(root, "public", f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test("a mouth does what the letters do", () => {
  assert.equal(Chat.mouthFor("mmm", 0), "shut"); assert.equal(Chat.mouthFor("big", 0), "shut"); assert.equal(Chat.mouthFor("dog so", 3), "shut"); assert.equal(Chat.mouthFor(". A", 0), "shut");
  assert.equal(Chat.mouthFor("ooh", 0), "round"); assert.equal(Chat.mouthFor("wait", 0), "round"); assert.equal(Chat.mouthFor("car", 0), "wide"); assert.equal(Chat.mouthFor("it", 0), "half");
  // Over a real line it isn't a metronome, it uses all four, and no shape goes on and on.
  for (const line of ["Hey, careful, she bites. Pump 2A. She's dead on purpose this week.", "Sit down, love. The night shift left that chair warm. I'm Mabel. I ran this floor for twenty years."]) {
    const said = []; for (let i = 0; i < line.length; i += Chat.MOUTHFUL) said.push(Chat.mouthFor(line, i));
    assert.equal(new Set(said).size, 4, said.join(" "));
    let run = 1, most = 1; for (let i = 1; i < said.length; i++) { run = said[i] === said[i - 1] ? run + 1 : 1; most = Math.max(most, run); }
    assert.ok(most <= 4, said.join(" "));
  }
});

test("everybody has their own voice, and a kid sounds like a kid", () => {
  for (const [who, voice] of [["Colt", "colt"], ["Holt", "holt"], ["Tommy", "tommy"], ["Tommy's kid", "kid"], ["Elena's daughter", "kid"], ["Addie", "kid"], ["Mabel", "mabel"]]) assert.equal(Audio.voiceFor(who), voice, who);
});

test("each of the crew has the second sheet of mouths", () => {
  for (const who of ["mabel", "holt", "colt", "elena", "tommy", "marcus", "priya", "jordan"]) assert.deepEqual(size(`art/ui/faces-crew/${who}-say.png`), [144, 288], who);
});

const gate = C.ROOMS.gate, atlas = A.ROOM_ATLAS.gate;
test("the lot on the screen is the lot you walk round", () => {
  const [w, h] = size("art/rooms/gate/candy.png");
  for (const s of atlas.stamps) assert.ok(s.sx >= gate.w && s.sx + s.sw <= w && s.sy >= 0 && s.sy + s.sh <= h && s.x >= 0 && s.x + s.sw <= gate.w && s.y >= 0 && s.y + s.sh <= gate.h, JSON.stringify(s));
  // Every building stands on its own footprint, and so does everything else you can bump into.
  for (const p of gate.props.filter((q) => ["roof", "van", "car", "yard", "stack"].includes(q.kind))) {
    const { x, y, w: pw, h: ph } = p.rect, on = atlas.stamps.filter((s) => s.kind === p.kind && s.x < x + pw && s.x + s.sw > x && Math.abs(s.foot - (y + ph)) <= 1);
    assert.ok(on.length >= 1, `${p.kind} ${p.label ?? ""} has no picture`);
    assert.ok(on.some((s) => s.x >= x - 12 && s.x + s.sw <= x + pw + 24), `${p.kind} ${p.label ?? ""} is wider than what you bump into`);
  }
  // A reactor building for each kind of reactor that has something on its roof. Molten salt has fans (hallPlant.ts).
  assert.deepEqual(atlas.stamps.filter((s) => s.kind.startsWith("dome-")).map((s) => s.kind).sort(), ["dome-bwr", "dome-pebble", "dome-pwr"]);
});

test("nobody waits for you inside a parked car", () => {
  const posts = [...["week.ts", "flow/model.ts"].flatMap((f) => [...readFileSync(join(root, "src/game", f), "utf8").matchAll(/room: "gate"(?: as const)?, x: (\d+), y: (\d+)/g)])].map((m) => [Number(m[1]), Number(m[2])]);
  assert.ok(posts.length > 8, String(posts.length));
  for (const [x, y] of posts) for (const p of gate.props) if (["car", "yard", "picnic"].includes(p.kind)) assert.ok(x < p.rect.x - 12 || x > p.rect.x + p.rect.w + 12 || y < p.rect.y - 4 || y > p.rect.y + p.rect.h + 12, `${x},${y} is in the ${p.kind}`);
});

test("the lot paints the same, pixel for pixel", () => {
  const r = spawnSync("python3", ["tools/roomkit/gate_candy.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
