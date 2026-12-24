/**
 * Evidence for the OpenMC results displays: the three Academy panels and the desk card for each plant,
 * at 1280×720 and 390×844. Usage: node scripts/openmc-shots.mjs [baseUrl]  (with `npm run play` running)
 * Writes docs/audit/2026-12-20-openmc/shots/. Fails on any page error.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const base = process.argv[2] || "http://127.0.0.1:8080/";
const out = path.resolve("docs/audit/2026-12-20-openmc/shots");
fs.mkdirSync(out, { recursive: true });
const TOPICS = { types: 10, limits: 12, criticality: 3 };
const PANEL = { types: "diagram-spectra", limits: "diagram-radial", criticality: "diagram-pebble1m" };
const PLANT_LABEL = { pwr: "PWR", bwr: "BWR", pebble: "Pebble / TRISO", msr: "MSR / salt" };

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const errors = [];
for (const [w, h] of [
  [1280, 720],
  [390, 844],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on("pageerror", (e) => errors.push(`${w}x${h}: ${e}`));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__controlsTest?.begin, { timeout: 30000 });
  const tag = `${w}x${h}`;

  for (const [topic, i] of Object.entries(TOPICS)) {
    await page.evaluate((i) => window.__controlsTest.setAcademy(i), i);
    const panel = page.getByTestId(PANEL[topic]);
    await panel.waitFor({ timeout: 10000 });
    await panel.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, `${topic}-${tag}.png`) });
    // the panel alone, with its chips, at full resolution
    await panel.locator("xpath=../..").screenshot({ path: path.join(out, `${topic}-panel-${tag}.png`) });
    if (topic === "types") {
      for (const p of ["bwr", "msr", "pebble"]) {
        await page.getByTestId(`spectra-plant-${p}`).click();
        await panel.locator("xpath=../..").screenshot({ path: path.join(out, `types-panel-${p}-${tag}.png`) });
      }
    }
    if (topic === "limits") {
      for (const p of ["bwr", "msr", "pebble"]) {
        await page.getByTestId(`radial-plant-${p}`).click();
        await panel.locator("xpath=../..").screenshot({ path: path.join(out, `limits-panel-${p}-${tag}.png`) });
      }
    }
  }

  for (const p of ["pwr", "bwr", "msr", "pebble"]) {
    // fresh page per plant: the builder keeps its step, and the type locks once you are past the picker
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__controlsTest?.begin, { timeout: 30000 });
    await page.evaluate(() => window.__controlsTest.setBuild());
    const pick = page.getByRole("button", { name: new RegExp(`^\\s*${PLANT_LABEL[p].replace(/[/]/g, "\\/")}`) }).first();
    let picked = false;
    for (let k = 0; k < 10; k++) {
      await page.waitForTimeout(250);
      if (!picked && (await pick.isVisible())) {
        await pick.click();
        picked = true;
      }
      if (picked && (await page.getByTestId("openmc-card").first().isVisible())) break;
      await page.getByTestId("builder-continue").first().click();
    }
    if (!picked) throw new Error(`never saw the ${p} picker`);
    const card = page.getByTestId("openmc-card").first();
    await card.waitFor({ timeout: 10000 });
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `card-${p}-${tag}.png`) });
    await card.screenshot({ path: path.join(out, `card-${p}-only-${tag}.png`) });
  }
  await page.close();
}
await browser.close();
console.log(fs.readdirSync(out).length, "shots in", out);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
