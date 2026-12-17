// Follow-up on the week-2 save: the valve card is already open. Peer it (real key),
// walk back to the cafe, and press E on Mabel. Read-only apart from that play.
import { chromium } from "/workspace/coffee/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const browser = await chromium.launchPersistentContext("/tmp/cc-stranger-profile", { viewport: { width: 1280, height: 720 } });
const page = browser.pages()[0] || await browser.newPage();
const T = (f, ...a) => page.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
const st = () => page.evaluate(() => {
  const t = window.__controlsTest;
  return { x: Math.round(t.getX()), y: Math.round(t.getY()), room: t.getRoom(), mode: t.getMode(), day: t.getDay() };
});
const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
await page.goto(process.argv[2] || "http://127.0.0.1:8080/");
await page.getByTestId("continue-shift").click();
await page.waitForTimeout(1000);
let s = await st();
console.log("start", JSON.stringify(s));
if (s.mode === "incident") {
  await page.keyboard.press("KeyP");
  await page.waitForTimeout(500);
  for (let i = 0; i < 20 && (await T("getMode")) === "dialogue"; i++) {
    if (await page.getByTestId("talk-choices").count()) { await page.waitForTimeout(500); await page.keyboard.press("Digit1"); }
    else await page.keyboard.press("Space");
    await page.waitForTimeout(150);
  }
}
async function walkTo(tx, ty) {
  const start = await st();
  for (let i = 0; i < 140; i++) {
    s = await st();
    if (s.mode !== "play" || s.room !== start.room) return s;
    if (Math.abs(s.x - tx) < 18 && Math.abs(s.y - ty) < 18) return s;
    const dx = tx - s.x, dy = ty - s.y;
    const horiz = Math.abs(dx) >= Math.abs(dy);
    const key = horiz ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : dy > 0 ? "ArrowDown" : "ArrowUp";
    await hold(key, Math.min(220, 60 + Math.abs(horiz ? dx : dy) * 6));
  }
  return st();
}
async function through(door) {
  const room = (await st()).room;
  const cx = door.x + door.w / 2, cy = door.y + door.h / 2;
  const edge = door.w > door.h ? "y" : "x";
  const inside = edge === "x" ? { x: cx < 80 ? 40 : cx - 24, y: cy } : { x: cx, y: cy < 80 ? 40 : cy - 24 };
  await walkTo(cx, 128);
  await walkTo(inside.x, inside.y);
  const key = edge === "x" ? (cx < 80 ? "ArrowLeft" : "ArrowRight") : cy < 80 ? "ArrowUp" : "ArrowDown";
  for (let i = 0; i < 16 && (await st()).room === room && (await T("getMode")) === "play"; i++) await hold(key, 180);
  await page.waitForTimeout(400);
  return st();
}
s = await st();
console.log("after card", JSON.stringify(s));
if (s.room === "control") s = await through({ x: 144, y: 240, w: 64, h: 16 });
console.log("hall", JSON.stringify(await st()));
if ((await st()).room === "corridor") s = await through({ x: 0, y: 96, w: 16, h: 64 });
console.log("lot", JSON.stringify(await st()));
if ((await st()).room === "gate") s = await through({ x: 192, y: 144, w: 16, h: 64 });
console.log("cafe", JSON.stringify(await st()));
const live = await T("getLive");
const mabel = live.find((n) => n.id === "mabel");
console.log("mabel", JSON.stringify(mabel));
if (mabel && (await st()).room === mabel.room) {
  await walkTo(mabel.x, Math.min(mabel.y + 26, 200));
  const chip = await page.evaluate(() => [...document.querySelectorAll(".pixel-chip")].map((e) => e.textContent).join(" | "));
  console.log("chip", chip, JSON.stringify(await st()));
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(500);
}
const mode = await T("getMode");
const lines = mode === "dialogue" ? await T("getLines") : [];
console.log("talk", mode, JSON.stringify(lines));
if (lines.length) await page.screenshot({ path: "week2-mabel.png" });
writeFileSync("mabel-lines.json", JSON.stringify({ mode, lines, final: await st() }, null, 2));
await browser.close();
