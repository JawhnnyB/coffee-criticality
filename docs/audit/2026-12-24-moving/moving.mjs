/**
 * The moving paintings on the real screens: the weekend card, the weekend itself, and with reduced motion on. Real
 * clicks after a labelled setup. Needs the dev server on 8080.
 *   node moving.mjs [dt|ph] [weeks, like 2,8,17]
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [, , tag = "dt", weeks = "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19"] = process.argv;
const phone = tag === "ph", OUT = process.env.OUT || `/tmp/moving/${tag}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
let fails = 0; const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
const ok = (n, v, x = "") => { if (!v) { fails++; console.log("FAIL", n, x); } };
const T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]);
const tap = async (t) => { const e = page.getByTestId(t).first(); await e.waitFor({ timeout: 8000 }); if (phone) await e.tap(); else await e.click(); };
/** Every moving picture on the screen: is it over its still, the same size, and does it change? */
const look = () => page.evaluate(async () => {
  const all = [...document.querySelectorAll("[data-testid=live-painting]")].filter((c) => c.offsetWidth);
  const sum = (c) => { const d = c.getContext("2d").getImageData(0, 0, 320, 180).data; let h = 7; for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] * 3 + d[i + 1] * 5 + d[i + 2]) | 0; return h; };
  const a = all.map(sum), pics = new Set(); let n = 0;
  const from = performance.now();
  while (performance.now() - from < 2500) { await new Promise((r) => requestAnimationFrame(r)); n++; if (all[0]) pics.add(sum(all[0])); }
  return { frames: n, each: all.map((c, i) => { const q = c.getBoundingClientRect(), s = c.previousElementSibling.getBoundingClientRect(); return { scene: c.dataset.scene, on: c.dataset.on === "1" && getComputedStyle(c).visibility === "visible", over: Math.abs(q.x - s.x) + Math.abs(q.y - s.y) + Math.abs(q.width - s.width) + Math.abs(q.height - s.height) < 1, moved: sum(c) !== a[i] }; }), pics: pics.size };
});
for (const after of weeks.split(",").map(Number)) {
  const nights = after % 2 === 1, at = nights ? (after + 1) / 2 : after / 2 + 1;
  await page.emulateMedia({ reducedMotion: null });
  await page.goto("http://127.0.0.1:8080/", { timeout: 120000 });
  await page.evaluate(([week]) => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week, decided: null }, colt: { week, decided: null } } })); }, [at]);
  await page.reload();
  await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 });
  await page.waitForTimeout(300);
  await T("bootPlay"); await page.waitForTimeout(300);
  for (let i = 1; i <= 10; i++) await T("setFlag", `cw:${i}`, i === at);
  for (const f of ["crew:returning", "flow:on"]) await T("setFlag", f, true);
  if (nights) { await T("setDay", 5); await T("setFlag", "rot:nights", true); await tap("report-nights"); }
  else { await T("setDay", 1); await T("setBrief"); await page.waitForTimeout(300); await T("warp", "cafe", 200, 180); }
  await page.getByTestId("weekend-ask").waitFor({ timeout: 8000 });
  await page.waitForTimeout(900);
  const card = await look();
  ok(`${after} the card moves`, card.each.length === 1 && card.each.every((e) => e.on && e.over && e.moved), JSON.stringify(card));
  if (after === 2) await page.screenshot({ path: `${OUT}/w${after}-card.png` });
  await tap("weekend-go"); await page.waitForTimeout(900);
  const s = await look();
  ok(`${after} the place moves`, s.each.length === 1 && s.each.every((e) => e.on && e.over && e.moved), JSON.stringify(s));
  ok(`${after} about twelve pictures a second`, s.pics >= 14 && s.pics <= 34, String(s.pics));
  ok(`${after} the page keeps up`, s.frames >= 60, `${s.frames} frames in 2.5 s`);
  await page.screenshot({ path: `${OUT}/w${after}.png` });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => window.dispatchEvent(new Event("cc-settings"))); await page.waitForTimeout(200);
  const still = await page.evaluate(() => ({ live: document.querySelectorAll("[data-testid=live-painting]").length, img: [...document.querySelectorAll("img[src*='/art/scenes/']")].some((i) => i.offsetWidth && i.naturalWidth === 320) }));
  ok(`${after} stands still when asked`, still.live === 0 && still.img, JSON.stringify(still));
  console.log(after, s.each[0]?.scene, `${s.pics} pictures, ${s.frames} frames in 2.5 s`);
}
console.log(tag, fails, "failed, errors", JSON.stringify(errs));
await b.close();
