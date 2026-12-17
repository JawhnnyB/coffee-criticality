import { chromium } from "/workspace/node_modules/playwright/index.mjs";
const URL = process.argv[2] ?? "http://127.0.0.1:8080/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(URL);
await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
await T("bootPlay");
async function walk(room, x, y, key, ms) {
  await T("warp", room, x, y);
  await p.waitForTimeout(150);
  await p.keyboard.down(key);
  await p.waitForTimeout(ms);
  await p.keyboard.up(key);
  const end = `${await T("getRoom")} ${Math.round(await T("getX"))},${Math.round(await T("getY"))}`;
  console.log(`from ${room} ${x},${y} ${key} ${ms} -> ${end}`);
}
await walk("maintenance", 184, 28, "ArrowDown", 1600);
await walk("maintenance", 176, 28, "ArrowDown", 1600);
await walk("reactor", 120, 100, "ArrowLeft", 2500);
await walk("reactor", 120, 150, "ArrowLeft", 2500);
await walk("reactor", 120, 124, "ArrowLeft", 1800);
await b.close();
