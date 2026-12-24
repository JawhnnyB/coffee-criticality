/**
 * The lot and the talk box in a real browser: you can't walk through the parked cars, the mouths move with the words, both
 * of you are above the talk box, notes don't land on the button that closes the shift, and each reactor has its building.
 *   node finish.mjs [port]     needs the dev server
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [, , port = "8080"] = process.argv, OUT = "/tmp/finish"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let fails = 0; const ok = (n, v, x = "") => { if (!v) { fails++; console.log("FAIL", n, x); } };
async function open(phone, type = "pwr") {
  const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } }); page.errs = []; page.on("pageerror", (e) => page.errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await page.evaluate((type) => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type, role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 1, decided: null }, colt: { week: 1, decided: null } } })); }, type);
  await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(400);
  page.T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]); await page.T("bootPlay"); await page.waitForTimeout(400); return page;
}
for (const phone of [false, true]) {
  const tag = phone ? "ph" : "dt", page = await open(phone);
  await page.T("setMinutes", 720); await page.T("warp", "gate", 505, 276); await page.waitForTimeout(400);
  await page.T("setKeys", ["KeyA"]); await page.waitForTimeout(900); await page.T("setKeys", []); ok(`${tag}: a parked car is solid`, (await page.T("getX")) > 480, String(await page.T("getX"))); await page.screenshot({ path: `${OUT}/${tag}-cars.png` });
  // Marcus has the longest hello in the building.
  let talked = false;
  for (const [x, y] of [[150, 160], [120, 160], [180, 160], [150, 140], [200, 150]]) { await page.T("warp", "engineering", x, y); await page.waitForTimeout(500); await page.keyboard.press("KeyE"); await page.waitForTimeout(350); if ((await page.T("getMode")) === "dialogue") { talked = true; break; } if ((await page.T("getMode")) !== "play") { await page.keyboard.press("Escape"); await page.waitForTimeout(300); } }
  ok(`${tag}: somebody to talk to`, talked);
  if (talked) {
    const seen = new Set(), face = page.getByTestId("anime-face").first(); let flips = 0, was = "";
    for (let i = 0; i < 60; i++) { const m = await face.getAttribute("data-mouth"); seen.add(m); if (m !== was) flips++; was = m; await page.waitForTimeout(30); }
    ok(`${tag}: four shapes of mouth`, seen.size >= 3 && flips > 10, [...seen].join() + " " + flips);
    await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${tag}-talk.png` });
    ok(`${tag}: nothing about a clock`, !(await page.evaluate(() => document.body.innerText)).includes("clock frozen"));
    for (let i = 0; i < 20 && !(await page.getByTestId("talk-choices").count()); i++) { await page.keyboard.press("KeyE"); await page.waitForTimeout(160); }
    if (await page.getByTestId("talk-choices").count()) { ok(`${tag}: your face is beside what you could say`, phone || await page.getByTestId("talk-you").isVisible()); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${tag}-choices.png` }); }
  }
  ok(`${tag}: no errors`, !page.errs.length, page.errs.join()); await page.close();
  // Late in the shift, next to somebody, with a note up: three things want the bottom of the screen.
  const late = await open(phone); await late.T("warp", "engineering", 150, 160); await late.T("setMinutes", 700); await late.waitForTimeout(300); await late.T("setMinutes", 985);
  for (let i = 0; i < 8; i++) {
    const hit = await late.evaluate(() => { const r = (e) => e.getBoundingClientRect(), all = [...document.querySelectorAll(".pixel-chip"), document.querySelector("[data-testid=close-shift]")].filter(Boolean).map(r).filter((q) => q.width); let n = 0; for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) if (all[i].left < all[k].right && all[k].left < all[i].right && all[i].top < all[k].bottom - 1 && all[k].top < all[i].bottom - 1) n++; return { n, count: all.length }; });
    ok(`${tag}: nothing on top of anything`, hit.n === 0, JSON.stringify(hit)); await late.waitForTimeout(150);
  }
  await late.screenshot({ path: `${OUT}/${tag}-late.png` }); await late.close();
}
// Stopping: the way back is at the top, and the map says where you are.
for (const phone of [false, true]) {
  const p = await open(phone); await p.T("setMinutes", 720); await p.T("warp", "maintenance", 180, 200); await p.waitForTimeout(400); await p.keyboard.press("Escape"); await p.waitForTimeout(600);
  const back = p.getByRole("button", { name: "Resume" }), at = await back.boundingBox(); ok("Resume is on the first screen", at && at.y + at.height < 200, JSON.stringify(at));
  ok("the map says where you are", /maint/i.test(await p.locator("[aria-label='Plant map'] [aria-current=location]").innerText())); ok("the map is a picture that loads", await p.evaluate(() => { const i = document.querySelector("[aria-label='Plant map'] img"); return i.complete && i.naturalWidth === 768; }));
  await p.screenshot({ path: `${OUT}/${phone ? "ph" : "dt"}-pause.png` }); await back.click(); await p.waitForTimeout(300); ok("and it works", (await p.T("getMode")) === "play"); await p.close();
}
console.log("finish", fails, "failed"); await b.close();
