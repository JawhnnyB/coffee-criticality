// Setup hooks, labelled: bootPlay, setFlag, warp, setDay. Real keys for P. Run from this folder: node card.mjs [URL]
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [375, 667], [360, 740], [414, 896], [1280, 720]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  await T("bootPlay"); await T("setFlag", "holtTalked", true); await T("setFlag", "elenaTalked", true);
  await T("warp", "control", 172, 127); await p.waitForTimeout(500);
  await p.keyboard.press("KeyP"); await p.waitForTimeout(700);
  const m = await p.evaluate(() => {
    const card = document.querySelector("[data-testid=paper-incident]");
    const r = (sel) => document.querySelector(sel).getBoundingClientRect();
    const bar = document.querySelector("[data-testid=shift-bar]")?.getBoundingClientRect();
    return { scroll: card.scrollHeight - card.clientHeight, cardTop: Math.round(r("[data-testid=paper-incident]").top), hide: Math.round(r("[data-testid=call-hide]").bottom), barTop: bar ? Math.round(bar.top) : null };
  });
  console.log(`${w}x${h}`, JSON.stringify(m), m.scroll <= 0 && m.hide <= (m.barTop ?? h) ? "FITS" : "SCROLLS");
  await p.screenshot({ path: `./card-${w}x${h}.png` });
  await p.close();
}
await b.close();
