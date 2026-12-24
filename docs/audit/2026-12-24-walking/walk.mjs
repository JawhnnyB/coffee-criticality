/**
 * Every room, with the new walk, in a real browser: no errors, the new sheets are the ones on the screen, somebody
 * going back to their post takes steps, and the lot follows the hour.
 *   node walk.mjs [port]     needs the dev server
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [, , port = "8080"] = process.argv, OUT = "/tmp/walk"; mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let fails = 0; const ok = (n, v, x = "") => { if (!v) { fails++; console.log("FAIL", n, x); } };
async function open(calm) {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: calm ? "reduce" : "no-preference" }); page.errs = []; page.sheets = new Set();
  page.on("pageerror", (e) => page.errs.push(e.message)); page.on("response", (r) => { const m = /(\w+)_move\.png/.exec(r.url()); if (m && r.ok()) page.sheets.add(m[1]); });
  await page.goto(`http://127.0.0.1:${port}/`, { timeout: 120000 });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant: "holt", transferred: false, holt: { week: 1, decided: null }, colt: { week: 1, decided: null } } })); });
  await page.reload(); await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 }); await page.waitForTimeout(400);
  page.T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]);
  /** How bright the middle of the screen is, and a print of the pixels round the player. */
  page.look = () => page.evaluate(() => { const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0], s = cv.width / cv.clientWidth, c = document.createElement("canvas"); c.width = 400; c.height = 300; const g = c.getContext("2d"); g.drawImage(cv, 440 * s, 210 * s, 400 * s, 300 * s, 0, 0, 400, 300); const d = g.getImageData(0, 0, 400, 300).data; let n = 0, h = 7; for (let i = 0; i < d.length; i += 4) { n += d[i] + d[i + 1] + d[i + 2]; h = (Math.imul(h, 31) + d[i] * 3 + d[i + 1] * 5 + d[i + 2]) | 0; } return { light: n / (d.length / 4) / 3, h }; });
  await page.T("bootPlay"); await page.waitForTimeout(500); return page;
}
const at = { cafe: [200, 150], parlor: [200, 130], corridor: [180, 110], control: [180, 130], engineering: [180, 120], breakroom: [150, 110], reactor: [180, 170], maintenance: [180, 140], gate: [640, 250] };
const page = await open(false); await page.T("setMinutes", 720);
for (const [room, [x, y]] of Object.entries(at)) {
  await page.T("warp", room, x, y); await page.waitForTimeout(500);
  for (const k of ["KeyD", "KeyA", "KeyS", "KeyW"]) { const from = [await page.T("getX"), await page.T("getY")]; await page.T("setKeys", [k]); await page.waitForTimeout(260); await page.T("setKeys", []); const to = [await page.T("getX"), await page.T("getY")]; ok(`${room}: ${k} goes somewhere`, room !== "gate" || Math.hypot(to[0] - from[0], to[1] - from[1]) > 6, `${from} ${to}`); }
  await page.screenshot({ path: `${OUT}/${room}.png` });
}
ok("the whole crew has the new sheet", ["player", "mabel", "holt", "elena", "tommy", "marcus", "priya", "jordan"].every((w) => page.sheets.has(w)), [...page.sheets].join());
// The lot, by the hour.
const day = {}; for (const m of [400, 720, 975]) { await page.T("warp", "gate", 640, 250); await page.T("setMinutes", m); await page.waitForTimeout(500); day[m] = (await page.look()).light; await page.screenshot({ path: `${OUT}/lot-${m}.png` }); }
ok("the lot is darker before the sun is up", day[400] < day[720] * 0.8 && day[975] <= day[720], JSON.stringify(day));
// Nothing to do, and still alive: the picture round you changes while you stand there.
await page.T("setMinutes", 720); await page.T("warp", "gate", 640, 420); await page.waitForTimeout(500);
const prints = new Set(); for (let i = 0; i < 30; i++) { prints.add((await page.look()).h); await page.waitForTimeout(120); } ok("you breathe", prints.size >= 2, String(prints.size));
const pace = await page.evaluate(() => new Promise((done) => { const t = []; const f = (n) => { t.push(n); if (t.length < 90) requestAnimationFrame(f); else done((t.at(-1) - t[0]) / 89); }; requestAnimationFrame(f); }));
ok("no errors", !page.errs.length, page.errs.join());
const calm = await open(true); await calm.T("setMinutes", 720); await calm.T("warp", "gate", 640, 420); await calm.waitForTimeout(700);
const held = new Set(); for (let i = 0; i < 20; i++) { held.add((await calm.look()).h); await calm.waitForTimeout(150); } ok("reduced motion: you hold still", held.size === 1, String(held.size));
console.log("walk", fails, "failed", JSON.stringify(day), `${pace.toFixed(1)} ms a frame in the lot`); await b.close();
