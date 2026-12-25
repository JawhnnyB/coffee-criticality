// Players for the cabinets in Mabel's parlor, with no screen and no hands. They press what you'd press: every one of
// them drives the same step() the page does, through the same inputs (src/game/cabs/kit.ts In).
//
//   node scripts/cabs-bots.mjs            how each kind of player does at every level
//   node scripts/cabs-bots.mjs golf 200   one game, more runs
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WHO, bots, play } from "./cabs-players.mjs";
import { loadEsbuild } from "./esbuild-mod.mjs";

export * from "./cabs-players.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export async function load() {
  const dir = mkdtempSync(join(tmpdir(), "cc-cabs-")), entry = join(dir, "in.ts"), at = (f) => JSON.stringify(join(root, "src/game", f));
  writeFileSync(entry, ["games", "kit", "golf", "bowl", "fish", "plot", "catch", "rods", "pebble", "horde", "hordePlay", "hordeWorld", "hordeGuns", "load", "phys", "hosts", "sounds", "art"].map((n) => `export * as ${n}M from ${at(`cabs/${n}`)};`).join("\n") + `\nexport * as loadRules from ${at("loadRules")};\nexport * as levels from ${at("cabLevels")};\nexport * as prizes from ${at("parlorPrizes")};\nexport * as crew from ${at("crewCarry")};\nexport * as content from ${at("content")};`);
  const esb = await loadEsbuild();
  await esb.build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile: join(dir, "out.mjs"), loader: { ".png": "empty" }, logLevel: "error", define: { "import.meta.env": "{}" }, absWorkingDir: root, nodePaths: [join(root, "node_modules")], plugins: [{ name: "chatter-stem", setup(b) { b.onResolve({ filter: /^\.\/chatter$/ }, () => ({ path: join(root, "src/game/chatter.ts") })); } }] });
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  return import(pathToFileURL(join(dir, "out.mjs")).href);
}
export function table(M, id, n = 30) {
  const { make } = bots(M), def = M.gamesM.CAB_GAMES[id], out = [];
  for (const level of [1, 2, 3]) for (const [who, w] of Object.entries(WHO)) {
    const got = [], secs = [];
    for (let k = 0; k < n; k++) { const r = M.kitM.rnd(k * 97 + 11 + level), q = play(def, { level, day: 1 + (k % 5), seed: k + 1, rnd: M.kitM.rnd, think: make[id](w, r), most: id === "horde" ? 240 : 400 }); got.push(q.score < 0 ? (id === "horde" ? q.s.kills : 0) : q.score); secs.push(q.t); }
    got.sort((a, b) => a - b);
    const need = M.levels.LADDERS[id]?.clear[Math.min(level, 2) - 1] ?? def.clear;
    out.push({ game: id, level, who, mean: +(got.reduce((a, b) => a + b, 0) / n).toFixed(1), low: got[Math.floor(n * 0.1)], mid: got[Math.floor(n / 2)], high: got[Math.floor(n * 0.9)], clears: `${Math.round((got.filter((q) => q >= need).length / n) * 100)}%`, secs: Math.round(secs.reduce((a, b) => a + b, 0) / n) });
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const M = await load(), only = process.argv[2], n = Number(process.argv[3] ?? 30);
  for (const id of only ? [only] : Object.keys(M.gamesM.CAB_GAMES)) { const t0 = Date.now(); console.table(table(M, id, n)); console.log(id, Date.now() - t0, "ms"); }
}
