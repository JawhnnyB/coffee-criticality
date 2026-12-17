// Setup hooks, labelled: bootPlay, setFlag, warp, setDay. Real keys for P. Run from this folder: node briefs.mjs [URL]
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const b = await chromium.launch();
for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  await T("bootPlay");
  for (let d = 1; d <= 5; d++) {
    await T("setDay", d); await p.waitForTimeout(600);
    await p.keyboard.press("Space").catch(() => {}); // finish the reveal? (Space may walk in; check mode)
    await p.waitForTimeout(3500);
    const mode = await T("getMode");
    const m = await p.evaluate(() => {
      const line = [...document.querySelectorAll(".intro-line")].map((e) => e.getBoundingClientRect()).find((r) => r.height > 0);
      const cv = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).find((r) => Math.abs(r.width / r.height - 384 / 216) < 0.02);
      if (!line || !cv) return null;
      const z = cv.width / 384;
      return { top: +((line.top - cv.top) / z).toFixed(1), bottom: +((line.bottom - cv.top) / z).toFixed(1), screenBottom: Math.round(line.bottom) };
    });
    console.log(`${w}x${h} day ${d} mode ${mode}`, JSON.stringify(m));
    await p.screenshot({ path: `./brief-${w}-d${d}.png` });
  }
  await p.close();
}
await b.close();
