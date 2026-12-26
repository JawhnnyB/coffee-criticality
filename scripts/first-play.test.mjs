// What the owner found on his own PC on 26 December 2026, his first time through on Windows: a settings menu 192 pixels
// wide, letters too thin to read, and a flag that stood still.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const css = readFileSync(join(root, "src/styles.css"), "utf8");
const dir = mkdtempSync(join(tmpdir(), "first-"));
await build({ entryPoints: [join(root, "src/game/roomLife.ts"), join(root, "src/game/reducedMotion.ts")], outdir: dir, bundle: true, splitting: true, format: "esm", platform: "node", outExtension: { ".js": ".mjs" }, define: { "import.meta.env": "{}" }, logLevel: "error" });
const { drawFlag } = await import(pathToFileURL(join(dir, "roomLife.mjs")));

test("the settings sheet has its name to itself", () => {
  // The night shift's paper note was called cc-sheet too, came later in the file, and won.
  const said = [...css.matchAll(/^(?:\.art-on )?\.cc-sheet \{([^}]*)\}/gm)];
  assert.equal(said.length, 1);
  assert.match(said[0][1], /width: min\((\d+)px, 100%\)/);
  assert.ok(Number(/min\((\d+)px/.exec(said[0][1])[1]) >= 800);
  assert.doesNotMatch(readFileSync(join(root, "src/game/GameApp.tsx"), "utf8"), /className="cc-sheet"/);
});

test("the flag waves all the time, with less movement asked for or not", () => {
  const at = (t, calm) => {
    const out = [];
    drawFlag({ fillRect: (x, y, w, h) => out.push([x, y, w, h].join()), set fillStyle(c) { out.push(c); } }, 0, 0, t, calm);
    return out.join("|");
  };
  for (const calm of [false, true]) {
    let held = 0, was = at(0, calm), longest = 0;
    for (let t = 0.05; t < 60; t += 0.05) { const now = at(t, calm); held = now === was ? held + 0.05 : 0; longest = Math.max(longest, held); was = now; }
    assert.ok(longest < (calm ? 0.6 : 0.2), `${calm ? "less" : "full"}: ${longest.toFixed(2)} s without moving`);
  }
});

test("what you pick for movement beats what the computer asks for, both ways", async () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  const page = { dataset: {} };
  globalThis.document = { documentElement: page };
  let pc = true;
  globalThis.window = { matchMedia: () => ({ matches: pc }), localStorage: globalThis.localStorage, dispatchEvent: () => true };
  const M = await import(pathToFileURL(join(dir, "reducedMotion.mjs")));
  const bundled = join(dir, "both.mjs");
  await build({ stdin: { contents: 'export { prefersReducedMotion } from "./reducedMotion"; export { setReducedMotion, motionChoice } from "./frameRate";', resolveDir: join(root, "src/game"), loader: "ts" }, outfile: bundled, bundle: true, format: "esm", platform: "node", define: { "import.meta.env": "{}" }, logLevel: "error" });
  const B = await import(pathToFileURL(bundled));
  assert.equal(M.prefersReducedMotion(), true, "never asked: the computer decides");
  B.setReducedMotion(false);
  assert.equal(B.prefersReducedMotion(), false, "Full, even with animations off in Windows");
  assert.equal(page.dataset.motion, "full");
  pc = false;
  B.setReducedMotion(true);
  assert.equal(B.prefersReducedMotion(), true, "Less, even with animations on in Windows");
  assert.equal(page.dataset.motion, "reduce");
  for (const m of css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{\s*([^{]*)\{/g)) for (const s of m[1].split(",")) assert.match(s.trim(), /^html:not\(\[data-motion="full"\]\) /, s.trim());
  delete globalThis.window; delete globalThis.document; delete globalThis.localStorage;
});

test("the thicker letters are the ones that load, and nothing on a phone is smaller than 14 pixels", () => {
  const faces = [...css.matchAll(/url\("\/((?:fonts|art\/ui)\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(faces.map((f) => f.replace(/\.\w+$/, "")))].sort(), ["art/ui/CCPixel3x5-thick", "art/ui/CCPixel5x7-thick", "fonts/cc-departure-500"]);
  for (const f of faces) assert.ok(readFileSync(join(root, "public", f)).length > 1000, f);
  // The licence that lets us change it stays beside it.
  assert.ok(readdirSync(join(root, "public/fonts")).includes("OFL-DepartureMono.txt"));
  assert.match(css, /--text-small: 15px/);
  for (const f of ["FlowScreens", "WeekScreens", "JobScreens", "Letter"]) for (const m of readFileSync(join(root, `src/game/flow/${f}.tsx`), "utf8").matchAll(/fontSize: (\d+)\b/g)) assert.ok(Number(m[1]) >= 14, `${f}: ${m[1]}`);
});
