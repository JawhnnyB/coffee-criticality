// The desks, the lamps and the arcade, painted again. The owner, 24 December 2026: "How about the desks and other props
// around the facility? Could they use a touch up of the new design? What looks out of place in the game"
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const dir = mkdtempSync(join(tmpdir(), "props-"));
await build({ entryPoints: ["content", "roomAtlas", "cafeLife", "sim"].map((m) => join(root, "src/game", `${m}.ts`)), outdir: dir, bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, logLevel: "silent" });
const [C, A, L, S] = await Promise.all(["content", "roomAtlas", "cafeLife", "sim"].map((m) => import(pathToFileURL(join(dir, `${m}.mjs`)))));
const size = (f) => { const b = readFileSync(join(root, "public", f.split("?")[0])); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const ROOMS = ["parlor", "corridor", "control", "engineering", "breakroom", "reactor", "maintenance"];
const boxes = (p) => p.hit ?? [p.rect];

for (const id of ROOMS) {
  const room = C.ROOMS[id], spec = A.ROOM_ATLAS[id];
  test(`${id}: every picture is on its sheet and in its room`, () => {
    const [w, h] = size(spec.src); assert.match(spec.src, /plant\.png/);
    for (const s of spec.stamps) assert.ok(s.sx >= room.w && s.sx + s.sw <= w && s.sy >= 0 && s.sy + s.sh <= h && s.x >= 0 && s.x + s.sw <= room.w && s.y >= 0 && s.y + s.sh <= room.h, JSON.stringify(s));
    const light = L.ROOM_LIGHT[id]; if (light) for (const k of ["shade", "lamps", "window"]) assert.deepEqual(size(light[k]), [room.w, room.h], `${id} ${k}`);
  });
  test(`${id}: what stops you is something you can see, and stands where it stops you`, () => {
    // The game draws these itself: the night log's stand, and the reactor and its pipes, which change with the reactor.
    const drawn = (p) => (id === "control" && p.kind === "table") || (id === "reactor" && /core|pipe/.test(p.kind));
    for (const p of room.props) for (const b of boxes(p)) {
      if (p.block === false || drawn(p)) continue;
      const on = spec.stamps.filter((s) => s.x < b.x + b.w && s.x + s.sw > b.x && s.y < b.y + b.h && s.y + s.sh > b.y && s.foot >= b.y);
      assert.ok(on.length, `${id} ${p.kind} at ${b.x},${b.y} stops you and there's nothing there`);
    }
    // And nothing that stands on the floor lets you walk through its feet, but for the ones you're meant to.
    const through = /rug|poster|prints|lamp|board|chair|mat|plant|stool/;
    for (const s of spec.stamps) if (s.foot > 80 && !through.test(s.kind)) assert.ok(room.props.some((p) => p.block !== false && boxes(p).some((b) => b.x < s.x + s.sw && b.x + b.w > s.x && b.y <= s.foot && b.y + b.h >= s.foot - 20)), `${id}: you can walk through the ${s.kind} at ${s.x},${s.foot}`);
  });
  test(`${id}: you can still get to every door and everything you use`, () => {
    const solid = (x, y) => S.solidAt(x, y, { room: id }, id, false), mid = (r) => [r.x + r.w / 2, r.y + r.h / 2], seen = new Set(), k = (x, y) => `${x},${y}`;
    const near = (r, pad) => [...seen].some((q) => { const [x, y] = q.split(",").map(Number); return x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad; });
    const [dx, dy] = mid(room.doors[0].rect), todo = []; for (let x = 8; x < room.w; x += 4) for (let y = 8; y < room.h; y += 4) if (!solid(x, y) && Math.hypot(x - dx, y - dy) < 40) todo.push([x, y]);
    for (const [x, y] of todo) seen.add(k(x, y));
    while (todo.length) { const [x, y] = todo.pop(); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) { const q = [x + a, y + b]; if (!seen.has(k(...q)) && !solid(...q)) { seen.add(k(...q)); todo.push(q); } } }
    for (const d of room.doors) assert.ok(near(d.rect, 6), `${id}: no way to ${d.label}`);
    for (const i of room.interacts) assert.ok(near(i.rect, 18), `${id}: can't reach ${i.label}`);
    // On Fridays the core desk is the hall's panel (flow/world.ts CORE_DESK), which you used to be able to walk through.
    if (id === "reactor") assert.ok(near({ x: 288, y: 160, w: 32, h: 32 }, 14), "can't reach the core desk");
  });
}

test("nobody has been left standing inside the furniture", () => {
  const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.ts$/.test(f)) files.push(p); } })(join(root, "src/game"));
  let n = 0;
  for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/room: "(\w+)"(?: as const)?, x: (\d+), y: (\d+), face: [^,]+, radius: (\d+)/g)) {
    const [, id, x, y, r] = m; if (!ROOMS.includes(id)) continue; n++;
    if (id === "control" && x === "112" && y === "166" && r === "0") continue; // Holt, in the control room's chair, where he's meant to be
    const inside = C.ROOMS[id].props.some((p) => p.block !== false && boxes(p).some((b) => x > b.x - 2 && x < b.x + b.w + 2 && y > b.y - 2 && y < b.y + b.h - 1)); assert.ok(!inside, `${f.split("/").pop()} ${m[0]}`);
  }
  assert.ok(n > 20, String(n));
});

test("the rooms paint the same, pixel for pixel", () => {
  const r = spawnSync("python3", ["tools/roomkit/furnish.py", "--check"], { encoding: "utf8", cwd: root });
  if (r.status !== 0 && /No module named/.test(r.stderr)) return;
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
