/** What week.mjs needs to know about a week, read from the game's own code. */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEsbuild } from "../../../scripts/esbuild-mod.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
export default async function kits(part, type) {
  const dir = mkdtempSync(join(tmpdir(), "cc-kits-"));
  const g = (p) => JSON.stringify(join(root, "src/game", p));
  writeFileSync(join(dir, "in.ts"), `export * as M from ${g("flow/model.ts")};export * as P from ${g("flow/plan.ts")};export * as A from ${g("flow/art3.ts")};export * as W from ${g("flow/world.ts")};export * as C from ${g("content.ts")};`);
  const out = join(dir, "k.mjs");
  await (await loadEsbuild()).build({ entryPoints: [join(dir, "in.ts")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
  const { M, P, A, W, C } = await import(out);
  const w = P.weekText(part, type);
  const res = { tell: w.tell, friday: { wrong: w.friday.check.wrong, redesign: !!w.friday.redesign }, holtRoom: {} };
  const pins = {};
  const subsets = (list) => list.reduce((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]);
  for (const day of [1, 2, 3, 4, 5]) {
    const at = { day, flags: { "flow:on": true, [`cw:${part}`]: true }, plant: { type }, room: "cafe", residue: {}, incidentResolved: false };
    pins[day] = M.flowPins(at);
    res.holtRoom[day] = M.holtRoomOf(at);
    if (day === 5) break;
    const k = P.dayKit(part, day, type), j = k.job;
    res[day] = {
      who: k.who, desk: k.desk, wrong: k.lists(0).wrong, third: k.third.right,
      stops: k.stops.map((s, i) => ({ ...s, kind: i === 2 ? "third" : "list" })),
      job: {
        kind: j.kind,
        ...(j.kind === "lock" ? { points: j.points.map((p) => p.id), hidden: j.hidden?.id } : {}),
        ...(j.kind === "pipes" ? { way: subsets(j.pipes.filter((p) => p.valve).map((p) => p.valve)).filter((s) => { const wet = A.wetFrom(j, new Set([...s])); return !wet.has(j.job) && wet.has(j.keep); }).sort((a, b) => a.length - b.length).map((s) => { const start = j.pipes.filter((p) => p.start === "shut").map((p) => p.valve); return [...s.filter((v) => !start.includes(v)), ...start.filter((v) => !s.includes(v))]; })[0] } : {}),
        ...(j.kind === "count" ? { rounds: j.rounds.map((r) => r.gone) } : {}),
        ...(j.kind === "say" ? { steps: j.steps.length } : {}),
        ...(j.kind === "order" ? { slips: j.slips.map((s) => s.id), gap: j.gap.right, sign: j.sign.right } : {}),
        ...(j.kind === "plan" ? { way: subsets(j.picks.map((p) => p.id)).find((s) => j.sum(new Set(s)).rows.every((r) => r.ok)) } : {}),
        ...(j.kind === "survey" ? { hot: j.hot.join("-") } : {}),
        ...(j.kind === "approach" ? { critical: j.critical } : {}),
      },
    };
  }
  W.setThings({ bench: true, hallDesk: true });
  const boxes = {};
  for (const [room, r] of Object.entries(C.ROOMS)) for (const i of r.interacts) boxes[`${room}:${i.id}`] = i.rect;
  boxes.desk = boxes["reactor:shuffle"];
  W.setThings({ bench: true, hallDesk: false });
  for (const [room, r] of Object.entries(C.ROOMS)) for (const i of r.interacts) boxes[`${room}:${i.id}`] ??= i.rect;
  return { kits: res, pins, boxes };
}
