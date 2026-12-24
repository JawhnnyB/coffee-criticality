/**
 * The moving paintings (src/game/motion/) as files you can watch outside the game.
 *   node tools/roomkit/loops.mjs --out DIR [--ids out-hill,out-league] [--scale 4] [--secs 60]   one MP4 each
 *   node tools/roomkit/loops.mjs --out DIR --at 3,9,15 [--ids ...]                               one PNG each, those seconds side by side
 *   node tools/roomkit/loops.mjs --out DIR --sheet [--ids ...] [--cols 4]                        all of them in one MP4
 * Needs ffmpeg.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const dir = mkdtempSync(join(tmpdir(), "loops-"));
await build({ entryPoints: ["engine", "scenes"].map((m) => join(root, "src/game/motion", `${m}.ts`)), outdir: dir, bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, logLevel: "error" });
const E = await import(pathToFileURL(join(dir, "engine.mjs"))), { MOVING } = await import(pathToFileURL(join(dir, "scenes.mjs")));
const { W, H, FPS, LOOP } = E;

export function read(id) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", join(root, `public/art/scenes/${id}.png`), "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 24 });
  if (r.status) throw new Error(`${id}: ${r.stderr}`);
  return new Uint8ClampedArray(r.stdout);
}
const cut = (id) => { const f = join(root, `public/art/scenes/${id}.png`), [w, h] = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", f]).stdout.toString().trim().split(",").map(Number); return { px: read(id), w, h }; };
const idOf = (p) => p.split("/").pop().replace(".png", "");
const load = (id) => { const m = MOVING[id], src = read(m.base ? idOf(m.base) : id); return { src, later: m.later ? read(idOf(m.later)) : undefined, fx: m.make(src, read(id), m.sheet ? cut(idOf(m.sheet)) : undefined), px: new Uint8ClampedArray(W * H * 4) }; };
const out = arg("out", "/tmp/loops"), ids = arg("ids") ? arg("ids").split(",") : Object.keys(MOVING), scale = Number(arg("scale", 4)), secs = Number(arg("secs", LOOP));
mkdirSync(out, { recursive: true });
const film = (w, h, file, extra = []) => spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-r", String(FPS), "-i", "-", "-vf", `scale=iw*${scale}:ih*${scale}:flags=neighbor`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", ...extra, file], { stdio: ["pipe", "inherit", "inherit"] });
const write = (p, buf) => new Promise((ok) => (p.stdin.write(Buffer.from(buf)) ? ok() : p.stdin.once("drain", ok)));
const end = (p) => new Promise((ok) => { p.on("close", ok); p.stdin.end(); });

const at = arg("at");
if (at) {
  const times = at.split(",").map(Number);
  for (const id of ids) {
    const s = load(id), wide = new Uint8ClampedArray(W * times.length * H * 4);
    times.forEach((t, k) => { E.paint(s.px, s.src, s.fx, t, s.later); for (let y = 0; y < H; y++) wide.set(s.px.subarray(y * W * 4, (y + 1) * W * 4), (y * W * times.length + k * W) * 4); });
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W * times.length}x${H}`, "-i", "-", "-vf", `scale=iw*${scale}:ih*${scale}:flags=neighbor`, "-frames:v", "1", join(out, `${id}.png`)], { input: Buffer.from(wide) });
    if (r.status) throw new Error(String(r.stderr));
  }
} else if (process.argv.includes("--sheet")) {
  const cols = Number(arg("cols", 4)), rows = Math.ceil(ids.length / cols), gap = 4, SW = cols * W + (cols - 1) * gap, SH = rows * H + (rows - 1) * gap, all = ids.map(load), sheet = new Uint8ClampedArray(SW * SH * 4);
  const p = film(SW, SH, join(out, "sheet.mp4"));
  for (let f = 0; f < secs * FPS; f++) {
    all.forEach((s, k) => { E.paint(s.px, s.src, s.fx, f / FPS, s.later); const ox = (k % cols) * (W + gap), oy = Math.floor(k / cols) * (H + gap); for (let y = 0; y < H; y++) sheet.set(s.px.subarray(y * W * 4, (y + 1) * W * 4), ((oy + y) * SW + ox) * 4); });
    await write(p, sheet);
  }
  await end(p);
} else for (const id of ids) {
  const s = load(id), p = film(W, H, join(out, `${id}.mp4`));
  let ms = 0;
  for (let f = 0; f < secs * FPS; f++) { const a = performance.now(); E.paint(s.px, s.src, s.fx, f / FPS, s.later); ms += performance.now() - a; await write(p, s.px); }
  await end(p);
  console.log(id, `${(ms / (secs * FPS)).toFixed(2)} ms a picture`);
}
