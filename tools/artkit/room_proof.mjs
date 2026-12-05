#!/usr/bin/env node
// Dump each room's size, top wall, doors, solids, interacts and atlas stamps as JSON for room_proof.py.
// The solid boxes follow propBoxes() in src/game/sim.ts (frozen, not exported): a prop's `hit` if it has one,
// else its PROP_NATIVE footprint bottom-centred in its rect, else the whole rect for spans.
//   node tools/artkit/room_proof.mjs > /tmp/rooms.json
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dir = mkdtempSync(join(tmpdir(), "proof-"));
const entry = join(dir, "e.ts");
writeFileSync(entry, `export { ROOMS } from ${JSON.stringify(join(root, "src/game/content.ts"))};
export { PROP_NATIVE } from ${JSON.stringify(join(root, "src/game/artSpec.ts"))};
export { ROOM_ATLAS } from ${JSON.stringify(join(root, "src/game/roomAtlas.ts"))};`);
const out = join(dir, "e.mjs");
const r = spawnSync(process.env.ESBUILD ?? "npx", [...(process.env.ESBUILD ? [] : ["esbuild"]), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--log-level=error"], { encoding: "utf8", cwd: root });
if (r.status !== 0) throw new Error(r.stderr);
const { ROOMS, PROP_NATIVE, ROOM_ATLAS } = await import(out);
const SPAN = new Set(["pipe_h", "pipe_run", "pipe_v", "railing", "crane", "water", "asphalt", "curb", "stripe", "fence", "roof", "stack"]);
const boxes = (p) => {
  if (p.hit && p.hit.length) return p.hit;
  const n = PROP_NATIVE[p.kind];
  if (!n || SPAN.has(p.kind)) return [p.rect];
  return [{ x: p.rect.x + Math.round((p.rect.w - n.w) / 2), y: p.rect.y + p.rect.h - n.h, w: n.w, h: n.h }];
};
const res = {};
for (const [id, room] of Object.entries(ROOMS)) {
  const atlas = ROOM_ATLAS[id];
  res[id] = {
    w: room.w, h: room.h, muralH: room.muralH ?? 0,
    doors: (room.doors ?? []).map((d) => ({ to: d.to, rect: d.rect })),
    solids: (room.props ?? []).filter((p) => p.block !== false).flatMap((p) => boxes(p).map((b) => ({ kind: p.kind, ...b }))),
    props: (room.props ?? []).map((p) => ({ kind: p.kind, rect: p.rect, block: p.block !== false })),
    interacts: (room.interacts ?? []).map((i) => ({ label: i.label, rect: i.rect })),
    atlas: atlas ? { src: atlas.src.split("?")[0], stamps: atlas.stamps } : null,
  };
}
process.stdout.write(JSON.stringify(res));
