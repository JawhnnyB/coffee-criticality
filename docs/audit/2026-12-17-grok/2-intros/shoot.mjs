// Part 2 audit shots. Labelled setup: bootPlay, setRoomIntro(id, j).
// Each exchange is shot at 1280x720 after the speech line has finished typing.
//   node shoot.mjs [url] [outdir]
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const URL = process.argv[2] || "http://127.0.0.1:8080/";
const OUT = path.resolve(process.argv[3] || path.dirname(new URL(import.meta.url).pathname));
const shots = path.join(OUT, "shots");
mkdirSync(shots, { recursive: true });

const BEATS = [
  ["mabel", 5],
  ["elena", 5],
  ["door", 3],
  ["holt", 5],
  ["marcus", 5],
  ["jordan", 5],
  ["priya", 4],
  ["tommy", 5],
];

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__controlsTest?.setRoomIntro, { timeout: 20000 });
await page.evaluate(() => {
  window.__controlsTest.bootPlay();
  window.__controlsTest.setHold(null);
});

async function lineDone() {
  let last = "";
  let stable = 0;
  for (let i = 0; i < 100; i++) {
    const t = await page.evaluate(() => {
      const host = document.querySelector("[data-testid=room-intro]");
      const line = host?.querySelector(".intro-line")?.textContent ?? "";
      const id = host?.getAttribute("data-intro") ?? "";
      return { line, id };
    });
    if (t.line && t.line === last && t.line.length > 12) {
      stable += 1;
      if (stable >= 4) return t;
    } else stable = 0;
    last = t.line;
    await page.waitForTimeout(120);
  }
  return { line: last, id: "" };
}

const log = [];
for (const [id, n] of BEATS) {
  for (let j = 0; j < n; j++) {
    const ok = await page.evaluate(([id, j]) => window.__controlsTest.setRoomIntro(id, j), [id, j]);
    const seen = await lineDone();
    await page.waitForTimeout(500);
    const file = path.join(shots, `${id}-${j}.png`);
    await page.screenshot({ path: file });
    log.push({ id, j, ok, intro: seen.id, line: seen.line, file: path.relative(OUT, file) });
    console.log(`${id} ${j} ${seen.line.slice(0, 72)}`);
  }
}
writeFileSync(path.join(OUT, "shots.json"), JSON.stringify({ errors, log }, null, 2));
await browser.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
