/**
 * Every weekend there is, on the real screens: after weeks 1 to 19, before a day week or a night week, both answers, to
 * the last line. Needs the dev server on 8080.
 *   node outings.mjs [dt|ph] [first] [last]
 * Env: COLT=1  PICK=0|1 (which of the two things you say)  HOW=go|stay  OUT=dir  COLD=tommy:tag (who isn't speaking to you)
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { playWeekend } from "./weekend.mjs";
const [, , tag = "dt", first = 1, last = 19] = process.argv;
const E = process.env, phone = tag === "ph", plant = E.COLT ? "colt" : "holt", HOW = E.HOW || "go";
const OUT = E.OUT || `/tmp/outings/${tag}-${plant}-${HOW}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: E.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const page = await b.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 } });
let fails = 0, n = 0;
const errs = [];
page.on("pageerror", (e) => errs.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !/404|Failed to load|favicon/.test(m.text())) errs.push(m.text().slice(0, 300)); });
const ok = (name, v, x = "") => { if (!v) { fails++; console.log("FAIL", name, x); } return v; };
const id = (t) => page.getByTestId(t);
const T = (f, ...x) => page.evaluate(([f, x]) => window.__controlsTest[f](...x), [f, x]);
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (l) => { n++; await page.screenshot({ path: `${OUT}/${String(n).padStart(3, "0")}-${l}.png` }); };
const tap = async (t) => { await id(t).first().waitFor({ timeout: 8000 }); if (phone) await id(t).first().tap(); else await id(t).first().click(); await wait(100); };
const wide = async (l) => { const w = await page.evaluate(() => { const d = document.querySelector("[role=dialog]"); return [document.documentElement.scrollWidth, innerWidth, d ? d.scrollWidth - d.clientWidth : 0, d ? d.scrollHeight - d.clientHeight : 0]; }); ok(`${l} fits the screen`, w[0] <= w[1] && w[2] <= 1 && w[3] <= 1, w.join()); };
for (let after = Number(first); after <= Number(last); after++) {
  const nights = after % 2 === 1, part = Math.ceil((after + 1) / 2) - (nights ? 0 : 0), at = nights ? (after + 1) / 2 : after / 2 + 1;
  const cold = E.COLD ? { issues: { [plant]: { week: at, who: Object.fromEntries([E.COLD.split(":")]) } } } : {};
  await page.goto(E.PLAY_URL || "http://127.0.0.1:8080/", { timeout: 120000 });
  await page.evaluate(([plant, week, cold]) => { localStorage.clear(); localStorage.setItem("cc.profile", JSON.stringify({ you: { type: "pwr", role: "transferred", look: {} }, campaign: { plant, transferred: false, holt: { week, decided: null }, colt: { week, decided: null } }, ...cold })); }, [plant, at, cold]);
  await page.reload();
  await page.waitForFunction(() => window.__controlsTest, null, { timeout: 120000 });
  await wait(300);
  await T("bootPlay");
  await wait(300);
  for (let i = 1; i <= 10; i++) await T("setFlag", `cw:${i}`, i === at);
  for (const f of ["crew:returning", "flow:on", ...(E.COLT ? ["plant:colt"] : [])]) await T("setFlag", f, true);
  if (E.COLD && nights) await T("setFlag", `held:${E.COLD}`, true);
  void part;
  if (nights) {
    await T("setDay", 5);
    await T("setFlag", "rot:nights", true);
    await id("report-nights").waitFor({ timeout: 8000 });
    await shot(`w${after}-days-off`);
    await tap("report-nights");
  } else {
    await T("setDay", 1);
    await T("setBrief");
    await wait(300);
    await T("warp", "cafe", 200, 180);
  }
  await playWeekend({ page, phone, id, tap, ok, shot, wide, wait }, HOW, `w${after}`, (k) => (E.PICK === undefined ? k % 2 : Number(E.PICK)));
  await wait(400);
  if (nights) {
    const up = await id("night-opener").count();
    ok(`w${after}: the turnover comes next`, up);
    if (up) { const t = (await id("night-opener").innerText()).replace(/\n+/g, " | "); await shot(`w${after}-turnover`); if (E.LOUD) console.log(after, t.slice(0, 420)); ok(`w${after}: what a weekend asleep is worth`, /You slept/.test(t) === (HOW === "stay")); }
  }
  const f = await T("getFlags");
  ok(`w${after}: kept`, f[`wk:${HOW === "go" ? "out" : "rest"}:${after}`]);
  if (E.COLD && HOW === "go") ok(`w${after}: and it is over`, f[`cold:own:${E.COLD.split(":")[0]}`]);
}
console.log(`${tag} ${plant} ${HOW}: ${fails} failed, errors ${JSON.stringify(errs.slice(0, 4))}`);
await b.close();
process.exit(fails || errs.length ? 1 : 0);
