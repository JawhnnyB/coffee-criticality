// DS talk faces, real input, 29 Nov. Pause, Talk faces, then three moods.
//   node docs/audit/2026-11-29-talk-faces/ds.mjs 1100x720
//   node docs/audit/2026-11-29-talk-faces/ds.mjs 390x844
import { chromium } from "../../../node_modules/playwright/index.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [w, h] = (process.argv[2] ?? "1100x720").split("x").map(Number);
const tag = `${w}x${h}`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h } });
p.setDefaultTimeout(12000);
const log = [];
const ok = (name, pass, extra = "") => log.push(`${pass ? "PASS" : "FAIL"} ${tag} ${name}${extra ? ` (${extra})` : ""}`);
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
const z = (ms) => p.waitForTimeout(ms);

await p.goto("http://127.0.0.1:8080/");
await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => localStorage.clear());
await p.reload();
await p.waitForFunction(() => window.__controlsTest);
await p.evaluate(() => window.__controlsTest.bootPlay());
await z(500);
await p.keyboard.press("Escape");
await z(400);
const btn = p.locator("[data-testid='face-style-toggle']");
await btn.click();
await z(200);
ok("Talk faces switches to DS", (await btn.getAttribute("data-faces")) === "ds");
await p.keyboard.press("Escape");
await z(300);

async function shoot(who, clicks, want) {
  const opened = await p.evaluate((id) => {
    const api = window.__controlsTest;
    if (!api) return "missing";
    api.setKeys([]);
    api.startTalk(id);
    return api.getMode();
  }, who);
  if (opened !== "dialogue") {
    ok(`${who} opens`, false, opened);
    return;
  }
  await z(400);
  for (let i = 0; i < 8; i++) {
    const moodNow = await p.locator("[data-testid='anime-face']").getAttribute("data-mood").catch(() => "");
    if (moodNow === want) break;
    const box = p.locator("[data-testid='paper-talk']");
    if (!(await box.count())) break;
    const bw = await box.evaluate((el) => el.clientWidth);
    await box.click({ position: { x: Math.max(20, Math.min(200, bw - 16)), y: 16 } });
    await z(500);
  }
  const face = p.locator("[data-testid='anime-face']");
  if (!(await face.count())) {
    ok(want, false, "no face");
    return;
  }
  const style = await face.getAttribute("data-style");
  const mood = await face.getAttribute("data-mood");
  const width = await face.evaluate((el) => Math.round(el.offsetWidth));
  await p.locator("[data-testid='paper-talk']").screenshot({ path: join(here, `ds-talk-${mood}-${tag}.png`) });
  ok(`DS ${mood} (wanted ${want}) at 160px`, style === "ds" && mood === want && width === 160, `${style} ${mood} ${width}`);
  await p.evaluate(() => window.__controlsTest?.setKeys([]));
  await p.keyboard.press("Escape");
  await z(200);
}

await shoot("marcus", 0, "tired");
await shoot("mabel", 0, "warm");
await shoot("tommy", 2, "sharp");
ok("no page errors", errs.length === 0, errs.join(" | ").slice(0, 200));
console.log(log.join("\n"));
await b.close();
process.exit(log.some((line) => line.startsWith("FAIL")) ? 1 : 0);
