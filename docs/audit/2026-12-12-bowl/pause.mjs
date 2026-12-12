// Pausing must not restart a cabinet. Real input: one mouse-held roll, then Escape (pause card) and Escape
// (resume). Before the stable-handler fix the pins came back up and the frame went back to ball 1.
// Setup hook (labelled): bootPlay, openCab("bowl").   node pause.mjs [URL]   (appends to pause.txt)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
await T("bootPlay"); await p.waitForFunction(() => window.__controlsTest.getMode() === "play");
await T("openCab", "bowl"); await p.waitForTimeout(300);
const canvasHash = () => p.evaluate(() => document.querySelector("canvas.cursor-pointer").toDataURL()).then((d) => createHash("sha1").update(d).digest("hex").slice(0, 12));
const box = await p.locator("canvas.cursor-pointer").boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
await p.mouse.down(); await p.waitForTimeout(160); await p.mouse.up();
// Wait until the lane stops moving (pins fly off for about three seconds after a slow roll).
const settle = async () => { let last = await canvasHash(); for (let i = 0; i < 20; i++) { await p.waitForTimeout(400); const h = await canvasHash(); if (h === last) return h; last = h; } return last; };
await p.waitForTimeout(1000);
const before = await settle();
await p.keyboard.press("Escape"); await p.waitForTimeout(800);
const paused = await p.getByRole("button", { name: "Resume" }).count();
await p.keyboard.press("Escape"); await p.waitForTimeout(600);
const after = await settle();
// Second check: pause in the middle of a roll. After resume the roll must finish (fewer than ten pins stand),
// not start the frame over with a full rack.
const standing = () => p.evaluate(() => {
  const c = document.querySelector("canvas.cursor-pointer"); const g = c.getContext("2d");
  const k = c.width / 320; const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let y = 25; y < 100; y++) for (let x = 120; x < 200; x++) {
    const i = (Math.floor(y * k) * c.width + Math.floor(x * k)) * 4; if (d[i] === 0xf3 && d[i + 1] === 0xe6 && d[i + 2] === 0xd0) n++;
  }
  return n;
});
await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
await T("bootPlay"); await p.waitForFunction(() => window.__controlsTest.getMode() === "play");
await T("openCab", "bowl");
await p.waitForSelector("canvas.cursor-pointer", { timeout: 5000 }).catch(async () => { await p.screenshot({ path: "/tmp/bowl/reopen.png" }); });
await p.waitForTimeout(300);
const full = await standing();
await p.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
await p.mouse.down(); await p.waitForTimeout(400); await p.mouse.up();
await p.waitForTimeout(350);
await p.keyboard.press("Escape"); await p.waitForTimeout(800);
const paused2 = await p.getByRole("button", { name: "Resume" }).count();
await p.keyboard.press("Escape"); await settle();
const left = await standing();
const lines = [
  `first roll at 300 ms after opening, canvas after the roll: ${before}`,
  `pause card open: ${paused ? "yes" : "no"}`,
  `canvas after resume: ${after} — ${before === after ? "PASS, same frame and pins" : "FAIL, the lane changed"}`,
  `paused mid-roll: pin pixels before the roll ${full}, pause card ${paused2 ? "open" : "NOT open"}, after resume and settle ${left} — ${left < full ? "PASS, the roll finished" : "FAIL, the rack came back"}`,
  `page errors: ${errs.length}${errs[0] ? " — " + errs[0] : ""}`,
];
await b.close();
writeFileSync("pause.txt", lines.join("\n") + "\n");
console.log(lines.join("\n"));
