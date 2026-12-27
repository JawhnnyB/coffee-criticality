/**
 * Who is in front of what (the owner, 26 December 2026: "I walk in front of desks and items float over me. Also my head
 * being seen through when in front of doors").
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { loadEsbuild } from "./esbuild-mod.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "cc-front-"));
const g = (p) => JSON.stringify(join(root, "src/game", p));
writeFileSync(join(dir, "in.ts"), `export * as S from ${g("sim.ts")};
export * as C from ${g("content.ts")};
export * as A from ${g("roomAtlas.ts")};
export * as Z from ${g("site.ts")};
export * as W from ${g("flow/world.ts")};
`);
const out = join(dir, "front.mjs");
await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "import.meta.env": "{}" } });
const { S, C, A, Z, W } = await import(out);
const state = S.createState();
const solid = (room) => (x, y) => S.solidAt(x, y, state, room, false);
const INDOORS = Object.keys(C.ROOMS).filter((id) => id !== "gate");

test("you go through a door in the far wall at its sill, and you don't climb it", () => {
  let far = 0;
  for (const room of INDOORS) for (const d of C.ROOMS[room].doors) {
    if (Z.sideOf(room, d.rect) !== "n") continue;
    far += 1;
    const x = d.rect.x + d.rect.w / 2;
    let y = 68;
    while (!solid(room)(x, y - 1) && !S.overlap(x, y, 8, d.rect)) y -= 1;
    assert.ok(S.overlap(x, y, 8, d.rect), `${room} to ${d.to}: you can reach it`);
    // The wall ends at 48, and you're about 43 tall: any higher and your head is over the sign.
    assert.ok(y >= 54, `${room} to ${d.to}: your feet get to ${y}`);
    const at = Z.spawnInside(room, d.to);
    assert.ok(at.y >= 66 && !solid(room)(at.x, at.y) && !S.overlap(at.x, at.y, 8, d.rect), `${room} from ${d.to}: you arrive on the floor, at ${at.x},${at.y}`);
  }
  assert.equal(far, 5);
});

test("a door in the far wall that's locked still tells you so", () => {
  W.setLocks([{ room: "breakroom", to: "reactor" }, { room: "maintenance", to: "reactor" }]);
  for (const room of ["breakroom", "maintenance"]) {
    const d = W.lockedHere(room)[0], x = d.rect.x + d.rect.w / 2;
    let y = 68;
    while (!solid(room)(x, y - 1)) y -= 1;
    assert.equal(W.lockedDoorAt(room, x, y), "reactor", `${room}: standing at ${y}`);
  }
  W.setLocks([]);
});

test("whatever is right behind you is drawn before you", () => {
  for (const room of INDOORS) {
    const no = solid(room), r = C.ROOMS[room];
    for (const st of A.ROOM_ATLAS[room]?.stamps ?? []) {
      if (st.kind === "rug" || st.foot > 900) continue;
      const bottom = st.y + st.sh, x = Math.round(st.x + st.sw / 2);
      // Straight down from the bottom of it to the first floor you can stand on.
      let y = Math.min(st.foot, bottom) - 2;
      if (!no(x, y)) continue; // you walk over it: the armchair you can sit in
      while (y < r.h - 8 && no(x, y)) y += 1;
      if (y >= r.h - 8 || y > bottom + 40) continue;
      if (y >= bottom - 4) assert.ok(st.foot <= y + 1, `${room} ${st.kind}: you stand at ${y} and it's drawn at ${st.foot}`);
    }
    // Anything hung on the wall or the ceiling goes behind the first row of floor.
    for (const st of A.ROOM_ATLAS[room]?.stamps ?? []) if (st.y + st.sh <= 62 && st.foot < 900) assert.ok(st.foot <= 66, `${room} ${st.kind}`);
  }
});

test("you can't stand where a floor lamp's shade hangs in front of your face", () => {
  for (const room of ["cafe", "corridor", "engineering"]) {
    const lamp = A.ROOM_ATLAS[room].stamps.find((s) => s.kind === "lamp"), mid = lamp.x + lamp.sw / 2;
    // The shade is the top 16 rows, and your face is 22 to 43 above your feet.
    for (let y = lamp.y + 26; y < lamp.foot; y += 1) for (const x of [mid - 8, mid, mid + 8]) assert.ok(solid(room)(x, y), `${room}: you can stand at ${x},${y}`);
  }
});

test("the lamps in Control and Maintenance hang over your head, not in front of your face", () => {
  for (const room of ["control", "maintenance"]) {
    const lamp = A.ROOM_ATLAS[room].stamps.find((s) => s.kind === "lamp");
    assert.ok(lamp.y + lamp.sh <= 25, `${room}: its bottom edge is at ${lamp.y + lamp.sh}`);
  }
});

test("nothing is painted over the people afterwards but light, dust, the E key and speech", () => {
  const src = readFileSync(join(root, "src/game/render.ts"), "utf8");
  const world = src.slice(src.indexOf("export function drawWorld("), src.indexOf("function drawUseKey("));
  const order = world.indexOf("for (const d of drawables) d.draw();");
  assert.ok(order > 0);
  const before = world.slice(0, order), after = world.slice(order);
  for (const f of ["paintLocks(", "paintMark(", "drawLaptop", "drawCafeSteam(", "drawCafeRecord(", "steam(g"]) { assert.ok(before.includes(f), `${f} is in order`); assert.ok(!after.includes(f), `${f} isn't painted last`); }
  assert.ok(before.indexOf("paintLocks(") < before.indexOf("const drawables"), "the reader's on the wall, so it goes under everybody");
  // The E key gets out of the way of your face.
  assert.match(src, /const tall = headRoom\("player"\)/);
});

test("nobody standing at their post shuts you into a corner of the room", () => {
  // The person's own circle is 14 across the feet (sim.ts solidAt). Every place the day stories put somebody.
  const posts = new Map();
  const add = (room, x, y) => { if (C.ROOMS[room] && x > 0) posts.set(`${room} ${x} ${y}`, [room, x, y]); };
  for (const file of ["week.ts", "flow/model.ts", "content.ts"]) {
    const text = readFileSync(join(root, "src/game", file), "utf8");
    for (const m of text.matchAll(/room: "(\w+)", x: (\d+), y: (\d+)/g)) add(m[1], +m[2], +m[3]);
  }
  for (const day of Object.values(C.NPC_SCHEDULE)) for (const p of Object.values(day)) add(p.room, p.x, p.y);
  assert.ok(posts.size > 25, `${posts.size} posts`);
  const step = 2, SLACK = 4;
  const pockets = (room, person) => {
    const { w, h } = C.ROOMS[room];
    const cols = Math.ceil(w / step), rows = Math.ceil(h / step);
    const open = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * step, y = j * step;
      // A gap you have to thread to the pixel isn't a way through: leave SLACK to spare on every side.
      const inPerson = person && Math.hypot(x - person[0], y - person[1]) < 14 + SLACK;
      const free = [[0, 0], [SLACK, 0], [-SLACK, 0], [0, SLACK], [0, -SLACK]].every(([a, b]) => !solid(room)(x + a, y + b));
      open[j * cols + i] = !inPerson && free ? 1 : 0;
    }
    const out = [];
    for (let k = 0; k < open.length; k++) {
      if (open[k] !== 1) continue;
      const stack = [k]; open[k] = 2;
      const at = [(k % cols) * step, Math.floor(k / cols) * step];
      let n = 0;
      while (stack.length) {
        const q = stack.pop(); n += 1;
        const i = q % cols;
        for (const z of [i > 0 ? q - 1 : -1, i < cols - 1 ? q + 1 : -1, q - cols, q + cols]) if (z >= 0 && z < open.length && open[z] === 1) { open[z] = 2; stack.push(z); }
      }
      out.push({ n, at });
    }
    return out.sort((a, b) => b.n - a.n);
  };
  const bad = [];
  for (const [room, x, y] of posts.values()) {
    const empty = pockets(room, null).slice(1).filter((p) => p.n > 30).length;
    const shut = pockets(room, [x, y]).slice(1).filter((p) => p.n > 30);
    if (shut.length > empty) bad.push(`${room}: someone at ${x},${y} shuts off ${shut.map((p) => `${p.n * step * step} px by ${p.at}`).join("; ")}`);
  }
  assert.deepEqual(bad, []);
});
