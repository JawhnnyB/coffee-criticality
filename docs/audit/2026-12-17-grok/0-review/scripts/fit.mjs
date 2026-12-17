// Every line of every room beat, at 1280x720, 1920x1080 and 390x844: where the speech ends, in the panel's own rows
// (the panel's inner bottom is row 206). Setup hooks, labelled: bootPlay, setRoomIntro(id, j).
//   cd docs/audit/2026-12-14-fixes && node fit.mjs [URL]   (writes fit.txt here)
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const BEATS = { mabel: 5, elena: 5, door: 3, holt: 5, marcus: 5, jordan: 5, priya: 4, tommy: 5 };
const b = await chromium.launch();
const out = [];
for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(URL);
  await p.waitForFunction(() => window.__controlsTest);
  const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
  await T("bootPlay");
  let worst = 0;
  for (const [id, n] of Object.entries(BEATS)) {
    for (let j = 0; j < n; j++) {
      await T("setRoomIntro", id, j);
      await p.waitForTimeout(250);
      await p.keyboard.press("Space"); // finish the reveal
      await p.waitForTimeout(250);
      const bottom = await p.evaluate(() => {
        const host = document.querySelector("[data-testid=room-intro]");
        const cv = host.querySelector("canvas").getBoundingClientRect();
        const line = host.querySelector(".intro-line").getBoundingClientRect();
        return (line.bottom - cv.top) / (cv.width / 384);
      });
      worst = Math.max(worst, bottom);
      if (bottom > 206) out.push(`FAIL ${w}x${h} ${id} ${j}: ends at row ${bottom.toFixed(1)}`);
    }
  }
  out.push(`${worst <= 206 ? "PASS" : "FAIL"} ${w}x${h}: every line ends inside the panel (lowest row ${worst.toFixed(1)}, inner bottom 206)`);
  await p.close();
}
console.log(out.join("\n"));
writeFileSync("fit.txt", out.join("\n") + "\n");
await b.close();
