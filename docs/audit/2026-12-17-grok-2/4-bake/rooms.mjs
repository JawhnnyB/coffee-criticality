// Labelled setup, not play. bootPlay marks every room intro seen, then warp.
// One still of each room at 1280×720. No game files are edited.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { mkdirSync, copyFileSync, rmSync } from "node:fs";

const URL = "http://127.0.0.1:8080/";
const DIR = "/tmp/cc-bake-rooms";
const SHOTS = "/tmp/cc-bake-shots";
rmSync(DIR, { recursive: true, force: true });
rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

const ROOMS = [
  ["cafe", 152, 180],
  ["parlor", 190, 160],
  ["corridor", 180, 140],
  ["control", 160, 150],
  ["engineering", 160, 150],
  ["breakroom", 140, 130],
  ["reactor", 176, 150],
  ["maintenance", 176, 120],
  ["gate", 400, 250],
];

const browser = await chromium.launchPersistentContext(DIR, {
  viewport: { width: 1280, height: 720 },
});
const page = browser.pages()[0] || await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.goto(URL, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(4500);

async function call(name, args) {
  for (let i = 0; i < 20; i++) {
    const v = await page.evaluate(([n, a]) => {
      const fn = window.__controlsTest?.[n];
      if (!fn) return null;
      return fn(...a) ?? true;
    }, [name, args]);
    if (v !== null) return v;
    await page.waitForTimeout(200);
  }
  throw new Error("no " + name);
}

await call("bootPlay", []);
await page.waitForTimeout(600);
for (const [room, x, y] of ROOMS) {
  await call("warp", [room, x, y]);
  await page.waitForTimeout(500);
  const got = await page.evaluate(() => window.__controlsTest.getRoom());
  if (got !== room) throw new Error(`warp ${room} landed in ${got}`);
  const file = `${SHOTS}/${room}.png`;
  await page.screenshot({ path: file });
  console.log(room, got);
}
await browser.close();
console.log("errors", errors.length);
if (errors.length) console.log(errors.join("\n"));
const out = "/workspace/coffee/docs/audit/2026-12-17-grok-2/4-bake";
for (const [room] of ROOMS) copyFileSync(`${SHOTS}/${room}.png`, `${out}/${room}.png`);

