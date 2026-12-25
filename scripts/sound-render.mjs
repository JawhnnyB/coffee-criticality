// Writes the game's own music and sounds to .wav files, so they can be listened to and measured outside the game.
// Usage: node scripts/sound-render.mjs <out folder> [songs|rooms|fx|all] [name ...]
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [out = "/tmp/sound", what = "all", ...names] = process.argv.slice(2);
const file = join(mkdtempSync(join(tmpdir(), "cc-sound-")), "render.mjs");
const built = spawnSync("npx", ["esbuild", join(root, "src/game/sound/render.ts"), "--bundle", "--platform=node", "--format=esm", `--outfile=${file}`], { encoding: "utf8", cwd: root });
if (built.status !== 0) throw new Error(built.stderr);
const S = await import(file);
mkdirSync(out, { recursive: true });

export function wav(x, rate) {
  const n = x.l.length;
  const b = Buffer.alloc(44 + n * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x.l[i])) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x.r[i])) * 32767), 46 + i * 4);
  }
  return b;
}
for (const kind of what === "all" ? ["songs", "rooms", "fx"] : [what]) {
  for (const id of S.IDS[kind]) {
    if (names.length && !names.includes(id)) continue;
    const t = performance.now();
    const takes = S.render(kind, id);
    const ms = performance.now() - t;
    takes.forEach((x, i) => writeFileSync(join(out, `${kind}-${id}${takes.length > 1 ? `-${i + 1}` : ""}.wav`), wav(x, S.RATE[kind])));
    const q = S.loudness(takes[0], S.RATE[kind], kind === "fx" ? 0.05 : 0.4);
    console.log(`${kind} ${id.padEnd(12)} ${(takes[0].l.length / S.RATE[kind]).toFixed(2).padStart(6)} s  x${takes.length}  loudness ${q.mean.toFixed(1)}  loudest ${q.top.toFixed(1)}  peak ${(20 * Math.log10(q.peak)).toFixed(1)} dB  made in ${ms.toFixed(0)} ms`);
  }
}
