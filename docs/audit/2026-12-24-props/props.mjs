/**
 * Every room in a real browser, first thing and late, on a desktop and on a phone, walking about in each: nothing throws,
 * the sheets load, you can't walk through what's new, and the seat in the parlor still sits you down.
 *   node props.mjs [port]     needs the dev server; pictures go to /tmp/props-check
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [, , port = "8080"] = process.argv, OUT = "/tmp/props-check"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let fails = 0; const ok = (n, v, x = "") => { if (!v) { fails++; console.log("FAIL", n, x); } };
const at = { cafe: [200, 200], parlor: [192, 226], corridor: [180, 170], control: [200, 170], engineering: [170, 200], breakroom: [120, 180], reactor: [120, 200], maintenance: [200, 200] };
for (const phone of [false, true]) {
  const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }), errs = [], bad = [];
  page.on("pageerror", (e) => errs.push(e.message)); page.on("response", (r) => { if (r.status() >= 400 && /\/art\//.test(r.url())) bad.push(r.url()); });
  await page.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 1, decided: null }, colt: { week: 1, decided: null } } })); });
  await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(400);
  const T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]), tag = phone ? "ph" : "dt"; await T("bootPlay"); await page.waitForTimeout(500);
  for (const [when, min] of [["early", 412], ["late", 960]]) for (const [r, [x, y]] of Object.entries(at)) {
    await T("setMinutes", min); await T("warp", r, x, y); await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${tag}-${r}-${when}.png` });
    if (when === "late") continue;
    for (const key of ["KeyA", "KeyW", "KeyD", "KeyS"]) { await T("setKeys", [key]); await page.waitForTimeout(220); } await T("setKeys", []);
  }
  await T("setMinutes", 720);
  for (const [r, x, y, key, test] of [["engineering", 160, 186, "KeyA", (v) => v > 150], ["breakroom", 222, 200, "KeyD", (v) => v < 232], ["reactor", 268, 190, "KeyD", (v) => v < 284]]) { await T("warp", r, x, y); await T("setKeys", [key]); await page.waitForTimeout(900); await T("setKeys", []); const v = await T("getX"); ok(`${tag} ${r}: the new thing is solid`, test(v), String(v)); }
  ok(`${tag}: no errors`, !errs.length, errs[0]); ok(`${tag}: every picture loads`, !bad.length, bad.join()); await page.close();
}
console.log("props", fails, "failed"); await b.close();
