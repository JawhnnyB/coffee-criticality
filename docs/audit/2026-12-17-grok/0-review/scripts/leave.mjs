// After card.mjs: tap Leave it at 390x844 and confirm the hide scene.
// Setup hooks, labelled: bootPlay, setFlag, warp. The tap is a real click on call-hide.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://127.0.0.1:8080/";
const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
await p.goto(URL);
await p.waitForFunction(() => window.__controlsTest, null, { timeout: 20000 });
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const setup = async (f, ...a) => {
  log(`setup: ${f}(${a.map((v) => JSON.stringify(v)).join(", ")})`);
  return T(f, ...a);
};
await setup("bootPlay");
await setup("setFlag", "holtTalked", true);
await setup("setFlag", "elenaTalked", true);
await setup("warp", "control", 172, 127);
await p.waitForTimeout(400);
await p.keyboard.press("KeyP");
await p.waitForTimeout(700);
const before = await p.evaluate(() => {
  const r = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), h: Math.round(b.height), text: el.innerText.replace(/\s+/g, " ").slice(0, 80) };
  };
  const card = document.querySelector("[data-testid=paper-incident]");
  return {
    mode: window.__controlsTest.getMode(),
    scroll: card ? card.scrollHeight - card.clientHeight : null,
    report: r("[data-testid=call-report]"),
    peer: r("[data-testid=call-peer]"),
    hide: r("[data-testid=call-hide]"),
    vh: window.innerHeight,
  };
});
log("before tap " + JSON.stringify(before));
const onScreen = (b) => b && b.top >= 0 && b.bottom <= before.vh && b.h > 0;
log(`${onScreen(before.report) && onScreen(before.peer) && onScreen(before.hide) && before.scroll <= 0 ? "PASS" : "FAIL"} all three calls on screen at 390x844 without scrolling`);
await p.screenshot({ path: "./leave-before.png" });
await p.getByTestId("call-hide").click();
await p.waitForTimeout(800);
const mode = await T("getMode");
const text = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 500));
log(`after Leave it: mode ${mode}`);
log(`screen text: ${text.slice(0, 320)}`);
const hideScene = mode === "dialogue" && /went quiet|quiet there|board stays wrong|does not care/i.test(text);
log(`${hideScene ? "PASS" : "FAIL"} tap Leave it at 390x844 opens the hide scene`);
await p.screenshot({ path: "./leave-hide.png" });
writeFileSync("./leave.txt", lines.join("\n") + "\n");
await browser.close();
console.log("LEAVE_EXIT");
