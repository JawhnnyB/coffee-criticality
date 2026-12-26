// The Windows, Mac and Linux versions are built from src/desktop (vite.desktop.config.ts), not from the web page. On
// 25 December 2026 that build turned out to have none of the game's layout: Tailwind was only reading src/desktop.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");

test("the desktop version has the game's layout", () => {
  const out = mkdtempSync(join(tmpdir(), "desktop-"));
  try {
    execFileSync(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "build", "--config", "vite.desktop.config.ts", "--outDir", out, "--emptyOutDir", "--logLevel", "error"], { cwd: root, env: { ...process.env, VITE_AUTH_ENABLED: "false" }, stdio: "pipe" });
    const css = readdirSync(join(out, "assets")).filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(out, "assets", f), "utf8")).join("\n");
    // Every class name written plainly in the screens you see on the first day.
    const used = new Set(["PixelMenu.tsx", "flow/FlowScreens.tsx", "flow/Letter.tsx", "flow/Painted.tsx", "GameApp.tsx"].flatMap((f) => [...readFileSync(join(root, "src/game", f), "utf8").matchAll(/className="([^"{}]+)"/g)].flatMap((m) => m[1].split(/\s+/))));
    const layout = [...used].filter((c) => /^(sm:|lg:|portrait:|landscape:)?-?(absolute|relative|fixed|flex|grid|hidden|block|items-\w+|justify-\w+|inset-\d|z-\d+|object-\w+|[wh]-full|min-h-full|flex-col|flex-1|shrink-0|gap-\d|p-\d|grid-cols-\d|overflow-\w+(-\w+)?)$/.test(c));
    assert.ok(layout.length > 30, String(layout.length));
    const lost = layout.filter((c) => !css.includes(`.${c.replace(/[:.]/g, "\\$&")}`));
    assert.deepEqual(lost, [], "layout the desktop version doesn't have");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
