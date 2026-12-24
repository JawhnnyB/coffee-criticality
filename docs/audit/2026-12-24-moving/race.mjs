/**
 * The weekend at the fairground (after week 12), played through with real clicks: the picture changes with the story.
 *   node race.mjs [dt|ph] [0|1, which of the two things you say]     needs the dev server on 8080
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [, , tag = "dt", pick = "0"] = process.argv, phone = tag === "ph", OUT = `/tmp/race/${tag}${pick}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
let fails = 0; const errs = []; page.on("pageerror", (e) => errs.push(e.message));
const ok = (n, v, x = "") => { if (!v) { fails++; console.log("FAIL", n, x); } };
const T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]);
const tap = async (t) => { const e = page.getByTestId(t).first(); await e.waitFor({ timeout: 8000 }); if (phone) await e.tap(); else await e.click(); };
await page.goto("http://127.0.0.1:8080/", { timeout: 120000 });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 7, decided: null }, colt: { week: 7, decided: null } } })); });
await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(300);
await T("bootPlay"); await page.waitForTimeout(300);
for (let i = 1; i <= 10; i++) await T("setFlag", `cw:${i}`, i === 7);
for (const f of ["crew:returning", "flow:on"]) await T("setFlag", f, true);
await T("setDay", 1); await T("setBrief"); await page.waitForTimeout(300); await T("warp", "cafe", 200, 180);
await tap("weekend-go"); await page.waitForTimeout(1200);
const seen = []; let last = "";
for (let k = 0; k < 40; k++) {
  const now = await page.evaluate(() => { const c = [...document.querySelectorAll("[data-testid=live-painting]")].filter((e) => e.offsetWidth && e.dataset.on === "1").pop(); return c?.dataset.scene ?? ""; });
  if (now !== last) { seen.push(now); last = now; await page.waitForTimeout(now.endsWith("-crash") ? 2100 : now.endsWith("-help") ? 4200 : 900); await page.screenshot({ path: `${OUT}/${seen.length}-${now}.png` }); const n = await page.evaluate(() => document.querySelectorAll("[data-testid=live-painting]").length); ok(`${now}: the old picture has gone`, n <= 2, String(n)); }
  if (await page.getByTestId("weekend-say-0").count()) { await tap(`weekend-say-${pick}`); await page.waitForTimeout(500); continue; }
  const end = await page.getByTestId("weekend-done").count();
  await tap(end ? "weekend-done" : "weekend-next"); await page.waitForTimeout(140);
  if (await page.getByTestId("weekend-out").count() === 0) break;
  await page.waitForTimeout(260);
}
ok("the five pictures, in order", seen.join() === "out-track-grid,out-track,out-track-crash,out-track-over,out-track-help", seen.join());
console.log(tag, pick, seen.join(" > "), fails, "failed, errors", JSON.stringify(errs));
await b.close();
