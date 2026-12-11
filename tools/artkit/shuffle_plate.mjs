#!/usr/bin/env node
// C2. Confirm the brief's 6x6 loading against shuffleModel.ts. Do not edit that file.
//   node tools/artkit/shuffle_plate.mjs
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dir = mkdtempSync(join(tmpdir(), "shuffle-"));
const entry = join(dir, "e.ts");
writeFileSync(
  entry,
  `export { fluxOf, passes } from ${JSON.stringify(join(root, "src/game/shuffleModel.ts"))};\n`,
);
const out = join(dir, "e.mjs");
const bin = process.env.ESBUILD ? [process.env.ESBUILD] : ["npx", "esbuild"];
const r = spawnSync(
  bin[0],
  [...bin.slice(1), entry, "--bundle", "--platform=node", "--format=esm", `--outfile=${out}`, "--log-level=error"],
  { encoding: "utf8", cwd: root },
);
if (r.status !== 0) throw new Error(r.stderr || r.stdout);
const { fluxOf, passes } = await import(out);

// F is burn 0. Twice-burned on the rim, a fresh ring, once-burned in the centre.
const rows = [
  [2, 1, 2, 2, 1, 2],
  [1, 0, 0, 0, 0, 1],
  [2, 0, 1, 1, 0, 2],
  [2, 0, 1, 1, 0, 2],
  [1, 0, 0, 0, 0, 1],
  [2, 1, 2, 2, 1, 2],
];
const grid = rows.flat();
const flux = fluxOf(grid, 4.5);
const ok = passes(flux, 3);
const fq = flux.fq.toFixed(3);
const rim = flux.rim.toFixed(3);
console.log("Fq", fq);
console.log("rim share", rim);
console.log("passes", ok);

const evidence = join(root, "docs/audit/2026-12-07-grok-week/C2");
mkdirSync(evidence, { recursive: true });
writeFileSync(
  join(evidence, "map.json"),
  JSON.stringify(
    {
      map: rows.map((row) => row.map((v) => (v === 0 ? "F" : String(v)))),
      enrich: 4.5,
      swaps: 3,
      fq: Number(fq),
      rim: Number(rim),
      passes: ok,
      power: flux.power,
      max: flux.max,
    },
    null,
    2,
  ) + "\n",
);
if (fq !== "1.479" || rim !== "0.375" || !ok) process.exit(1);
