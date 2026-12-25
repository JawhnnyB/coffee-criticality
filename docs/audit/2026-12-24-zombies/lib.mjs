import { createRequire } from "node:module";
export const { chromium } = createRequire(import.meta.url)("playwright");
export const AT = { catch: [32, 124.6], delay: [96, 124.6], rods: [160, 124.6], load: [224, 124.6], phys: [288, 124.6], pebble: [352, 124.6], fish: [32, 204.6], golf: [96, 204.6], bowl: [160, 204.6], horde: [224, 204.6], plot: [288, 204.6], floor: [352, 204.6] };
export async function open(b, { phone = false, expose = {} } = {}) {
  const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
  page.errs = []; page.on("pageerror", (e) => page.errs.push(e.message));
  for (const [file, subs] of Object.entries(expose)) await page.route(new RegExp(file.replace(".", "\\.")), async (r) => { const q = await r.fetch(); let t = await q.text(); for (const [a, c] of subs) { if (!t.includes(a)) console.log("NOT FOUND", file, a); t = t.replaceAll(a, c); } r.fulfill({ response: q, body: t }); });
  await page.goto("http://127.0.0.1:8080/", { timeout: 120000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 1, decided: null }, colt: { week: 1, decided: null } } })); });
  await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(400);
  page.T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]); await page.T("bootPlay"); await page.waitForTimeout(500); return page;
}
export async function cab(page, id) { await page.T("warp", "parlor", ...AT[id]); await page.waitForTimeout(400); await page.keyboard.press("KeyE"); await page.waitForTimeout(600); return page.T("getMode"); }
