// Extra labelled checks: afternoon next step, day-2 brief words, and the desktop design icon.
import { chromium } from "/workspace/node_modules/playwright/index.mjs";
const PLAY = process.argv[2] ?? "http://127.0.0.1:8080/";
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text().slice(0, 180)); });
await p.goto(PLAY);
await p.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const log = (s) => console.log(s);

await T("bootPlay");
await T("setFlag", "holtTalked", true);
await T("setFlag", "elenaTalked", true);
await T("setFlag", "academy", true);
await T("setFlag", "plantEntered", true);
await T("setFlag", "priyaTalked", true);
await T("warp", "control", 172, 127);
await p.waitForTimeout(500);
log("setup: bootPlay, flags, warp control");
log("before call mode " + await T("getMode") + " obj " + JSON.stringify(await T("getObjective")));
await p.keyboard.press("KeyP");
await p.waitForTimeout(700);
log("after KeyP mode " + await T("getMode"));
await p.keyboard.press("KeyR");
await p.waitForTimeout(400);
// drain dialogue if any
for (let i = 0; i < 30; i++) {
  const m = await T("getMode");
  if (m !== "dialogue" && m !== "incident") break;
  await p.keyboard.press("Space");
  await p.waitForTimeout(150);
}
await p.waitForTimeout(600);
log("after report mode " + await T("getMode") + " obj " + JSON.stringify(await T("getObjective")));
const card = await p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText ?? "");
log("CARD morning:\n" + card);
log("setup: setMinutes(840)");
await T("setMinutes", 840);
await p.waitForTimeout(800);
log("after 840 period-obj " + JSON.stringify(await T("getObjective")));
const card2 = await p.evaluate(() => document.querySelector("[data-testid=instrument]")?.innerText ?? "");
log("CARD 840:\n" + card2);

log("setup: setDay(2)");
await T("setDay", 2);
await p.waitForTimeout(600);
const brief = await p.evaluate(() => document.body.innerText);
const hasFinish = brief.includes("Finish at least one Academy module.");
const hasSkipped = /you skipped/i.test(brief);
log("day2 mode " + await T("getMode") + " finishLine " + hasFinish + " youSkipped " + hasSkipped);
const snippet = brief.split("\n").filter((l) => /Academy|skipped|LOTOTO|module/i.test(l)).slice(0, 12);
log("day2 lines:\n" + snippet.join("\n"));
await p.screenshot({ path: new URL("./day2-brief.png", import.meta.url).pathname });

// Desktop design icon, fresh page.
const p2 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await p2.goto(PLAY);
await p2.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
await p2.locator("[data-testid=new-shift]").click();
const wipe = p2.locator("[data-testid=wipe-confirm-yes]");
if (await wipe.count()) await wipe.click();
await p2.waitForSelector("[data-testid=setup-screen]", { timeout: 8000 });
await p2.click("[data-testid=season-spring]");
await p2.click("[data-testid=stance-steady]");
await p2.click("[data-testid=setup-continue]");
await p2.waitForSelector("[data-testid=desktop]", { timeout: 8000 });
const ids = await p2.evaluate(() => [...document.querySelectorAll("[data-testid]")].map((e) => e.getAttribute("data-testid")).filter((t) => t && (t.startsWith("icon-") || t.includes("design") || t.includes("window"))));
log("desktop testids " + JSON.stringify(ids));
await p2.click("[data-testid=icon-design]");
await p2.waitForTimeout(1500);
const after = await p2.evaluate(() => ({
  mode: window.__controlsTest?.getMode?.(),
  hasBuilder: !!document.querySelector("[data-testid=reactor-builder], [data-testid=design-builder]"),
  hasTitle: !!document.querySelector("[data-testid=new-shift]"),
  hasDesktop: !!document.querySelector("[data-testid=desktop]"),
}));
log("after icon-design " + JSON.stringify(after));
await p2.screenshot({ path: new URL("./probe-design.png", import.meta.url).pathname });
log("pageErrors " + errs.length);
await browser.close();
