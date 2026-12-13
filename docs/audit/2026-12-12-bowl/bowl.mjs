// BOWL.CAB with real input: mouse holds for power, arrow keys for aim. Setup hook (labelled): bootPlay, openCab("bowl").
//   node docs/audit/2026-12-12-bowl/bowl.mjs [URL] [games]   (writes play.txt and shots to the current folder)
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { writeFileSync } from "node:fs";
const URL = process.argv[2] ?? "http://127.0.0.1:8093/";
const GAMES = Number(process.argv[3] ?? 6);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
await p.goto(URL); await p.waitForFunction(() => window.__controlsTest);
const T = (f, ...a) => p.evaluate(([f, a]) => window.__controlsTest[f](...a), [f, a]);
await T("bootPlay"); await p.waitForFunction(() => window.__controlsTest.getMode() === "play");
const lines = [];
// Two players: "straight" never touches the arrows; "reader" aims at the pocket (one step left on a dry lane,
// two on a drifting one) and sends the second ball one step toward whichever side has more standing pins
// (read from the canvas pixels).
const standing = async () => p.evaluate(() => {
  const c = document.querySelector("canvas.cursor-pointer"); const g = c.getContext("2d");
  const k = c.width / 320; const d = g.getImageData(0, 0, c.width, c.height).data; let left = 0, right = 0;
  for (let y = 25; y < 100; y++) for (let x = 120; x < 200; x++) {
    const i = (Math.floor(y * k) * c.width + Math.floor(x * k)) * 4; if (d[i] === 0xf3 && d[i + 1] === 0xe6 && d[i + 2] === 0xd0) (x < 160 ? left++ : right++);
  }
  return { left, right };
});
let aimNow = 0;
const aimTo = async (k) => { while (aimNow > k) { await p.keyboard.press("ArrowLeft"); aimNow--; } while (aimNow < k) { await p.keyboard.press("ArrowRight"); aimNow++; } };
const throwBall = async (holdMs) => {
  const box = await p.locator("canvas.cursor-pointer").boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8);
  await p.mouse.down(); await p.waitForTimeout(holdMs); await p.mouse.up();
  await p.waitForTimeout(2600);
};
for (let g = 0; g < GAMES; g++) {
  const who = g % 2 === 0 ? "straight" : "reader";
  // The cabinet's code loads on first use; on a cold page wait for the lane before rolling.
  await T("openCab", "bowl"); await p.waitForSelector("canvas.cursor-pointer", { timeout: 8000 }); await p.waitForTimeout(400); aimNow = 0;
  const level = await p.getByTestId("cab-level").textContent().catch(() => "?");
  for (let f = 0; f < 3; f++) {
    if (await p.getByText(/\d+ pins/).count()) break;
    await aimTo(who === "reader" ? (/Level 1/.test(level ?? "") ? -1 : -2) : 0);
    await throwBall(120 + 60 * ((g + f) % 3));
    if (await p.getByText(/\d+ pins/).count()) break;
    const s = await standing();
    if (s.left + s.right > 0) {
      await aimTo(who === "reader" ? (s.left > s.right ? -1 : 1) : 0);
      await throwBall(140);
    }
  }
  await p.waitForTimeout(500);
  const pins = await p.getByText(/^\d+ pins$/).textContent().catch(() => "no end card");
  const next = await p.getByTestId("bowl-next").textContent().catch(() => "");
  lines.push(`game ${g + 1} (${who}, ${level?.trim()}): ${pins}. ${next}`);
  if (g === 1) await p.screenshot({ path: "end-card.png" });
  await p.getByRole("button", { name: "Leave lane" }).click().catch(() => {});
  await p.waitForTimeout(400);
}
lines.push(`page errors: ${errs.length}${errs[0] ? " — " + errs[0] : ""}`);
await b.close();
writeFileSync("play.txt", lines.join("\n") + "\n");
console.log(lines.join("\n"));
